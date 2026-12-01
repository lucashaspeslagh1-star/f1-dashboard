import { Crown } from 'lucide-react'
import type { ChampionshipRow } from './types'
import { cn } from '../../lib/cn'
import Flag from '../ui/Flag'

const ACCENTS = ['text-amber-300', 'text-zinc-300', 'text-orange-400']

/** Three highlighted cards for the top 3 of a championship. */
export default function TopThree({ rows, leaderLabel }: { rows: ChampionshipRow[]; leaderLabel: string }) {
  return (
    <div className="mb-6 grid gap-4 sm:grid-cols-3">
      {rows.slice(0, 3).map((row, i) => (
        <div
          key={row.id}
          className={cn(
            'relative animate-fade-up overflow-hidden rounded-2xl border bg-carbon-900/80 p-5',
            i === 0 ? 'border-amber-300/25' : 'border-white/[0.06]',
          )}
          style={{ animationDelay: `${i * 80}ms` }}
        >
          <div
            className="pointer-events-none absolute inset-0 opacity-15"
            style={{ background: `radial-gradient(circle at 100% 0%, ${row.color}, transparent 65%)` }}
          />
          <div className="absolute inset-x-0 top-0 h-1" style={{ backgroundColor: row.color }} />
          <div className="relative">
            <div className="flex items-center justify-between">
              <span className={cn('text-4xl font-black italic leading-none', ACCENTS[i])}>P{i + 1}</span>
              {i === 0 && (
                <span className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-widest text-amber-300">
                  <Crown className="size-3.5" /> {leaderLabel}
                </span>
              )}
            </div>
            <p className="mt-4 truncate text-sm text-zinc-400">{row.firstName ?? ' '}</p>
            <p className="truncate text-2xl font-black uppercase leading-tight">{row.name}</p>
            <p className="mt-1 flex items-center gap-2 truncate text-xs text-zinc-500">
              <Flag nationality={row.nationality} className="h-3 w-4" />
              {row.teams.length ? row.teams.map((t) => t.name).join(' / ') : row.nationality}
            </p>
            <div className="mt-4 flex items-end justify-between border-t border-white/5 pt-3">
              <div>
                <p className="text-3xl font-black tabular-nums leading-none">{row.points}</p>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">Points</p>
              </div>
              <div className="text-right text-xs text-zinc-400">
                <p>
                  <span className="font-bold text-white">{row.wins}</span> wins
                </p>
                {row.podiums !== undefined && (
                  <p>
                    <span className="font-bold text-white">{row.podiums}</span> podiums
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
