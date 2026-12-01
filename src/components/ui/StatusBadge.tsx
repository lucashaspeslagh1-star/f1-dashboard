import { CheckCircle2, Clock } from 'lucide-react'
import type { SessionStatus, WeekendStatus } from '../../types/f1'
import { cn } from '../../lib/cn'

type Status = SessionStatus | WeekendStatus

const STYLES: Record<Status, string> = {
  live: 'bg-f1-red text-white',
  'this-weekend': 'bg-amber-400/15 text-amber-300 ring-1 ring-amber-400/30',
  upcoming: 'bg-white/5 text-zinc-300 ring-1 ring-white/10',
  completed: 'bg-emerald-400/10 text-emerald-300 ring-1 ring-emerald-400/20',
}

const LABELS: Record<Status, string> = {
  live: 'Live',
  'this-weekend': 'This weekend',
  upcoming: 'Upcoming',
  completed: 'Completed',
}

export default function StatusBadge({ status, className }: { status: Status; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider',
        STYLES[status],
        className,
      )}
    >
      {status === 'live' && <span className="size-1.5 animate-pulse-dot rounded-full bg-white" />}
      {status === 'completed' && <CheckCircle2 className="size-3" />}
      {(status === 'upcoming' || status === 'this-weekend') && <Clock className="size-3" />}
      {LABELS[status]}
    </span>
  )
}
