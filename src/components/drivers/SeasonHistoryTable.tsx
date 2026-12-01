import { useNavigate } from 'react-router-dom'
import { ChevronRight, Crown } from 'lucide-react'
import type { DriverSeasonResult } from '../../types/f1'
import { useSeason } from '../../hooks/useSeason'
import { teamColor } from '../../lib/teams'
import { cn } from '../../lib/cn'

interface Props {
  rows: DriverSeasonResult[]
  /** Season that is still running (its P1 is not a title yet), if any */
  ongoingSeason: number | null
}

/** Final championship position for every season of a driver's career, newest first. */
export default function SeasonHistoryTable({ rows, ongoingSeason }: Props) {
  const { setSeason } = useSeason()
  const navigate = useNavigate()

  // Clicking a season opens that season's standings
  const openSeason = (season: number) => {
    setSeason(String(season))
    navigate('/standings')
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[24rem] text-sm">
        <thead>
          <tr className="border-b border-white/5 text-left text-[11px] uppercase tracking-wider text-zinc-500">
            <th className="px-4 py-3 font-semibold">Season</th>
            <th className="py-3 font-semibold">Team</th>
            <th className="px-2 py-3 text-right font-semibold">Pos</th>
            <th className="px-2 py-3 text-right font-semibold">Wins</th>
            <th className="px-2 py-3 text-right font-semibold">Points</th>
            <th className="w-8" />
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {[...rows].reverse().map((row) => {
            const ongoing = row.season === ongoingSeason
            const champion = row.position === 1 && !ongoing
            const team = row.teams[row.teams.length - 1]
            return (
              <tr
                key={row.season}
                onClick={() => openSeason(row.season)}
                className={cn('group cursor-pointer transition-colors hover:bg-white/[0.04]', champion && 'bg-amber-300/[0.04]')}
              >
                <td className="px-4 py-3 font-bold tabular-nums">
                  <span className="flex items-center gap-2">
                    {row.season}
                    {champion && <Crown className="size-4 text-amber-300" aria-label="World Champion" />}
                    {ongoing && (
                      <span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                        In progress
                      </span>
                    )}
                  </span>
                </td>
                <td className="py-3">
                  <span className="flex items-center gap-2 text-zinc-300">
                    <span className="h-4 w-1 shrink-0 rounded-full" style={{ backgroundColor: teamColor(team?.id) }} />
                    <span className="truncate">{row.teams.map((t) => t.name).join(' / ')}</span>
                  </span>
                </td>
                <td
                  className={cn(
                    'px-2 py-3 text-right font-black tabular-nums',
                    champion ? 'text-amber-300' : row.position && row.position <= 3 ? 'text-white' : 'text-zinc-400',
                  )}
                >
                  {row.positionText === '-' ? '–' : `P${row.positionText}`}
                </td>
                <td className="px-2 py-3 text-right tabular-nums text-zinc-300">{row.wins}</td>
                <td className="px-2 py-3 text-right font-bold tabular-nums">{row.points}</td>
                <td className="pr-3 text-zinc-600">
                  <ChevronRight className="size-4 transition group-hover:translate-x-0.5 group-hover:text-f1-red" />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
