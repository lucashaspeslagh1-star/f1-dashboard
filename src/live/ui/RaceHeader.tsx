/**
 * Broadcast header over the 3D view: data mode, Grand Prix, lap counter,
 * race timer, flag status, DRS, weather, and when the data is from.
 */
import { CloudRain, Droplets, Thermometer, Wind } from 'lucide-react'
import type { FlagState, RaceSnapshot } from '../engine/types'
import { cn } from '../../lib/cn'
import ModeBadge from './ModeBadge'
import { clockTime, duration } from './format'

const FLAG_STYLE: Record<FlagState, string> = {
  GREEN: 'bg-green-600 text-white',
  YELLOW: 'bg-yellow-400 text-black',
  RED: 'bg-red-600 text-white',
  SC: 'bg-amber-400 text-black',
  VSC: 'bg-amber-300 text-black',
  CHEQUERED: 'bg-white text-black',
  UNKNOWN: 'bg-zinc-700 text-zinc-200',
}

export function FlagPill({ snapshot }: { snapshot: RaceSnapshot }) {
  const { flag, label } = snapshot.track
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-black uppercase tracking-wider', FLAG_STYLE[flag])}>
      {flag === 'CHEQUERED' && <span className="size-3 bg-[conic-gradient(#000_25%,#fff_0_50%,#000_0_75%,#fff_0)] bg-[length:6px_6px]" />}
      {label}
    </span>
  )
}

export default function RaceHeader({ snapshot }: { snapshot: RaceSnapshot }) {
  const s = snapshot
  const raceStart = s.lapStarts[0]?.time ?? s.startTime
  const elapsed = s.time - raceStart
  const w = s.weather

  return (
    <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex flex-wrap items-start justify-between gap-2">
      {/* Left: what are we watching */}
      <div className="pointer-events-auto flex items-stretch overflow-hidden rounded-xl bg-black/70 shadow-2xl ring-1 ring-white/10 backdrop-blur-md">
        <div className="w-1.5 bg-f1-red" />
        <div className="px-3 py-2">
          <div className="flex flex-wrap items-center gap-2">
            <ModeBadge mode={s.mode} />
            <span className="text-[11px] font-semibold uppercase tracking-widest text-zinc-400">{s.sessionName}</span>
          </div>
          <p className="mt-1 text-base font-black uppercase italic leading-tight sm:text-lg">
            {s.year ? `${s.year} ` : ''}
            {s.title}
          </p>
          <p className="hidden text-[11px] text-zinc-400 sm:block">{s.circuitName}</p>
        </div>
      </div>

      {/* Right: race state */}
      <div className="pointer-events-auto flex flex-col items-end gap-1.5">
        <div className="flex items-stretch overflow-hidden rounded-xl bg-black/70 shadow-2xl ring-1 ring-white/10 backdrop-blur-md">
          <div className="border-r border-white/10 px-3 py-1.5 text-center">
            <p className="text-[9px] font-bold uppercase tracking-widest text-zinc-500">Lap</p>
            <p className="text-lg font-black tabular-nums leading-tight">
              {s.lap ?? '–'}
              <span className="text-sm text-zinc-500">/{s.totalLaps ?? '–'}</span>
            </p>
          </div>
          <div className="border-r border-white/10 px-3 py-1.5 text-center">
            <p className="text-[9px] font-bold uppercase tracking-widest text-zinc-500">Race time</p>
            <p className="text-lg font-black tabular-nums leading-tight">{elapsed >= 0 ? duration(elapsed) : `-${duration(-elapsed)}`}</p>
          </div>
          <div className="flex items-center px-3">
            <FlagPill snapshot={s} />
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-1.5 text-[11px]">
          {s.track.drs && (
            <span className={cn('rounded-md px-2 py-0.5 font-black ring-1', s.track.drs === 'ENABLED' ? 'bg-green-500/20 text-green-300 ring-green-500/40' : 'bg-black/60 text-zinc-400 ring-white/10')}>
              DRS {s.track.drs === 'ENABLED' ? 'ENABLED' : 'DISABLED'}
            </span>
          )}
          {w && (
            <span className="hidden items-center gap-2 rounded-md bg-black/60 px-2 py-0.5 text-zinc-300 ring-1 ring-white/10 backdrop-blur sm:flex">
              {w.airTemp !== null && (
                <span className="flex items-center gap-0.5" title="Air temperature">
                  <Thermometer className="size-3" /> {w.airTemp.toFixed(0)}°
                </span>
              )}
              {w.trackTemp !== null && <span title="Track temperature">Track {w.trackTemp.toFixed(0)}°</span>}
              {w.humidity !== null && (
                <span className="flex items-center gap-0.5" title="Humidity">
                  <Droplets className="size-3" /> {w.humidity.toFixed(0)}%
                </span>
              )}
              {w.windSpeed !== null && (
                <span className="flex items-center gap-0.5" title="Wind">
                  <Wind className="size-3" /> {w.windSpeed.toFixed(1)} m/s
                </span>
              )}
              {w.rainfall && (
                <span className="flex items-center gap-0.5 text-sky-300">
                  <CloudRain className="size-3" /> Rain
                </span>
              )}
            </span>
          )}
          <span className="rounded-md bg-black/60 px-2 py-0.5 text-zinc-400 ring-1 ring-white/10 backdrop-blur" title="Times in Belgian time (Europe/Brussels)">
            {s.mode === 'demo' ? 'Simulated' : `Data time ${clockTime(s.time)}`}
            {s.buffering && <span className="ml-1 text-amber-300">· buffering…</span>}
          </span>
        </div>
      </div>
    </div>
  )
}
