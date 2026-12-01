/**
 * App-wide TypeScript types.
 *
 * The raw API returns everything as strings in a deeply nested format.
 * We convert ("normalise") that into these clean, simple shapes in
 * src/api/f1.ts, so the rest of the app never has to deal with the raw format.
 */

export type SessionKey =
  | 'FP1'
  | 'FP2'
  | 'FP3'
  | 'SprintQualifying'
  | 'Sprint'
  | 'Qualifying'
  | 'Race'

export interface Session {
  key: SessionKey
  /** Human readable name, e.g. "Free Practice 1" */
  label: string
  /** Short name, e.g. "FP1" */
  shortLabel: string
  /** Date as given by the API (YYYY-MM-DD, UTC) */
  date: string
  /** Exact start time, or null when the API has no time (older seasons) */
  start: Date | null
}

export interface Race {
  season: string
  round: number
  name: string
  circuitId: string
  circuitName: string
  locality: string
  country: string
  /** Race day (YYYY-MM-DD, UTC) */
  date: string
  /** Race start, or null when unknown */
  start: Date | null
  /** All sessions of the weekend, in chronological order */
  sessions: Session[]
  isSprintWeekend: boolean
  wikiUrl: string
}

export interface Driver {
  id: string
  code: string | null
  number: string | null
  givenName: string
  familyName: string
  fullName: string
  nationality: string
  dateOfBirth: string | null
  wikiUrl: string
}

export interface Constructor {
  id: string
  name: string
  nationality: string
}

export interface DriverStanding {
  position: number | null
  positionText: string
  points: number
  wins: number
  driver: Driver
  constructors: Constructor[]
}

export interface ConstructorStanding {
  position: number | null
  positionText: string
  points: number
  wins: number
  constructor: Constructor
}

export interface RaceResult {
  position: number | null
  positionText: string
  points: number
  grid: number | null
  laps: number
  status: string
  /** Race time for the winner, gap for others (e.g. "+5.123") */
  time: string | null
  driver: Driver
  constructor: Constructor
  fastestLapRank: number | null
}

export interface QualifyingResult {
  position: number | null
  driver: Driver
  constructor: Constructor
  q1: string | null
  q2: string | null
  q3: string | null
}

/** Podiums & poles per driver/team (keys are driverId / constructorId). */
export interface SeasonStats {
  /** Number of races with a result so far */
  roundsCompleted: number
  /** False for old seasons where the API has no qualifying data */
  hasQualifyingData: boolean
  driverPodiums: Map<string, number>
  driverPoles: Map<string, number>
  constructorPodiums: Map<string, number>
  constructorPoles: Map<string, number>
}

export interface RaceWithResults {
  race: Race
  results: RaceResult[]
}

/** A driver as listed for one season (Drivers page grid). */
export interface SeasonDriver {
  driver: Driver
  /** Team(s) the driver raced for that season (may be empty before the first race) */
  teams: Constructor[]
  position: number | null
  positionText: string | null
  points: number
  wins: number
}

/** Career totals of a driver (all seasons, Grand Prix only). */
export interface DriverCareer {
  driver: Driver
  /** All seasons the driver entered, oldest first */
  seasons: number[]
  /** Number of Grand Prix entries */
  entries: number
  wins: number
  podiums: number
  poles: number
  /** False when the career started before 2003: older qualifying data is incomplete */
  polesComplete: boolean
}

/** The driver's final championship result in one season. */
export interface DriverSeasonResult {
  season: number
  position: number | null
  positionText: string
  points: number
  wins: number
  teams: Constructor[]
}

export type SessionStatus = 'completed' | 'live' | 'upcoming'
export type WeekendStatus = 'completed' | 'live' | 'this-weekend' | 'upcoming'
