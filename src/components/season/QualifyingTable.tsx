import type { QualifyingResult } from '../../types/f1'
import { teamColor } from '../../lib/teams'
import { cn } from '../../lib/cn'
import Flag from '../ui/Flag'

/** Qualifying classification with Q1, Q2 and Q3 lap times. */
export default function QualifyingTable({ results }: { results: QualifyingResult[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[30rem] text-sm">
        <thead>
          <tr className="border-b border-white/5 text-left text-[11px] uppercase tracking-wider text-zinc-500">
            <th className="w-12 px-4 py-2.5 font-semibold">Pos</th>
            <th className="py-2.5 font-semibold">Driver</th>
            <th className="hidden py-2.5 font-semibold md:table-cell">Team</th>
            <th className="py-2.5 text-right font-semibold">Q1</th>
            <th className="py-2.5 text-right font-semibold">Q2</th>
            <th className="px-4 py-2.5 text-right font-semibold">Q3</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {results.map((q) => (
            <tr key={q.driver.id} className="transition-colors hover:bg-white/[0.03]">
              <td className={cn('px-4 py-2.5 font-black tabular-nums', q.position === 1 ? 'text-amber-300' : 'text-zinc-500')}>
                {q.position ?? '–'}
              </td>
              <td className="py-2.5">
                <span className="flex items-center gap-2">
                  <span className="h-5 w-1 shrink-0 rounded-full" style={{ backgroundColor: teamColor(q.constructor.id) }} />
                  <Flag nationality={q.driver.nationality} className="h-3 w-4" />
                  <span className="whitespace-nowrap font-bold uppercase">{q.driver.familyName}</span>
                </span>
              </td>
              <td className="hidden py-2.5 text-zinc-400 md:table-cell">{q.constructor.name}</td>
              <td className="py-2.5 text-right tabular-nums text-zinc-400">{q.q1 ?? '–'}</td>
              <td className="py-2.5 text-right tabular-nums text-zinc-400">{q.q2 ?? '–'}</td>
              <td className={cn('px-4 py-2.5 text-right tabular-nums', q.position === 1 ? 'font-bold text-white' : 'text-zinc-300')}>
                {q.q3 ?? '–'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
