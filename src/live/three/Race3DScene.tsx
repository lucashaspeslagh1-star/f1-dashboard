/**
 * The 3D scene: sky, sun + shadows, reflections, circuit, scenery, cars and camera.
 * The <Canvas> is re-created when the graphics quality changes (antialiasing and
 * shadow settings can only be set when WebGL starts).
 */
import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, Sky } from '@react-three/drei'
import * as THREE from 'three'
import type { CircuitModel } from '../circuits/CircuitModel'
import type { RaceEngine } from '../engine/types'
import { QUALITY, useView, type QualitySettings, type TimeOfDay } from '../settings'
import Circuit3D from './Circuit3D'
import TrackEnvironment from './TrackEnvironment'
import Cars from './Cars'
import CameraController, { staticCameraPose } from './CameraController'
import { computeLayout } from './trackGeometry'
import { perfStore } from './perfStore'
import { labelTexture } from './textures'

interface Props {
  model: CircuitModel
  engine: RaceEngine | null
  yellowSectors: number[]
}

const LIGHTING: Record<
  TimeOfDay,
  { sun: [number, number, number]; color: string; intensity: number; hemi: number; fog: string; turbidity: number; rayleigh: number }
> = {
  afternoon: { sun: [0.45, 0.72, 0.38], color: '#fff2dc', intensity: 2.6, hemi: 0.6, fog: '#b7c9da', turbidity: 6, rayleigh: 1.2 },
  golden: { sun: [0.9, 0.2, 0.32], color: '#ffc27a', intensity: 2.8, hemi: 0.5, fog: '#e6c4a0', turbidity: 8, rayleigh: 2.6 },
  overcast: { sun: [0.25, 0.92, 0.2], color: '#e7edf3', intensity: 1.0, hemi: 1.5, fog: '#c3cbd3', turbidity: 18, rayleigh: 0.6 },
}

export default function Race3DScene({ model, engine, yellowSectors }: Props) {
  const level = useView((s) => s.quality)
  const quality = QUALITY[level]
  const initial = useMemo(() => staticCameraPose(model, 'aerial'), [model])

  return (
    <Canvas
      key={level}
      shadows={quality.shadows ? 'percentage' : false}
      dpr={quality.dpr}
      gl={{ antialias: quality.antialias, powerPreference: 'high-performance' }}
      camera={{ fov: 40, near: 1.5, far: 30000, position: initial.position.toArray() }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = 1.0
      }}
    >
      <SceneContent model={model} engine={engine} quality={quality} yellowSectors={yellowSectors} />
    </Canvas>
  )
}

function SceneContent({ model, engine, quality, yellowSectors }: Props & { quality: QualitySettings }) {
  const timeOfDay = useView((s) => s.timeOfDay)
  const showTrackInfo = useView((s) => s.showTrackInfo)
  const light = LIGHTING[timeOfDay]
  const layout = useMemo(() => computeLayout(model), [model])

  return (
    <>
      <Sky distance={20000} sunPosition={light.sun.map((v) => v * 1000) as [number, number, number]} turbidity={light.turbidity} rayleigh={light.rayleigh} mieCoefficient={0.005} mieDirectionalG={0.8} />
      <fog attach="fog" args={[light.fog, 2200, 11000]} />
      <hemisphereLight args={['#cfe3ff', '#4a5a32', light.hemi]} />
      <Sun quality={quality} direction={light.sun} color={light.color} intensity={light.intensity} />
      {quality.reflections && (
        <Environment resolution={128} frames={1}>
          {/* a simple sky dome + soft light panels → realistic reflections on the cars' paint */}
          <mesh scale={100}>
            <sphereGeometry args={[1, 32, 16]} />
            <meshBasicMaterial color={light.fog} side={THREE.BackSide} />
          </mesh>
          <Lightformer form="rect" intensity={2.5} position={[0, 20, 0]} rotation-x={Math.PI / 2} scale={[40, 40, 1]} />
          <Lightformer form="rect" intensity={1.2} position={[30, 8, 0]} rotation-y={-Math.PI / 2} scale={[30, 6, 1]} />
          <Lightformer form="rect" intensity={1.2} position={[-30, 8, 0]} rotation-y={Math.PI / 2} scale={[30, 6, 1]} />
        </Environment>
      )}

      <Circuit3D model={model} layout={layout} showTrackInfo={showTrackInfo} yellowSectors={yellowSectors} shadows={quality.shadows} />
      <TrackEnvironment model={model} layout={layout} quality={quality} />
      {engine && <EngineClock engine={engine} />}
      {engine && <Cars engine={engine} model={model} shadows={quality.shadows} />}
      {showTrackInfo && <CornerLabels model={model} />}
      <CameraController model={model} engine={engine} />
      <FpsMeter />
    </>
  )
}

