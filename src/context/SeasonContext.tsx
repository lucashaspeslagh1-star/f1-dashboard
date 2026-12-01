/**
 * Shares the selected season with every page.
 * The season selector in the navbar changes it; pages read it with useSeason().
 *
 * The choice is remembered in sessionStorage, so it survives a page reload
 * but a new visit (new browser tab) starts again at the current season.
 */
import { createContext, useMemo, useState, type ReactNode } from 'react'

export interface SeasonContextValue {
  season: string
  setSeason: (season: string) => void
  /** All selectable seasons, newest first */
  seasons: string[]
  currentYear: string
}

export const SeasonContext = createContext<SeasonContextValue | null>(null)

const FIRST_SEASON = 1950
const STORAGE_KEY = 'f1d-season'

function readStoredSeason(currentYear: string): string {
  try {
    const stored = sessionStorage.getItem(STORAGE_KEY)
    const year = Number(stored)
    if (stored && year >= FIRST_SEASON && year <= Number(currentYear)) return stored
  } catch {
    // sessionStorage unavailable (e.g. private mode): just use the default
  }
  return currentYear
}

export function SeasonProvider({ children }: { children: ReactNode }) {
  const currentYear = String(new Date().getFullYear())
  const [season, setSeasonState] = useState(() => readStoredSeason(currentYear))

  const value = useMemo(() => {
    const seasons: string[] = []
    for (let y = Number(currentYear); y >= FIRST_SEASON; y--) seasons.push(String(y))
    const setSeason = (next: string) => {
      setSeasonState(next)
      try {
        sessionStorage.setItem(STORAGE_KEY, next)
      } catch {
        // ignore
      }
    }
    return { season, setSeason, seasons, currentYear }
  }, [season, currentYear])

  return <SeasonContext.Provider value={value}>{children}</SeasonContext.Provider>
}
