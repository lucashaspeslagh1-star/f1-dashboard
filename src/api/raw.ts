/**
 * Shapes of the raw JSON returned by the Jolpica (Ergast-format) API.
 * Only the fields we actually use are listed. Note that numbers arrive as strings.
 */

export interface RawDateTime {
  date: string
  time?: string
}

export interface RawRace {
  season: string
  round: string
  url: string
  raceName: string
  Circuit: {
    circuitId: string
    circuitName: string
    Location: { locality: string; country: string }
  }
  date: string
  time?: string
  FirstPractice?: RawDateTime
  SecondPractice?: RawDateTime
  ThirdPractice?: RawDateTime
  Qualifying?: RawDateTime
  Sprint?: RawDateTime
  SprintQualifying?: RawDateTime
  /** Name used for sprint qualifying in 2023 */
  SprintShootout?: RawDateTime
  Results?: RawResult[]
  SprintResults?: RawResult[]
  QualifyingResults?: RawQualifyingResult[]
}

export interface RawQualifyingResult {
  number: string
  position: string
  Driver: RawDriver
  Constructor: RawConstructor
  Q1?: string
  Q2?: string
  Q3?: string
}

export interface RawDriver {
  driverId: string
  permanentNumber?: string
  code?: string
  url: string
  givenName: string
  familyName: string
  dateOfBirth?: string
  nationality: string
}

export interface RawConstructor {
  constructorId: string
  name: string
  nationality: string
}

export interface RawResult {
  position: string
  positionText: string
  points: string
  grid: string
  laps: string
  status: string
  Time?: { time: string }
  FastestLap?: { rank?: string }
  Driver: RawDriver
  Constructor: RawConstructor
}

export interface RawDriverStanding {
  position?: string
  positionText: string
  points: string
  wins: string
  Driver: RawDriver
  Constructors: RawConstructor[]
}

export interface RawConstructorStanding {
  position?: string
  positionText: string
  points: string
  wins: string
  Constructor: RawConstructor
}

export interface RawRaceResponse {
  /** Total number of matching items (also when `limit` returns fewer) */
  MRData: { total: string; RaceTable: { season: string; Races: RawRace[] } }
}

export interface RawDriverResponse {
  MRData: { total: string; DriverTable: { Drivers: RawDriver[] } }
}

export interface RawSeasonResponse {
  MRData: { total: string; SeasonTable: { Seasons: { season: string }[] } }
}

export interface RawStandingsResponse {
  MRData: {
    StandingsTable: {
      season: string
      StandingsLists: {
        season: string
        round: string
        DriverStandings?: RawDriverStanding[]
        ConstructorStandings?: RawConstructorStanding[]
      }[]
    }
  }
}
