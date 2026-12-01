/**
 * Broadcast-style timing tower: position, team colour, driver, gap/interval,
 * tyre and places gained/lost. Click a row to select the driver.
 */
import { useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import type { DriverInfo, RaceSnapshot, TimingRow } from '../engine/types'
import { useView, viewStore } from '../settings'
import { cn } from '../../lib/cn'
import TyreIcon from './TyreIcon'

interface Props {
  snapshot: RaceSnapshot
  drivers: Map<number, DriverInfo>
  className?: string
}

function Change({ value }: { value: number | null }) {
  if (!value) return <span className="w-6" />
  const up = value > 0
  return (
    <span className={cn('flex w-6 items-center justify-end text-[10px] font-bold tabular-nums', up ? 'text-green-400' : 'text-red-400')}>
      {up ? <ChevronUp className="size-3" /> : <ChevronDown className="size-3" />}
      {Math.abs(value)}
    </span>
  )
}

export default function LiveTimingTower({ snapshot, drivers, className }: Props) {
  const [showInterval, setShowInterval] = useState(false)
  const selected = useView((s) => s.selected)

  const gapText = (row: TimingRow) => {
    if (row.retired) return 'OUT'
    if (row.position === 1) return 'Leader'
    return (showInterval ? row.interval : row.gapToLeader) ?? '—'
  }

  return (
    <div className={cn('flex flex-col overflow-hidden rounded-xl bg-black/75 shadow-2xl ring-1 ring-white/10 backdrop-blur-md', className)}>
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-2">
        <span className="flex items-center gap-2 text-xs font-black uppercase tracking-widest">
          <span className="h-3.5 w-1 -skew-x-[20deg] bg-f1-red" /> Timing
        </span>
        <button
          type="button"
          onClick={() => setShowInterval((v) => !v)}
          className="rounded bg-white/5 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-zinc-300 ring-1 ring-white/10 transition hover:bg-white/10"
          title="Switch between gap to leader and interval to the car ahead"
        >
          {showInterval ? 'Interval' : 'Gap to leader'}
        </button>
      </div>
      <ol className="min-h-0 flex-1 overflow-y-auto py-1">
        {snapshot.rows.length === 0 && <li className="px-3 py-6 text-center text-xs text-zinc-500">Waiting for timing data…</li>}
        {snapshot.rows.map((row) => {
          const d = drivers.get(row.driver)
          if (!d) return null
          const isSel = selected === row.driver
          return (
            <li key={row.driver}>
              <button
                type="button"
                onClick={() => viewStore.set({ selected: isSel ? null : row.driver })}
                onDoubleClick={() => viewStore.set({ selected: row.driver, cameraMode: 'follow' })}
                className={cn(
                  'flex w-full items-center gap-2 px-2 py-[3px] text-left text-xs transition-colors',
                  isSel ? 'bg-white/15' : 'hover:bg-white/[0.07]',
                  row.retired && 'opacity-45',
                )}
                title="Click to select, double-click to follow"
              >
                <span
                  className={cn(
                    'flex size-5 shrink-0 items-center justify-center rounded-sm text-[10px] font-black tabular-nums',
                    row.position <= 3 ? 'bg-white text-black' : 'text-zinc-300',
                  )}
                >
                  {row.position < 99 ? row.position : '–'}
                </span>
                <span className="h-4 w-1 shrink-0 rounded-full" style={{ backgroundColor: d.teamColor }} />
                <span className="w-9 font-black tracking-wide">{d.acronym}</span>
                <span className="w-5 text-[10px] tabular-nums text-zinc-500">{d.number}</span>
                <span className={cn('flex-1 text-right font-semibold tabular-nums', row.position === 1 ? 'text-zinc-400' : 'text-zinc-200')}>
                  {row.inPit ? <span className="rounded bg-sky-500 px-1 text-[10px] font-black text-white">PIT</span> : gapText(row)}
                </span>
                <TyreIcon compound={row.compound} />
                <Change value={row.positionChange} />
              </button>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
