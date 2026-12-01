/**
 * DEMO mode: simulated cars, clearly labelled as such.
 *
 * Cars drive along the real circuit shape with a speed profile computed from
 * the corner radii (faster on straights, slower in hairpins), small pace
 * differences, and simple overtaking. Nothing here is real race data.
 */
import type { CircuitModel } from '../circuits/CircuitModel'
import { BaseEngine, formatGap } from './BaseEngine'
import type { CarPose, DriverInfo, RaceSnapshot, TimingRow } from './types'

const V_MAX = 89 // m/s ≈ 320 km/h
const A_LAT = 38 // m/s² ≈ 3.9 g in corners
const BRAKE = 42 // m/s²
const ACCEL = 10 // m/s² (average)
const STEP = 0.1 // simulation step in seconds
const START_DELAY = 4 // seconds on the grid before "lights out"

interface SimCar {
  driver: number
  dist: number
  speed: number
  pace: number
  lane: number
  laneTarget: number
  laneTimer: number
  lapStartTime: number
  lastLap: number | null
  bestLap: number | null
  gridPosition: number
}

export class DemoEngine extends BaseEngine {
  readonly mode = 'demo' as const
  private readonly model: CircuitModel
  private readonly laps: number
  private readonly profile: Float32Array
  private readonly refLapTime: number
  private cars: SimCar[] = []
  private simTime = 0
  private leaderLapStarts: { lap: number; time: number }[] = []

  constructor(model: CircuitModel, drivers: DriverInfo[], laps = 44) {
    super()
    this.model = model
    this.laps = laps
    drivers.forEach((d) => this.drivers.set(d.number, d))
    this.profile = this.buildSpeedProfile()
    this.refLapTime = this.profile.reduce((t, v) => t + model.spacing / v, 0)
    this.startTime = 0
    this.endTime = (START_DELAY + laps * this.refLapTime * 1.05 + 60) * 1000
    this.reset()
    this.playing = true
  }

  /** Maximum speed at every point: corner limit, then acceleration + braking passes. */
  private buildSpeedProfile() {
    const m = this.model
    const n = m.points.length
    const v = new Float32Array(n)
    for (let i = 0; i < n; i++) v[i] = Math.min(V_MAX, Math.sqrt(A_LAT / Math.max(Math.abs(m.curvature[i]), 1e-5)))
    const ds = m.spacing
    for (let pass = 0; pass < 2; pass++) {
      for (let k = 1; k <= n; k++) {
        const i = k % n
        const prev = (k - 1) % n
        v[i] = Math.min(v[i], Math.sqrt(v[prev] ** 2 + 2 * ACCEL * ds))
      }
      for (let k = n * 2 - 1; k >= 0; k--) {
        const i = k % n
        const next = (k + 1) % n
        v[i] = Math.min(v[i], Math.sqrt(v[next] ** 2 + 2 * BRAKE * ds))
      }
    }
    return v
  }

  private reset() {
    let seed = 42
    const rand = () => {
      seed = (seed * 16807) % 2147483647
      return (seed - 1) / 2147483646
    }
    this.cars = [...this.drivers.values()].map((d, k) => ({
      driver: d.number,
      dist: -(10 + k * 8),
      speed: 0,
      pace: 1 - k * 0.0016 + (rand() - 0.5) * 0.004,
      lane: k % 2 === 0 ? 2.5 : -2.5,
      laneTarget: k % 2 === 0 ? 1.5 : -1.5,
      laneTimer: rand() * 5,
      lapStartTime: START_DELAY,
      lastLap: null,
      bestLap: null,
      gridPosition: k + 1,
    }))
    this.simTime = 0
    this.leaderLapStarts = [{ lap: 1, time: START_DELAY * 1000 }]
  }

  /** Advance the simulation up to the current clock time. */
  protected onTimeChanged() {
    const target = this.time / 1000
    if (target < this.simTime) this.reset() // seeking backwards: simulate again from the start
    while (this.simTime + STEP <= target) this.step(STEP)
  }

