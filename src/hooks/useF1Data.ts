/**
 * Ready-to-use React hooks for each kind of F1 data.
 * Usage in a component:  const { data, loading, error } = useSchedule('2026')
 */
import {
  getConstructorStandings,
  getDriverStandings,
  getLatestResult,
  getQualifyingResults,
  getRaceResults,
  getRaceWinners,
  getDriverCareer,
  getDriverSeasonResults,
  getSchedule,
  getSeasonDrivers,
  getSeasonStats,
  getSprintResults,
} from '../api/f1'
import { getHeadshots } from '../api/openf1'
import { useAsync } from './useAsync'

export const useSeasonDrivers = (season: string) => useAsync(() => getSeasonDrivers(season), [season])

export const useHeadshots = () => useAsync(() => getHeadshots(), [])

export const useDriverCareer = (driverId: string) => useAsync(() => getDriverCareer(driverId), [driverId])

/** Season-by-season results; waits until the list of seasons is known. */
export const useDriverSeasonResults = (driverId: string, seasons: number[] | undefined) =>
  useAsync(
    () => (seasons ? getDriverSeasonResults(driverId, seasons) : new Promise<never>(() => {})),
    [driverId, seasons?.join(',')],
  )

export const useSeasonStats = (season: string) => useAsync(() => getSeasonStats(season), [season])

export const useRaceWinners = (season: string) => useAsync(() => getRaceWinners(season), [season])

export const useRaceResults = (season: string, round: number) =>
  useAsync(() => getRaceResults(season, round), [season, round])

export const useSprintResults = (season: string, round: number) =>
  useAsync(() => getSprintResults(season, round), [season, round])

export const useQualifyingResults = (season: string, round: number) =>
  useAsync(() => getQualifyingResults(season, round), [season, round])

export const useSchedule = (season: string) => useAsync(() => getSchedule(season), [season])

export const useDriverStandings = (season: string) => useAsync(() => getDriverStandings(season), [season])

export const useConstructorStandings = (season: string) =>
  useAsync(() => getConstructorStandings(season), [season])

export const useLatestResult = (season: string) => useAsync(() => getLatestResult(season), [season])
