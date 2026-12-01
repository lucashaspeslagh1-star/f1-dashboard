import { Link } from 'react-router-dom'
import { ChevronRight, Timer } from 'lucide-react'
import type { RaceResult, RaceWithResults } from '../../types/f1'
import { teamColor } from '../../lib/teams'
import { dateOnly, formatFullDate } from '../../lib/time'
import { cn } from '../../lib/cn'
import Flag from '../ui/Flag'

const PODIUM_STYLE = [
  { ring: 'ring-amber-300/40', text: 'text-amber-300', height: 'sm:pt-10' }, // P1
  { ring: 'ring-zinc-300/30', text: 'text-zinc-300', height: 'sm:pt-6' }, // P2
  { ring: 'ring-orange-400/30', text: 'text-orange-400', height: 'sm:pt-4' }, // P3
]

/** Winner gets the race time, others their gap; non-finishers their status. */
const timeOrStatus = (r: RaceResult) => r.time ?? r.status

function PodiumCard({ result, index }: { result: RaceResult; index: number }) {
  const style = PODIUM_STYLE[index]
  const color = teamColor(result.constructor.id)
  return (
    <div
      className={cn(
        'relative flex animate-fade-up flex-col justify-end overflow-hidden rounded-xl bg-white/[0.04] p-4 ring-1',
        style.ring,
        style.height,
        // On larger screens show the podium as P2 – P1 – P3
        index === 0 && 'sm:order-2',
        index === 1 && 'sm:order-1',
        index === 2 && 'sm:order-3',
      )}
      style={{ animationDelay: `${index * 90}ms` }}
    >
      <div className="absolute inset-x-0 top-0 h-1" style={{ backgroundColor: color }} />
      <p className={cn('text-4xl font-black italic leading-none', style.text)}>P{index + 1}</p>
      <p className="mt-3 truncate text-xs text-zinc-400">{result.driver.givenName}</p>
      <p className="truncate text-lg font-black uppercase leading-tight">{result.driver.familyName}</p>
      <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-zinc-500">
        <Flag nationality={result.driver.nationality} className="h-3 w-4" />
        {result.constructor.name}
      </p>
      <p className="mt-2 text-sm font-semibold tabular-nums text-zinc-200">{timeOrStatus(result)}</p>
    </div>
  )
}

export default function LatestResult({ data }: { data: RaceWithResults }) {
  const { race, results } = data
  const podium = results.slice(0, 3)
  const others = results.slice(3, 10)
  const fastest = results.find((r) => r.fastestLapRank === 1)

  return (
    <div className="p-5 sm:p-6">
      {/* Race header */}
      <div className="mb-5 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">
            Round {race.round} · {formatFullDate(race.start ?? dateOnly(race.date))}
          </p>
          <h3 className="mt-1 flex items-center gap-2 text-xl font-black uppercase">
            <Flag country={race.country} className="h-4 w-6" />
            <span className="truncate">{race.name}</span>
          </h3>
          <p className="text-sm text-zinc-500">{race.circuitName}</p>
        </div>
        <Link
          to={`/season/${race.round}`}
          className="group flex shrink-0 items-center gap-1 text-sm font-semibold text-zinc-400 transition hover:text-white"
        >
          Details <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>

      {/* Podium */}
      <div className="grid items-end gap-3 sm:grid-cols-3">
        {podium.map((r, i) => (
          <PodiumCard key={r.driver.id} result={r} index={i} />
        ))}
      </div>

      {/* P4 – P10 */}
      {others.length > 0 && (
        <table className="mt-5 w-full text-sm">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-wider text-zinc-500">
              <th className="w-10 py-2 font-semibold">Pos</th>
              <th className="py-2 font-semibold">Driver</th>
              <th className="hidden py-2 font-semibold md:table-cell">Team</th>
              <th className="py-2 text-right font-semibold">Time</th>
              <th className="w-12 py-2 text-right font-semibold">Pts</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {others.map((r) => (
              <tr key={r.driver.id} className="transition-colors hover:bg-white/[0.03]">
                <td className="py-2.5 font-black tabular-nums text-zinc-400">{r.positionText}</td>
                <td className="py-2.5">
                  <span className="flex items-center gap-2">
                    <span className="h-4 w-1 rounded-full" style={{ backgroundColor: teamColor(r.constructor.id) }} />
                    <span className="font-bold uppercase">{r.driver.familyName}</span>
                    {r.fastestLapRank === 1 && <Timer className="size-3.5 text-violet-400" aria-label="Fastest lap" />}
                  </span>
                </td>
                <td className="hidden py-2.5 text-zinc-400 md:table-cell">{r.constructor.name}</td>
                <td className="py-2.5 text-right tabular-nums text-zinc-300">{timeOrStatus(r)}</td>
                <td className="py-2.5 text-right font-bold tabular-nums">{r.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {fastest && (
        <p className="mt-4 flex items-center gap-2 text-xs text-zinc-400">
          <Timer className="size-4 text-violet-400" />
          Fastest lap: <span className="font-semibold text-zinc-200">{fastest.driver.fullName}</span>
        </p>
      )}
    </div>
  )
}
