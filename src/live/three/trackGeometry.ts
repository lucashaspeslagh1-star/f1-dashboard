/**
 * Geometry builders for the 3D circuit.
 *
 * The layout of the track sides (kerbs, run-off, gravel, barriers) is derived from
 * the shape of the real centre line: tight corners get kerbs, wide asphalt run-off
 * and gravel traps on the outside; straights get grass and barriers.
 * This is an approximation of the real circuit furniture, not an exact copy.
 */
import * as THREE from 'three'
import type { CircuitModel } from '../circuits/CircuitModel'

export const CURB_WIDTH = 1.3

export interface TrackLayout {
  /** Kerbs present at this point (left / right side) */
  curbLeft: boolean[]
  curbRight: boolean[]
  /** Width of asphalt run-off beyond the kerb (metres) */
  runoffLeft: number[]
  runoffRight: number[]
  /** Width of gravel beyond the run-off */
  gravelLeft: number[]
  gravelRight: number[]
  /** Lateral distance from the centre line to the barrier */
  barrierLeft: number[]
  barrierRight: number[]
  /** Pit lane next to this point: +1 = left, -1 = right, 0 = none */
  pitSide: number[]
}

function smooth(values: number[], radius: number) {
  const n = values.length
  return values.map((_, i) => {
    let s = 0
    for (let k = -radius; k <= radius; k++) s += values[(i + k + n) % n]
    return s / (2 * radius + 1)
  })
}

function dilate(values: boolean[], radius: number) {
  const n = values.length
  return values.map((_, i) => {
    for (let k = -radius; k <= radius; k++) if (values[(i + k + n) % n]) return true
    return false
  })
}

export function computeLayout(model: CircuitModel): TrackLayout {
  const n = model.points.length
  const hw = model.halfWidth
  const curbL: boolean[] = []
  const curbR: boolean[] = []
  const runL: number[] = []
  const runR: number[] = []
  const gravL: number[] = []
  const gravR: number[] = []

  for (let i = 0; i < n; i++) {
    const k = model.curvature[i]
    const radius = 1 / Math.max(Math.abs(k), 1e-5)
    // 0 for gentle bends (R > 500 m), 1 for tight corners (R < 110 m)
    const c = THREE.MathUtils.clamp((1 / radius - 1 / 500) / (1 / 110 - 1 / 500), 0, 1)
    const isCorner = radius < 380
    const outsideIsLeft = k < 0 // right-hand bend → outside is on the left
    curbL.push(isCorner)
    curbR.push(isCorner)
    const outside = 5 + 24 * c
    const inside = 3 + 3 * c
    const gravel = c > 0.55 ? 22 * ((c - 0.55) / 0.45) : 0
    runL.push(outsideIsLeft ? outside : inside)
    runR.push(outsideIsLeft ? inside : outside)
    gravL.push(outsideIsLeft ? gravel : 0)
    gravR.push(outsideIsLeft ? 0 : gravel)
  }

  const runoffLeft = smooth(runL, 10)
  const runoffRight = smooth(runR, 10)
  const gravelLeft = smooth(gravL, 6).map((g) => (g < 2 ? 0 : g))
  const gravelRight = smooth(gravR, 6).map((g) => (g < 2 ? 0 : g))
  const curbLeft = dilate(curbL, 5)
  const curbRight = dilate(curbR, 5)

  const barrierLeft: number[] = []
  const barrierRight: number[] = []
  const pitSide: number[] = []
  for (let i = 0; i < n; i++) {
    let left = hw + CURB_WIDTH + runoffLeft[i] + gravelLeft[i] + 3
    let right = hw + CURB_WIDTH + runoffRight[i] + gravelRight[i] + 3
    let side = 0
    // Next to the pit lane, the barrier becomes the pit wall between track and pit lane
    const p = model.points[i]
    const pit = model.nearestPit(p.x, p.z)
    if (pit.distance < 45) {
      const pp = model.pitLane[pit.index]
      side = Math.sign((pp.x - p.x) * model.lefts[i].x + (pp.z - p.z) * model.lefts[i].z) || 1
      const wall = Math.max(hw + 1.5, pit.distance - 5.5)
      if (side > 0) {
        left = Math.min(left, wall)
        runoffLeft[i] = Math.min(runoffLeft[i], Math.max(0, wall - hw - CURB_WIDTH - 0.5))
        gravelLeft[i] = 0
      } else {
        right = Math.min(right, wall)
        runoffRight[i] = Math.min(runoffRight[i], Math.max(0, wall - hw - CURB_WIDTH - 0.5))
        gravelRight[i] = 0
      }
    }
    barrierLeft.push(left)
    barrierRight.push(right)
    pitSide.push(side)
  }

  return {
    curbLeft,
    curbRight,
    runoffLeft,
    runoffRight,
    gravelLeft,
    gravelRight,
    barrierLeft: smooth(barrierLeft, 3),
    barrierRight: smooth(barrierRight, 3),
    pitSide,
  }
}

// ---------------------------------------------------------------------------
// Ribbons: flat strips that follow the track (asphalt, kerbs, run-off, lines…)
// ---------------------------------------------------------------------------

