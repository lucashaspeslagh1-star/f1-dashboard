/**
 * A generic, modern Formula-style car, built in code (no licensed 3D model).
 * Proportions are based on current F1 dimensions: ~5.6 m long, 2.0 m wide.
 *
 * All parts that share a material are merged into ONE geometry, so a car is
 * only a handful of draw calls. Geometries are created once and shared by all cars;
 * only the materials (team livery, number) differ per car.
 *
 * Car axes: +X = forward, +Y = up, ±Z = sides.
 */
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { Compound } from '../engine/types'
import { textTexture } from './textures'

export const WHEEL_RADIUS = 0.36
export const FRONT_AXLE_X = 1.78
export const REAR_AXLE_X = -1.62
export const WHEELBASE = FRONT_AXLE_X - REAR_AXLE_X

// ---------- small geometry helpers ----------

function box(w: number, h: number, d: number, x: number, y: number, z: number, rotZ = 0) {
  const g = new THREE.BoxGeometry(w, h, d)
  if (rotZ) g.rotateZ(rotZ)
  g.translate(x, y, z)
  return g
}

function rounded(w: number, h: number, d: number, r: number, x: number, y: number, z: number) {
  const g = new RoundedBoxGeometry(w, h, d, 3, r)
  g.translate(x, y, z)
  return g
}

/** Tapered body along the X axis, from x0 (radius r0) to x1 (radius r1), squashed with sy/sz. */
function taper(x0: number, r0: number, x1: number, r1: number, y: number, sy: number, sz: number, tilt = 0) {
  const g = new THREE.CylinderGeometry(r1, r0, Math.abs(x1 - x0), 16, 1)
  g.rotateZ(-Math.PI / 2) // cylinder axis Y → X (top = +X)
  g.scale(1, sy, sz)
  if (tilt) g.rotateZ(tilt)
  g.translate((x0 + x1) / 2, y, 0)
  return g
}

/** Thin rod between two points (suspension arms, halo legs). */
function rod(a: [number, number, number], b: [number, number, number], r = 0.018) {
  const va = new THREE.Vector3(...a)
  const vb = new THREE.Vector3(...b)
  const len = va.distanceTo(vb)
  const g = new THREE.CylinderGeometry(r, r, len, 6)
  const dir = vb.clone().sub(va).normalize()
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir))
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
  return g
}

/** Merge, normalising all parts to indexed geometry with position/normal/uv. */
function merge(parts: THREE.BufferGeometry[]) {
  const clean = parts.map((g) => {
    for (const key of Object.keys(g.attributes)) {
      if (!['position', 'normal', 'uv'].includes(key)) g.deleteAttribute(key)
    }
    return g.index ? g : indexed(g)
  })
  const merged = mergeGeometries(clean, false)
  parts.forEach((g) => g.dispose())
  return merged!
}

function indexed(g: THREE.BufferGeometry) {
  const count = g.attributes.position.count
  g.setIndex(Array.from({ length: count }, (_, i) => i))
  return g
}

// ---------- the car ----------

export interface CarGeometries {
  livery: THREE.BufferGeometry
  carbon: THREE.BufferGeometry
  metal: THREE.BufferGeometry
  helmet: THREE.BufferGeometry
  visor: THREE.BufferGeometry
  tcam: THREE.BufferGeometry
  /** Wheel with 3 material groups: 0 = rubber, 1 = rim, 2 = compound stripe */
  frontWheel: THREE.BufferGeometry
  rearWheel: THREE.BufferGeometry
  numberSide: THREE.BufferGeometry
  numberTop: THREE.BufferGeometry
  shadow: THREE.BufferGeometry
  selection: THREE.BufferGeometry
}

let shared: CarGeometries | null = null

