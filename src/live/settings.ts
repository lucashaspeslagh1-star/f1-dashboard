/**
 * Graphics quality presets + the shared "view state" of the 3D page
 * (camera mode, selected driver, overlays…).
 *
 * The view state lives in a tiny store outside React, so both the 3D scene
 * (every frame) and the UI panels can read it without re-rendering everything.
 */
import { useSyncExternalStore } from 'react'

export type QualityLevel = 'high' | 'medium' | 'low'

export interface QualitySettings {
  level: QualityLevel
  label: string
  dpr: [number, number]
  antialias: boolean
  shadows: boolean
  shadowMapSize: number
  /** Half-size (m) of the area around the camera target that gets sharp shadows */
  shadowExtent: number
  treeShadows: boolean
  trees: number
  terrainSegments: number
  detailedScenery: boolean
  reflections: boolean
}

export const QUALITY: Record<QualityLevel, QualitySettings> = {
  high: {
    level: 'high',
    label: 'High',
    dpr: [1, 2],
    antialias: true,
    shadows: true,
    shadowMapSize: 4096,
    shadowExtent: 260,
    treeShadows: true,
    trees: 14000,
    terrainSegments: 260,
    detailedScenery: true,
    reflections: true,
  },
  medium: {
    level: 'medium',
    label: 'Medium',
    dpr: [1, 1.5],
    antialias: true,
    shadows: true,
    shadowMapSize: 2048,
    shadowExtent: 180,
    treeShadows: false,
    trees: 7000,
    terrainSegments: 170,
    detailedScenery: true,
    reflections: true,
  },
  low: {
    level: 'low',
    label: 'Low',
    dpr: [1, 1],
    antialias: false,
    shadows: false,
    shadowMapSize: 512,
    shadowExtent: 120,
    treeShadows: false,
    trees: 1800,
    terrainSegments: 90,
    detailedScenery: false,
    reflections: false,
  },
}

export type CameraMode = 'aerial' | 'overview' | 'follow' | 'leader' | 'battle' | 'corner'
export type TimeOfDay = 'afternoon' | 'golden' | 'overcast'

export interface ViewState {
  cameraMode: CameraMode
  selected: number | null
  /** Two drivers framed by the battle camera */
  battle: [number, number] | null
  cornerPreset: string | null
  quality: QualityLevel
  showLabels: boolean
  showTrackInfo: boolean
  showOverlays: boolean
  /** 1 = real size; bigger makes cars easier to see from far away */
  carScale: number
  timeOfDay: TimeOfDay
  /** Increases on "reset camera" so the camera re-runs its transition */
  cameraNonce: number
}

const QUALITY_KEY = 'f1d-live-quality'
const storedQuality = (() => {
  try {
    const q = localStorage.getItem(QUALITY_KEY)
    return q === 'high' || q === 'medium' || q === 'low' ? q : null
  } catch {
    return null
  }
})()

let state: ViewState = {
  cameraMode: 'aerial',
  selected: null,
  battle: null,
  cornerPreset: null,
  quality: storedQuality ?? 'medium',
  showLabels: true,
  showTrackInfo: false,
  showOverlays: true,
  carScale: 1,
  timeOfDay: 'afternoon',
  cameraNonce: 0,
}
const listeners = new Set<() => void>()

export const viewStore = {
  get: () => state,
  set(patch: Partial<ViewState> | ((s: ViewState) => Partial<ViewState>)) {
    const p = typeof patch === 'function' ? patch(state) : patch
    state = { ...state, ...p }
    if (p.quality) {
      try {
        localStorage.setItem(QUALITY_KEY, p.quality)
      } catch {
        // ignore
      }
    }
    listeners.forEach((l) => l())
  },
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
}

/** React hook: read (part of) the view state, re-rendering only when that part changes. */
export function useView<T>(selector: (s: ViewState) => T): T {
  return useSyncExternalStore(viewStore.subscribe, () => selector(viewStore.get()))
}