export interface RibbonOptions {
  /** Signed lateral offsets (positive = left of centre line) */
  inner: (i: number) => number
  outer: (i: number) => number
  /** Height above the centre line, at inner and outer edge */
  yInner?: number | ((i: number) => number)
  yOuter?: number | ((i: number) => number)
  /** Only build triangles where this returns true */
  mask?: (i: number) => boolean
  /** Metres per texture repeat along the track / across */
  uLength?: number
  vLength?: number
}

const val = (v: number | ((i: number) => number) | undefined, i: number, fallback: number) =>
  v === undefined ? fallback : typeof v === 'number' ? v : v(i)

export function ribbonGeometry(model: CircuitModel, o: RibbonOptions) {
  const n = model.points.length
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  const uLen = o.uLength ?? 10
  const vLen = o.vLength ?? 10

  // n + 1 vertices pairs: the last pair duplicates the first, so textures don't jump at the line
  for (let j = 0; j <= n; j++) {
    const i = j % n
    const p = model.points[i]
    const l = model.lefts[i]
    const a = o.inner(i)
    const b = o.outer(i)
    positions.push(p.x + l.x * a, p.y + val(o.yInner, i, 0), p.z + l.z * a)
    positions.push(p.x + l.x * b, p.y + val(o.yOuter, i, val(o.yInner, i, 0)), p.z + l.z * b)
    const u = (j * model.spacing) / uLen
    uvs.push(u, a / vLen, u, b / vLen)
  }
  for (let j = 0; j < n; j++) {
    const i = j % n
    if (o.mask && !(o.mask(i) && o.mask((i + 1) % n))) continue
    const a = j * 2
    const b = a + 1
    const c = a + 2
    const d = a + 3
    // winding chosen so the face points up whichever side the strip is on
    if (o.outer(i) > o.inner(i)) indices.push(a, c, b, b, c, d)
    else indices.push(a, b, c, b, d, c)
  }
  return finish(positions, uvs, indices)
}

/** Vertical strip (barrier, wall, fence) at a lateral offset. */
export function wallGeometry(
  model: CircuitModel,
  offset: (i: number) => number,
  height: number,
  opts: { base?: number; mask?: (i: number) => boolean; uLength?: number } = {},
) {
  const n = model.points.length
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  const base = opts.base ?? 0
  for (let j = 0; j <= n; j++) {
    const i = j % n
    const p = model.points[i]
    const l = model.lefts[i]
    const off = offset(i)
    const x = p.x + l.x * off
    const z = p.z + l.z * off
    positions.push(x, p.y + base, z, x, p.y + base + height, z)
    const u = (j * model.spacing) / (opts.uLength ?? 4)
    uvs.push(u, 0, u, 1)
  }
  for (let j = 0; j < n; j++) {
    if (opts.mask && !(opts.mask(j % n) && opts.mask((j + 1) % n))) continue
    const a = j * 2
    indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
  }
  return finish(positions, uvs, indices)
}

/** Flat strip along an open polyline (used for the pit lane). */
export function polylineRibbon(points: THREE.Vector3[], halfWidth: number, y = 0, uLength = 10) {
  return polylineStrip(points, -halfWidth, halfWidth, y, uLength)
}

/** Which side of the pit lane (+1 = its left, -1 = its right) faces away from the track. */
export function pitAwaySide(model: CircuitModel) {
  const pts = model.pitLane
  if (pts.length < 3) return 1
  const i = Math.floor(pts.length / 2)
  const t = new THREE.Vector3().subVectors(pts[i + 1], pts[i - 1])
  const left = new THREE.Vector3(t.z, 0, -t.x)
  const track = model.points[model.nearest(pts[i].x, pts[i].z).index]
  return (pts[i].x - track.x) * left.x + (pts[i].z - track.z) * left.z > 0 ? 1 : -1
}

/** Strip along an open polyline between two signed lateral offsets (+ = left). */
export function polylineStrip(points: THREE.Vector3[], inner: number, outer: number, y = 0, uLength = 10) {
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  let dist = 0
  points.forEach((p, i) => {
    const a = points[Math.max(0, i - 1)]
    const b = points[Math.min(points.length - 1, i + 1)]
    const t = new THREE.Vector3(b.x - a.x, 0, b.z - a.z).normalize()
    const l = new THREE.Vector3(t.z, 0, -t.x)
    if (i > 0) dist += p.distanceTo(points[i - 1])
    positions.push(p.x + l.x * outer, p.y + y, p.z + l.z * outer)
    positions.push(p.x + l.x * inner, p.y + y, p.z + l.z * inner)
    uvs.push(dist / uLength, 0, dist / uLength, 1)
    if (i < points.length - 1) {
      const k = i * 2
      // keep the face pointing up whichever way round inner/outer are
      if (outer > inner) indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2)
      else indices.push(k, k + 2, k + 1, k + 1, k + 2, k + 3)
    }
  })
  return finish(positions, uvs, indices)
}

function finish(positions: number[], uvs: number[], indices: number[]) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

// ---------------------------------------------------------------------------
// Terrain + scenery placement
// ---------------------------------------------------------------------------

