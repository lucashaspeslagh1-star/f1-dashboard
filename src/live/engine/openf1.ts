/**
 * OpenF1 client for the Live Race page (https://openf1.org).
 *
 * - Historical data is free; OpenF1 only offers *real-time* data to paying users,
 *   so this free dashboard can replay finished sessions but not stream live ones.
 * - Free-tier limits (~3 requests/second, ~30/minute): requests go through a queue
 *   that keeps them spaced out and below the per-minute limit.
 * - Results are kept in memory only (race data is far too big for localStorage).
 */

const BASE = 'https://api.openf1.org/v1'
const MIN_GAP_MS = 380
// OpenF1's free tier allows about 30 requests per minute: stay a bit below that
const MAX_PER_MINUTE = 27

let chain: Promise<unknown> = Promise.resolve()
const recent: number[] = [] // start times of requests in the last minute
const memory = new Map<string, Promise<unknown>>()

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const iso = (ms: number) => new Date(ms).toISOString().replace('Z', '')

/** Wait until a request is allowed (≥ 380 ms apart and ≤ 27 per rolling minute). */
async function waitForSlot() {
  for (;;) {
    const now = Date.now()
    while (recent.length && now - recent[0] > 60_000) recent.shift()
    const last = recent[recent.length - 1] ?? 0
    const gapWait = last + MIN_GAP_MS - now
    const minuteWait = recent.length >= MAX_PER_MINUTE ? recent[0] + 60_000 - now + 50 : 0
    const wait = Math.max(gapWait, minuteWait)
    if (wait <= 0) {
      recent.push(now)
      return
    }
    await sleep(wait)
  }
}

async function fetchWithRetry(url: string): Promise<unknown> {
  for (let attempt = 0; attempt < 4; attempt++) {
    await waitForSlot()
    let res: Response
    try {
      res = await fetch(url)
    } catch {
      // Network error – or a rate-limit answer without CORS headers. Wait and retry.
      await sleep(1500 * (attempt + 1))
      continue
    }
    if (res.status === 429) {
      await sleep(5000 * (attempt + 1))
      continue
    }
    if (res.status === 401 || res.status === 403) {
      throw new Error('OpenF1 refused the request (this data may require a paid OpenF1 account).')
    }
    if (!res.ok) throw new Error(`OpenF1 responded with an error (${res.status}).`)
    return res.json()
  }
  throw new Error('OpenF1 is not responding right now (it may be rate-limiting). Please try again in a minute.')
}

export interface OpenF1Options {
  /** Only rows with date > from / date < to (epoch ms) */
  from?: number
  to?: number
  /** Keep the result in memory for reuse (default true) */
  cache?: boolean
}

/** Queued, cached GET request. */
export function openf1<T>(path: string, params: Record<string, string | number | undefined>, opts: OpenF1Options = {}): Promise<T> {
  const query = Object.entries(params)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`)
  if (opts.from !== undefined) query.push(`date>${iso(opts.from)}`)
  if (opts.to !== undefined) query.push(`date<${iso(opts.to)}`)
  const url = `${BASE}/${path}?${query.join('&')}`

  if (opts.cache !== false) {
    const hit = memory.get(url)
    if (hit) return hit as Promise<T>
  }
  const run = () => fetchWithRetry(url)
  const promise = chain.then(run, run) as Promise<T>
  chain = promise.catch(() => undefined)
  if (opts.cache !== false) {
    memory.set(url, promise)
    promise.catch(() => memory.delete(url))
  }
  return promise
}

export const toMs = (date: string | null | undefined) => (date ? Date.parse(date) : NaN)

// ---------- raw OpenF1 row types (only the fields we use) ----------

export interface OF1Session {
  session_key: number
  session_name: string
  session_type: string
  year: number
  date_start: string
  date_end: string
  meeting_key: number
  circuit_short_name: string
  country_name: string
  location: string
}

export interface OF1Meeting {
  meeting_key: number
  meeting_name: string
  meeting_official_name: string
}

export interface OF1Driver {
  driver_number: number
  name_acronym: string
  full_name: string
  first_name: string | null
  last_name: string | null
  team_name: string | null
  team_colour: string | null
  headshot_url: string | null
}

export interface OF1Lap {
  driver_number: number
  lap_number: number
  date_start: string | null
  lap_duration: number | null
  is_pit_out_lap: boolean
}

export interface OF1Position {
  date: string
  driver_number: number
  position: number
}

export interface OF1Interval {
  date: string
  driver_number: number
  gap_to_leader: number | string | null
  interval: number | string | null
}

export interface OF1Stint {
  driver_number: number
  lap_start: number
  lap_end: number | null
  compound: string | null
  tyre_age_at_start: number | null
}

export interface OF1Pit {
  date: string
  driver_number: number
  lap_number: number
  pit_duration: number | null
}

export interface OF1RaceControl {
  date: string
  category: string
  flag: string | null
  scope: string | null
  sector: number | null
  message: string
  driver_number: number | null
}

export interface OF1Weather {
  date: string
  air_temperature: number | null
  track_temperature: number | null
  humidity: number | null
  rainfall: number | null
  wind_speed: number | null
  wind_direction: number | null
}

export interface OF1Location {
  date: string
  driver_number: number
  x: number
  y: number
  z: number
}

export interface OF1CarData {
  date: string
  driver_number: number
  speed: number
  n_gear: number
  throttle: number
  brake: number
  rpm: number
  drs: number
}

/** Finished races/sprints at a circuit, newest first. */
export async function listReplaySessions(circuitShortName: string): Promise<OF1Session[]> {
  const sessions = await openf1<OF1Session[]>('sessions', { circuit_short_name: circuitShortName })
  const now = Date.now()
  return sessions
    .filter((s) => (s.session_name === 'Race' || s.session_name === 'Sprint') && toMs(s.date_end) < now)
    .sort((a, b) => toMs(b.date_start) - toMs(a.date_start))
}