export function getCarGeometries(): CarGeometries {
  if (shared) return shared

  const livery = merge([
    // monocoque
    rounded(1.9, 0.5, 0.78, 0.14, 0.15, 0.4, 0),
    // nose cone (slightly drooping)
    taper(0.95, 0.22, 2.55, 0.07, 0.36, 0.72, 1.0, -0.05),
    // sidepods
    rounded(1.75, 0.46, 0.5, 0.16, -0.35, 0.36, 0.62),
    rounded(1.75, 0.46, 0.5, 0.16, -0.35, 0.36, -0.62),
    // sidepod downwash ramps
    taper(-0.6, 0.26, -1.75, 0.1, 0.3, 1.0, 1.0).translate(0, 0, 0.55),
    taper(-0.6, 0.26, -1.75, 0.1, 0.3, 1.0, 1.0).translate(0, 0, -0.55),
    // engine cover
    taper(-0.35, 0.33, -2.1, 0.1, 0.6, 1.15, 0.6),
    // airbox above the driver
    rounded(0.42, 0.36, 0.3, 0.1, -0.38, 0.95, 0),
    // shark fin
    box(1.1, 0.3, 0.025, -1.5, 0.86, 0),
    // rear wing endplates
    box(0.78, 0.66, 0.03, -2.5, 0.78, 0.5),
    box(0.78, 0.66, 0.03, -2.5, 0.78, -0.5),
    // front wing endplates
    box(0.5, 0.24, 0.03, 2.52, 0.18, 0.95),
    box(0.5, 0.24, 0.03, 2.52, 0.18, -0.95),
    // front wing upper flap (team colour)
    box(0.18, 0.025, 1.78, 2.42, 0.25, 0, -0.35),
  ])

  const carbon = merge([
    // floor + plank
    box(3.95, 0.04, 1.45, -0.3, 0.07, 0),
    box(3.2, 0.06, 0.3, -0.3, 0.04, 0),
    // front wing main planes
    box(0.42, 0.03, 1.9, 2.62, 0.11, 0),
    box(0.26, 0.025, 1.84, 2.5, 0.18, 0, -0.2),
    // rear wing: main plane, flap, beam wing, pylon
    box(0.34, 0.04, 0.98, -2.56, 0.92, 0),
    box(0.22, 0.03, 0.98, -2.42, 1.03, 0, 0.5),
    box(0.2, 0.03, 0.8, -2.38, 0.42, 0),
    box(0.2, 0.42, 0.04, -2.33, 0.66, 0),
    // diffuser
    box(0.65, 0.22, 1.05, -2.18, 0.17, 0, 0.25),
    // cockpit opening + sidepod inlets
    box(0.75, 0.04, 0.44, 0.12, 0.655, 0),
    box(0.05, 0.3, 0.36, 0.52, 0.38, 0.62),
    box(0.05, 0.3, 0.36, 0.52, 0.38, -0.62),
    // airbox intake
    box(0.03, 0.2, 0.18, -0.17, 1.0, 0),
    // mirrors
    box(0.1, 0.06, 0.2, 0.62, 0.72, 0.52),
    box(0.1, 0.06, 0.2, 0.62, 0.72, -0.52),
    rod([0.62, 0.58, 0.4], [0.62, 0.7, 0.5], 0.012),
    rod([0.62, 0.58, -0.4], [0.62, 0.7, -0.5], 0.012),
    // suspension: front upper/lower wishbones + push rods
    rod([1.45, 0.42, 0.3], [FRONT_AXLE_X, 0.46, 0.72]),
    rod([1.95, 0.42, 0.25], [FRONT_AXLE_X, 0.46, 0.72]),
    rod([1.4, 0.24, 0.3], [FRONT_AXLE_X, 0.22, 0.72]),
    rod([2.0, 0.24, 0.25], [FRONT_AXLE_X, 0.22, 0.72]),
    rod([1.45, 0.42, -0.3], [FRONT_AXLE_X, 0.46, -0.72]),
    rod([1.95, 0.42, -0.25], [FRONT_AXLE_X, 0.46, -0.72]),
    rod([1.4, 0.24, -0.3], [FRONT_AXLE_X, 0.22, -0.72]),
    rod([2.0, 0.24, -0.25], [FRONT_AXLE_X, 0.22, -0.72]),
    // rear suspension
    rod([-1.2, 0.45, 0.35], [REAR_AXLE_X, 0.46, 0.68]),
    rod([-1.9, 0.45, 0.3], [REAR_AXLE_X, 0.46, 0.68]),
    rod([-1.2, 0.22, 0.35], [REAR_AXLE_X, 0.22, 0.68]),
    rod([-1.2, 0.45, -0.35], [REAR_AXLE_X, 0.46, -0.68]),
    rod([-1.9, 0.45, -0.3], [REAR_AXLE_X, 0.46, -0.68]),
    rod([-1.2, 0.22, -0.35], [REAR_AXLE_X, 0.22, -0.68]),
  ])

  // Halo: arc around the cockpit + centre pillar + rear legs (titanium)
  const haloArc = new THREE.TorusGeometry(0.36, 0.035, 8, 24, Math.PI)
  haloArc.rotateX(Math.PI / 2)
  haloArc.rotateY(Math.PI / 2)
  haloArc.translate(0.12, 0.84, 0)
  const metal = merge([
    haloArc,
    rod([0.48, 0.84, 0], [0.78, 0.62, 0], 0.03),
    rod([0.12, 0.84, 0.36], [-0.12, 0.66, 0.34], 0.03),
    rod([0.12, 0.84, -0.36], [-0.12, 0.66, -0.34], 0.03),
  ])

  const helmet = new THREE.SphereGeometry(0.135, 16, 12)
  helmet.scale(1.1, 1, 1)
  helmet.translate(0.02, 0.78, 0)
  const visor = box(0.04, 0.06, 0.2, 0.16, 0.8, 0)
  const tcam = box(0.2, 0.06, 0.09, -0.38, 1.15, 0)

  const makeWheel = (width: number) => {
    const tyre = new THREE.CylinderGeometry(WHEEL_RADIUS, WHEEL_RADIUS, width, 32, 1)
    const rim = new THREE.CylinderGeometry(0.235, 0.235, width + 0.012, 24, 1)
    const stripeA = new THREE.TorusGeometry(0.3, 0.016, 6, 32)
    stripeA.translate(0, 0, width / 2 + 0.002)
    stripeA.rotateX(Math.PI / 2)
    const stripeB = new THREE.TorusGeometry(0.3, 0.016, 6, 32)
    stripeB.translate(0, 0, -width / 2 - 0.002)
    stripeB.rotateX(Math.PI / 2)
    const parts = [tyre, rim, merge([stripeA, stripeB])].map((g) => {
      g.rotateX(Math.PI / 2) // axle along Z
      for (const key of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(key)) g.deleteAttribute(key)
      return g
    })
    const wheel = mergeGeometries(parts, true)!
    parts.forEach((g) => g.dispose())
    return wheel
  }

  const numberSide = new THREE.PlaneGeometry(0.46, 0.26)
  const numberTop = new THREE.PlaneGeometry(0.42, 0.24)
  numberTop.rotateX(-Math.PI / 2)
  numberTop.rotateY(-Math.PI / 2)

  const shadow = new THREE.PlaneGeometry(6.4, 2.8)
  shadow.rotateX(-Math.PI / 2)
  const selection = new THREE.RingGeometry(3.4, 3.8, 48)
  selection.rotateX(-Math.PI / 2)

  shared = {
    livery,
    carbon,
    metal,
    helmet,
    visor,
    tcam,
    frontWheel: makeWheel(0.37),
    rearWheel: makeWheel(0.41),
    numberSide,
    numberTop,
    shadow,
    selection,
  }
  return shared
}

