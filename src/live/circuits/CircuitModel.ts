/**
 * CircuitModel: turns the circuit JSON (made by scripts/build-circuit.mjs) into
 * everything the 3D scene needs: smooth centre line, directions, curvature,
 * side offsets, and fast "where is the nearest track point?" lookups.
 *
 * World coordinates (three.js): x = east, y = up (height in metres), z = south.
 * 1 unit = 1 metre.
 */
import * as THREE from 'three'

export interface CircuitData {
  id: string
  name: string
  shortName: string
  openF1CircuitName: string
  country: string
  lengthM: number
  trackWidth: number
  pointSpacing: number
  /** Origin in raw OpenF1 units (decimetres) – used to convert live/replay positions */
  origin: { x: number; y: number; z: number }
  source: { geometry: string; corners: string; generated: string }
  centerline: [number, number, number][]
  sectors: [number, number]
  corners: { number: number; name: string | null; distance: number }[]
  marshalSectors: { number: number; distance: number }[]
  drsZones: { start: number; end: number }[]
  pitLane: [number, number, number][]
  cameraPresets: { id: string; name: string; corners?: number[]; between?: [number, number] }[]
}

export interface TrackSample {
  position: THREE.Vector3
  tangent: THREE.Vector3
  /** Unit vector pointing to the left side of the track (horizontal) */
  left: THREE.Vector3
  /** Signed curvature (1/m): positive = left-hand bend */
  curvature: number
}

const CELL = 40 // spatial grid cell size in metres

export class CircuitModel {
  readonly data: CircuitData
  readonly points: THREE.Vector3[]
  readonly tangents: THREE.Vector3[]
  readonly lefts: THREE.Vector3[]
  readonly curvature: number[]
  readonly length: number
  readonly spacing: number
  readonly halfWidth: number
  readonly bounds: { minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number }
  readonly center: THREE.Vector3
  readonly pitLane: THREE.Vector3[]
  private grid = new Map<string, number[]>()
  private pitGrid = new Map<string, number[]>()

  constructor(data: CircuitData) {
    this.data = data
    this.spacing = data.pointSpacing
    this.halfWidth = data.trackWidth / 2
    this.points = data.centerline.map(([x, y, z]) => new THREE.Vector3(x, y, z))
    const n = this.points.length
    this.length = n * this.spacing

    // Direction of travel at every point (central difference over ±2 points for smoothness)
    this.tangents = this.points.map((_, i) => {
      const a = this.points[(i - 2 + n) % n]
      const b = this.points[(i + 2) % n]
      return new THREE.Vector3(b.x - a.x, 0, b.z - a.z).normalize()
    })
    this.lefts = this.tangents.map((t) => new THREE.Vector3(t.z, 0, -t.x))

    // Signed curvature, smoothed (a GPS line is a bit noisy)
    const raw = this.tangents.map((t, i) => {
      const next = this.tangents[(i + 1) % n]
      return (t.z * next.x - t.x * next.z) / this.spacing
    })
    this.curvature = raw.map((_, i) => {
      let sum = 0
      for (let k = -4; k <= 4; k++) sum += raw[(i + k + n) % n]
      return sum / 9
    })

    const xs = this.points.map((p) => p.x)
    const zs = this.points.map((p) => p.z)
    const ys = this.points.map((p) => p.y)
    this.bounds = {
      minX: Math.min(...xs),
      maxX: Math.max(...xs),
      minZ: Math.min(...zs),
      maxZ: Math.max(...zs),
      minY: Math.min(...ys),
      maxY: Math.max(...ys),
    }
    this.center = new THREE.Vector3(
      (this.bounds.minX + this.bounds.maxX) / 2,
      (this.bounds.minY + this.bounds.maxY) / 2,
      (this.bounds.minZ + this.bounds.maxZ) / 2,
    )

    this.points.forEach((p, i) => this.addToGrid(this.grid, p, i))
    this.pitLane = smoothPolyline(data.pitLane.map(([x, y, z]) => new THREE.Vector3(x, y, z)))
    // GPS height is noisy: put the pit lane at the height of the track next to it
    this.pitLane.forEach((p) => {
      p.y = this.points[this.nearest(p.x, p.z).index].y
    })
    this.pitLane.forEach((p, i) => this.addToGrid(this.pitGrid, p, i))
  }

  private key(cx: number, cz: number) {
    return `${cx},${cz}`
  }

  private addToGrid(grid: Map<string, number[]>, p: THREE.Vector3, i: number) {
    const k = this.key(Math.floor(p.x / CELL), Math.floor(p.z / CELL))
    const list = grid.get(k)
    if (list) list.push(i)
    else grid.set(k, [i])
  }

