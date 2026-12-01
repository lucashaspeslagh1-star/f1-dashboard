import { Link } from 'react-router-dom'
import type { ChampionshipRow } from './types'
import { cn } from '../../lib/cn'
import Flag from '../ui/Flag'

interface Props {
  rows: ChampionshipRow[]
  /** Show the "Team" column (drivers' championship) */
  showTeams: boolean
  /** False for seasons without qualifying data: poles column shows "–" */
  hasPoles: boolean
}

/** Shows a number (zeros dimmed), or a dash while loading / when unknown. */
const stat = (value: number | undefined) =>
  value === undefined ? <span className="text-zinc-600">–</span> : value === 0 ? <span className="text-zinc-600">0</span> : value

/** Full championship table with points bars and gaps. */
export default function ChampionshipTable({ rows, showTeams, hasPoles }: Props) {
  const leaderPoints = rows[0]?.points ?? 0

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[22rem] text-sm">
        <thead>
          <tr className="border-b border-white/5 text-left text-[11px] uppercase tracking-wider text-zinc-500">
            <th className="w-12 px-4 py-3 font-semibold">Pos</th>
            <th className="py-3 font-semibold">{showTeams ? 'Driver' : 'Team'}</th>
            {showTeams && <th className="hidden py-3 font-semibold md:table-cell">Team</th>}
            <th className="px-2 py-3 text-right font-semibold">Wins</th>
            <th className="hidden px-2 py-3 text-right font-semibold sm:table-cell">Podiums</th>
            <th className="hidden px-2 py-3 text-right font-semibold sm:table-cell">Poles</th>
            <th className="hidden px-2 py-3 text-right font-semibold lg:table-cell">Gap</th>
            <th className="px-4 py-3 text-right font-semibold">Points</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {rows.map((row, i) => {
            const share = leaderPoints > 0 ? (row.points / leaderPoints) * 100 : 0
            const gap = leaderPoints - row.points
            return (
              <tr
                key={row.id}
                className="animate-fade-up transition-colors hover:bg-white/[0.03]"
                style={{ animationDelay: `${Math.min(i, 15) * 25}ms` }}
              >
                <td
                  className={cn(
                    'px-4 py-3 text-base font-black tabular-nums',
                    row.position === 1 ? 'text-amber-300' : row.position === 2 ? 'text-zinc-300' : row.position === 3 ? 'text-orange-400' : 'text-zinc-500',
                  )}
                >
                  {row.positionText}
                </td>
                <td className="py-3 pr-2">
                  <div className="flex items-center gap-2.5">
                    <span className="h-7 w-1 shrink-0 rounded-full" style={{ backgroundColor: row.color }} />
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 whitespace-nowrap">
                        <Flag nationality={row.nationality} className="h-3 w-4" />
                        {row.firstName && <span className="hidden text-zinc-400 sm:inline">{row.firstName}</span>}
                        {showTeams ? (
                          // Driver names link to their profile
                          <Link
                            to={`/drivers/${row.id}`}
                            className="font-bold uppercase decoration-f1-red underline-offset-4 hover:underline"
                          >
                            {row.name}
                          </Link>
                        ) : (
                          <span className="font-bold uppercase">{row.name}</span>
                        )}
                        {row.code && <span className="hidden text-[11px] font-semibold text-zinc-600 xl:inline">{row.code}</span>}
                      </p>
                      {/* Points compared to the leader */}
                      <div className="mt-1.5 h-1 max-w-48 overflow-hidden rounded-full bg-white/5">
                        <div
                          className="h-full rounded-full transition-[width] duration-700"
                          style={{ width: `${share}%`, backgroundColor: row.color }}
                        />
                      </div>
                      {showTeams && (
                        <p className="mt-1 truncate text-xs text-zinc-500 md:hidden">
                          {row.teams.map((t) => t.name).join(' / ')}
                        </p>
                      )}
                    </div>
                  </div>
                </td>
                {showTeams && (
                  <td className="hidden py-3 text-zinc-400 md:table-cell">
                    {row.teams.map((t) => t.name).join(' / ')}
                  </td>
                )}
                <td className="px-2 py-3 text-right tabular-nums">{stat(row.wins)}</td>
                <td className="hidden px-2 py-3 text-right tabular-nums text-zinc-300 sm:table-cell">{stat(row.podiums)}</td>
                <td className="hidden px-2 py-3 text-right tabular-nums text-zinc-300 sm:table-cell">
                  {hasPoles ? stat(row.poles) : <span className="text-zinc-600">–</span>}
                </td>
                <td className="hidden px-2 py-3 text-right tabular-nums text-zinc-500 lg:table-cell">
                  {i === 0 ? <span className="text-xs font-semibold uppercase text-amber-300/80">Leader</span> : `−${gap}`}
                </td>
                <td className="px-4 py-3 text-right text-base font-black tabular-nums">{row.points}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
