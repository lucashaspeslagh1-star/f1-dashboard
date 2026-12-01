/**
 * Details of the selected driver: position, lap, gaps, tyres, lap times and
 * (in replay mode) live telemetry from OpenF1 car data.
 */
import { useEffect, type ReactNode } from 'react'
import { Crosshair, MousePointerClick, Swords, X } from 'lucide-react'
import type { RaceEngine, RaceSnapshot } from '../engine/types'
import { formatLapTime } from '../engine/BaseEngine'
import { useView, viewStore } from '../settings'
import { cn } from '../../lib/cn'
import TyreIcon, { compoundName } from './TyreIcon'

interface Props {
  engine: RaceEngine
  snapshot: RaceSnapshot
  className?: string
}

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-lg bg-white/[0.04] px-2.5 py-1.5">
      <p className="text-[9px] font-bold uppercase tracking-widest text-zinc-500">{label}</p>
      <p className="mt-0.5 truncate text-sm font-bold tabular-nums">{value}</p>
    </div>
  )
}

/** Thin labelled meter (0–100 %), value in text colour. */
function Meter({ label, value, color }: { label: string; value: number; color: string }) {
  const v = Math.max(0, Math.min(100, value))
  return (
    <div>
      <div className="mb-0.5 flex justify-between text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
        <span>{label}</span>
        <span className="tabular-nums text-zinc-200">{Math.round(v)}%</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full transition-[width] duration-200" style={{ width: `${v}%`, backgroundColor: color }} />
      </div>
    </div>
  )
}

export default function DriverInfoPanel({ engine, snapshot, className }: Props) {
  const selected = useView((s) => s.selected)
  const cameraMode = useView((s) => s.cameraMode)

  // Load telemetry for the selected driver (replay mode only)
  useEffect(() => {
    engine.watchTelemetry(selected)
  }, [engine, selected])

  if (selected === null) {
    return (
      <div className={cn('rounded-xl bg-black/75 p-4 text-sm text-zinc-400 shadow-2xl ring-1 ring-white/10 backdrop-blur-md', className)}>
        <p className="flex items-center gap-2 font-semibold text-zinc-300">
          <MousePointerClick className="size-4 text-f1-red" /> Select a driver
        </p>
        <p className="mt-1 text-xs">Click a car on the track or a driver in the timing tower to see details. Double-click to follow.</p>
      </div>
    )
  }

  const d = engine.drivers.get(selected)
  const row = snapshot.rows.find((r) => r.driver === selected)
  if (!d) return null
  const idx = snapshot.rows.findIndex((r) => r.driver === selected)
  const ahead = idx > 0 ? snapshot.rows[idx - 1] : null
  const tel = engine.getTelemetry(selected)

  const startBattle = () => {
    const other = ahead ?? snapshot.rows[idx + 1]
    if (other) viewStore.set({ battle: [other.driver, selected], cameraMode: 'battle' })
  }

  return (
    <div className={cn('overflow-hidden rounded-xl bg-black/75 shadow-2xl ring-1 ring-white/10 backdrop-blur-md', className)}>
      <div className="relative flex items-center gap-3 p-3" style={{ background: `linear-gradient(110deg, ${d.teamColor}55, transparent 70%)` }}>
        {d.headshotUrl ? (
          <img src={d.headshotUrl} alt="" className="size-14 shrink-0 rounded-lg bg-black/30 object-cover object-top" />
        ) : (
          <span className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-black/30 text-xl font-black italic text-white/50">
            {d.acronym}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs text-zinc-300">{d.firstName}</p>
          <p className="truncate text-lg font-black uppercase leading-tight">{d.lastName}</p>
          <p className="truncate text-xs text-zinc-300">
            #{d.number} · {d.team}
          </p>
        </div>
        <span className="text-3xl font-black italic text-white/90">{row && row.position < 99 ? `P${row.position}` : ''}</span>
        <button
          type="button"
          onClick={() => viewStore.set({ selected: null, cameraMode: cameraMode === 'follow' ? 'aerial' : cameraMode })}
          className="absolute right-1.5 top-1.5 rounded p-1 text-zinc-400 transition hover:bg-white/10 hover:text-white"
          aria-label="Close driver details"
        >
          <X className="size-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-1.5 p-2.5">
        <Stat label="Lap" value={row?.lap ?? '–'} />
        <Stat label="Gap" value={row?.position === 1 ? 'Leader' : (row?.gapToLeader ?? '–')} />
        <Stat label="Interval" value={row?.position === 1 ? '–' : (row?.interval ?? '–')} />
        <Stat
          label="Tyre"
          value={
            <span className="flex items-center gap-1.5">
              <TyreIcon compound={row?.compound ?? null} />
              <span className="text-xs">{row?.compound ? `${compoundName(row.compound)}${row.tyreAge !== null ? ` · ${row.tyreAge}L` : ''}` : '–'}</span>
            </span>
          }
        />
        <Stat label="Last lap" value={formatLapTime(row?.lastLap ?? null)} />
        <Stat label="Best lap" value={formatLapTime(row?.bestLap ?? null)} />
      </div>

      {/* Telemetry (replay only – OpenF1 car data) */}
      {snapshot.mode !== 'demo' && (
        <div className="border-t border-white/10 px-3 py-2.5">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-zinc-500">Telemetry</p>
          {tel ? (
            <div className="space-y-2">
              <div className="flex items-end justify-between">
                <p className="text-3xl font-black tabular-nums leading-none">
                  {tel.speed}
                  <span className="ml-1 text-xs font-semibold text-zinc-400">km/h</span>
                </p>
                <p className="text-right">
                  <span className="text-[9px] font-bold uppercase tracking-widest text-zinc-500">Gear</span>
                  <span className="ml-1.5 text-2xl font-black tabular-nums">{tel.gear || 'N'}</span>
                </p>
                <span className={cn('rounded px-1.5 py-0.5 text-[10px] font-black', tel.drs ? 'bg-green-500 text-black' : 'bg-white/10 text-zinc-500')}>DRS</span>
              </div>
              <Meter label="Throttle" value={tel.throttle} color="#22c55e" />
              <Meter label="Brake" value={tel.brake} color="#ef4444" />
            </div>
          ) : (
            <p className="text-xs text-zinc-500">Loading car data…</p>
          )}
        </div>
      )}
      {snapshot.mode === 'demo' && (
        <p className="border-t border-white/10 px-3 py-2 text-[11px] text-amber-300/80">Demo mode: values are simulated, no telemetry.</p>
      )}

      <div className="flex gap-1.5 border-t border-white/10 p-2">
        <button
          type="button"
          onClick={() => viewStore.set({ cameraMode: 'follow' })}
          className={cn(
            'flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-bold transition',
            cameraMode === 'follow' ? 'bg-f1-red text-white' : 'bg-white/5 text-zinc-200 hover:bg-white/10',
          )}
        >
          <Crosshair className="size-3.5" /> Follow
        </button>
        <button
          type="button"
          onClick={startBattle}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-white/5 px-2 py-1.5 text-xs font-bold text-zinc-200 transition hover:bg-white/10"
          title="Frame this driver and the car ahead"
        >
          <Swords className="size-3.5" /> Battle {ahead ? `vs ${engine.drivers.get(ahead.driver)?.acronym ?? ''}` : ''}
        </button>
      </div>
    </div>
  )
}
