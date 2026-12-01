/**
 * The track itself: asphalt, white lines, kerbs, run-off, gravel, barriers,
 * pit lane, start/finish line with grid and start-light gantry, DRS boards,
 * plus optional broadcast overlays (sectors, DRS zones, yellow flags).
 */
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { CircuitModel } from '../circuits/CircuitModel'
import {
  CURB_WIDTH,
  computeLayout,
  pitAwaySide,
  polylineRibbon,
  polylineStrip,
  ribbonGeometry,
  wallGeometry,
  type TrackLayout,
} from './trackGeometry'
import {
  armcoTexture,
  asphaltTexture,
  concreteTexture,
  curbTexture,
  fenceTexture,
  grassTexture,
  gravelTexture,
  runoffTexture,
  textTexture,
} from './textures'

interface Props {
  model: CircuitModel
  layout: TrackLayout
  showTrackInfo: boolean
  /** Marshal sectors currently under yellow flag */
  yellowSectors: number[]
  shadows: boolean
}

/** Disposes geometries/materials created in useMemo when the component unmounts. */
function useDispose(items: { dispose: () => void }[]) {
  useEffect(() => () => items.forEach((i) => i.dispose()), [items])
}

function decalMaterial(params: THREE.MeshStandardMaterialParameters, offset = -2) {
  return new THREE.MeshStandardMaterial({ polygonOffset: true, polygonOffsetFactor: offset, polygonOffsetUnits: offset, ...params })
}

