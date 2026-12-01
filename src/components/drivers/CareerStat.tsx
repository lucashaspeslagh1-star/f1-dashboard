import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'
import Card from '../ui/Card'

interface Props {
  icon: LucideIcon
  label: string
  value: ReactNode
  hint?: ReactNode
  highlight?: boolean
  delay?: number
}

/** One big number in the career statistics grid. */
export default function CareerStat({ icon: Icon, label, value, hint, highlight, delay = 0 }: Props) {
  return (
    <Card
      className={cn('animate-fade-up p-5', highlight && 'border-amber-300/25 bg-amber-300/[0.04]')}
      style={{ animationDelay: `${delay}ms` }}
    >
      <Icon className={cn('size-5', highlight ? 'text-amber-300' : 'text-f1-red')} />
      <p className="mt-3 text-3xl font-black tabular-nums sm:text-4xl">{value}</p>
      <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">{label}</p>
      {hint && <p className="mt-1 text-[11px] text-zinc-500">{hint}</p>}
    </Card>
  )
}
