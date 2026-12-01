import { ChevronDown } from 'lucide-react'
import { useSeason } from '../../hooks/useSeason'

/** Dropdown to pick a season (1950 → this year). */
export default function SeasonSelect() {
  const { season, setSeason, seasons } = useSeason()
  return (
    <label className="relative flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
      Season
      <span className="relative">
        <select
          value={season}
          onChange={(e) => setSeason(e.target.value)}
          className="cursor-pointer appearance-none rounded-lg border border-white/10 bg-carbon-800 py-1.5 pl-3 pr-8 text-sm font-bold text-white transition hover:border-f1-red/50 focus:border-f1-red focus:outline-none"
        >
          {seasons.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2 top-1/2 size-4 -translate-y-1/2 text-zinc-400" />
      </span>
    </label>
  )
}
