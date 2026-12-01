/** Play / pause, restart, timeline, lap selector and playback speed. */
import { Pause, Play, RotateCcw } from 'lucide-react'
import type { RaceEngine, RaceSnapshot } from '../engine/types'
import { cn } from '../../lib/cn'
import { duration } from './format'

const SPEEDS = [0.5, 1, 2, 5, 10]

export default function RaceReplayControls({ engine, snapshot }: { engine: RaceEngine; snapshot: RaceSnapshot }) {
  const s = snapshot
  const span = Math.max(1, s.endTime - s.startTime)
  const ready = s.status === 'ready'

  return (
    <div className="pointer-events-auto flex flex-1 flex-col gap-1.5 rounded-xl bg-black/75 px-3 py-2 shadow-2xl ring-1 ring-white/10 backdrop-blur-md">
      {/* timeline with lap ticks */}
      <div className="relative flex items-center">
        <input
          type="range"
          min={s.startTime}
          max={s.endTime}
          step={1000}
          value={s.time}
          disabled={!ready}
          onChange={(e) => engine.seek(Number(e.target.value))}
          className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-f1-red disabled:cursor-not-allowed"
          aria-label="Replay timeline"
        />
        <div className="pointer-events-none absolute inset-x-0 top-1/2 h-0">
          {s.lapStarts
            .filter((l) => l.lap % 5 === 0)
            .map((l) => (
              <span
                key={l.lap}
                className="absolute -top-0.5 h-1 w-px bg-white/40"
                style={{ left: `${((l.time - s.startTime) / span) * 100}%` }}
              />
            ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={!ready}
          onClick={() => (s.playing ? engine.pause() : engine.play())}
          className="flex size-8 items-center justify-center rounded-lg bg-f1-red text-white shadow transition hover:bg-f1-red-light disabled:opacity-40"
          aria-label={s.playing ? 'Pause' : 'Play'}
        >
          {s.playing ? <Pause className="size-4" /> : <Play className="size-4" />}
        </button>
        <button
          type="button"
          disabled={!ready}
          onClick={() => engine.restart()}
          className="flex size-8 items-center justify-center rounded-lg bg-white/10 text-zinc-200 transition hover:bg-white/20 disabled:opacity-40"
          aria-label="Restart"
          title="Restart"
        >
          <RotateCcw className="size-4" />
        </button>
        <span className="text-xs tabular-nums text-zinc-400">
          {duration(s.time - s.startTime)} / {duration(span)}
        </span>

        <label className="ml-auto flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
          Lap
          <select
            disabled={!ready || s.lapStarts.length === 0}
            value=""
            onChange={(e) => e.target.value && engine.seekLap(Number(e.target.value))}
            className="rounded-md border border-white/10 bg-carbon-800 px-1.5 py-1 text-xs font-bold text-white focus:border-f1-red focus:outline-none"
          >
            <option value="">{s.lap ?? '–'}</option>
            {s.lapStarts.map((l) => (
              <option key={l.lap} value={l.lap}>
                Lap {l.lap}
              </option>
            ))}
          </select>
        </label>
        <div className="flex overflow-hidden rounded-lg ring-1 ring-white/10" role="group" aria-label="Playback speed">
          {SPEEDS.map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => engine.setSpeed(v)}
              className={cn(
                'px-2 py-1 text-[11px] font-bold tabular-nums transition',
                s.speed === v ? 'bg-white text-black' : 'bg-white/5 text-zinc-300 hover:bg-white/15',
              )}
            >
              {v}×
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