export default function Circuit3D({ model, layout, showTrackInfo, yellowSectors, shadows }: Props) {
  const hw = model.halfWidth
  const L = layout

  const parts = useMemo(() => {
    const geos: THREE.BufferGeometry[] = []
    const add = (g: THREE.BufferGeometry) => {
      geos.push(g)
      return g
    }
    const curbOn = (side: 'L' | 'R') => (i: number) => (side === 'L' ? L.curbLeft[i] : L.curbRight[i])
    const edgeL = (i: number) => hw + (L.curbLeft[i] ? CURB_WIDTH : 0)
    const edgeR = (i: number) => -(hw + (L.curbRight[i] ? CURB_WIDTH : 0))

    return {
      geos,
      asphalt: add(ribbonGeometry(model, { inner: () => -hw, outer: () => hw, yInner: 0.06, uLength: 14, vLength: 14 })),
      lineL: add(ribbonGeometry(model, { inner: () => hw - 0.45, outer: () => hw - 0.15, yInner: 0.065, uLength: 50 })),
      lineR: add(ribbonGeometry(model, { inner: () => -hw + 0.45, outer: () => -hw + 0.15, yInner: 0.065, uLength: 50 })),
      curbL: add(ribbonGeometry(model, { inner: () => hw, outer: () => hw + CURB_WIDTH, yInner: 0.08, yOuter: 0.05, mask: curbOn('L'), uLength: 5 })),
      curbR: add(ribbonGeometry(model, { inner: () => -hw, outer: () => -hw - CURB_WIDTH, yInner: 0.08, yOuter: 0.05, mask: curbOn('R'), uLength: 5 })),
      // grass shoulder from the track edge to just beyond the barrier
      grassL: add(ribbonGeometry(model, { inner: () => hw, outer: (i) => L.barrierLeft[i] + 2, yInner: 0.0, uLength: 30, vLength: 30 })),
      grassR: add(ribbonGeometry(model, { inner: () => -hw, outer: (i) => -L.barrierRight[i] - 2, yInner: 0.0, uLength: 30, vLength: 30 })),
      runoffL: add(
        ribbonGeometry(model, { inner: edgeL, outer: (i) => edgeL(i) + L.runoffLeft[i], yInner: 0.035, mask: (i) => L.runoffLeft[i] > 1, uLength: 20, vLength: 20 }),
      ),
      runoffR: add(
        ribbonGeometry(model, { inner: edgeR, outer: (i) => edgeR(i) - L.runoffRight[i], yInner: 0.035, mask: (i) => L.runoffRight[i] > 1, uLength: 20, vLength: 20 }),
      ),
      gravelL: add(
        ribbonGeometry(model, {
          inner: (i) => edgeL(i) + L.runoffLeft[i],
          outer: (i) => edgeL(i) + L.runoffLeft[i] + L.gravelLeft[i],
          yInner: 0.04,
          mask: (i) => L.gravelLeft[i] > 0.5,
          uLength: 12,
          vLength: 12,
        }),
      ),
      gravelR: add(
        ribbonGeometry(model, {
          inner: (i) => edgeR(i) - L.runoffRight[i],
          outer: (i) => edgeR(i) - L.runoffRight[i] - L.gravelRight[i],
          yInner: 0.04,
          mask: (i) => L.gravelRight[i] > 0.5,
          uLength: 12,
          vLength: 12,
        }),
      ),
      // Armco barriers (not where the pit wall is)
      armcoL: add(wallGeometry(model, (i) => L.barrierLeft[i], 0.75, { base: 0.25, mask: (i) => L.pitSide[i] <= 0 })),
      armcoR: add(wallGeometry(model, (i) => -L.barrierRight[i], 0.75, { base: 0.25, mask: (i) => L.pitSide[i] >= 0 })),
      // Concrete pit wall + catch fence on top
      pitWallL: add(wallGeometry(model, (i) => L.barrierLeft[i], 1.2, { mask: (i) => L.pitSide[i] > 0, uLength: 6 })),
      pitWallR: add(wallGeometry(model, (i) => -L.barrierRight[i], 1.2, { mask: (i) => L.pitSide[i] < 0, uLength: 6 })),
      fenceL: add(wallGeometry(model, (i) => L.barrierLeft[i], 3.2, { base: 1.2, mask: (i) => L.pitSide[i] > 0, uLength: 3 })),
      fenceR: add(wallGeometry(model, (i) => -L.barrierRight[i], 3.2, { base: 1.2, mask: (i) => L.pitSide[i] < 0, uLength: 3 })),
      pitLane: add(polylineRibbon(model.pitLane, 5, 0.05, 14)),
      // concrete apron only on the garage side of the pit lane (never over the track)
      pitApron: add(polylineStrip(model.pitLane, pitAwaySide(model) * 4, pitAwaySide(model) * 34, -0.03, 30)),
    }
  }, [model, L, hw])

  const materials = useMemo(() => {
    const asphalt = asphaltTexture()
    return {
      asphalt: new THREE.MeshStandardMaterial({ map: asphalt, roughness: 0.92, metalness: 0, color: '#9a9aa0' }),
      line: decalMaterial({ color: '#f4f4f4', roughness: 0.6 }, -3),
      curb: decalMaterial({ map: curbTexture(), roughness: 0.55 }, -4),
      grass: new THREE.MeshStandardMaterial({ map: grassTexture(), roughness: 1 }),
      runoff: decalMaterial({ map: runoffTexture(), roughness: 0.9, color: '#b8bcc4' }, -1),
      gravel: decalMaterial({ map: gravelTexture(), roughness: 1 }, -1),
      armco: new THREE.MeshStandardMaterial({ map: armcoTexture(), metalness: 0.65, roughness: 0.35, side: THREE.DoubleSide }),
      concrete: new THREE.MeshStandardMaterial({ map: concreteTexture(), roughness: 0.85, side: THREE.DoubleSide }),
      fence: new THREE.MeshStandardMaterial({ map: fenceTexture(), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, metalness: 0.4, roughness: 0.5 }),
      pitLane: decalMaterial({ map: asphalt, roughness: 0.9, color: '#8d8d94' }, -1),
      apron: new THREE.MeshStandardMaterial({ map: concreteTexture(), roughness: 0.9, color: '#a8a59e' }),
    }
  }, [])

  useDispose(parts.geos)
  useDispose(useMemo(() => Object.values(materials), [materials]))

  const cast = shadows
  return (
    <group>
      <mesh geometry={parts.asphalt} material={materials.asphalt} receiveShadow />
      <mesh geometry={parts.lineL} material={materials.line} receiveShadow />
      <mesh geometry={parts.lineR} material={materials.line} receiveShadow />
      <mesh geometry={parts.curbL} material={materials.curb} receiveShadow />
      <mesh geometry={parts.curbR} material={materials.curb} receiveShadow />
      <mesh geometry={parts.grassL} material={materials.grass} receiveShadow />
      <mesh geometry={parts.grassR} material={materials.grass} receiveShadow />
      <mesh geometry={parts.runoffL} material={materials.runoff} receiveShadow />
      <mesh geometry={parts.runoffR} material={materials.runoff} receiveShadow />
      <mesh geometry={parts.gravelL} material={materials.gravel} receiveShadow />
      <mesh geometry={parts.gravelR} material={materials.gravel} receiveShadow />
      <mesh geometry={parts.armcoL} material={materials.armco} castShadow={cast} receiveShadow />
      <mesh geometry={parts.armcoR} material={materials.armco} castShadow={cast} receiveShadow />
      <mesh geometry={parts.pitWallL} material={materials.concrete} castShadow={cast} receiveShadow />
      <mesh geometry={parts.pitWallR} material={materials.concrete} castShadow={cast} receiveShadow />
      <mesh geometry={parts.fenceL} material={materials.fence} />
      <mesh geometry={parts.fenceR} material={materials.fence} />
      <mesh geometry={parts.pitApron} material={materials.apron} receiveShadow />
      <mesh geometry={parts.pitLane} material={materials.pitLane} receiveShadow />

      <StartFinish model={model} shadows={shadows} />
      <DrsBoards model={model} layout={L} />
      {showTrackInfo && <TrackInfoOverlay model={model} />}
      <YellowFlagOverlay model={model} sectors={yellowSectors} />
    </group>
  )
}

