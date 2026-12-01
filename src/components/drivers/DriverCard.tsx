import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import type { SeasonDriver } from '../../types/f1'
import { teamColor } from '../../lib/teams'
import { ageOn, birthYear } from '../../lib/age'
import Flag from '../ui/Flag'
import DriverPhoto from './DriverPhoto'

interface Props {
  entry: SeasonDriver
  photoUrl: string | null
  season: string
  isCurrentSeason: boolean
  index: number
}

/** Driver tile in the grid. Links to the full driver profile. */
export default function DriverCard({ entry, photoUrl, season, isCurrentSeason, index }: Props) {
  const { driver, teams } = entry
  const team = teams[teams.length - 1]
  const color = teamColor(team?.id)

  // Current season: age today. Past season: age during that season (on 1 July).
  const age = driver.dateOfBirth
    ? ageOn(driver.dateOfBirth, isCurrentSeason ? new Date() : new Date(Number(season), 6, 1))
    : null

  return (
    <Link
      to={`/drivers/${driver.id}`}
      className="group relative flex animate-fade-up flex-col overflow-hidden rounded-2xl border border-white/[0.06] bg-carbon-900/80 transition duration-300 hover:-translate-y-1 hover:border-white/15 hover:shadow-2xl hover:shadow-black/40"
      style={{ animationDelay: `${Math.min(index, 12) * 35}ms` }}
    >
      <div className="absolute inset-x-0 top-0 z-10 h-1" style={{ backgroundColor: color }} />

      {/* Photo area with big driver number */}
      <div className="relative h-44">
        <span className="absolute right-3 top-2 z-0 text-6xl font-black italic leading-none text-white/10">
          {driver.number ?? ''}
        </span>
        <DriverPhoto
          photoUrl={photoUrl}
          givenName={driver.givenName}
          familyName={driver.familyName}
          color={color}
          className="absolute inset-0"
        />
        {entry.positionText && (
          <span className="absolute left-3 top-3 rounded-md bg-black/60 px-2 py-0.5 text-xs font-bold tabular-nums backdrop-blur">
            P{entry.positionText}
          </span>
        )}
        <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-carbon-900 to-transparent" />
      </div>

      {/* Info */}
      <div className="flex flex-1 flex-col p-4 pt-2">
        <p className="truncate text-sm text-zinc-400">{driver.givenName}</p>
        <p className="flex items-center gap-2">
          <span className="truncate text-xl font-black uppercase leading-tight">{driver.familyName}</span>
          <ArrowUpRight className="ml-auto size-4 shrink-0 text-zinc-600 transition group-hover:text-f1-red" />
        </p>
        <p className="mt-1 flex items-center gap-2 truncate text-xs text-zinc-400">
          <Flag nationality={driver.nationality} className="h-3 w-4" />
          {driver.nationality}
          {age !== null && driver.dateOfBirth && (
            <span className="text-zinc-500">
              · {isCurrentSeason ? `${age} yrs` : `${age} in ${season}`} · b. {birthYear(driver.dateOfBirth)}
            </span>
          )}
        </p>
        <p className="mt-1 truncate text-xs font-semibold" style={{ color }}>
          {teams.length ? teams.map((t) => t.name).join(' / ') : 'Team not yet known'}
        </p>

        <div className="mt-auto grid grid-cols-3 gap-2 border-t border-white/5 pt-3 text-center">
          <div>
            <p className="font-black tabular-nums">{driver.number ?? '–'}</p>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Number</p>
          </div>
          <div>
            <p className="font-black tabular-nums">{entry.points}</p>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Points</p>
          </div>
          <div>
            <p className="font-black tabular-nums">{entry.wins}</p>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Wins</p>
          </div>
        </div>
      </div>
    </Link>
  )
}
