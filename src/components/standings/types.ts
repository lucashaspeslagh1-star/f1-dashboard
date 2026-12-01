/**
 * One row of a championship table. Driver and constructor standings are both
 * converted into this shape, so the same components can show either.
 */
export interface ChampionshipRow {
  id: string
  position: number | null
  positionText: string
  /** e.g. "Max" (drivers only) */
  firstName?: string
  /** e.g. "Verstappen" or "Ferrari" */
  name: string
  /** Driver code like "VER" (drivers only) */
  code?: string | null
  nationality: string
  /** Team(s) of a driver this season; empty for constructors */
  teams: { id: string; name: string }[]
  points: number
  wins: number
  /** undefined while the extra statistics are still loading */
  podiums?: number
  poles?: number
  color: string
}
