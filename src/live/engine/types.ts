/**
 * Shared types for the race engines (historical replay, demo, and later live).
 *
 * Every engine provides two kinds of output:
 *  - getPose(): car positions, read by the 3D scene EVERY FRAME (no React involved)
 *  - getSnapshot(): timing tower, flags, messages… read by React a few times per second
 */

/** LIVE = real-time data, REPLAY = real historical data, DEMO = simulated movement */
export type DataMode = 'live' | 'replay' | 'demo'

export interface DriverInfo {
  number: number
  acronym: string
  fullName: string
  firstName: string
  lastName: string
  team: string
  /** "#RRGGBB" */
  teamColor: string
  headshotUrl: string | null
  /** Second car of the team: F1 uses a yellow T-cam (camera on top) for it */
  secondCar: boolean
}

export interface CarPose {
  x: number
  y: number
  z: number
  /** Direction of travel in radians (atan2(-dz, dx)) */
  heading: number
  /** Metres per second */
  speed: number
  visible: boolean
}

export type Compound = 'SOFT' | 'MEDIUM' | 'HARD' | 'INTERMEDIATE' | 'WET'

export interface TimingRow {
  driver: number
  position: number
  gapToLeader: string | null
  interval: string | null
  /** Interval in seconds (null for lapped cars / unknown) – used to detect battles */
  intervalSeconds: number | null
  /** Places gained (+) or lost (−) compared to the start */
  positionChange: number | null
  compound: Compound | null
  tyreAge: number | null
  lap: number | null
  lastLap: number | null
  bestLap: number | null
  inPit: boolean
  pitStops: number
  retired: boolean
}

export type FlagState = 'GREEN' | 'YELLOW' | 'RED' | 'SC' | 'VSC' | 'CHEQUERED' | 'UNKNOWN'

export interface TrackStatus {
  flag: FlagState
  label: string
  /** Marshal sectors under yellow flag */
  yellowSectors: number[]
  drs: 'ENABLED' | 'DISABLED' | null
}

export interface RaceControlMessage {
  time: number
  category: string
  message: string
  flag: string | null
}

export interface WeatherInfo {
  time: number
  airTemp: number | null
  trackTemp: number | null
  humidity: number | null
  rainfall: boolean
  windSpeed: number | null
  windDirection: number | null
}

export interface Telemetry {
  time: number
  speed: number
  gear: number
  throttle: number
  brake: number
  rpm: number
  drs: boolean
}

export interface RaceSnapshot {
  mode: DataMode
  status: 'loading' | 'ready' | 'error'
  progress: string | null
  error: string | null
  /** e.g. "Belgian Grand Prix" */
  title: string
  circuitName: string
  sessionName: string
  year: number | null
  /** Current time on the timeline: epoch ms (replay) or simulated ms (demo) */
  time: number
  startTime: number
  endTime: number
  playing: boolean
  speed: number
  /** Waiting for position data to download */
  buffering: boolean
  lap: number | null
  totalLaps: number | null
  rows: TimingRow[]
  track: TrackStatus
  /** Newest first */
  messages: RaceControlMessage[]
  weather: WeatherInfo | null
  /** Start time of each lap (of the leader), for the timeline and lap selector */
  lapStarts: { lap: number; time: number }[]
  /** When the data was downloaded */
  loadedAt: number | null
  /** Human readable data source */
  sourceLabel: string
}

export interface RaceEngine {
  readonly mode: DataMode
  readonly drivers: Map<number, DriverInfo>
  /** Advance the clock; dt = real seconds since the last frame */
  update(dt: number): void
  /** Writes the pose of a car into `target`; returns false if unknown */
  getPose(driver: number, target: CarPose): boolean
  getSnapshot(): RaceSnapshot
  subscribe(listener: () => void): () => void
  play(): void
  pause(): void
  restart(): void
  seek(time: number): void
  seekLap(lap: number): void
  setSpeed(speed: number): void
  /** Telemetry of one driver at the current time (null if not available) */
  getTelemetry(driver: number): Telemetry | null
  /** Ask the engine to (pre)load telemetry for this driver */
  watchTelemetry(driver: number | null): void
  dispose(): void
}

export const EMPTY_TRACK: TrackStatus = { flag: 'UNKNOWN', label: '—', yellowSectors: [], drs: null }