/** Orientation (yaw) so that local +X points along the track at a distance. */
function yawAt(model: CircuitModel, distance: number) {
  const t = model.sample(distance).tangent
  return Math.atan2(-t.z, t.x)
}

/** White start/finish line, grid slots and the start-light gantry. */
function StartFinish({ model, shadows }: { model: CircuitModel; shadows: boolean }) {
  const hw = model.halfWidth
  const start = model.sample(0)
  const yaw = yawAt(model, 0)

  const grid = useMemo(
    () =>
      Array.from({ length: 22 }, (_, k) => {
        const d = model.length - 12 - k * 8
        const s = model.sample(d)
        const side = k % 2 === 0 ? 1 : -1
        const pos = s.position.clone().addScaledVector(s.left, side * 2.6)
        return { pos, yaw: yawAt(model, d) }
      }),
    [model],
  )

  return (
    <group>
      {/* finish line */}
      <mesh position={[start.position.x, start.position.y + 0.07, start.position.z]} rotation={[-Math.PI / 2, 0, yaw]}>
        <planeGeometry args={[1.2, hw * 2]} />
        <meshStandardMaterial color="#ffffff" roughness={0.5} polygonOffset polygonOffsetFactor={-4} polygonOffsetUnits={-4} />
      </mesh>
      {/* grid slots */}
      {grid.map((g, i) => (
        <mesh key={i} position={[g.pos.x, g.pos.y + 0.07, g.pos.z]} rotation={[-Math.PI / 2, 0, g.yaw]}>
          <planeGeometry args={[0.25, 2.6]} />
          <meshStandardMaterial color="#f2f2f2" polygonOffset polygonOffsetFactor={-4} polygonOffsetUnits={-4} />
        </mesh>
      ))}
      {/* start-light gantry */}
      <group position={[start.position.x, start.position.y, start.position.z]} rotation={[0, yaw, 0]}>
        {[-1, 1].map((side) => (
          <mesh key={side} position={[-6, 3.5, side * (hw + 2.5)]} castShadow={shadows}>
            <boxGeometry args={[0.6, 7, 0.6]} />
            <meshStandardMaterial color="#2a2c31" metalness={0.5} roughness={0.4} />
          </mesh>
        ))}
        <mesh position={[-6, 7.2, 0]} castShadow={shadows}>
          <boxGeometry args={[0.9, 1.2, hw * 2 + 6]} />
          <meshStandardMaterial color="#1d1f23" metalness={0.5} roughness={0.4} />
        </mesh>
        {[-2, -1, 0, 1, 2].map((k) => (
          <mesh key={k} position={[-5.5, 7.2, k * 1.4]}>
            <boxGeometry args={[0.2, 0.8, 0.8]} />
            <meshStandardMaterial color="#300" emissive="#ff1a1a" emissiveIntensity={0.25} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

/** "DRS" boards at the start of each DRS zone. */
function DrsBoards({ model, layout }: { model: CircuitModel; layout: TrackLayout }) {
  const boards = useMemo(
    () =>
      model.data.drsZones.map((zone) => {
        const s = model.sample(zone.start)
        const i = model.indexAt(zone.start)
        const off = -(layout.barrierRight[i] - 1)
        return { pos: s.position.clone().addScaledVector(s.left, off), yaw: yawAt(model, zone.start) }
      }),
    [model, layout],
  )
  const tex = textTexture('DRS', { color: '#ffffff', background: '#111', size: [128, 64] })
  return (
    <>
      {boards.map((b, i) => (
        // -90° so the board faces the oncoming cars
        <group key={i} position={[b.pos.x, b.pos.y, b.pos.z]} rotation={[0, b.yaw - Math.PI / 2, 0]}>
          <mesh position={[0, 1.6, 0]}>
            <planeGeometry args={[2.4, 1.2]} />
            <meshStandardMaterial map={tex} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0.5, 0]}>
            <boxGeometry args={[0.1, 1, 0.1]} />
            <meshStandardMaterial color="#555" />
          </mesh>
        </group>
      ))}
    </>
  )
}

/** Coloured overlay strip on the track between two distances. */
function trackStrip(model: CircuitModel, from: number, to: number, inner: number, outer: number, y: number) {
  const n = model.points.length
  const a = model.indexAt(from)
  const len = Math.round((((to - from) % model.length) + model.length) % model.length / model.spacing)
  const inRange = (i: number) => ((i - a + n) % n) <= len
  return ribbonGeometry(model, { inner: () => inner, outer: () => outer, yInner: y, mask: inRange })
}

/** Broadcast-style info drawn on the track: sector boundaries and DRS zones. */
function TrackInfoOverlay({ model }: { model: CircuitModel }) {
  const hw = model.halfWidth
  const geos = useMemo(
    () => ({
      drs: model.data.drsZones.map((z) => trackStrip(model, z.start, z.end, -hw - 0.2, -hw + 1.2, 0.09)),
      sectors: [0, ...model.data.sectors].map((d) => trackStrip(model, d - 3, d + 3, -hw, hw, 0.095)),
    }),
    [model, hw],
  )
  useDispose(useMemo(() => [...geos.drs, ...geos.sectors], [geos]))
  const sectorColors = ['#e10600', '#ffd400', '#ffd400']
  return (
    <group>
      {geos.drs.map((g, i) => (
        <mesh key={`drs${i}`} geometry={g}>
          <meshBasicMaterial color="#22c55e" transparent opacity={0.55} depthWrite={false} polygonOffset polygonOffsetFactor={-6} polygonOffsetUnits={-6} />
        </mesh>
      ))}
      {geos.sectors.map((g, i) => (
        <mesh key={`s${i}`} geometry={g}>
          <meshBasicMaterial color={sectorColors[i]} transparent opacity={0.6} depthWrite={false} polygonOffset polygonOffsetFactor={-6} polygonOffsetUnits={-6} />
        </mesh>
      ))}
    </group>
  )
}

/** Highlights marshal sectors that are under a yellow flag (from race control). */
function YellowFlagOverlay({ model, sectors }: { model: CircuitModel; sectors: number[] }) {
  const hw = model.halfWidth
  const geos = useMemo(() => {
    const ms = model.data.marshalSectors
    return ms.map((m, i) => {
      const next = ms[(i + 1) % ms.length]
      return { number: m.number, geo: trackStrip(model, m.distance, next.distance, -hw - 1, hw + 1, 0.1) }
    })
  }, [model, hw])
  useDispose(useMemo(() => geos.map((g) => g.geo), [geos]))
  return (
    <group>
      {geos
        .filter((g) => sectors.includes(g.number))
        .map((g) => (
          <mesh key={g.number} geometry={g.geo}>
            <meshBasicMaterial color="#facc15" transparent opacity={0.45} depthWrite={false} polygonOffset polygonOffsetFactor={-8} polygonOffsetUnits={-8} />
          </mesh>
        ))}
    </group>
  )
}

export { computeLayout }
