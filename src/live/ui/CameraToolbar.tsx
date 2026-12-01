/**
 * Camera modes, corner presets, display toggles, full screen and graphics settings.
 */
import { useState } from 'react'
import {
  Camera,
  Crosshair,
  Crown,
  Eye,
  EyeOff,
  Layers,
  Map as MapIcon,
  Maximize,
  Minimize,
  Mountain,
  RotateCcw,
  Settings2,
  Swords,
  Tag,
  type LucideIcon,
} from 'lucide-react'
import type { CircuitModel } from '../circuits/CircuitModel'
import type { RaceSnapshot } from '../engine/types'
import { QUALITY, useView, viewStore, type CameraMode, type QualityLevel, type TimeOfDay } from '../settings'
import { useFps } from '../three/perfStore'
import { cn } from '../../lib/cn'

interface Props {
  model: CircuitModel
  snapshot: RaceSnapshot
  fullscreen: boolean
  onToggleFullscreen: () => void
}

function ToolButton({
  icon: Icon,
  label,
  active,
  disabled,
  onClick,
}: {
  icon: LucideIcon
  label: string
  active?: boolean
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      aria-pressed={active}
      className={cn(
        'flex size-8 items-center justify-center rounded-lg transition disabled:cursor-not-allowed disabled:opacity-35',
        active ? 'bg-f1-red text-white' : 'text-zinc-300 hover:bg-white/10 hover:text-white',
      )}
    >
      <Icon className="size-4" />
    </button>
  )
}

/** The two cars with the smallest interval (for the battle camera). */
function closestBattle(snapshot: RaceSnapshot): [number, number] | null {
  let best: [number, number] | null = null
  let bestGap = Infinity
  for (let i = 1; i < snapshot.rows.length; i++) {
    const row = snapshot.rows[i]
    if (row.intervalSeconds === null || row.retired || row.inPit) continue
    if (row.intervalSeconds < bestGap) {
      bestGap = row.intervalSeconds
      best = [snapshot.rows[i - 1].driver, row.driver]
    }
  }
  return best
}

