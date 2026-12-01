import { useContext } from 'react'
import { SeasonContext } from '../context/SeasonContext'

/** Read (and change) the season selected in the navbar. */
export function useSeason() {
  const ctx = useContext(SeasonContext)
  if (!ctx) throw new Error('useSeason must be used inside <SeasonProvider>')
  return ctx
}
