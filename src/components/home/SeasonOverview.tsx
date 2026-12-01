import { CheckCircle2, Flag, Hourglass, Zap, type LucideIcon } from 'lucide-react'
import type { Race } from '../../types/f1'
import { useNow } from '../../hooks/useNow'
import { getWeekendStatus } from '../../lib/sessions'
import Card from '../ui/Card'

interface StatProps {
  icon: LucideIcon
  label: string
  value: number | string
  delay: number
}

function Stat({ icon: Icon, label, value, delay }: StatProps) {
  return (
    <Card
      className="group animate-fade-up p-5 transition duration-300 hover:-translate-y-0.5 hover:border-f1-red/30"
      style={{ animationDelay: `${delay}ms` }}
    >
      <Icon className="size-5 text-f1-red transition-transform duration-300 group-hover:scale-110" />
      <p className="mt-3 text-3xl font-black tabular-nums">{value}</p>
      <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">{label}</p>
    </Card>
  )
}

/** Key numbers of the season, all calculated from the real calendar. */
export default function SeasonOverview({ races }: { races: Race[] }) {
  const now = useNow(60_000)
  const completed = races.filter((r) => getWeekendStatus(r, now) === 'completed').length
  const sprints = races.filter((r) => r.isSprintWeekend).length
  const progress = races.length ? Math.round((completed / races.length) * 100) : 0

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon={Flag} label="Grands Prix" value={races.length} delay={0} />
        <Stat icon={CheckCircle2} label="Completed" value={completed} delay={60} />
        <Stat icon={Hourglass} label="Remaining" value={races.length - completed} delay={120} />
        <Stat icon={Zap} label="Sprint weekends" value={sprints} delay={180} />
      </div>
      <Card className="p-5">
        <div className="mb-2 flex justify-between text-xs font-semibold uppercase tracking-wider text-zinc-500">
          <span>Season progress</span>
          <span className="text-zinc-300">{progress}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-white/5">
          <div
            className="h-full rounded-full bg-gradient-to-r from-f1-red/70 to-f1-red transition-[width] duration-1000"
            style={{ width: `${progress}%` }}
          />
        </div>
      </Card>
    </div>
  )
}
