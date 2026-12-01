/**
 * Shared logic for all engines: the playback clock and notifying React.
 * React is notified at most 4× per second (the 3D scene reads poses every frame instead).
 */
import type { CarPose, DataMode, DriverInfo, RaceEngine, RaceSnapshot, Telemetry } from './types'

const UI_INTERVAL_MS = 250

export abstract class BaseEngine implements RaceEngine {
  abstract readonly mode: DataMode
  readonly drivers = new Map<number, DriverInfo>()
  protected time = 0
  protected startTime = 0
  protected endTime = 0
  protected playing = false
  protected speed = 1
  protected buffering = false
  private listeners = new Set<() => void>()
  private snapshot: RaceSnapshot | null = null
  private lastPublish = 0
  protected disposed = false

  protected abstract buildSnapshot(): RaceSnapshot
  abstract getPose(driver: number, target: CarPose): boolean

  /** Can the clock move right now? (e.g. replay waits while data downloads) */
  protected canAdvance(): boolean {
    return true
  }

  update(dt: number) {
    if (this.playing && this.canAdvance()) {
      // cap dt so a frozen tab doesn't make the race jump ahead
      this.time = Math.min(this.endTime, this.time + Math.min(dt, 0.1) * 1000 * this.speed)
      if (this.time >= this.endTime) this.playing = false
      this.onTimeChanged()
    }
    const now = performance.now()
    if (now - this.lastPublish > UI_INTERVAL_MS) this.publish()
  }

  /** Hook for engines that need to react when time moves (e.g. prefetch data). */
  protected onTimeChanged() {}

  /** Rebuild the snapshot and notify React. */
  protected publish() {
    this.lastPublish = performance.now()
    this.snapshot = this.buildSnapshot()
    this.listeners.forEach((l) => l())
  }

  getSnapshot(): RaceSnapshot {
    if (!this.snapshot) this.snapshot = this.buildSnapshot()
    return this.snapshot
  }

  subscribe(listener: () => void) {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  play() {
    if (this.time >= this.endTime) this.time = this.startTime
    this.playing = true
    this.publish()
  }

  pause() {
    this.playing = false
    this.publish()
  }

  restart() {
    this.seek(this.startTime)
    this.playing = true
    this.publish()
  }

  seek(time: number) {
    this.time = Math.max(this.startTime, Math.min(this.endTime, time))
    this.onTimeChanged()
    this.publish()
  }

  seekLap(_lap: number) {}

  setSpeed(speed: number) {
    this.speed = speed
    this.publish()
  }

  getTelemetry(_driver: number): Telemetry | null {
    return null
  }

  watchTelemetry(_driver: number | null) {}

  dispose() {
    this.disposed = true
    this.playing = false
    this.listeners.clear()
  }
}

/** Format seconds as "+1.234" (gap) */
export const formatGap = (s: number) => `+${s.toFixed(3)}`

/** Lap time "1:45.123" */
export function formatLapTime(s: number | null) {
  if (s === null || !Number.isFinite(s)) return '—'
  const m = Math.floor(s / 60)
  const rest = s - m * 60
  return `${m}:${rest.toFixed(3).padStart(6, '0')}`
}

/** Shortest-path angle interpolation. */
export function lerpAngle(a: number, b: number, t: number) {
  let d = b - a
  while (d > Math.PI) d -= Math.PI * 2
  while (d < -Math.PI) d += Math.PI * 2
  return a + d * t
}
