/**
 * Low-level HTTP client for the Jolpica F1 API (https://api.jolpi.ca).
 *
 * Jolpica is a free, open, community-run API with real Formula 1 data.
 * It is the successor of the well-known "Ergast" API and uses the same format.
 *
 * The API has rate limits (a few requests per second and a few hundred per hour),
 * so we are careful with requests:
 *  1. responses are cached in memory + localStorage:
 *       - current season: 10 minutes (data changes during race weekends)
 *       - past seasons:   7 days     (history doesn't change)
 *  2. several components asking for the same URL share one request
 *  3. at most 3 requests run at the same time
 *  4. "too many requests" (HTTP 429) is retried a few times; if it keeps failing
 *     we fall back to older cached data when we have it
 */

const BASE_URL = 'https://api.jolpi.ca/ergast/f1'
const CURRENT_TTL_MS = 10 * 60 * 1000
const HISTORY_TTL_MS = 7 * 24 * 60 * 60 * 1000
const STORAGE_PREFIX = 'f1d-cache:'

interface CacheEntry {
  expires: number
  data: unknown
}

const memoryCache = new Map<string, CacheEntry>()
const inflight = new Map<string, Promise<unknown>>()

// ---------- cache helpers ----------

function readStorage(url: string): CacheEntry | null {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + url)
    return raw ? (JSON.parse(raw) as CacheEntry) : null
  } catch {
    return null
  }
}

/** Removes all of our cached responses (used when storage is full). */
function clearStorage() {
  try {
    Object.keys(localStorage)
      .filter((key) => key.startsWith(STORAGE_PREFIX))
      .forEach((key) => localStorage.removeItem(key))
  } catch {
    // ignore
  }
}

function writeStorage(url: string, entry: CacheEntry) {
  const value = JSON.stringify(entry)
  try {
    localStorage.setItem(STORAGE_PREFIX + url, value)
  } catch {
    // Storage full: clear our old entries and try once more
    clearStorage()
    try {
      localStorage.setItem(STORAGE_PREFIX + url, value)
    } catch {
      // Still not possible: the memory cache is enough.
    }
  }
}

/** Past seasons (e.g. "2019/...") can be cached much longer than the current one. */
function ttlFor(path: string): number {
  const season = Number(path.split('/')[0])
  return season && season < new Date().getFullYear() ? HISTORY_TTL_MS : CURRENT_TTL_MS
}

export const ONE_DAY_MS = 24 * 60 * 60 * 1000

// ---------- request helpers ----------

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// Allow at most 3 requests at the same time (the rest wait in a queue),
// and start at most ~4 requests per second.
const MAX_CONCURRENT = 3
const MIN_INTERVAL_MS = 250
let running = 0
let nextStart = 0
const queue: (() => void)[] = []

async function withSlot<T>(task: () => Promise<T>): Promise<T> {
  if (running >= MAX_CONCURRENT) await new Promise<void>((resolve) => queue.push(resolve))
  running++
  const wait = nextStart - Date.now()
  nextStart = Math.max(Date.now(), nextStart) + MIN_INTERVAL_MS
  if (wait > 0) await sleep(wait)
  try {
    return await task()
  } finally {
    running--
    queue.shift()?.()
  }
}

export class RateLimitError extends Error {
  constructor() {
    super(
      'The F1 data service is not responding right now – most likely its request limit was reached. Please wait a few minutes and try again.',
    )
  }
}

async function request(url: string, attempt = 0): Promise<unknown> {
  let response: Response
  try {
    response = await fetch(url)
  } catch {
    if (!navigator.onLine) {
      throw new Error('You appear to be offline. Check your internet connection.')
    }
    // Important: when Jolpica rate-limits us, its "429" answer has no CORS header,
    // so the browser reports it as a network error. So we wait and retry (2s, 4s).
    if (attempt < 2) {
      await sleep(2000 * (attempt + 1))
      return request(url, attempt + 1)
    }
    throw new RateLimitError()
  }

  if (response.status === 429) {
    // Use the server's "Retry-After" hint when we can read it, otherwise wait 1s, 2s, 3s
    const retryAfterSeconds = Number(response.headers.get('retry-after'))
    const waitMs = retryAfterSeconds > 0 ? retryAfterSeconds * 1000 : 1000 * (attempt + 1)
    if (attempt < 3 && waitMs <= 10_000) {
      await sleep(waitMs)
      return request(url, attempt + 1)
    }
    throw new RateLimitError()
  }
  if (!response.ok) {
    throw new Error(`The F1 data service responded with an error (${response.status}).`)
  }
  return response.json()
}

// ---------- public function ----------

/**
 * Fetch a path like "2025/driverstandings" from Jolpica and return the parsed JSON.
 * `limit` = max number of items; use 1 when you only need the "total" count.
 */
export function fetchF1<T>(path: string, limit = 100): Promise<T> {
  return fetchJson<T>(`${BASE_URL}/${path}.json?limit=${limit}`, ttlFor(path))
}

/** Fetch any JSON URL with caching (used for Jolpica and OpenF1). */
export async function fetchJson<T>(url: string, ttlMs: number): Promise<T> {
  const cached = memoryCache.get(url) ?? readStorage(url)
  if (cached && cached.expires > Date.now()) {
    memoryCache.set(url, cached)
    return cached.data as T
  }

  const pending = inflight.get(url)
  if (pending) return pending as Promise<T>

  const promise = withSlot(() => request(url))
    .then((data) => {
      const entry = { expires: Date.now() + ttlMs, data }
      memoryCache.set(url, entry)
      writeStorage(url, entry)
      return data
    })
    .catch((error: unknown) => {
      // Network/API problem but we still have (expired) cached data: better than nothing
      if (cached) return cached.data
      throw error
    })
    .finally(() => inflight.delete(url))

  inflight.set(url, promise)
  return promise as Promise<T>
}
