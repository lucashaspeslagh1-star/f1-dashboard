/**
 * Everything around the track: terrain with hills, sloped verges, forests,
 * grandstands, pit building and paddock. Detail depends on the graphics quality.
 *
 * Grandstand and building positions are generated from the track shape
 * (outside of the tightest corners, along the pit lane) – they are
 * approximations, not surveyed positions.
 */
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { CircuitModel } from '../circuits/CircuitModel'
import type { QualitySettings } from '../settings'
import { horizonHeight, placeTrees, ribbonGeometry, terrainGeometry, type TrackLayout } from './trackGeometry'
import { concreteTexture, crowdTexture, garageTexture, grassTexture, terrainTexture } from './textures'

interface Props {
  model: CircuitModel
  layout: TrackLayout
  quality: QualitySettings
}

export default function TrackEnvironment({ model, layout, quality }: Props) {
  return (
    <group>
      <Terrain model={model} layout={layout} segments={quality.terrainSegments} />
      <Forest model={model} count={quality.trees} shadows={quality.shadows && quality.treeShadows} />
      <Grandstands model={model} layout={layout} shadows={quality.shadows} detailed={quality.detailedScenery} />
      <PitBuildings model={model} shadows={quality.shadows} detailed={quality.detailedScenery} />
    </group>
  )
}

function Terrain({ model, layout, segments }: { model: CircuitModel; layout: TrackLayout; segments: number }) {
  const { terrain, vergeL, vergeR } = useMemo(
    () => ({
      terrain: terrainGeometry(model, segments, 900),
      // grass slopes from barrier height down to the (lower) terrain
      vergeL: ribbonGeometry(model, {
        inner: (i) => layout.barrierLeft[i] + 2,
        outer: (i) => layout.barrierLeft[i] + 40,
        yInner: 0,
        yOuter: -1.65,
        uLength: 30,
        vLength: 30,
      }),
      vergeR: ribbonGeometry(model, {
        inner: (i) => -layout.barrierRight[i] - 2,
        outer: (i) => -layout.barrierRight[i] - 40,
        yInner: 0,
        yOuter: -1.65,
        uLength: 30,
        vLength: 30,
      }),
    }),
    [model, layout, segments],
  )
  const materials = useMemo(
    () => ({
      terrain: new THREE.MeshStandardMaterial({ map: terrainTexture(), roughness: 1, vertexColors: true }),
      verge: new THREE.MeshStandardMaterial({ map: grassTexture(), roughness: 1 }),
    }),
    [],
  )
  useEffect(
    () => () => {
      terrain.dispose()
      vergeL.dispose()
      vergeR.dispose()
    },
    [terrain, vergeL, vergeR],
  )
  useEffect(() => () => Object.values(materials).forEach((m) => m.dispose()), [materials])

  return (
    <>
      {/* distant flat ground up to the horizon (hidden in the fog) */}
      <mesh position={[model.center.x, horizonHeight(model) - 0.3, model.center.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[40000, 40000]} />
        <meshStandardMaterial color="#4c6b34" roughness={1} />
      </mesh>
      <mesh geometry={terrain} material={materials.terrain} receiveShadow />
      <mesh geometry={vergeL} material={materials.verge} receiveShadow />
      <mesh geometry={vergeR} material={materials.verge} receiveShadow />
    </>
  )
}

/** Thousands of conifers drawn with 2 instanced meshes (trunks + crowns). */
function Forest({ model, count, shadows }: { model: CircuitModel; count: number; shadows: boolean }) {
  const trunks = useRef<THREE.InstancedMesh>(null)
  const crowns = useRef<THREE.InstancedMesh>(null)
  // (margin smaller than the terrain's, so trees stay off the flattened edge)
  const trees = useMemo(() => placeTrees(model, count, 420), [model, count])

  const geos = useMemo(() => {
    const trunk = new THREE.CylinderGeometry(0.25, 0.4, 4, 5)
    trunk.translate(0, 2, 0)
    // two stacked cones = a more natural spruce silhouette
    const lower = new THREE.ConeGeometry(3.4, 9, 7)
    lower.translate(0, 7.5, 0)
    const upper = new THREE.ConeGeometry(2.4, 7, 7)
    upper.translate(0, 12, 0)
    const crown = mergeSimple([lower, upper])
    return { trunk, crown }
  }, [])
  const mats = useMemo(
    () => ({
      trunk: new THREE.MeshStandardMaterial({ color: '#4a3424', roughness: 1 }),
      crown: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95 }),
    }),
    [],
  )
  useEffect(
    () => () => {
      geos.trunk.dispose()
      geos.crown.dispose()
      mats.trunk.dispose()
      mats.crown.dispose()
    },
    [geos, mats],
  )

  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const color = new THREE.Color()
    trees.forEach((t, i) => {
      const s = new THREE.Vector3(t.scale, t.scale * (0.9 + t.shade * 0.35), t.scale)
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), t.shade * 6.28)
      m.compose(new THREE.Vector3(t.x, t.y, t.z), q, s)
      trunks.current?.setMatrixAt(i, m)
      crowns.current?.setMatrixAt(i, m)
      color.setHSL(0.28 + t.shade * 0.07, 0.5, 0.09 + t.shade * 0.07)
      crowns.current?.setColorAt(i, color)
    })
    if (trunks.current) trunks.current.instanceMatrix.needsUpdate = true
    if (crowns.current) {
      crowns.current.instanceMatrix.needsUpdate = true
      if (crowns.current.instanceColor) crowns.current.instanceColor.needsUpdate = true
      // colours were added after the material was compiled: make three.js rebuild the shader
      ;(crowns.current.material as THREE.Material).needsUpdate = true
      crowns.current.computeBoundingSphere()
    }
    trunks.current?.computeBoundingSphere()
  }, [trees])

  return (
    <>
      <instancedMesh key={`t${trees.length}`} ref={trunks} args={[geos.trunk, mats.trunk, trees.length]} castShadow={shadows} receiveShadow />
      <instancedMesh key={`c${trees.length}`} ref={crowns} args={[geos.crown, mats.crown, trees.length]} castShadow={shadows} receiveShadow />
    </>
  )
}

