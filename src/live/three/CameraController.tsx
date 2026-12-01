/**
 * Broadcast/game-style camera system on top of OrbitControls.
 *
 * Modes:
 *  - aerial   : default elevated angled view of the whole circuit
 *  - overview : (almost) top-down view of the whole circuit
 *  - follow   : follows the selected driver (you can still orbit/zoom around the car)
 *  - leader   : follows whoever is P1 (switches when the leader changes)
 *  - battle   : frames two cars and keeps both in view
 *  - corner   : elevated view over a named section (La Source, Eau Rouge…)
 *
 * Controls: drag = rotate, scroll = zoom, right-drag / arrow keys = pan.
 */
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import * as THREE from 'three'
import type { CircuitModel } from '../circuits/CircuitModel'
import type { RaceEngine } from '../engine/types'
import { useView, viewStore, type ViewState } from '../settings'
import { carRegistry } from './carRegistry'

interface Props {
  model: CircuitModel
  engine: RaceEngine | null
}

interface Transition {
  fromPos: THREE.Vector3
  fromTarget: THREE.Vector3
  toPos: THREE.Vector3
  toTarget: THREE.Vector3
  progress: number
  duration: number
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

/** Camera position + target for the static modes. */
export function staticCameraPose(model: CircuitModel, mode: 'aerial' | 'overview') {
  const b = model.bounds
  const radius = Math.max(b.maxX - b.minX, b.maxZ - b.minZ) / 2
  const target = model.center.clone()
  if (mode === 'overview') return { target, position: target.clone().add(new THREE.Vector3(0, radius * 2.3, radius * 0.12)) }
  const dir = new THREE.Vector3(-0.3, 0.68, 0.68).normalize()
  return { target, position: target.clone().addScaledVector(dir, radius * 2.15) }
}

function cornerPose(model: CircuitModel, presetId: string) {
  const preset = model.data.cameraPresets.find((p) => p.id === presetId)
  if (!preset) return null
  let target: THREE.Vector3 | null = null
  if (preset.between) {
    const a = model.data.corners.find((c) => c.number === preset.between![0])
    const b = model.data.corners.find((c) => c.number === preset.between![1])
    if (a && b) target = model.sample((a.distance + b.distance) / 2).position
  } else if (preset.corners?.length) {
    const pts = preset.corners.map((n) => model.cornerPosition(n)).filter((p): p is THREE.Vector3 => p !== null)
    if (pts.length) target = pts.reduce((s, p) => s.add(p), new THREE.Vector3()).divideScalar(pts.length)
  }
  if (!target) return null
  const outward = new THREE.Vector3(target.x - model.center.x, 0, target.z - model.center.z).normalize()
  const position = target.clone().addScaledVector(outward, 190).add(new THREE.Vector3(0, 130, 0))
  return { target, position }
}

export default function CameraController({ model, engine }: Props) {
  const controls = useRef<OrbitControlsImpl>(null)
  const { camera, gl } = useThree()
  const transition = useRef<Transition | null>(null)
  const approachUntil = useRef(0)
  const lastFollowPos = useRef(new THREE.Vector3())
  const followId = useRef<number | null>(null)
  const tmp = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3() }), [])
  const cameraMode = useView((s) => s.cameraMode)
  const tracking = cameraMode === 'follow' || cameraMode === 'leader' || cameraMode === 'battle'

  // Initial camera
  useEffect(() => {
    const pose = staticCameraPose(model, 'aerial')
    camera.position.copy(pose.position)
    controls.current?.target.copy(pose.target)
    controls.current?.update()
  }, [camera, model])

  // Keyboard panning with arrow keys
  useEffect(() => {
    const c = controls.current
    if (!c) return
    c.listenToKeyEvents(window as unknown as HTMLElement)
    c.keyPanSpeed = 25
    return () => c.stopListenToKeyEvents()
  }, [])

  const startTransition = (toPos: THREE.Vector3, toTarget: THREE.Vector3, duration = 1.6) => {
    const c = controls.current
    if (!c) return
    transition.current = {
      fromPos: camera.position.clone(),
      fromTarget: c.target.clone(),
      toPos,
      toTarget,
      progress: 0,
      duration,
    }
  }

  // React to camera mode changes
  useEffect(() => {
    let prev: ViewState = viewStore.get()
    const apply = (s: ViewState, force: boolean) => {
      const changed =
        force ||
        s.cameraMode !== prev.cameraMode ||
        s.cornerPreset !== prev.cornerPreset ||
        s.cameraNonce !== prev.cameraNonce ||
        (s.cameraMode === 'follow' && s.selected !== prev.selected) ||
        (s.cameraMode === 'battle' && s.battle?.join() !== prev.battle?.join())
      prev = s
      if (!changed) return
      followId.current = null
      if (s.cameraMode === 'aerial' || s.cameraMode === 'overview') {
        const pose = staticCameraPose(model, s.cameraMode)
        startTransition(pose.position, pose.target)
      } else if (s.cameraMode === 'corner' && s.cornerPreset) {
        const pose = cornerPose(model, s.cornerPreset)
        if (pose) startTransition(pose.position, pose.target)
      } else {
        // follow / leader / battle: fly in over ~1.5 s, then track the car(s)
        transition.current = null
        approachUntil.current = performance.now() + 1500
      }
    }
    apply(viewStore.get(), false)
    return viewStore.subscribe(() => apply(viewStore.get(), false))
  }, [model]) // eslint-disable-line react-hooks/exhaustive-deps

  useFrame((_, dt) => {
    const c = controls.current
    if (!c) return
    const view = viewStore.get()

    // 1. Smooth transitions between fixed views
    const tr = transition.current
    if (tr) {
      tr.progress = Math.min(1, tr.progress + dt / tr.duration)
      const k = easeInOut(tr.progress)
      camera.position.lerpVectors(tr.fromPos, tr.toPos, k)
      c.target.lerpVectors(tr.fromTarget, tr.toTarget, k)
      if (tr.progress >= 1) transition.current = null
      c.update()
      return
    }

    // 2. Tracking modes
    let focus: THREE.Vector3 | null = null
    let heading = 0
    let desiredDistance: number | null = null
    let id: number | null = null
    if (view.cameraMode === 'follow' && view.selected !== null) id = view.selected
    if (view.cameraMode === 'leader' && engine) id = engine.getSnapshot().rows[0]?.driver ?? null
    if (id !== null) {
      const car = carRegistry.get(id)
      if (car?.visible) {
        focus = tmp.a.copy(car.position)
        heading = car.heading
      }
    }
    if (view.cameraMode === 'battle' && view.battle) {
      const a = carRegistry.get(view.battle[0])
      const b = carRegistry.get(view.battle[1])
      if (a?.visible && b?.visible) {
        focus = tmp.a.copy(a.position).add(b.position).multiplyScalar(0.5)
        heading = a.heading
        desiredDistance = THREE.MathUtils.clamp(a.position.distanceTo(b.position) * 1.9 + 28, 35, 900)
        id = -1
      }
    }

    if (focus) {
      const now = performance.now()
      const switched = followId.current !== id
      if (switched) {
        followId.current = id
        approachUntil.current = now + 1500
      }
      if (now < approachUntil.current) {
        // fly towards a chase position behind the car
        const back = tmp.b.set(-Math.cos(heading), 0, Math.sin(heading))
        const dist = desiredDistance ?? 38
        const chase = tmp.c.copy(focus).addScaledVector(back, dist * 0.9).add(new THREE.Vector3(0, dist * 0.45, 0))
        const k = 1 - Math.exp(-dt * 3.5)
        c.target.lerp(focus, k)
        camera.position.lerp(chase, k)
        lastFollowPos.current.copy(focus)
      } else {
        // move camera + target together with the car: the user can still orbit and zoom
        const delta = tmp.b.copy(focus).sub(lastFollowPos.current)
        if (delta.length() > 200) delta.set(0, 0, 0) // jump (e.g. seek): don't fling the camera
        const smooth = c.target.clone().add(delta).lerp(focus, 1 - Math.exp(-dt * 6))
        const move = smooth.clone().sub(c.target)
        c.target.copy(smooth)
        camera.position.add(move)
        lastFollowPos.current.copy(focus)
        if (desiredDistance !== null) {
          const offset = camera.position.clone().sub(c.target)
          const len = offset.length()
          offset.setLength(len + (desiredDistance - len) * Math.min(1, dt * 2))
          camera.position.copy(c.target).add(offset)
        }
      }
    }
    c.update()
  })

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={8}
      zoomSpeed={2}
      maxDistance={7000}
      maxPolarAngle={Math.PI * 0.47}
      screenSpacePanning={false}
      // zoom towards the mouse in free views; around the car when following
      zoomToCursor={!tracking}
      domElement={gl.domElement}
    />
  )
}
