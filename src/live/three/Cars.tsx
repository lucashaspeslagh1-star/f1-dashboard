/**
 * All race cars. Positions come from the active engine (replay / demo) and are
 * applied directly to three.js objects in useFrame – React does not re-render
 * every frame, which keeps the page fast.
 */
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { CircuitModel } from '../circuits/CircuitModel'
import type { CarPose, Compound, DriverInfo, RaceEngine } from '../engine/types'
import { lerpAngle } from '../engine/BaseEngine'
import { useView, viewStore } from '../settings'
import { getCarState } from './carRegistry'
import {
  FRONT_AXLE_X,
  REAR_AXLE_X,
  WHEEL_RADIUS,
  WHEELBASE,
  carbonMaterial,
  compoundMaterial,
  contrastColor,
  getCarGeometries,
  helmetMaterial,
  liveryMaterial,
  metalMaterial,
  numberMaterial,
  rimMaterial,
  rubberMaterial,
  tcamMaterial,
  visorMaterial,
} from './carModel'
import { blobShadowTexture, labelTexture } from './textures'

interface CarHandle {
  group: THREE.Group
  body: THREE.Group
  wheels: THREE.Group[]
  frontSteer: THREE.Group[]
  wheelMeshes: THREE.Mesh[]
  selection: THREE.Mesh
  label: THREE.Sprite
}

// Label size on screen (fraction of the view height); width = 4 × height (texture is 256×64)
const LABEL_H = 0.024

interface CarProps {
  driver: DriverInfo
  shadows: boolean
  showLabel: boolean
}

const RaceCar3D = forwardRef<CarHandle, CarProps>(function RaceCar3D({ driver, shadows, showLabel }, ref) {
  const geo = getCarGeometries()
  const group = useRef<THREE.Group>(null!)
  const body = useRef<THREE.Group>(null!)
  const selection = useRef<THREE.Mesh>(null!)
  const wheelGroups = useRef<THREE.Group[]>([])
  const steerGroups = useRef<THREE.Group[]>([])
  const wheelMeshes = useRef<THREE.Mesh[]>([])

  const mats = useMemo(() => {
    const numberColor = contrastColor(driver.teamColor)
    return {
      livery: liveryMaterial(driver.teamColor),
      number: numberMaterial(driver.number, numberColor),
      helmet: helmetMaterial(driver.secondCar ? '#f5f5f5' : driver.teamColor),
      tcam: tcamMaterial(driver.secondCar),
      wheel: [rubberMaterial(), rimMaterial(), compoundMaterial(null)],
    }
  }, [driver])

  const shadowMat = useMemo(
    () => new THREE.MeshBasicMaterial({ map: blobShadowTexture(), transparent: true, depthWrite: false, opacity: 0.85 }),
    [],
  )
  const selectMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: driver.teamColor, transparent: true, opacity: 0.9, depthWrite: false }),
    [driver.teamColor],
  )
  const labelMat = useMemo(
    () =>
      new THREE.SpriteMaterial({
        map: labelTexture(driver.acronym, driver.teamColor),
        sizeAttenuation: false,
        depthTest: false,
        transparent: true,
      }),
    [driver.acronym, driver.teamColor],
  )
  useEffect(() => () => {
    shadowMat.dispose()
    selectMat.dispose()
    labelMat.dispose()
  }, [shadowMat, selectMat, labelMat])
  const label = useRef<THREE.Sprite>(null!)

  useImperativeHandle(ref, () => ({
    group: group.current,
    body: body.current,
    wheels: wheelGroups.current,
    frontSteer: steerGroups.current,
    wheelMeshes: wheelMeshes.current,
    selection: selection.current,
    label: label.current,
  }))

  const wheels: { x: number; z: number; front: boolean }[] = [
    { x: FRONT_AXLE_X, z: 0.82, front: true },
    { x: FRONT_AXLE_X, z: -0.82, front: true },
    { x: REAR_AXLE_X, z: 0.8, front: false },
    { x: REAR_AXLE_X, z: -0.8, front: false },
  ]

  return (
    <group
      ref={group}
      visible={false}
      onClick={(e) => {
        e.stopPropagation()
        viewStore.set({ selected: driver.number })
      }}
      onPointerOver={() => (document.body.style.cursor = 'pointer')}
      onPointerOut={() => (document.body.style.cursor = '')}
    >
      {/* soft contact shadow, always on (also when real shadows are off) */}
      <mesh geometry={geo.shadow} material={shadowMat} position={[0, 0.03, 0]} renderOrder={1} />
      <mesh ref={selection} geometry={geo.selection} material={selectMat} position={[0, 0.05, 0]} visible={false} />
      <group ref={body}>
        <mesh geometry={geo.livery} material={mats.livery} castShadow={shadows} />
        <mesh geometry={geo.carbon} material={carbonMaterial()} castShadow={shadows} />
        <mesh geometry={geo.metal} material={metalMaterial()} castShadow={shadows} />
        <mesh geometry={geo.helmet} material={mats.helmet} />
        <mesh geometry={geo.visor} material={visorMaterial()} />
        <mesh geometry={geo.tcam} material={mats.tcam} />
        {/* race numbers: both sides of the engine cover + on top */}
        <mesh geometry={geo.numberSide} material={mats.number} position={[-1.05, 0.62, 0.31]} />
        <mesh geometry={geo.numberSide} material={mats.number} position={[-1.05, 0.62, -0.31]} rotation={[0, Math.PI, 0]} />
        <mesh geometry={geo.numberTop} material={mats.number} position={[1.5, 0.47, 0]} />
        {wheels.map((w, i) => (
          <group
            key={i}
            position={[w.x, WHEEL_RADIUS, w.z]}
            ref={(el) => {
              if (el && w.front) steerGroups.current[i] = el
            }}
          >
            <group
              ref={(el) => {
                if (el) wheelGroups.current[i] = el
              }}
            >
              <mesh
                ref={(el) => {
                  if (el) wheelMeshes.current[i] = el
                }}
                geometry={w.front ? geo.frontWheel : geo.rearWheel}
                material={mats.wheel}
                castShadow={shadows}
              />
            </group>
          </group>
        ))}
      </group>
      {/* Label drawn in WebGL (constant size on screen, always on top) */}
      <sprite ref={label} material={labelMat} position={[0, 3.4, 0]} visible={showLabel} renderOrder={10} />
    </group>
  )
})

