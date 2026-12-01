import { Link } from 'react-router-dom'
import { ChevronRight, Flag as FlagIcon } from 'lucide-react'
import type { Race } from '../../types/f1'
import { useNow } from '../../hooks/useNow'
import { getWeekendStatus, weekendDateRange } from '../../lib/sessions'
import Flag from '../ui/Flag'
import SprintBadge from '../ui/SprintBadge'
import EmptyState from '../ui/EmptyState'

/** The next few race weekends after the one shown in the hero. */
export default function UpcomingRaces({ races, limit = 5 }: { races: Race[]; limit?: number }) {
  const now = useNow(60_000)
  const remaining = races.filter((r) => getWeekendStatus(r, now) !== 'completed')
  // Skip the next race (it's already in the hero), unless it's the only one left
  const isFinale = remaining.length === 1
  const upcoming = isFinale ? remaining : remaining.slice(1, 1 + limit)

  if (upcoming.length === 0) {
    return <EmptyState icon={FlagIcon} message="No more races this season." />
  }

  return (
    <>
    {isFinale && (
      <p className="border-b border-white/5 px-5 py-3 text-xs font-semibold uppercase tracking-widest text-amber-300">
        Season finale – final round
      </p>
    )}
    <ul className="divide-y divide-white/5">
      {upcoming.map((race) => (
        <li key={race.round}>
          <Link
            to={`/season/${race.round}`}
            className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-white/[0.04]"
          >
            <span className="flex size-10 shrink-0 flex-col items-center justify-center rounded-lg bg-white/5 leading-none ring-1 ring-white/10 transition group-hover:ring-f1-red/40">
              <span className="text-[9px] font-semibold uppercase text-zinc-500">Rd</span>
              <span className="text-sm font-black">{race.round}</span>
            </span>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 truncate font-bold">
                <Flag country={race.country} />
                <span className="truncate">{race.name}</span>
              </p>
              <p className="mt-0.5 truncate text-xs text-zinc-500">{race.circuitName}</p>
            </div>
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold tabular-nums text-zinc-200">{weekendDateRange(race)}</p>
              {race.isSprintWeekend && <div className="mt-1"><SprintBadge /></div>}
            </div>
            <ChevronRight className="size-4 shrink-0 text-zinc-600 transition group-hover:translate-x-0.5 group-hover:text-f1-red" />
          </Link>
        </li>
      ))}
    </ul>
    </>
  )
}