/** Merge geometries that share one material (position/normal/uv only). */
function mergeSimple(geos: THREE.BufferGeometry[]) {
  const parts = geos.map((g) => (g.index ? g.toNonIndexed() : g))
  const merged = new THREE.BufferGeometry()
  for (const attr of ['position', 'normal', 'uv']) {
    const arrays = parts.map((g) => g.getAttribute(attr).array as Float32Array)
    const total = arrays.reduce((s, a) => s + a.length, 0)
    const out = new Float32Array(total)
    let offset = 0
    arrays.forEach((a) => {
      out.set(a, offset)
      offset += a.length
    })
    merged.setAttribute(attr, new THREE.BufferAttribute(out, attr === 'uv' ? 2 : 3))
  }
  geos.forEach((g) => g.dispose())
  return merged
}

interface Placement {
  position: THREE.Vector3
  /** Rotation so local -Z faces the track */
  yaw: number
  length: number
}

/** Grandstands on the outside of the tightest corners + along the main straight. */
function grandstandPlacements(model: CircuitModel, layout: TrackLayout): Placement[] {
  const picks: { distance: number; side: number }[] = []
  // tightest named/numbered corners, at least 400 m apart
  const corners = [...model.data.corners]
    .map((c) => ({ ...c, k: model.sample(c.distance).curvature }))
    .sort((a, b) => Math.abs(b.k) - Math.abs(a.k))
  for (const c of corners) {
    if (picks.length >= 5) break
    if (picks.some((p) => Math.abs(p.distance - c.distance) < 400)) continue
    picks.push({ distance: c.distance + 15, side: c.k < 0 ? 1 : -1 })
  }
  // main straight, opposite the pit lane
  const i0 = model.indexAt(model.length - 160)
  picks.push({ distance: model.length - 160, side: layout.pitSide[i0] > 0 ? -1 : 1 })

  return picks.map(({ distance, side }) => {
    const s = model.sample(distance)
    const i = model.indexAt(distance)
    const barrier = side > 0 ? layout.barrierLeft[i] : layout.barrierRight[i]
    const away = s.left.clone().multiplyScalar(side)
    const position = s.position.clone().addScaledVector(away, barrier + 16)
    return { position, yaw: Math.atan2(away.x, away.z), length: 90 }
  })
}

function Grandstands({ model, layout, shadows, detailed }: { model: CircuitModel; layout: TrackLayout; shadows: boolean; detailed: boolean }) {
  const placements = useMemo(() => grandstandPlacements(model, layout), [model, layout])
  return (
    <>
      {placements.map((p, i) => (
        <Grandstand key={i} placement={p} shadows={shadows} detailed={detailed} />
      ))}
    </>
  )
}