interface CarsProps {
  engine: RaceEngine
  model: CircuitModel
  shadows: boolean
}

interface Smooth {
  heading: number
  pitch: number
  steer: number
  spin: number
  initialised: boolean
}

export default function Cars({ engine, model, shadows }: CarsProps) {
  const drivers = useMemo(() => [...engine.drivers.values()], [engine])
  const handles = useRef(new Map<number, CarHandle>())
  const smooth = useRef(new Map<number, Smooth>())
  const showLabels = useView((s) => s.showLabels)
  const pose = useMemo<CarPose>(() => ({ x: 0, y: 0, z: 0, heading: 0, speed: 0, visible: false }), [])
  const compounds = useRef(new Map<number, Compound | null>())

  // Tyre compound changes (from the timing data) → swap the sidewall stripe colour
  useEffect(() => {
    const apply = () => {
      for (const row of engine.getSnapshot().rows) {
        if (compounds.current.get(row.driver) === row.compound) continue
        compounds.current.set(row.driver, row.compound)
        const h = handles.current.get(row.driver)
        h?.wheelMeshes.forEach((m) => {
          ;(m.material as THREE.Material[])[2] = compoundMaterial(row.compound)
        })
      }
    }
    apply()
    return engine.subscribe(apply)
  }, [engine])

  useFrame((_, dt) => {
    const view = viewStore.get()
    const raceDt = engine.getSnapshot().playing ? dt * engine.getSnapshot().speed : 0
    const hw = model.halfWidth
    for (const d of drivers) {
      const h = handles.current.get(d.number)
      if (!h) continue
      const known = engine.getPose(d.number, pose)
      const state = getCarState(d.number)
      if (!known || !pose.visible) {
        h.group.visible = false
        state.visible = false
        continue
      }

      // Keep the car on the asphalt (GPS can be a few metres off), except in the pit lane
      const near = model.nearest(pose.x, pose.z)
      let x = pose.x
      let z = pose.z
      const pit = model.nearestPit(x, z)
      if (near.index >= 0 && pit.distance > 6) {
        const c = model.points[near.index]
        const left = model.lefts[near.index]
        const lateral = (x - c.x) * left.x + (z - c.z) * left.z
        const limit = hw - 1.0
        if (Math.abs(lateral) > limit) {
          const fix = lateral - Math.sign(lateral) * limit
          x -= left.x * fix
          z -= left.z * fix
        }
      }
      const y = model.surfaceHeight(x, z)

      let s = smooth.current.get(d.number)
      if (!s) {
        s = { heading: pose.heading, pitch: 0, steer: 0, spin: 0, initialised: false }
        smooth.current.set(d.number, s)
      }
      const prevHeading = s.heading
      s.heading = s.initialised ? lerpAngle(s.heading, pose.heading, 1 - Math.exp(-dt * 10)) : pose.heading
      s.initialised = true

      // Pitch from the track slope (Eau Rouge!)
      if (near.index >= 0) {
        const n = model.points.length
        const ahead = model.points[(near.index + 2) % n]
        const behind = model.points[(near.index - 2 + n) % n]
        s.pitch = Math.atan2(ahead.y - behind.y, model.spacing * 4)
      }

      // Steering angle from how fast the heading changes
      if (raceDt > 0 && pose.speed > 3) {
        let dh = s.heading - prevHeading
        while (dh > Math.PI) dh -= Math.PI * 2
        while (dh < -Math.PI) dh += Math.PI * 2
        const yawRate = dh / raceDt
        const target = THREE.MathUtils.clamp(Math.atan((WHEELBASE * yawRate) / pose.speed), -0.45, 0.45)
        s.steer += (target - s.steer) * Math.min(1, dt * 8)
      }
      s.spin -= (pose.speed * raceDt) / WHEEL_RADIUS

      h.group.visible = true
      h.group.position.set(x, y, z)
      h.group.rotation.set(0, s.heading, 0)
      h.body.rotation.set(0, 0, s.pitch)
      const scale = view.carScale
      h.group.scale.setScalar(scale)
      // keep the label the same size on screen whatever the car scale
      h.label.scale.set((LABEL_H * 4) / scale, LABEL_H / scale, 1)
      h.wheels.forEach((w) => (w.rotation.z = s.spin))
      h.frontSteer.forEach((g) => g && (g.rotation.y = s.steer))
      h.selection.visible = view.selected === d.number

      state.position.set(x, y, z)
      state.heading = s.heading
      state.speed = pose.speed
      state.visible = true
    }
  })

  return (
    <group>
      {drivers.map((d) => (
        <RaceCar3D
          key={d.number}
          driver={d}
          shadows={shadows}
          showLabel={showLabels}
          ref={(h) => {
            if (h) handles.current.set(d.number, h)
            else handles.current.delete(d.number)
          }}
        />
      ))}
    </group>
  )
}
