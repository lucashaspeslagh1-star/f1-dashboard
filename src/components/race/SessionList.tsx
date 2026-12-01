import type { Race } from '../../types/f1'
import { getSessionStatus } from '../../lib/sessions'
import { dateOnly, formatDayDate, formatTime, timeZoneName } from '../../lib/time'
import { cn } from '../../lib/cn'
import StatusBadge from '../ui/StatusBadge'

interface Props {
  race: Race
  now: Date
}

/**
 * All sessions of a race weekend with their Belgian date/time and status.
 * Reusable: used on the homepage now and on the Season page later.
 */
export default function SessionList({ race, now }: Props) {
  // The first session that is not finished yet gets highlighted
  const highlightIndex = race.sessions.findIndex((s) => getSessionStatus(s, now) !== 'completed')

  return (
    <ol className="space-y-2">
      {race.sessions.map((session, i) => {
        const status = getSessionStatus(session, now)
        const day = session.start ?? dateOnly(session.date)
        const isRace = session.key === 'Race'
        return (
          <li
            key={session.key}
            className={cn(
              'flex items-center gap-3 rounded-xl border-l-2 bg-white/[0.03] px-3 py-3 transition-colors sm:px-4',
              i === highlightIndex ? 'border-f1-red bg-white/[0.06]' : 'border-transparent',
              status === 'completed' && 'opacity-60',
            )}
          >
            <div className="w-16 shrink-0 text-xs sm:w-20 font-semibold uppercase tracking-wider text-zinc-500">
              {formatDayDate(day)}
            </div>
            <div className={cn('min-w-0 flex-1 font-semibold', isRace && 'text-white')}>
              {session.label}
            </div>
            <div className="text-right tabular-nums">
              {session.start ? (
                <span className="font-bold">
                  {formatTime(session.start)}
                  <span className="ml-1 text-[10px] font-semibold text-zinc-500">{timeZoneName(session.start)}</span>
                </span>
              ) : (
                <span className="text-xs text-zinc-500">{status === 'completed' ? 'Time n/a' : 'Time TBC'}</span>
              )}
            </div>
            {/* Full badge on larger screens, a small coloured dot on phones */}
            <div className="hidden sm:block">
              <StatusBadge status={status} />
            </div>
            <span
              className={cn(
                'size-2 shrink-0 rounded-full sm:hidden',
                status === 'live' && 'animate-pulse-dot bg-f1-red',
                status === 'completed' && 'bg-emerald-400',
                status === 'upcoming' && 'bg-zinc-600',
              )}
              aria-label={status}
            />
          </li>
        )
      })}
    </ol>
  )
}
