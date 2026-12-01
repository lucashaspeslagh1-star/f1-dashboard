/**
 * HISTORICAL REPLAY of a real session, using OpenF1 data.
 *
 * - Timing data (positions, gaps, laps, tyres, pit stops, race control, weather)
 *   is downloaded once when the replay loads.
 * - Car positions (~3.7 samples per second per car) are streamed in 30-second
 *   60-second chunks around the current replay time, and interpolated smoothly
 *   (Catmull-Rom) so cars glide instead of jumping between GPS samples.
 */
import * as THREE from 'three'
import type { CircuitModel } from '../circuits/CircuitModel'
import { BaseEngine, formatGap } from './BaseEngine'
import {
  openf1,
  toMs,
  type OF1CarData,
  type OF1Driver,
  type OF1Interval,
  type OF1Lap,
  type OF1Location,
  type OF1Meeting,
  type OF1Pit,
  type OF1Position,
  type OF1RaceControl,
  type OF1Session,
  type OF1Stint,
  type OF1Weather,
} from './openf1'
import type {
  CarPose,
  Compound,
  FlagState,
  RaceControlMessage,
  RaceSnapshot,
  Telemetry,
  TimingRow,
  TrackStatus,
  WeatherInfo,
} from './types'

// 60 s of positions per request: at 10× speed that is one request every 6 s
const CHUNK_MS = 60_000
const OVERLAP_MS = 1_500

interface LapRec {
  lap: number
  start: number
  duration: number | null
}

interface TimedValue<T> {
  t: number
  v: T
}

/** Index of the last item with t <= time (or -1). Items must be sorted by t. */
function lastAtOrBefore<T extends { t: number }>(items: T[], time: number) {
  let lo = 0
  let hi = items.length - 1
  let ans = -1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    if (items[mid].t <= time) {
      ans = mid
      lo = mid + 1
    } else hi = mid - 1
  }
  return ans
}

function groupBy<T extends { driver_number: number }>(rows: T[]) {
  const map = new Map<number, T[]>()
  for (const r of rows) {
    const list = map.get(r.driver_number)
    if (list) list.push(r)
    else map.set(r.driver_number, [r])
  }
  return map
}

const COMPOUNDS: Compound[] = ['SOFT', 'MEDIUM', 'HARD', 'INTERMEDIATE', 'WET']

export class ReplayEngine extends BaseEngine {
  readonly mode = 'replay' as const
  readonly session: OF1Session
  private readonly model: CircuitModel
  private status: 'loading' | 'ready' | 'error' = 'loading'
  private progress: string | null = 'Preparing…'
  private error: string | null = null
  private meetingName = ''
  private loadedAt: number | null = null

  private laps = new Map<number, LapRec[]>()
  private positions = new Map<number, TimedValue<number>[]>()
  private intervals = new Map<number, TimedValue<{ gap: number | string | null; int: number | string | null }>[]>()
  private stints = new Map<number, OF1Stint[]>()
  private pits = new Map<number, { t: number; duration: number | null }[]>()
  private raceControl: (RaceControlMessage & { t: number; scope: string | null; sector: number | null })[] = []
  private weather: (WeatherInfo & { t: number })[] = []
  private totalLaps: number | null = null
  private lapStarts: { lap: number; time: number }[] = []
  private gridPositions = new Map<number, number>()

  /** chunk index → driver → flat array [t, x, y, z, t, x, y, z, …] in world coordinates */
  private chunks = new Map<number, Map<number, Float64Array>>()
  private chunkLoading = new Set<number>()
  private lastPose = new Map<number, CarPose>()

  private telemetry = new Map<string, Telemetry[]>()
  private telemetryLoading = new Set<string>()
  private watched: number | null = null

