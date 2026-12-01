import { useSyncExternalStore } from 'react'

/** Frames-per-second value, updated once per second by the 3D scene. */
let fps = 0
const listeners = new Set<() => void>()

export const perfStore = {
  set(value: number) {
    fps = value
    listeners.forEach((l) => l())
  },
  subscribe(l: () => void) {
    listeners.add(l)
    return () => {
      listeners.delete(l)
    }
  },
}

export const useFps = () => useSyncExternalStore(perfStore.subscribe, () => fps)