/** Sun light whose shadow area follows the camera target (sharp shadows where you look). */
function Sun({ quality, direction, color, intensity }: { quality: QualitySettings; direction: [number, number, number]; color: string; intensity: number }) {
  const ref = useRef<THREE.DirectionalLight>(null)
  const controls = useThree((s) => s.controls) as unknown as { target: THREE.Vector3 } | null
  const dir = useMemo(() => new THREE.Vector3(...direction).normalize(), [direction])

  useEffect(() => {
    const l = ref.current
    if (!l) return
    const e = quality.shadowExtent
    l.shadow.camera.left = -e
    l.shadow.camera.right = e
    l.shadow.camera.top = e
    l.shadow.camera.bottom = -e
    l.shadow.camera.near = 1
    l.shadow.camera.far = 2000
    l.shadow.bias = -0.0003
    l.shadow.normalBias = 0.4
    l.shadow.camera.updateProjectionMatrix()
  }, [quality.shadowExtent])

  useFrame(() => {
    const l = ref.current
    if (!l || !controls) return
    l.position.copy(controls.target).addScaledVector(dir, 800)
    l.target.position.copy(controls.target)
    l.target.updateMatrixWorld()
  })

  return (
    <directionalLight
      ref={ref}
      color={color}
      intensity={intensity}
      castShadow={quality.shadows}
      shadow-mapSize-width={quality.shadowMapSize}
      shadow-mapSize-height={quality.shadowMapSize}
    />
  )
}

/** Advances the race engine's clock once per frame (before the cars read their positions). */
function EngineClock({ engine }: { engine: RaceEngine }) {
  useFrame((_, dt) => engine.update(dt), -2)
  return null
}

/** Corner numbers + names as WebGL sprites (constant size on screen). */
function CornerLabels({ model }: { model: CircuitModel }) {
  const labels = useMemo(
    () =>
      model.data.corners.map((c) => ({
        key: c.number,
        position: model.sample(c.distance).position.clone().add(new THREE.Vector3(0, 10, 0)),
        material: new THREE.SpriteMaterial({
          map: labelTexture(c.name ? `T${c.number} ${c.name}` : `T${c.number}`, null),
          sizeAttenuation: false,
          depthTest: false,
          transparent: true,
        }),
      })),
    [model],
  )
  useEffect(() => () => labels.forEach((l) => l.material.dispose()), [labels])
  return (
    <>
      {labels.map((l) => (
        <sprite key={l.key} position={l.position} material={l.material} scale={[0.088, 0.022, 1]} renderOrder={9} />
      ))}
    </>
  )
}

/** Measures frames per second and publishes it once per second. */
function FpsMeter() {
  const frames = useRef(0)
  const last = useRef(performance.now())
  useFrame(() => {
    frames.current++
    const now = performance.now()
    if (now - last.current >= 1000) {
      perfStore.set(Math.round((frames.current * 1000) / (now - last.current)))
      frames.current = 0
      last.current = now
    }
  })
  return null
}