  private step(dt: number) {
    this.simTime += dt
    const L = this.model.length
    if (this.simTime < START_DELAY) return
    const order = [...this.cars].sort((a, b) => b.dist - a.dist)
    order.forEach((car, idx) => {
      const ahead = order[idx - 1]
      let target = this.profile[this.model.indexAt(car.dist)] * car.pace
      if (ahead) {
        const gap = ahead.dist - car.dist
        const sameLane = Math.abs(ahead.lane - car.lane) < 2.2
        if (gap < 14 && sameLane) {
          target = Math.min(target, ahead.speed * 0.995)
          // try to overtake on the other side
          car.laneTarget = ahead.lane > 0 ? -2.6 : 2.6
        }
      }
      // accelerate/brake towards the target speed
      const rate = target > car.speed ? ACCEL * 1.4 : BRAKE
      car.speed += Math.sign(target - car.speed) * Math.min(Math.abs(target - car.speed), rate * dt)
      const before = car.dist
      car.dist += car.speed * dt

      // drift back to a racing lane
      car.laneTimer -= dt
      if (car.laneTimer <= 0) {
        car.laneTarget = (Math.random() - 0.5) * 3
        car.laneTimer = 4 + Math.random() * 6
      }
      car.lane += (car.laneTarget - car.lane) * Math.min(1, dt * 0.8)

      // crossed the start/finish line?
      if (Math.floor(car.dist / L) > Math.floor(before / L) && car.dist > 0) {
        const lapTime = this.simTime - car.lapStartTime
        if (car.dist > L) {
          car.lastLap = lapTime
          car.bestLap = car.bestLap === null ? lapTime : Math.min(car.bestLap, lapTime)
        }
        car.lapStartTime = this.simTime
        const lap = Math.floor(car.dist / L) + 1
        if (idx === 0 && !this.leaderLapStarts.some((l) => l.lap === lap)) this.leaderLapStarts.push({ lap, time: this.simTime * 1000 })
      }
    })
  }

  getPose(driver: number, target: CarPose) {
    const car = this.cars.find((c) => c.driver === driver)
    if (!car) return false
    const s = this.model.sample(car.dist)
    target.x = s.position.x + s.left.x * car.lane
    target.y = s.position.y
    target.z = s.position.z + s.left.z * car.lane
    target.heading = Math.atan2(-s.tangent.z, s.tangent.x)
    target.speed = car.speed
    target.visible = true
    return true
  }

  seekLap(lap: number) {
    const start = this.leaderLapStarts.find((l) => l.lap === lap)
    this.seek(start ? start.time : (START_DELAY + (lap - 1) * this.refLapTime) * 1000)
  }

  protected buildSnapshot(): RaceSnapshot {
    const L = this.model.length
    const avgSpeed = L / this.refLapTime
    const order = [...this.cars].sort((a, b) => b.dist - a.dist)
    const leader = order[0]
    const rows: TimingRow[] = order.map((car, i) => {
      const lapsDown = Math.floor((leader.dist - car.dist) / L)
      const gap = (leader.dist - car.dist) / avgSpeed
      const ahead = order[i - 1]
      const interval = ahead ? (ahead.dist - car.dist) / avgSpeed : null
      return {
        driver: car.driver,
        position: i + 1,
        gapToLeader: i === 0 ? null : lapsDown >= 1 ? `+${lapsDown} LAP${lapsDown > 1 ? 'S' : ''}` : formatGap(gap),
        interval: interval === null ? null : formatGap(interval),
        intervalSeconds: interval,
        positionChange: car.gridPosition - (i + 1),
        compound: null,
        tyreAge: null,
        lap: Math.max(1, Math.min(this.laps, Math.floor(car.dist / L) + 1)),
        lastLap: car.lastLap,
        bestLap: car.bestLap,
        inPit: false,
        pitStops: 0,
        retired: false,
      }
    })
    const started = this.simTime >= START_DELAY
    return {
      mode: 'demo',
      status: 'ready',
      progress: null,
      error: null,
      title: 'Demo race',
      circuitName: this.model.data.name,
      sessionName: 'Simulation',
      year: null,
      time: this.time,
      startTime: this.startTime,
      endTime: this.endTime,
      playing: this.playing,
      speed: this.speed,
      buffering: false,
      lap: rows[0]?.lap ?? null,
      totalLaps: this.laps,
      rows,
      track: { flag: started ? 'GREEN' : 'UNKNOWN', label: started ? 'Green flag (simulated)' : 'On the grid', yellowSectors: [], drs: null },
      messages: [
        {
          time: 0,
          category: 'Other',
          message: 'DEMO MODE – cars are simulated. Positions, gaps and lap times are NOT real data.',
          flag: null,
        },
      ],
      weather: null,
      lapStarts: this.leaderLapStarts,
      loadedAt: null,
      sourceLabel: 'Simulated movement on the real circuit layout – not real race data',
    }
  }
}