  /** Searches the grid around (x, z) with a growing radius. */
  private nearestIn(grid: Map<string, number[]>, pts: THREE.Vector3[], x: number, z: number, maxRings = 6) {
    const cx = Math.floor(x / CELL)
    const cz = Math.floor(z / CELL)
    let best = -1
    let bestD = Infinity
    for (let ring = 0; ring <= maxRings; ring++) {
      for (let dx = -ring; dx <= ring; dx++) {
        for (let dz = -ring; dz <= ring; dz++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== ring) continue
          const list = grid.get(this.key(cx + dx, cz + dz))
          if (!list) continue
          for (const i of list) {
            const p = pts[i]
            const d = (p.x - x) ** 2 + (p.z - z) ** 2
            if (d < bestD) {
              bestD = d
              best = i
            }
          }
        }
      }
      // Anything found within this ring is guaranteed closest after one extra ring
      if (best >= 0 && Math.sqrt(bestD) < ring * CELL) break
    }
    return { index: best, distance: best >= 0 ? Math.sqrt(bestD) : Infinity }
  }

  /** Nearest centre-line point to a world position (search radius ≈ maxRings × 40 m). */
  nearest(x: number, z: number, maxRings = 6) {
    return this.nearestIn(this.grid, this.points, x, z, maxRings)
  }

  /** Nearest pit-lane point (distance Infinity when far away or no pit lane). */
  nearestPit(x: number, z: number) {
    if (this.pitLane.length === 0) return { index: -1, distance: Infinity }
    return this.nearestIn(this.pitGrid, this.pitLane, x, z, 2)
  }

  /** Distance along the lap (metres from the start/finish line) of a world position. */
  distanceAlong(x: number, z: number) {
    return this.nearest(x, z).index * this.spacing
  }

  /** Index on the centre line for a distance along the lap (wraps around). */
  indexAt(distance: number) {
    const n = this.points.length
    return ((Math.round(distance / this.spacing) % n) + n) % n
  }

  /** Interpolated sample at a distance along the lap. */
  sample(distance: number): TrackSample {
    const n = this.points.length
    const f = (((distance / this.spacing) % n) + n) % n
    const i = Math.floor(f)
    const t = f - i
    const j = (i + 1) % n
    return {
      position: this.points[i].clone().lerp(this.points[j], t),
      tangent: this.tangents[i].clone().lerp(this.tangents[j], t).normalize(),
      left: this.lefts[i].clone().lerp(this.lefts[j], t).normalize(),
      curvature: this.curvature[i] * (1 - t) + this.curvature[j] * t,
    }
  }

  /** Height of the track surface closest to (x, z). Falls back to the pit lane. */
  surfaceHeight(x: number, z: number) {
    const track = this.nearest(x, z)
    const pit = this.nearestPit(x, z)
    if (pit.distance < track.distance) return this.pitLane[pit.index].y
    return this.points[track.index]?.y ?? 0
  }

  /** Smooth ground height estimate for scenery (inverse-distance weighting of nearby track points). */
  groundHeight(x: number, z: number) {
    const cx = Math.floor(x / CELL)
    const cz = Math.floor(z / CELL)
    let wSum = 0
    let hSum = 0
    for (let dx = -4; dx <= 4; dx++) {
      for (let dz = -4; dz <= 4; dz++) {
        const list = this.grid.get(this.key(cx + dx, cz + dz))
        if (!list) continue
        for (let k = 0; k < list.length; k += 3) {
          const p = this.points[list[k]]
          const d2 = (p.x - x) ** 2 + (p.z - z) ** 2 + 400
          const w = 1 / (d2 * d2)
          wSum += w
          hSum += p.y * w
        }
      }
    }
    if (wSum > 0) return hSum / wSum
    return this.points[this.nearest(x, z).index]?.y ?? this.center.y
  }

  /** World position of a corner (by turn number). */
  cornerPosition(number: number) {
    const c = this.data.corners.find((corner) => corner.number === number)
    return c ? this.sample(c.distance).position : null
  }

  /** Convert raw OpenF1 location units (decimetres) to world coordinates. */
  toWorld(rawX: number, rawY: number, rawZ: number, target = new THREE.Vector3()) {
    const o = this.data.origin
    return target.set((rawX - o.x) / 10, (rawZ - o.z) / 10, -(rawY - o.y) / 10)
  }
}

/** Light smoothing + even spacing for a (non-closed) polyline. */
function smoothPolyline(points: THREE.Vector3[]) {
  if (points.length < 4) return points
  const smoothed = points.map((p, i) => {
    const a = points[Math.max(0, i - 2)]
    const b = points[Math.min(points.length - 1, i + 2)]
    return new THREE.Vector3((a.x + p.x * 2 + b.x) / 4, (a.y + p.y * 2 + b.y) / 4, (a.z + p.z * 2 + b.z) / 4)
  })
  const curve = new THREE.CatmullRomCurve3(smoothed)
  const count = Math.max(10, Math.round(curve.getLength() / 4))
  return curve.getSpacedPoints(count)
}