/** Gentle rolling hills, stronger further away from the track (the Ardennes are hilly). */
function hills(x: number, z: number) {
  return (
    Math.sin(x * 0.0031 + 1.3) * Math.cos(z * 0.0027 - 0.4) * 14 +
    Math.sin(x * 0.0087 - z * 0.0061) * 5 +
    Math.cos(z * 0.011 + x * 0.004) * 2.5
  )
}

/** Height of the ground (not the track) at a position. */
export function terrainHeight(model: CircuitModel, x: number, z: number) {
  const d = model.nearest(x, z).distance
  const base = model.groundHeight(x, z)
  const far = THREE.MathUtils.clamp((d - 70) / 350, 0, 1)
  // close to the track the ground sits a bit lower, so it never pokes through the asphalt
  const drop = d < 55 ? 1.7 : THREE.MathUtils.lerp(1.7, 0.4, THREE.MathUtils.clamp((d - 55) / 60, 0, 1))
  return base + hills(x, z) * far - drop
}

/** Height of the flat distant ground around the terrain (fades into the fog). */
// Must be below the lowest point of the circuit, otherwise it would cover the track
export const horizonHeight = (model: CircuitModel) => model.bounds.minY - 12

/** Smooth "forest density" field: > 0 = forest, < 0 = open fields. Shared by trees + ground colour. */
export function forestDensity(x: number, z: number) {
  return (
    Math.sin(x * 0.0052 + 0.7) * 0.9 +
    Math.cos(z * 0.0064 + x * 0.0021) * 0.8 +
    Math.sin((x + z) * 0.0115) * 0.35 +
    Math.cos((x - z) * 0.021) * 0.15 -
    0.1
  )
}

export function terrainGeometry(model: CircuitModel, segments: number, margin: number) {
  const b = model.bounds
  const width = b.maxX - b.minX + margin * 2
  const depth = b.maxZ - b.minZ + margin * 2
  const geo = new THREE.PlaneGeometry(width, depth, segments, Math.round((segments * depth) / width))
  geo.rotateX(-Math.PI / 2)
  geo.translate((b.minX + b.maxX) / 2, 0, (b.minZ + b.maxZ) / 2)
  const pos = geo.attributes.position as THREE.BufferAttribute
  const uv = geo.attributes.uv as THREE.BufferAttribute
  const colors = new Float32Array(pos.count * 3)
  // ground colours: mown grass near the track, fields further out, dark forest floor under trees
  const near = new THREE.Color('#5b8a3e')
  const field = new THREE.Color('#6f8f45')
  const field2 = new THREE.Color('#8a9a52')
  const forest = new THREE.Color('#25381b')
  const c = new THREE.Color()
  const halfW = width / 2
  const halfD = depth / 2
  const cx = (b.minX + b.maxX) / 2
  const cz = (b.minZ + b.maxZ) / 2
  const base = horizonHeight(model)
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const z = pos.getZ(i)
    // towards the edges, blend into the flat distant ground so there is no visible cliff
    const edge = Math.min(halfW - Math.abs(x - cx), halfD - Math.abs(z - cz))
    const toEdge = THREE.MathUtils.smoothstep(edge, 0, 450)
    pos.setY(i, THREE.MathUtils.lerp(base, terrainHeight(model, x, z), toEdge))
    uv.setXY(i, x / 40, z / 40)
    const d = model.nearest(x, z).distance
    const forestAmount = THREE.MathUtils.smoothstep(forestDensity(x, z), -0.05, 0.35) * THREE.MathUtils.smoothstep(d, 45, 110)
    const fieldMix = (Math.sin(x * 0.013) * Math.cos(z * 0.011) + 1) / 2
    c.copy(field).lerp(field2, fieldMix * 0.6)
    c.lerp(near, 1 - THREE.MathUtils.smoothstep(d, 30, 120))
    c.lerp(forest, forestAmount)
    colors.set([c.r, c.g, c.b], i * 3)
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  return geo
}

export interface TreeInstance {
  x: number
  y: number
  z: number
  scale: number
  shade: number
}

/** Scatter trees in forest patches, away from the track and pit lane. */
export function placeTrees(model: CircuitModel, count: number, margin: number, seed = 5): TreeInstance[] {
  let s = seed
  const rand = () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
  const b = model.bounds
  const trees: TreeInstance[] = []
  let attempts = 0
  while (trees.length < count && attempts < count * 12) {
    attempts++
    const x = b.minX - margin + rand() * (b.maxX - b.minX + margin * 2)
    const z = b.minZ - margin + rand() * (b.maxZ - b.minZ + margin * 2)
    // forests: dense where the density field is high, a few scattered trees elsewhere
    const density = forestDensity(x, z)
    if (density < 0.05 && rand() > 0.04) continue
    // (small search radius = fast: we only need to know if the track is close)
    const d = model.nearest(x, z, 2).distance
    if (d < 45 + rand() * 30) continue
    if (model.nearestPit(x, z).distance < 90) continue
    trees.push({ x, y: terrainHeight(model, x, z) - 0.5, z, scale: 1.1 + rand() * 0.9, shade: rand() })
  }
  return trees
}
