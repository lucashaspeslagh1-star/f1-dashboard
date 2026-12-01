import { Link } from 'react-router-dom'
import { ArrowUpRight, Clock, MapPin, Trophy } from 'lucide-react'
import type { Race, RaceResult, WeekendStatus } from '../../types/f1'
import { findNextSession, weekendDateRange } from '../../lib/sessions'
import { formatDayDate, formatTime, timeZoneName } from '../../lib/time'
import { teamColor } from '../../lib/teams'
import { cn } from '../../lib/cn'
import Flag from '../ui/Flag'
import StatusBadge from '../ui/StatusBadge'
import SprintBadge from '../ui/SprintBadge'

interface Props {
  race: Race
  status: WeekendStatus
  /** Winner of the race, when it has been held */
  winner?: RaceResult
  /** True for the first weekend that isn't completed yet */
  isNext: boolean
  now: Date
  /** Position in the list, used to stagger the fade-in animation */
  index: number
}

/** One race weekend in the calendar grid. The whole card links to the weekend page. */
export default function RaceCard({ race, status, winner, isNext, now, index }: Props) {
  const nextSession = isNext ? findNextSession(race, now) : undefined
  const completed = status === 'completed'

  return (
    <Link
      to={`/season/${race.round}`}
      className={cn(
        'group relative flex animate-fade-up flex-col overflow-hidden rounded-2xl border bg-carbon-900/80 p-5 transition duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-black/40',
        isNext
          ? 'border-f1-red/50 shadow-lg shadow-f1-red/10'
          : 'border-white/[0.06] hover:border-f1-red/30',
        completed && 'opacity-80 hover:opacity-100',
      )}
      style={{ animationDelay: `${Math.min(index, 12) * 40}ms` }}
    >
      {isNext && <div className="absolute inset-x-0 top-0 h-1 bg-f1-red" />}

      {/* Top row: round number + badges */}
      <div className="flex items-start justify-between gap-3">
        <span className="text-4xl font-black italic leading-none text-white/10 transition-colors group-hover:text-f1-red/40">
          {String(race.round).padStart(2, '0')}
        </span>
        <div className="flex flex-wrap justify-end gap-1.5">
          {race.isSprintWeekend && <SprintBadge />}
          {isNext && status === 'upcoming' ? (
            <span className="rounded-full bg-f1-red px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
              Next
            </span>
          ) : (
            <StatusBadge status={status} />
          )}
        </div>
      </div>

      {/* Race name + location */}
      <h3 className="mt-3 flex items-center gap-2 text-lg font-black uppercase leading-tight">
        <Flag country={race.country} className="h-4 w-6" />
        <span className="min-w-0 flex-1">{race.name}</span>
        <ArrowUpRight className="size-4 shrink-0 text-zinc-600 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-f1-red" />
      </h3>
      <p className="mt-1 flex items-center gap-1.5 truncate text-sm text-zinc-400">
        <MapPin className="size-3.5 shrink-0 text-zinc-600" />
        <span className="truncate">
          {race.circuitName} · {race.locality}
        </span>
      </p>

      <p className="mt-3 text-sm font-bold tabular-nums text-zinc-200">{weekendDateRange(race)}</p>

      {/* Bottom: winner when completed, otherwise the start time */}
      <div className="mt-auto border-t border-white/5 pt-3 text-sm">
        <div className="mt-1">
          {completed && winner ? (
            <p className="flex items-center gap-2">
              <Trophy className="size-4 shrink-0 text-amber-300" />
              <span className="h-4 w-1 shrink-0 rounded-full" style={{ backgroundColor: teamColor(winner.constructor.id) }} />
              <span className="truncate font-bold">{winner.driver.fullName}</span>
              <span className="truncate text-xs text-zinc-500">{winner.constructor.name}</span>
            </p>
          ) : nextSession?.start ? (
            <p className="flex items-center gap-2 text-zinc-300">
              <Clock className="size-4 shrink-0 text-f1-red" />
              <span>
                {nextSession.label}: <strong className="text-white">{formatDayDate(nextSession.start)}</strong>{' '}
                {formatTime(nextSession.start)} {timeZoneName(nextSession.start)}
              </span>
            </p>
          ) : race.start ? (
            <p className="flex items-center gap-2 text-zinc-400">
              <Clock className="size-4 shrink-0 text-zinc-600" />
              Race: {formatDayDate(race.start)} · {formatTime(race.start)} {timeZoneName(race.start)}
            </p>
          ) : (
            <p className="text-zinc-500">{completed ? 'Result not available' : 'Time to be confirmed'}</p>
          )}
        </div>
      </div>
    </Link>
  )
}