export default function CameraToolbar({ model, snapshot, fullscreen, onToggleFullscreen }: Props) {
  const mode = useView((s) => s.cameraMode)
  const selected = useView((s) => s.selected)
  const preset = useView((s) => s.cornerPreset)
  const showLabels = useView((s) => s.showLabels)
  const showTrackInfo = useView((s) => s.showTrackInfo)
  const showOverlays = useView((s) => s.showOverlays)
  const [settingsOpen, setSettingsOpen] = useState(false)

  const setMode = (cameraMode: CameraMode) => viewStore.set({ cameraMode })

  const battle = () => {
    const sel = selected
    if (sel !== null) {
      const i = snapshot.rows.findIndex((r) => r.driver === sel)
      const other = snapshot.rows[i - 1] ?? snapshot.rows[i + 1]
      if (other) return viewStore.set({ battle: [other.driver, sel], cameraMode: 'battle' })
    }
    const pair = closestBattle(snapshot)
    if (pair) viewStore.set({ battle: pair, cameraMode: 'battle' })
  }

  return (
    <div className="pointer-events-auto relative flex flex-wrap items-center gap-0.5 rounded-xl bg-black/75 p-1 shadow-2xl ring-1 ring-white/10 backdrop-blur-md">
      <ToolButton icon={Mountain} label="Aerial view" active={mode === 'aerial'} onClick={() => setMode('aerial')} />
      <ToolButton icon={MapIcon} label="Top-down overview" active={mode === 'overview'} onClick={() => setMode('overview')} />
      <ToolButton icon={Crosshair} label="Follow selected driver" active={mode === 'follow'} disabled={selected === null} onClick={() => setMode('follow')} />
      <ToolButton icon={Crown} label="Follow the leader" active={mode === 'leader'} onClick={() => setMode('leader')} />
      <ToolButton icon={Swords} label="Battle camera (closest fight, or selected driver vs car ahead)" active={mode === 'battle'} onClick={battle} />
      <label className="relative flex items-center" title="Corner camera">
        <Camera className={cn('pointer-events-none absolute left-2 size-4', mode === 'corner' ? 'text-white' : 'text-zinc-300')} />
        <select
          value={mode === 'corner' ? (preset ?? '') : ''}
          onChange={(e) => e.target.value && viewStore.set({ cameraMode: 'corner', cornerPreset: e.target.value })}
          className={cn(
            'h-8 cursor-pointer appearance-none rounded-lg py-1 pl-7 pr-2 text-xs font-semibold focus:outline-none',
            mode === 'corner' ? 'bg-f1-red text-white' : 'bg-transparent text-zinc-300 hover:bg-white/10',
          )}
          aria-label="Corner camera"
        >
          <option value="">Corners</option>
          {model.data.cameraPresets.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      <ToolButton icon={RotateCcw} label="Reset camera" onClick={() => viewStore.set((s) => ({ cameraMode: 'aerial', cameraNonce: s.cameraNonce + 1 }))} />
      <span className="mx-0.5 h-5 w-px bg-white/10" />
      <ToolButton icon={Tag} label="Driver labels" active={showLabels} onClick={() => viewStore.set({ showLabels: !showLabels })} />
      <ToolButton icon={Layers} label="Track info (sectors, DRS zones, corners)" active={showTrackInfo} onClick={() => viewStore.set({ showTrackInfo: !showTrackInfo })} />
      <ToolButton icon={showOverlays ? Eye : EyeOff} label={showOverlays ? 'Hide overlays' : 'Show overlays'} onClick={() => viewStore.set({ showOverlays: !showOverlays })} />
      <ToolButton icon={Settings2} label="Graphics settings" active={settingsOpen} onClick={() => setSettingsOpen((o) => !o)} />
      <ToolButton icon={fullscreen ? Minimize : Maximize} label={fullscreen ? 'Exit full screen' : 'Full screen'} onClick={onToggleFullscreen} />
      {settingsOpen && <GraphicsSettings onClose={() => setSettingsOpen(false)} />}
    </div>
  )
}

function Segmented<T extends string | number>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex overflow-hidden rounded-lg ring-1 ring-white/10">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          onClick={() => onChange(o.value)}
          className={cn('flex-1 px-2 py-1 text-xs font-bold transition', value === o.value ? 'bg-white text-black' : 'bg-white/5 text-zinc-300 hover:bg-white/15')}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

function GraphicsSettings({ onClose }: { onClose: () => void }) {
  const quality = useView((s) => s.quality)
  const timeOfDay = useView((s) => s.timeOfDay)
  const carScale = useView((s) => s.carScale)
  const fps = useFps()

  return (
    <div className="absolute bottom-full right-0 mb-2 w-64 space-y-3 rounded-xl bg-black/90 p-3 text-xs shadow-2xl ring-1 ring-white/10 backdrop-blur-md">
      <div className="flex items-center justify-between">
        <p className="font-black uppercase tracking-widest">Graphics</p>
        <span className={cn('tabular-nums', fps >= 50 ? 'text-green-400' : fps >= 30 ? 'text-yellow-300' : 'text-red-400')}>{fps} FPS</span>
      </div>
      <div>
        <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-zinc-500">Quality</p>
        <Segmented<QualityLevel>
          value={quality}
          options={(['high', 'medium', 'low'] as const).map((q) => ({ value: q, label: QUALITY[q].label }))}
          onChange={(q) => viewStore.set({ quality: q })}
        />
        <p className="mt-1 text-[10px] text-zinc-500">
          {quality === 'high' && 'Detailed scenery, sharp shadows, best lighting.'}
          {quality === 'medium' && 'Shadows on cars and buildings, fewer trees.'}
          {quality === 'low' && 'No shadows, simple scenery – for slower devices.'}
        </p>
      </div>
      <div>
        <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-zinc-500">Time of day</p>
        <Segmented<TimeOfDay>
          value={timeOfDay}
          options={[
            { value: 'afternoon', label: 'Afternoon' },
            { value: 'golden', label: 'Golden hour' },
            { value: 'overcast', label: 'Overcast' },
          ]}
          onChange={(t) => viewStore.set({ timeOfDay: t })}
        />
      </div>
      <div>
        <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-zinc-500">Car size</p>
        <Segmented<number>
          value={carScale}
          options={[
            { value: 1, label: 'Real (1×)' },
            { value: 2, label: '2×' },
            { value: 4, label: '4×' },
          ]}
          onChange={(v) => viewStore.set({ carScale: v })}
        />
        <p className="mt-1 text-[10px] text-zinc-500">Bigger cars are easier to spot from far away; 1× is true scale.</p>
      </div>
      <button type="button" onClick={onClose} className="w-full rounded-lg bg-white/10 py-1.5 font-bold transition hover:bg-white/20">
        Close
      </button>
    </div>
  )
}
