/**
 * High-level data functions used by the app.
 * Each function fetches real data from the API and converts it to our own types.
 */
import { fetchF1 } from './client'
import type {
  RawConstructor,
  RawDateTime,
  RawDriver,
  RawDriverResponse,
  RawSeasonResponse,
  RawRace,
  RawRaceResponse,
  RawResult,
  RawStandingsResponse,
} from './raw'
import type {
  Constructor,
  ConstructorStanding,
  Driver,
  DriverCareer,
  DriverSeasonResult,
  DriverStanding,
  QualifyingResult,
  SeasonDriver,
  Race,
  RaceResult,
  RaceWithResults,
  SeasonStats,
  Session,
  SessionKey,
} from '../types/f1'

// ---------- helpers that convert raw API data ----------

const toNumber = (value: string | undefined): number | null => {
  if (value === undefined || value === '') return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

/** Combine "2026-03-08" + "04:00:00Z" into a real Date (UTC). */
function toDate(date: string | undefined, time: string | undefined): Date | null {
  if (!date || !time) return null
  const iso = `${date}T${time.endsWith('Z') ? time : `${time}Z`}`
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? null : d
}

const SESSION_INFO: Record<SessionKey, { label: string; shortLabel: string }> = {
  FP1: { label: 'Free Practice 1', shortLabel: 'FP1' },
  FP2: { label: 'Free Practice 2', shortLabel: 'FP2' },
  FP3: { label: 'Free Practice 3', shortLabel: 'FP3' },
  SprintQualifying: { label: 'Sprint Qualifying', shortLabel: 'SQ' },
  Sprint: { label: 'Sprint', shortLabel: 'Sprint' },
  Qualifying: { label: 'Qualifying', shortLabel: 'Quali' },
  Race: { label: 'Grand Prix', shortLabel: 'Race' },
}

function makeSession(key: SessionKey, raw: RawDateTime | undefined): Session | null {
  if (!raw) return null
  return { key, ...SESSION_INFO[key], date: raw.date, start: toDate(raw.date, raw.time) }
}

function mapSessions(raw: RawRace): Session[] {
  const sessions = [
    makeSession('FP1', raw.FirstPractice),
    makeSession('FP2', raw.SecondPractice),
    makeSession('FP3', raw.ThirdPractice),
    makeSession('SprintQualifying', raw.SprintQualifying ?? raw.SprintShootout),
    makeSession('Sprint', raw.Sprint),
    makeSession('Qualifying', raw.Qualifying),
    makeSession('Race', { date: raw.date, time: raw.time }),
  ].filter((s): s is Session => s !== null)

  // Sort chronologically (sprint weekends have a different order than normal ones)
  return sessions.sort((a, b) => {
    const aTime = a.start?.getTime() ?? Date.parse(a.date)
    const bTime = b.start?.getTime() ?? Date.parse(b.date)
    return aTime - bTime
  })
}

function mapRace(raw: RawRace): Race {
  return {
    season: raw.season,
    round: Number(raw.round),
    name: raw.raceName,
    circuitId: raw.Circuit.circuitId,
    circuitName: raw.Circuit.circuitName,
    locality: raw.Circuit.Location.locality,
    country: raw.Circuit.Location.country,
    date: raw.date,
    start: toDate(raw.date, raw.time),
    sessions: mapSessions(raw),
    isSprintWeekend: Boolean(raw.Sprint),
    wikiUrl: raw.url,
  }
}

export function mapDriver(raw: RawDriver): Driver {
  return {
    id: raw.driverId,
    code: raw.code ?? null,
    number: raw.permanentNumber ?? null,
    givenName: raw.givenName,
    familyName: raw.familyName,
    fullName: `${raw.givenName} ${raw.familyName}`,
    nationality: raw.nationality,
    dateOfBirth: raw.dateOfBirth ?? null,
    wikiUrl: raw.url,
  }
}

function mapConstructor(raw: RawConstructor): Constructor {
  return { id: raw.constructorId, name: raw.name, nationality: raw.nationality }
}

function mapResult(raw: RawResult): RaceResult {
  return {
    position: toNumber(raw.position),
    positionText: raw.positionText,
    points: toNumber(raw.points) ?? 0,
    grid: toNumber(raw.grid),
    laps: toNumber(raw.laps) ?? 0,
    status: raw.status,
    time: raw.Time?.time ?? null,
    driver: mapDriver(raw.Driver),
    constructor: mapConstructor(raw.Constructor),
    fastestLapRank: toNumber(raw.FastestLap?.rank),
  }
}

// ---------- public data functions ----------

/** Full race calendar (with session times) for a season, e.g. "2026". */
export async function getSchedule(season: string): Promise<Race[]> {
  const data = await fetchF1<RawRaceResponse>(season)
  return data.MRData.RaceTable.Races.map(mapRace)
}

/** Drivers' championship standings (after the latest round). */
export async function getDriverStandings(season: string): Promise<DriverStanding[]> {
  const data = await fetchF1<RawStandingsResponse>(`${season}/driverstandings`)
  const list = data.MRData.StandingsTable.StandingsLists[0]
  return (list?.DriverStandings ?? []).map((s) => ({
    position: toNumber(s.position),
    positionText: s.positionText,
    points: toNumber(s.points) ?? 0,
    wins: toNumber(s.wins) ?? 0,
    driver: mapDriver(s.Driver),
    constructors: s.Constructors.map(mapConstructor),
  }))
}

/** Constructors' championship standings (only exists from 1958 onwards). */
export async function getConstructorStandings(season: string): Promise<ConstructorStanding[]> {
  const data = await fetchF1<RawStandingsResponse>(`${season}/constructorstandings`)
  const list = data.MRData.StandingsTable.StandingsLists[0]
  return (list?.ConstructorStandings ?? []).map((s) => ({
    position: toNumber(s.position),
    positionText: s.positionText,
    points: toNumber(s.points) ?? 0,
    wins: toNumber(s.wins) ?? 0,
    constructor: mapConstructor(s.Constructor),
  }))
}

/** Result of the most recent race of a season, or null if no race was held yet. */
export async function getLatestResult(season: string): Promise<RaceWithResults | null> {
  const data = await fetchF1<RawRaceResponse>(`${season}/last/results`)
  const raw = data.MRData.RaceTable.Races[0]
  if (!raw) return null
  return { race: mapRace(raw), results: (raw.Results ?? []).map(mapResult) }
}

/** Full race classification of one round (empty when the race hasn't been held). */
export async function getRaceResults(season: string, round: number): Promise<RaceResult[]> {
  const data = await fetchF1<RawRaceResponse>(`${season}/${round}/results`)
  return (data.MRData.RaceTable.Races[0]?.Results ?? []).map(mapResult)
}

/** Sprint classification of one round (empty for non-sprint weekends). */
export async function getSprintResults(season: string, round: number): Promise<RaceResult[]> {
  const data = await fetchF1<RawRaceResponse>(`${season}/${round}/sprint`)
  return (data.MRData.RaceTable.Races[0]?.SprintResults ?? []).map(mapResult)
}

/** Qualifying classification (Q1/Q2/Q3 times) of one round. */
export async function getQualifyingResults(season: string, round: number): Promise<QualifyingResult[]> {
  const data = await fetchF1<RawRaceResponse>(`${season}/${round}/qualifying`)
  return (data.MRData.RaceTable.Races[0]?.QualifyingResults ?? []).map((q) => ({
    position: toNumber(q.position),
    driver: mapDriver(q.Driver),
    constructor: mapConstructor(q.Constructor),
    q1: q.Q1 || null,
    q2: q.Q2 || null,
    q3: q.Q3 || null,
  }))
}

/** Adds 1 to the count for `key` in a Map. */
function increment(map: Map<string, number>, key: string) {
  map.set(key, (map.get(key) ?? 0) + 1)
}

/**
 * Extra statistics for the standings that the standings endpoint doesn't include:
 * podiums and pole positions per driver and per team.
 *
 * Instead of downloading every full race result, we ask the API for
 * "everyone who finished P1", "P2", "P3" and "qualified P1" — 4 small requests.
 */
export async function getSeasonStats(season: string): Promise<SeasonStats> {
  const [p1, p2, p3, poles] = await Promise.all([
    fetchF1<RawRaceResponse>(`${season}/results/1`),
    fetchF1<RawRaceResponse>(`${season}/results/2`),
    fetchF1<RawRaceResponse>(`${season}/results/3`),
    fetchF1<RawRaceResponse>(`${season}/qualifying/1`),
  ])

  const stats: SeasonStats = {
    roundsCompleted: p1.MRData.RaceTable.Races.length,
    hasQualifyingData: poles.MRData.RaceTable.Races.length > 0,
    driverPodiums: new Map(),
    driverPoles: new Map(),
    constructorPodiums: new Map(),
    constructorPoles: new Map(),
  }

  for (const response of [p1, p2, p3]) {
    for (const race of response.MRData.RaceTable.Races) {
      // Older seasons sometimes have shared drives, so loop over all results
      for (const result of race.Results ?? []) {
        increment(stats.driverPodiums, result.Driver.driverId)
        increment(stats.constructorPodiums, result.Constructor.constructorId)
      }
    }
  }
  for (const race of poles.MRData.RaceTable.Races) {
    const pole = race.QualifyingResults?.[0]
    if (pole) {
      increment(stats.driverPoles, pole.Driver.driverId)
      increment(stats.constructorPoles, pole.Constructor.constructorId)
    }
  }
  return stats
}

// ---------- drivers ----------

/**
 * All drivers of a season with their team(s) and championship position.
 * Uses the standings (which include teams); before the first race of a season
 * there are no standings yet, so we fall back to the plain driver list.
 */
export async function getSeasonDrivers(season: string): Promise<SeasonDriver[]> {
  const standings = await getDriverStandings(season)
  if (standings.length > 0) {
    return standings.map((s) => ({
      driver: s.driver,
      teams: s.constructors,
      position: s.position,
      positionText: s.positionText,
      points: s.points,
      wins: s.wins,
    }))
  }
  const data = await fetchF1<RawDriverResponse>(`${season}/drivers`)
  return data.MRData.DriverTable.Drivers.map((d) => ({
    driver: mapDriver(d),
    teams: [],
    position: null,
    positionText: null,
    points: 0,
    wins: 0,
  }))
}

/** How many items match a query, e.g. "drivers/hamilton/results/1" = number of wins. */
async function countOf(path: string): Promise<number> {
  const data = await fetchF1<{ MRData: { total: string } }>(path, 1)
  return Number(data.MRData.total) || 0
}

/**
 * Career totals of one driver. Each number is one small request that only
 * asks the API for the "total" count (limit=1), not the full list.
 */
export async function getDriverCareer(driverId: string): Promise<DriverCareer | null> {
  const base = `drivers/${driverId}`
  const [info, seasons, entries, wins, p2, p3, poles] = await Promise.all([
    fetchF1<RawDriverResponse>(base),
    fetchF1<RawSeasonResponse>(`${base}/seasons`),
    countOf(`${base}/results`),
    countOf(`${base}/results/1`),
    countOf(`${base}/results/2`),
    countOf(`${base}/results/3`),
    countOf(`${base}/qualifying/1`),
  ])

  const rawDriver = info.MRData.DriverTable.Drivers[0]
  if (!rawDriver) return null
  const seasonList = seasons.MRData.SeasonTable.Seasons.map((s) => Number(s.season)).sort((a, b) => a - b)

  return {
    driver: mapDriver(rawDriver),
    seasons: seasonList,
    entries,
    wins,
    podiums: wins + p2 + p3,
    poles,
    // The API's qualifying data is only complete from 2003 onwards
    polesComplete: (seasonList[0] ?? 0) >= 2003,
  }
}

/**
 * The driver's final championship position in each season.
 * We load each season's full standings (the same request the Standings page uses),
 * so they are shared between drivers and cached: viewing a second driver from the
 * same era needs hardly any new requests.
 */
export async function getDriverSeasonResults(
  driverId: string,
  seasons: number[],
): Promise<{ rows: DriverSeasonResult[]; failedSeasons: number[] }> {
  // allSettled: if a few seasons fail to load, we still show the others
  const settled = await Promise.allSettled(
    seasons.map(async (season): Promise<DriverSeasonResult | null> => {
      const standings = await getDriverStandings(String(season))
      const s = standings.find((entry) => entry.driver.id === driverId)
      if (!s) return null
      return {
        season,
        position: s.position,
        positionText: s.positionText,
        points: s.points,
        wins: s.wins,
        teams: s.constructors,
      }
    }),
  )

  const rows: DriverSeasonResult[] = []
  const failedSeasons: number[] = []
  settled.forEach((result, i) => {
    if (result.status === 'rejected') failedSeasons.push(seasons[i])
    else if (result.value) rows.push(result.value)
  })
  // Nothing loaded at all: report it as an error (with a "Try again" button)
  if (rows.length === 0 && failedSeasons.length > 0) {
    const firstError = settled.find((r) => r.status === 'rejected') as PromiseRejectedResult
    throw firstError.reason
  }
  return { rows, failedSeasons }
}

/** The winner of every completed race of a season, by round number (one request). */
export async function getRaceWinners(season: string): Promise<Map<number, RaceResult>> {
  const data = await fetchF1<RawRaceResponse>(`${season}/results/1`)
  const winners = new Map<number, RaceResult>()
  for (const race of data.MRData.RaceTable.Races) {
    const winner = race.Results?.[0]
    if (winner) winners.set(Number(race.round), mapResult(winner))
  }
  return winners
}
