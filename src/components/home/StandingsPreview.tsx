import { Crown } from 'lucide-react'
import Flag from '../ui/Flag'

/** One row of a standings table, independent of drivers vs. constructors. */
export interface StandingEntry {
  id: string
  positionText: string
  /** First line, e.g. "Max" or "" for teams */
  firstName?: string
  /** Main name, e.g. "Verstappen" or "Ferrari" */
  name: string
  /** Second line, e.g. team name */
  detail: string
  nationality?: string
  points: number
  wins: number
  color: string
}

interface Props {
  entries: StandingEntry[]
  /** "Leader" label, e.g. "Championship leader" or "Champion" */
  leaderLabel: string
}

/**
 * Championship top 3: the leader is shown big, P2 and P3 below
 * with their gap to the leader.
 */
export default function StandingsPreview({ entries, leaderLabel }: Props) {
  const [leader, ...rest] = entries.slice(0, 3)
  if (!leader) return null

  return (
    <div>
      {/* Leader */}
      <div className="relative overflow-hidden p-5 sm:p-6">
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{ background: `radial-gradient(circle at 100% 0%, ${leader.color}, transparent 60%)` }}
        />
        <div className="relative flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-amber-300">
              <Crown className="size-3.5" /> {leaderLabel}
            </p>
            <div className="mt-2 flex items-center gap-3">
              <span className="h-10 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: leader.color }} />
              <div className="min-w-0">
                {leader.firstName && <p className="truncate text-sm text-zinc-400">{leader.firstName}</p>}
                <p className="truncate text-2xl font-black uppercase leading-tight sm:text-3xl">{leader.name}</p>
              </div>
            </div>
            <p className="mt-2 flex items-center gap-2 text-sm text-zinc-400">
              {leader.nationality && <Flag nationality={leader.nationality} />}
              {leader.detail}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-4xl font-black tabular-nums leading-none sm:text-5xl">{leader.points}</p>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-zinc-500">Points</p>
            <p className="mt-2 text-sm text-zinc-300">
              {leader.wins} {leader.wins === 1 ? 'win' : 'wins'}
            </p>
          </div>
        </div>
      </div>

      {/* P2 & P3 */}
      <ul className="divide-y divide-white/5 border-t border-white/5">
        {rest.map((entry) => (
          <li key={entry.id} className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-white/[0.03] sm:px-6">
            <span className="w-6 text-lg font-black tabular-nums text-zinc-500">{entry.positionText}</span>
            <span className="h-8 w-1 shrink-0 rounded-full" style={{ backgroundColor: entry.color }} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold uppercase">
                {entry.firstName && <span className="font-normal normal-case text-zinc-400">{entry.firstName} </span>}
                {entry.name}
              </p>
              <p className="flex items-center gap-2 truncate text-xs text-zinc-500">
                {entry.nationality && <Flag nationality={entry.nationality} className="h-3 w-4" />}
                {entry.detail}
              </p>
            </div>
            <div className="text-right">
              <p className="font-bold tabular-nums">{entry.points} pts</p>
              <p className="text-xs tabular-nums text-zinc-500">−{leader.points - entry.points}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