  private readonly tmp = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]

  constructor(model: CircuitModel, session: OF1Session) {
    super()
    this.model = model
    this.session = session
    this.startTime = toMs(session.date_start)
    this.endTime = toMs(session.date_end)
    this.time = this.startTime
  }

  // ------------------------------------------------------------------ loading

  async load() {
    const sk = this.session.session_key
    try {
      this.setProgress('Loading drivers…')
      const [meetings, drivers] = await Promise.all([
        openf1<OF1Meeting[]>('meetings', { meeting_key: this.session.meeting_key }),
        openf1<OF1Driver[]>('drivers', { session_key: sk }),
      ])
      this.meetingName = meetings[0]?.meeting_name ?? `${this.session.country_name} Grand Prix`
      this.setupDrivers(drivers)

      this.setProgress('Loading laps…')
      this.setupLaps(await openf1<OF1Lap[]>('laps', { session_key: sk }))
      this.setProgress('Loading positions…')
      this.setupPositions(await openf1<OF1Position[]>('position', { session_key: sk }))
      this.setProgress('Loading gaps (largest download)…')
      this.setupIntervals(await openf1<OF1Interval[]>('intervals', { session_key: sk }))
      this.setProgress('Loading tyres, pit stops, race control & weather…')
      const [stints, pits, rc, weather] = await Promise.all([
        openf1<OF1Stint[]>('stints', { session_key: sk }),
        openf1<OF1Pit[]>('pit', { session_key: sk }),
        openf1<OF1RaceControl[]>('race_control', { session_key: sk }),
        openf1<OF1Weather[]>('weather', { session_key: sk }),
      ])
      this.stints = groupBy(stints)
      groupBy(pits).forEach((list, d) =>
        this.pits.set(d, list.map((p) => ({ t: toMs(p.date), duration: p.pit_duration })).sort((a, b) => a.t - b.t)),
      )
      this.setupRaceControl(rc)
      this.weather = weather
        .map((w) => ({
          t: toMs(w.date),
          time: toMs(w.date),
          airTemp: w.air_temperature,
          trackTemp: w.track_temperature,
          humidity: w.humidity,
          rainfall: (w.rainfall ?? 0) > 0,
          windSpeed: w.wind_speed,
          windDirection: w.wind_direction,
        }))
        .sort((a, b) => a.t - b.t)

      if (this.disposed) return
      this.setProgress('Loading car positions…')
      this.time = this.startTime
      await this.ensureChunks()
      this.status = 'ready'
      this.progress = null
      this.loadedAt = Date.now()
      this.publish()
    } catch (err) {
      this.status = 'error'
      this.error = err instanceof Error ? err.message : String(err)
      this.publish()
    }
  }

  private setProgress(text: string) {
    this.progress = text
    this.publish()
  }

  private setupDrivers(rows: OF1Driver[]) {
    const seenTeams = new Map<string, number>()
    for (const d of [...rows].sort((a, b) => a.driver_number - b.driver_number)) {
      const team = d.team_name ?? 'Unknown team'
      const count = seenTeams.get(team) ?? 0
      seenTeams.set(team, count + 1)
      this.drivers.set(d.driver_number, {
        number: d.driver_number,
        acronym: d.name_acronym,
        fullName: [d.first_name, d.last_name].filter(Boolean).join(' ') || d.full_name,
        firstName: d.first_name ?? '',
        lastName: d.last_name ?? d.full_name,
        team,
        teamColor: d.team_colour ? `#${d.team_colour}` : '#9ca3af',
        headshotUrl: d.headshot_url ? d.headshot_url.replace('/1col/', '/2col-retina/') : null,
        secondCar: count === 1,
      })
    }
  }

  private setupLaps(rows: OF1Lap[]) {
    const byDriver = groupBy(rows)
    // Race start = when lap 1 started (or estimated from lap 2)
    const lap1Starts = rows.filter((l) => l.lap_number === 1 && l.date_start).map((l) => toMs(l.date_start))
    const lap2 = rows.filter((l) => l.lap_number === 2 && l.date_start)
    let raceStart = lap1Starts.length ? Math.min(...lap1Starts) : NaN
    if (!Number.isFinite(raceStart) && lap2.length) {
      raceStart = Math.min(...lap2.map((l) => toMs(l.date_start))) - 120_000
    }
    let raceEnd = 0
    byDriver.forEach((list, d) => {
      const laps: LapRec[] = list
        .map((l) => ({ lap: l.lap_number, start: toMs(l.date_start), duration: l.lap_duration }))
        .sort((a, b) => a.lap - b.lap)
      // fill missing start times from the previous lap
      for (let i = 0; i < laps.length; i++) {
        if (!Number.isFinite(laps[i].start)) {
          const prev = laps[i - 1]
          laps[i].start = prev && prev.duration ? prev.start + prev.duration * 1000 : raceStart
        }
        const last = laps[i]
        if (last.duration) raceEnd = Math.max(raceEnd, last.start + last.duration * 1000)
      }
      this.laps.set(d, laps)
    })
    this.totalLaps = rows.reduce((m, l) => Math.max(m, l.lap_number), 0) || null

    // Start of every lap for the leader (earliest start of that lap number)
    const starts = new Map<number, number>()
    this.laps.forEach((laps) =>
      laps.forEach((l) => {
        if (Number.isFinite(l.start)) starts.set(l.lap, Math.min(starts.get(l.lap) ?? Infinity, l.start))
      }),
    )
    this.lapStarts = [...starts].map(([lap, time]) => ({ lap, time })).sort((a, b) => a.lap - b.lap)

    if (Number.isFinite(raceStart)) this.startTime = raceStart - 20_000
    if (raceEnd > 0) this.endTime = raceEnd + 60_000
  }

  private setupPositions(rows: OF1Position[]) {
    groupBy(rows).forEach((list, d) => {
      const sorted = list.map((p) => ({ t: toMs(p.date), v: p.position })).sort((a, b) => a.t - b.t)
      this.positions.set(d, sorted)
      // Grid position = last known position before the start
      const idx = lastAtOrBefore(sorted, this.startTime + 20_000)
      const grid = sorted[Math.max(0, idx)]?.v
      if (grid) this.gridPositions.set(d, grid)
    })
  }

  private setupIntervals(rows: OF1Interval[]) {
    groupBy(rows).forEach((list, d) =>
      this.intervals.set(
        d,
        list.map((r) => ({ t: toMs(r.date), v: { gap: r.gap_to_leader, int: r.interval } })).sort((a, b) => a.t - b.t),
      ),
    )
  }

  private setupRaceControl(rows: OF1RaceControl[]) {
    this.raceControl = rows
      .filter((r) => r.flag !== 'BLUE') // blue flags are very frequent and driver-specific
      .map((r) => ({
        t: toMs(r.date),
        time: toMs(r.date),
        category: r.category,
        message: r.message,
        flag: r.flag,
        scope: r.scope,
        sector: r.sector,
      }))
      .sort((a, b) => a.t - b.t)
  }

  // ------------------------------------------------------------------ position streaming

  private chunkIndex(t: number) {
    return Math.floor((t - this.startTime) / CHUNK_MS)
  }

  private async loadChunk(index: number) {
    if (this.chunks.has(index) || this.chunkLoading.has(index)) return
    this.chunkLoading.add(index)
    try {
      const from = this.startTime + index * CHUNK_MS - OVERLAP_MS
      const to = this.startTime + (index + 1) * CHUNK_MS + OVERLAP_MS
      const rows = await openf1<OF1Location[]>('location', { session_key: this.session.session_key }, { from, to, cache: false })
      const perDriver = new Map<number, number[]>()
      const v = new THREE.Vector3()
      for (const r of rows) {
        if (r.x === 0 && r.y === 0) continue // no signal
        this.model.toWorld(r.x, r.y, r.z, v)
        const list = perDriver.get(r.driver_number) ?? []
        list.push(toMs(r.date), v.x, v.y, v.z)
        perDriver.set(r.driver_number, list)
      }
      const chunk = new Map<number, Float64Array>()
      perDriver.forEach((list, d) => {
        // sort by time (rows usually are, but be safe)
        const items: number[][] = []
        for (let i = 0; i < list.length; i += 4) items.push(list.slice(i, i + 4))
        items.sort((a, b) => a[0] - b[0])
        chunk.set(d, Float64Array.from(items.flat()))
      })
      if (!this.disposed) this.chunks.set(index, chunk)
    } finally {
      this.chunkLoading.delete(index)
    }
  }

  /** Make sure the chunks around the current time are (being) loaded, drop old ones. */
  private async ensureChunks() {
    const c = this.chunkIndex(this.time)
    const ahead = this.speed >= 5 ? 2 : 1
    for (const [k] of this.chunks) if (k < c - 2 || k > c + ahead + 2) this.chunks.delete(k)
    const wanted = [c]
    for (let k = 1; k <= ahead; k++) wanted.push(c + k)
    // the current chunk first, then prefetch
    await this.loadChunk(c)
    wanted.slice(1).forEach((k) => {
      if (this.startTime + k * CHUNK_MS < this.endTime) this.loadChunk(k).catch(() => undefined)
    })
  }

  protected canAdvance() {
    const ready = this.status === 'ready' && this.chunks.has(this.chunkIndex(this.time + 500))
    this.buffering = this.status === 'ready' && !ready
    if (!ready) this.ensureChunks().catch(() => undefined)
    return ready
  }

  protected onTimeChanged() {
    const c = this.chunkIndex(this.time)
    const needed = [c, c + 1]
    if (needed.some((k) => !this.chunks.has(k) && !this.chunkLoading.has(k))) this.ensureChunks().catch(() => undefined)
    if (this.watched !== null) this.ensureTelemetry(this.watched)
  }

  getPose(driver: number, target: CarPose) {
    const chunk = this.chunks.get(this.chunkIndex(this.time))
    const data = chunk?.get(driver)
    if (!data || data.length < 8) {
      const last = this.lastPose.get(driver)
      if (!last) return false
      Object.assign(target, last)
      return true
    }
    const n = data.length / 4
    const t = this.time
    // binary search: last sample with time <= t
    let lo = 0
    let hi = n - 1
    let i = -1
    while (lo <= hi) {
      const mid = (lo + hi) >> 1
      if (data[mid * 4] <= t) {
        i = mid
        lo = mid + 1
      } else hi = mid - 1
    }
    if (i < 0 || i >= n - 1) {
      // outside the data in this chunk: the car has no signal (e.g. retired / in the garage)
      target.visible = i >= 0 && t - data[i * 4] < 5000
      if (i >= 0) {
        target.x = data[i * 4 + 1]
        target.y = data[i * 4 + 2]
        target.z = data[i * 4 + 3]
      }
      return i >= 0
    }
    const t1 = data[i * 4]
    const t2 = data[(i + 1) * 4]
    const f = t2 > t1 ? (t - t1) / (t2 - t1) : 0
    const p = (k: number, out: THREE.Vector3) => {
      const j = Math.max(0, Math.min(n - 1, k)) * 4
      return out.set(data[j + 1], data[j + 2], data[j + 3])
    }
    const [p0, p1, p2, p3] = this.tmp
    p(i - 1, p0)
    p(i, p1)
    p(i + 1, p2)
    p(i + 2, p3)
    // Catmull-Rom position + derivative
    const f2 = f * f
    const f3 = f2 * f
    const cr = (a: number, b: number, c: number, d: number) =>
      0.5 * (2 * b + (-a + c) * f + (2 * a - 5 * b + 4 * c - d) * f2 + (-a + 3 * b - 3 * c + d) * f3)
    const dcr = (a: number, b: number, c: number, d: number) =>
      0.5 * (-a + c + 2 * (2 * a - 5 * b + 4 * c - d) * f + 3 * (-a + 3 * b - 3 * c + d) * f2)
    target.x = cr(p0.x, p1.x, p2.x, p3.x)
    target.y = cr(p0.y, p1.y, p2.y, p3.y)
    target.z = cr(p0.z, p1.z, p2.z, p3.z)
    const dx = dcr(p0.x, p1.x, p2.x, p3.x)
    const dz = dcr(p0.z, p1.z, p2.z, p3.z)
    const seg = (t2 - t1) / 1000 || 0.27
    const speed = Math.hypot(dx, dz) / seg
    const prev = this.lastPose.get(driver)
    target.heading = speed > 2 ? Math.atan2(-dz, dx) : (prev?.heading ?? 0)
    target.speed = speed
    target.visible = t2 - t1 < 5000 // a long gap = car not on track
    const store = prev ?? { x: 0, y: 0, z: 0, heading: 0, speed: 0, visible: false }
    Object.assign(store, target)
    this.lastPose.set(driver, store)
    return true
  }

  // ------------------------------------------------------------------ telemetry

  watchTelemetry(driver: number | null) {
    this.watched = driver
    if (driver !== null) this.ensureTelemetry(driver)
  }

  private ensureTelemetry(driver: number) {
    const c = this.chunkIndex(this.time)
    for (const k of [c, c + 1]) {
      const key = `${driver}:${k}`
      if (this.telemetry.has(key) || this.telemetryLoading.has(key)) continue
      this.telemetryLoading.add(key)
      const from = this.startTime + k * CHUNK_MS - OVERLAP_MS
      openf1<OF1CarData[]>('car_data', { session_key: this.session.session_key, driver_number: driver }, { from, to: from + CHUNK_MS + OVERLAP_MS * 2, cache: false })
        .then((rows) => {
          this.telemetry.set(
            key,
            rows
              .map((r) => ({
                time: toMs(r.date),
                speed: r.speed,
                gear: r.n_gear,
                throttle: r.throttle,
                brake: r.brake,
                rpm: r.rpm,
                drs: r.drs >= 10,
              }))
              .sort((a, b) => a.time - b.time),
          )
          // keep memory small
          if (this.telemetry.size > 12) this.telemetry.delete(this.telemetry.keys().next().value!)
        })
        .catch(() => undefined)
        .finally(() => this.telemetryLoading.delete(key))
    }
  }

  getTelemetry(driver: number): Telemetry | null {
    const list = this.telemetry.get(`${driver}:${this.chunkIndex(this.time)}`)
    if (!list?.length) return null
    const items = list.map((x) => ({ t: x.time, x }))
    const i = lastAtOrBefore(items, this.time)
    return i >= 0 ? list[i] : null
  }

  // ------------------------------------------------------------------ timing

  seekLap(lap: number) {
    const start = this.lapStarts.find((l) => l.lap === lap)
    if (start) this.seek(start.time - 3000)
  }

  private trackStatus(t: number): TrackStatus {
    let flag: FlagState = 'UNKNOWN'
    let special: FlagState | null = null
    let drs: TrackStatus['drs'] = null
    const yellow = new Set<number>()
    for (const m of this.raceControl) {
      if (m.t > t) break
      const msg = m.message.toUpperCase()
      if (m.category === 'SafetyCar') {
        if (msg.includes('VIRTUAL SAFETY CAR DEPLOYED')) special = 'VSC'
        else if (msg.includes('SAFETY CAR DEPLOYED')) special = 'SC'
      } else if (m.category === 'Drs') {
        if (msg.includes('ENABLED')) drs = 'ENABLED'
        if (msg.includes('DISABLED')) drs = 'DISABLED'
      } else if (m.category === 'Flag') {
        if (m.flag === 'RED') special = 'RED'
        else if (m.flag === 'CHEQUERED') special = 'CHEQUERED'
        else if (m.flag === 'GREEN' && (m.scope === 'Track' || !m.scope)) {
          special = special === 'CHEQUERED' ? special : null
          flag = 'GREEN'
          yellow.clear()
        } else if ((m.flag === 'YELLOW' || m.flag === 'DOUBLE YELLOW') && m.sector) yellow.add(m.sector)
        else if (m.flag === 'CLEAR' && m.sector) yellow.delete(m.sector)
        else if (m.flag === 'CLEAR' && m.scope === 'Track') {
          yellow.clear()
          if (special === 'SC' || special === 'VSC') special = null
        }
      }
    }
    const final = special ?? (yellow.size ? 'YELLOW' : flag)
    const labels: Record<FlagState, string> = {
      GREEN: 'Green flag',
      YELLOW: `Yellow flag · sector ${[...yellow].join(', ')}`,
      RED: 'Red flag',
      SC: 'Safety car',
      VSC: 'Virtual safety car',
      CHEQUERED: 'Chequered flag',
      UNKNOWN: 'Before the start',
    }
    return { flag: final, label: labels[final], yellowSectors: [...yellow], drs }
  }

  private timingRows(t: number): TimingRow[] {
    const formatValue = (v: number | string | null | undefined) =>
      v === null || v === undefined ? null : typeof v === 'number' ? formatGap(v) : String(v)
    const rows: TimingRow[] = []
    for (const [d] of this.drivers) {
      const posList = this.positions.get(d) ?? []
      const pi = lastAtOrBefore(posList, t)
      const position = pi >= 0 ? posList[pi].v : 99

      const ivList = this.intervals.get(d) ?? []
      const ii = lastAtOrBefore(ivList, t)
      const iv = ii >= 0 ? ivList[ii].v : null

      const laps = this.laps.get(d) ?? []
      let lap: number | null = null
      let lastLap: number | null = null
      let bestLap: number | null = null
      let lastEnd = 0
      for (const l of laps) {
        if (l.start <= t) lap = l.lap
        if (l.duration && l.start + l.duration * 1000 <= t) {
          lastLap = l.duration
          bestLap = bestLap === null ? l.duration : Math.min(bestLap, l.duration)
          lastEnd = l.start + l.duration * 1000
        }
      }

      const stint = (this.stints.get(d) ?? []).find((s) => lap !== null && s.lap_start <= lap && (s.lap_end ?? Infinity) >= lap)
      const compound = stint?.compound && COMPOUNDS.includes(stint.compound as Compound) ? (stint.compound as Compound) : null
      const tyreAge = stint && lap !== null ? (stint.tyre_age_at_start ?? 0) + (lap - stint.lap_start) : null

      const pitList = this.pits.get(d) ?? []
      const pitStops = pitList.filter((p) => p.t <= t).length
      const inPit = pitList.some((p) => p.t <= t && t < p.t + (p.duration ?? 25) * 1000)

      const lastLapNumber = laps[laps.length - 1]?.lap ?? 0
      const retired =
        lastEnd > 0 && t > lastEnd + 150_000 && this.totalLaps !== null && lastLapNumber < this.totalLaps - 1

      const grid = this.gridPositions.get(d)
      rows.push({
        driver: d,
        position,
        gapToLeader: position === 1 ? null : formatValue(iv?.gap),
        interval: position === 1 ? null : formatValue(iv?.int),
        intervalSeconds: typeof iv?.int === 'number' ? iv.int : null,
        positionChange: grid && position < 99 ? grid - position : null,
        compound,
        tyreAge,
        lap,
        lastLap,
        bestLap,
        inPit,
        pitStops,
        retired,
      })
    }
    return rows.sort((a, b) => a.position - b.position)
  }

  protected buildSnapshot(): RaceSnapshot {
    const t = this.time
    const ready = this.status === 'ready'
    const rows = ready ? this.timingRows(t) : []
    const msgs = this.raceControl.filter((m) => m.t <= t).slice(-40).reverse()
    const wi = lastAtOrBefore(this.weather, t)
    return {
      mode: 'replay',
      status: this.status,
      progress: this.progress,
      error: this.error,
      title: this.meetingName || 'Loading…',
      circuitName: this.model.data.name,
      sessionName: this.session.session_name,
      year: this.session.year,
      time: t,
      startTime: this.startTime,
      endTime: this.endTime,
      playing: this.playing,
      speed: this.speed,
      buffering: this.buffering,
      lap: rows[0]?.lap ?? null,
      totalLaps: this.totalLaps,
      rows,
      track: ready ? this.trackStatus(t) : { flag: 'UNKNOWN', label: '—', yellowSectors: [], drs: null },
      messages: msgs.map(({ time, category, message, flag }) => ({ time, category, message, flag })),
      weather: wi >= 0 ? this.weather[wi] : null,
      lapStarts: this.lapStarts,
      loadedAt: this.loadedAt,
      sourceLabel: `OpenF1 historical data · ${this.session.year} ${this.meetingName || ''} – ${this.session.session_name}`,
    }
  }
}