function Grandstand({ placement, shadows, detailed }: { placement: Placement; shadows: boolean; detailed: boolean }) {
  const tiers = detailed ? 10 : 5
  const depth = 16
  const L = placement.length
  const crowd = useMemo(() => {
    const t = crowdTexture().clone()
    t.repeat.set(L / 12, 1)
    t.needsUpdate = true
    return t
  }, [L])
  useEffect(() => () => crowd.dispose(), [crowd])

  return (
    <group position={[placement.position.x, placement.position.y - 1.6, placement.position.z]} rotation={[0, placement.yaw, 0]}>
      {/* concrete base */}
      <mesh position={[0, 0.5, 0]} castShadow={shadows} receiveShadow>
        <boxGeometry args={[L, 3, depth]} />
        <meshStandardMaterial map={concreteTexture()} roughness={0.9} />
      </mesh>
      {/* stepped seating with crowd */}
      {Array.from({ length: tiers }, (_, k) => {
        const h = 2 + (k + 1) * (12 / tiers)
        const z = -depth / 2 + (k + 0.5) * (depth / tiers)
        return (
          <mesh key={k} position={[0, h / 2, z]} castShadow={shadows} receiveShadow>
            <boxGeometry args={[L, h, depth / tiers]} />
            <meshStandardMaterial map={crowd} roughness={0.95} />
          </mesh>
        )
      })}
      {/* roof on pillars */}
      <mesh position={[0, 18, 1]} castShadow={shadows}>
        <boxGeometry args={[L + 4, 0.6, depth + 4]} />
        <meshStandardMaterial color="#e8e8ea" roughness={0.6} metalness={0.2} />
      </mesh>
      {[-1, 0, 1].map((k) => (
        <mesh key={k} position={[(k * L) / 2.2, 9, depth / 2]} castShadow={shadows}>
          <boxGeometry args={[0.6, 18, 0.6]} />
          <meshStandardMaterial color="#9aa0a6" metalness={0.5} roughness={0.4} />
        </mesh>
      ))}
    </group>
  )
}

/** Pit garages along the pit lane, with paddock motorhomes behind them. */
function PitBuildings({ model, shadows, detailed }: { model: CircuitModel; shadows: boolean; detailed: boolean }) {
  const placement = useMemo(() => {
    const pts = model.pitLane
    if (pts.length < 10) return null
    const a = pts[Math.floor(pts.length * 0.3)]
    const b = pts[Math.floor(pts.length * 0.72)]
    const mid = a.clone().add(b).multiplyScalar(0.5)
    const near = model.points[model.nearest(mid.x, mid.z).index]
    const away = new THREE.Vector3(mid.x - near.x, 0, mid.z - near.z).normalize()
    const length = Math.min(320, a.distanceTo(b))
    const depth = 18
    const center = mid.clone().addScaledVector(away, 5 + 6 + depth / 2)
    return { center, yaw: Math.atan2(away.x, away.z), length, depth, away }
  }, [model])

  const facade = useMemo(() => {
    if (!placement) return null
    const t = garageTexture().clone()
    t.repeat.set(placement.length / 60, 1)
    t.needsUpdate = true
    return t
  }, [placement])
  useEffect(() => () => facade?.dispose(), [facade])

  if (!placement || !facade) return null
  const { center, yaw, length, depth } = placement
  const motorhomeColors = ['#3671C6', '#E8002D', '#27F4D2', '#FF8000', '#229971', '#FF87BC', '#64C4FF', '#6692FF', '#B6BABD', '#BB0A30']

  return (
    <group position={[center.x, center.y, center.z]} rotation={[0, yaw, 0]}>
      {/* garage block: front (local -Z) faces the pit lane */}
      <mesh position={[0, 5, 0]} castShadow={shadows} receiveShadow>
        <boxGeometry args={[length, 10, depth]} />
        {[0, 1, 2, 3, 4, 5].map((face) => (
          <meshStandardMaterial
            key={face}
            attach={`material-${face}`}
            map={face === 5 ? facade : undefined}
            color={face === 5 ? '#ffffff' : '#cfd2d6'}
            roughness={0.7}
          />
        ))}
      </mesh>
      {/* glazed upper level + roof */}
      <mesh position={[0, 12, 1]} castShadow={shadows}>
        <boxGeometry args={[length, 4, depth - 2]} />
        <meshStandardMaterial color="#2c3e50" metalness={0.6} roughness={0.15} />
      </mesh>
      <mesh position={[0, 14.3, 0]} castShadow={shadows}>
        <boxGeometry args={[length + 6, 0.6, depth + 4]} />
        <meshStandardMaterial color="#f0f0f2" roughness={0.6} />
      </mesh>
      {/* paddock motorhomes */}
      {detailed &&
        motorhomeColors.map((c, i) => {
          const row = i % 2
          const x = -length / 2 + 25 + Math.floor(i / 2) * ((length - 50) / 5)
          return (
            <mesh key={i} position={[x, 4, depth / 2 + 22 + row * 20]} castShadow={shadows} receiveShadow>
              <boxGeometry args={[24, 8, 10]} />
              <meshStandardMaterial color={c} roughness={0.5} metalness={0.2} />
            </mesh>
          )
        })}
      {/* paddock ground */}
      <mesh position={[0, -0.02, depth / 2 + 30]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[length + 40, 60]} />
        <meshStandardMaterial color="#8f8c86" roughness={0.95} />
      </mesh>
    </group>
  )
}
