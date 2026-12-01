/** Race control messages (flags, safety car, penalties…) up to the current time. */
import { Flag, ShieldAlert } from 'lucide-react'
import type { RaceSnapshot } from '../engine/types'
import { cn } from '../../lib/cn'
import { clockTime } from './format'

const FLAG_DOT: Record<string, string> = {
  GREEN: 'bg-green-500',
  YELLOW: 'bg-yellow-400',
  'DOUBLE YELLOW': 'bg-yellow-400',
  RED: 'bg-red-500',
  CHEQUERED: 'bg-white',
  CLEAR: 'bg-green-400',
}

export default function RaceControlFeed({ snapshot, className }: { snapshot: RaceSnapshot; className?: string }) {
  return (
    <div className={cn('flex min-h-0 flex-col overflow-hidden rounded-xl bg-black/75 shadow-2xl ring-1 ring-white/10 backdrop-blur-md', className)}>
      <p className="flex items-center gap-2 border-b border-white/10 px-3 py-2 text-xs font-black uppercase tracking-widest">
        <ShieldAlert className="size-3.5 text-f1-red" /> Race control
      </p>
      <ul className="min-h-0 flex-1 divide-y divide-white/5 overflow-y-auto text-xs">
        {snapshot.messages.length === 0 && <li className="px-3 py-4 text-center text-zinc-500">No messages yet</li>}
        {snapshot.messages.map((m, i) => (
          <li key={`${m.time}-${i}`} className="flex gap-2 px-3 py-1.5">
            <span className="w-12 shrink-0 pt-px text-[10px] tabular-nums text-zinc-500">{snapshot.mode === 'demo' ? '—' : clockTime(m.time).slice(0, 5)}</span>
            {m.flag && FLAG_DOT[m.flag] ? (
              <span className={cn('mt-1 size-2 shrink-0 rounded-full', FLAG_DOT[m.flag])} />
            ) : m.category === 'SafetyCar' ? (
              <span className="mt-0.5 shrink-0 rounded bg-amber-400 px-1 text-[8px] font-black text-black">SC</span>
            ) : (
              <Flag className="mt-0.5 size-3 shrink-0 text-zinc-600" />
            )}
            <span className="text-zinc-200">{m.message}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
