import { ArrowDown, ArrowUp, Minus, Timer } from 'lucide-react'
import type { RaceResult } from '../../types/f1'
import { teamColor } from '../../lib/teams'
import { cn } from '../../lib/cn'
import Flag from '../ui/Flag'

/** Positions gained/lost compared to the starting grid. */
function GridChange({ result }: { result: RaceResult }) {
  // Only classified finishers get an arrow (not retired "R", withdrawn "W", disqualified "D", …)
  const classified = /^\d+$/.test(result.positionText)
  if (!classified || result.grid === null || result.position === null) return <span className="text-zinc-600">–</span>
  if (result.grid === 0) return <span className="text-xs text-zinc-500">Pit lane</span>
  const diff = result.grid - result.position
  if (diff === 0) return <Minus className="ml-auto size-3.5 text-zinc-600" />
  const Icon = diff > 0 ? ArrowUp : ArrowDown
  return (
    <span className={cn('inline-flex items-center gap-0.5 text-xs font-bold', diff > 0 ? 'text-emerald-400' : 'text-f1-red-light')}>
      <Icon className="size-3" />
      {Math.abs(diff)}
    </span>
  )
}

/** Full classification of a race or sprint. */
export default function ResultsTable({ results }: { results: RaceResult[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[30rem] text-sm">
        <thead>
          <tr className="border-b border-white/5 text-left text-[11px] uppercase tracking-wider text-zinc-500">
            <th className="w-12 px-4 py-2.5 font-semibold">Pos</th>
            <th className="py-2.5 font-semibold">Driver</th>
            <th className="hidden py-2.5 font-semibold md:table-cell">Team</th>
            <th className="hidden py-2.5 text-right font-semibold sm:table-cell">Grid</th>
            <th className="hidden py-2.5 text-right font-semibold lg:table-cell">Laps</th>
            <th className="py-2.5 pl-4 text-right font-semibold">Time / Status</th>
            <th className="w-14 px-4 py-2.5 text-right font-semibold">Pts</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {results.map((r) => (
            <tr key={r.driver.id} className="transition-colors hover:bg-white/[0.03]">
              <td
                className={cn(
                  'px-4 py-2.5 font-black tabular-nums',
                  r.position === 1 ? 'text-amber-300' : r.position && r.position <= 3 ? 'text-zinc-200' : 'text-zinc-500',
                )}
              >
                {r.positionText}
              </td>
              <td className="py-2.5">
                <span className="flex items-center gap-2">
                  <span className="h-5 w-1 shrink-0 rounded-full" style={{ backgroundColor: teamColor(r.constructor.id) }} />
                  <Flag nationality={r.driver.nationality} className="h-3 w-4" />
                  <span className="whitespace-nowrap">
                    <span className="hidden text-zinc-400 sm:inline">{r.driver.givenName} </span>
                    <span className="font-bold uppercase">{r.driver.familyName}</span>
                  </span>
                  {r.fastestLapRank === 1 && <Timer className="size-3.5 shrink-0 text-violet-400" aria-label="Fastest lap" />}
                </span>
              </td>
              <td className="hidden py-2.5 text-zinc-400 md:table-cell">{r.constructor.name}</td>
              <td className="hidden py-2.5 text-right tabular-nums sm:table-cell">
                <span className="inline-flex items-center justify-end gap-2">
                  <span className="text-zinc-500">{r.grid || ''}</span>
                  <GridChange result={r} />
                </span>
              </td>
              <td className="hidden py-2.5 text-right tabular-nums text-zinc-400 lg:table-cell">{r.laps}</td>
              <td className="whitespace-nowrap py-2.5 pl-4 text-right tabular-nums text-zinc-300">{r.time ?? r.status}</td>
              <td className="px-4 py-2.5 text-right font-bold tabular-nums">{r.points || ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
