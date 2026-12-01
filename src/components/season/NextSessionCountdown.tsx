import { CheckCircle2 } from 'lucide-react'
import type { Race } from '../../types/f1'
import { useNow } from '../../hooks/useNow'
import { findNextSession, getSessionStatus } from '../../lib/sessions'
import { formatDayDate, formatTime, timeZoneName } from '../../lib/time'
import Countdown from '../home/Countdown'

/**
 * Countdown to the next session of a weekend. Has its own 1-second timer,
 * so only this small component re-renders every second (not the whole page).
 */
export default function NextSessionCountdown({ race }: { race: Race }) {
  const now = useNow(1000)
  const next = findNextSession(race, now)

  if (!next) {
    return (
      <p className="flex items-center gap-2 text-lg font-bold text-emerald-300">
        <CheckCircle2 className="size-5" /> Weekend completed
      </p>
    )
  }

  if (getSessionStatus(next, now) === 'live') {
    return (
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">On track now</p>
        <p className="mt-2 flex items-center gap-3 text-3xl font-black uppercase italic">
          <span className="size-3 animate-pulse-dot rounded-full bg-f1-red" /> {next.label}
        </p>
      </div>
    )
  }

  if (!next.start) {
    return <p className="text-zinc-400">Next: {next.label} – time to be confirmed</p>
  }

  return (
    <div>
      <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-zinc-500">
        Next up: <span className="text-white">{next.label}</span>
      </p>
      <Countdown target={next.start} now={now} />
      <p className="mt-3 text-sm text-zinc-400">
        {formatDayDate(next.start)} at <strong className="text-white">{formatTime(next.start)}</strong>{' '}
        {timeZoneName(next.start)}
      </p>
    </div>
  )
}