// ---------- materials ----------

const materialCache = new Map<string, THREE.Material>()

function cached<T extends THREE.Material>(key: string, create: () => T): T {
  let m = materialCache.get(key) as T | undefined
  if (!m) {
    m = create()
    materialCache.set(key, m)
  }
  return m
}

/** Glossy team paint (clear coat like a real car). */
export const liveryMaterial = (color: string) =>
  cached(`livery:${color}`, () => new THREE.MeshPhysicalMaterial({ color, metalness: 0.35, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12 }))

export const carbonMaterial = () => cached('carbon', () => new THREE.MeshStandardMaterial({ color: '#141518', metalness: 0.3, roughness: 0.45 }))
export const metalMaterial = () => cached('metal', () => new THREE.MeshStandardMaterial({ color: '#2b2d31', metalness: 0.85, roughness: 0.28 }))
export const helmetMaterial = (color: string) => cached(`helmet:${color}`, () => new THREE.MeshPhysicalMaterial({ color, roughness: 0.25, clearcoat: 1 }))
export const visorMaterial = () => cached('visor', () => new THREE.MeshStandardMaterial({ color: '#0a0a0c', metalness: 0.9, roughness: 0.05 }))
export const tcamMaterial = (yellow: boolean) =>
  cached(`tcam:${yellow}`, () => new THREE.MeshStandardMaterial({ color: yellow ? '#e6ff00' : '#111111', roughness: 0.4, emissive: yellow ? '#556000' : '#000' }))
export const rubberMaterial = () => cached('rubber', () => new THREE.MeshStandardMaterial({ color: '#1a1a1b', roughness: 0.85 }))
export const rimMaterial = () => cached('rim', () => new THREE.MeshStandardMaterial({ color: '#3a3c41', metalness: 0.8, roughness: 0.3 }))

/** Official Pirelli sidewall colours. */
const COMPOUND_COLORS: Record<Compound, string> = {
  SOFT: '#ff2d2d',
  MEDIUM: '#ffd12e',
  HARD: '#f0f0f0',
  INTERMEDIATE: '#3ac43a',
  WET: '#2f6fe0',
}
export const compoundMaterial = (compound: Compound | null) =>
  cached(`compound:${compound}`, () => new THREE.MeshStandardMaterial({ color: compound ? COMPOUND_COLORS[compound] : '#55575c', roughness: 0.6 }))

export const numberMaterial = (number: number, color: string) =>
  cached(
    `number:${number}:${color}`,
    () =>
      new THREE.MeshStandardMaterial({
        map: textTexture(String(number), { color, size: [128, 72] }),
        transparent: true,
        roughness: 0.4,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        depthWrite: false,
      }),
  )

/** White or black number, whichever reads better on the livery colour. */
export function contrastColor(hex: string) {
  const c = new THREE.Color(hex)
  const luminance = 0.299 * c.r + 0.587 * c.g + 0.114 * c.b
  return luminance > 0.6 ? '#111111' : '#ffffff'
}
