import { Zap } from 'lucide-react'
import { cn } from '../../lib/cn'

export type CalendarFilter = 'all' | 'upcoming' | 'completed'

interface Props {
  filter: CalendarFilter
  onFilterChange: (filter: CalendarFilter) => void
  sprintOnly: boolean
  onSprintOnlyChange: (value: boolean) => void
  counts: Record<CalendarFilter, number>
}

const OPTIONS: { value: CalendarFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'completed', label: 'Completed' },
]

/** Tabs to filter the calendar + a "sprint weekends only" toggle. */
export default function CalendarFilters({ filter, onFilterChange, sprintOnly, onSprintOnlyChange, counts }: Props) {
  return (
    <div className="mb-6 flex flex-wrap items-center gap-3">
      <div className="inline-flex rounded-xl bg-carbon-900 p-1 ring-1 ring-white/[0.06]" role="tablist">
        {OPTIONS.map((o) => (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={filter === o.value}
            onClick={() => onFilterChange(o.value)}
            className={cn(
              'rounded-lg px-3 py-1.5 text-sm font-semibold transition sm:px-4',
              filter === o.value ? 'bg-f1-red text-white shadow' : 'text-zinc-400 hover:text-white',
            )}
          >
            {o.label}
            <span className={cn('ml-1.5 text-xs tabular-nums', filter === o.value ? 'text-white/70' : 'text-zinc-600')}>
              {counts[o.value]}
            </span>
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => onSprintOnlyChange(!sprintOnly)}
        aria-pressed={sprintOnly}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold ring-1 transition',
          sprintOnly
            ? 'bg-violet-500/15 text-violet-300 ring-violet-400/40'
            : 'text-zinc-400 ring-white/[0.06] hover:text-white',
        )}
      >
        <Zap className="size-4" /> Sprint weekends only
      </button>
    </div>
  )
}
