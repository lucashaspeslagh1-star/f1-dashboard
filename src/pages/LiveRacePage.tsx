/**
 * LIVE RACE page: immersive 3D race view with broadcast overlays.
 *
 * Data modes (always clearly labelled on screen):
 *  - HISTORICAL REPLAY: real OpenF1 data of a finished race
 *  - DEMO: simulated cars on the real circuit layout
 *  - LIVE: shown but disabled – OpenF1 only offers real-time data to paying users
 *
 * This page (and three.js) is loaded only when you open it, so the rest of
 * the website stays just as fast.
 */
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { AlertTriangle, Database, FlaskConical, History, Info, Loader2, MonitorX, Radio } from 'lucide-react'
import { getCircuit } from '../live/circuits'
import { DemoEngine } from '../live/engine/DemoEngine'
import { ReplayEngine } from '../live/engine/ReplayEngine'
import { listReplaySessions } from '../live/engine/openf1'
import type { DriverInfo, RaceEngine, RaceSnapshot } from '../live/engine/types'
import { useView, viewStore } from '../live/settings'
import Race3DScene from '../live/three/Race3DScene'
import RaceHeader from '../live/ui/RaceHeader'
import LiveTimingTower from '../live/ui/LiveTimingTower'
import DriverInfoPanel from '../live/ui/DriverInfoPanel'
import RaceControlFeed from '../live/ui/RaceControlFeed'
import RaceReplayControls from '../live/ui/RaceReplayControls'
import CameraToolbar from '../live/ui/CameraToolbar'
import { useAsync } from '../hooks/useAsync'
import PageHeader from '../components/ui/PageHeader'
import Card from '../components/ui/Card'
import { cn } from '../lib/cn'

type Mode = 'replay' | 'demo'

/** Generic cars for demo mode when no real driver list could be loaded. */
const DEMO_COLORS = ['#3671C6', '#E8002D', '#27F4D2', '#FF8000', '#229971', '#FF87BC', '#64C4FF', '#6692FF', '#B6BABD', '#52E252']
const FALLBACK_DRIVERS: DriverInfo[] = Array.from({ length: 20 }, (_, i) => ({
  number: i + 1,
  acronym: `C${String(i + 1).padStart(2, '0')}`,
  fullName: `Demo car ${i + 1}`,
  firstName: 'Demo',
  lastName: `Car ${i + 1}`,
  team: `Demo team ${Math.floor(i / 2) + 1}`,
  teamColor: DEMO_COLORS[Math.floor(i / 2) % DEMO_COLORS.length],
  headshotUrl: null,
  secondCar: i % 2 === 1,
}))

function supportsWebGL() {
  try {
    const c = document.createElement('canvas')
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

const noopSubscribe = () => () => {}

export default function LiveRacePage() {
  const model = useMemo(() => getCircuit('spa'), [])
  const webgl = useMemo(supportsWebGL, [])
  const sessions = useAsync(() => listReplaySessions(model.data.openF1CircuitName), [model])
  const [mode, setMode] = useState<Mode>('replay')
  const [sessionKey, setSessionKey] = useState<number | null>(null)
  const [engine, setEngine] = useState<RaceEngine | null>(null)
  const [attempt, setAttempt] = useState(0)
  const lastDrivers = useRef<DriverInfo[] | null>(null)

  // OpenF1 unreachable → fall back to the (clearly labelled) demo
  useEffect(() => {
    if (sessions.error) setMode('demo')
  }, [sessions.error])

  const sessionList = sessions.data ?? []
  const activeSession = sessionList.find((s) => s.session_key === sessionKey) ?? sessionList[0]

  // Create the engine for the chosen mode/session
  useEffect(() => {
    let created: RaceEngine | null = null
    if (mode === 'replay' && activeSession) {
      const replay = new ReplayEngine(model, activeSession)
      created = replay
      replay.load().then(() => {
        if (replay.getSnapshot().status === 'ready') {
          lastDrivers.current = [...replay.drivers.values()]
          replay.play()
        }
      })
    } else if (mode === 'demo') {
      created = new DemoEngine(model, lastDrivers.current ?? FALLBACK_DRIVERS)
    }
    setEngine(created)
    viewStore.set({ selected: null, battle: null, cameraMode: 'aerial' })
    return () => created?.dispose()
  }, [mode, activeSession, model, attempt])

  const subscribe = useCallback((l: () => void) => (engine ? engine.subscribe(l) : noopSubscribe()), [engine])
  const snapshot = useSyncExternalStore(subscribe, () => engine?.getSnapshot() ?? null)

  // Full screen
  const container = useRef<HTMLDivElement>(null)
  const [fullscreen, setFullscreen] = useState(false)
  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === container.current)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])
  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined)
    else container.current?.requestFullscreen().catch(() => undefined)
  }

  const showOverlays = useView((s) => s.showOverlays)
  const ready = snapshot?.status === 'ready'

  return (
    <>
      <PageHeader
        eyebrow="Live Race · 3D"
        title="Live Race"
        description={`${model.data.name} in 3D – follow the race with broadcast graphics. All times in Belgian time.`}
        actions={
          <ModePicker
            mode={mode}
            onMode={setMode}
            sessions={sessionList.map((s) => ({ key: s.session_key, label: `${s.year} ${s.session_name}` }))}
            sessionKey={activeSession?.session_key ?? null}
            onSession={setSessionKey}
            sessionsLoading={sessions.loading}
          />
        }
      />

      {!webgl ? (
        <Card className="p-8 text-center">
          <MonitorX className="mx-auto size-10 text-f1-red" />
          <p className="mt-3 font-bold">Your browser or device does not support 3D graphics (WebGL).</p>
          <p className="mt-1 text-sm text-zinc-400">Try a recent version of Chrome, Edge, Firefox or Safari.</p>
        </Card>
      ) : (
        <div
          ref={container}
          className={cn('relative', fullscreen ? 'h-screen w-screen bg-black' : 'xl:h-[calc(100vh-15rem)] xl:min-h-[640px]')}
        >
          {/* 3D view + header + bottom controls */}
          <div
            className={cn(
              'relative overflow-hidden bg-[#9fb6cc]',
              fullscreen ? 'absolute inset-0' : 'h-[68vh] min-h-[460px] rounded-2xl ring-1 ring-white/10 xl:absolute xl:inset-0 xl:h-auto',
            )}
          >
            <Race3DScene model={model} engine={ready ? engine : null} yellowSectors={snapshot?.track.yellowSectors ?? []} />

            {snapshot && showOverlays && <RaceHeader snapshot={snapshot} />}

            {snapshot && snapshot.status !== 'ready' && (
              <LoadingOverlay
                snapshot={snapshot}
                onRetry={() => setAttempt((a) => a + 1)}
                onDemo={() => setMode('demo')}
              />
            )}

          </div>

          {/* Replay + camera controls: over the 3D view on wide screens / full screen, below it otherwise */}
          <div
            className={cn(
              'z-10 flex flex-col items-stretch gap-2 lg:flex-row lg:items-end lg:justify-between',
              fullscreen
                ? 'pointer-events-none absolute inset-x-3 bottom-3'
                : 'mt-2 xl:pointer-events-none xl:absolute xl:inset-x-3 xl:bottom-3 xl:mt-0',
            )}
          >
            {engine && snapshot && <RaceReplayControls engine={engine} snapshot={snapshot} />}
            {snapshot && <CameraToolbar model={model} snapshot={snapshot} fullscreen={fullscreen} onToggleFullscreen={toggleFullscreen} />}
          </div>

          {/* Timing tower + driver panel: over the 3D view on wide screens, below it on smaller ones.
              In full screen they always float over the 3D view. */}
          {engine && snapshot && ready && showOverlays && (
            <div className={cn('grid gap-3 xl:contents', fullscreen ? 'contents' : 'mt-3 sm:grid-cols-2')}>
              <LiveTimingTower
                snapshot={snapshot}
                drivers={engine.drivers}
                className={cn(
                  'xl:absolute xl:bottom-32 xl:left-3 xl:top-32 xl:z-10 xl:max-h-none xl:w-64',
                  fullscreen ? 'absolute bottom-32 left-3 top-28 z-10 w-56' : 'max-h-[70vh]',
                )}
              />
              <div
                className={cn(
                  'flex min-h-0 flex-col gap-3 xl:absolute xl:bottom-32 xl:right-3 xl:top-32 xl:z-10 xl:w-80',
                  fullscreen && 'absolute bottom-32 right-3 top-28 z-10 w-72',
                )}
              >
                <DriverInfoPanel engine={engine} snapshot={snapshot} className="shrink-0" />
                <RaceControlFeed snapshot={snapshot} className={cn('max-h-72 xl:max-h-none xl:flex-1', fullscreen && 'max-h-none flex-1')} />
              </div>
            </div>
          )}
        </div>
      )}

      {!fullscreen && <AboutData sourceLabel={snapshot?.sourceLabel ?? null} loadedAt={snapshot?.loadedAt ?? null} />}
    </>
  )
}

function ModePicker({
  mode,
  onMode,
  sessions,
  sessionKey,
  onSession,
  sessionsLoading,
}: {
  mode: Mode
  onMode: (m: Mode) => void
  sessions: { key: number; label: string }[]
  sessionKey: number | null
  onSession: (k: number) => void
  sessionsLoading: boolean
}) {
  const btn = (active: boolean) =>
    cn('flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition', active ? 'bg-f1-red text-white' : 'text-zinc-400 hover:text-white')
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex rounded-xl bg-carbon-900 p-1 ring-1 ring-white/[0.06]">
        <button type="button" disabled className={cn(btn(false), 'cursor-not-allowed opacity-40')} title="Real-time data requires a paid OpenF1 account – not available in this free dashboard">
          <Radio className="size-3.5" /> Live
        </button>
        <button type="button" onClick={() => onMode('replay')} className={btn(mode === 'replay')}>
          <History className="size-3.5" /> Replay
        </button>
        <button type="button" onClick={() => onMode('demo')} className={btn(mode === 'demo')}>
          <FlaskConical className="size-3.5" /> Demo
        </button>
      </div>
      {mode === 'replay' && (
        <select
          value={sessionKey ?? ''}
          onChange={(e) => onSession(Number(e.target.value))}
          disabled={sessionsLoading || sessions.length === 0}
          className="rounded-xl border border-white/10 bg-carbon-800 px-3 py-2 text-sm font-bold text-white focus:border-f1-red focus:outline-none"
          aria-label="Choose a session to replay"
        >
          {sessionsLoading && <option>Loading sessions…</option>}
          {sessions.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>
      )}
    </div>
  )
}

function LoadingOverlay({ snapshot, onRetry, onDemo }: { snapshot: RaceSnapshot; onRetry: () => void; onDemo: () => void }) {
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="max-w-sm rounded-2xl bg-black/85 p-6 text-center shadow-2xl ring-1 ring-white/10">
        {snapshot.status === 'loading' ? (
          <>
            <Loader2 className="mx-auto size-8 animate-spin text-f1-red" />
            <p className="mt-3 font-bold">Loading historical race data…</p>
            <p className="mt-1 text-sm text-zinc-400">{snapshot.progress}</p>
            <p className="mt-3 text-xs text-zinc-500">The first load downloads a few MB from OpenF1 and takes about 10–20 seconds.</p>
          </>
        ) : (
          <>
            <AlertTriangle className="mx-auto size-8 text-f1-red" />
            <p className="mt-3 font-bold">Could not load the replay</p>
            <p className="mt-1 text-sm text-zinc-400">{snapshot.error}</p>
            <div className="mt-4 flex justify-center gap-2">
              <button type="button" onClick={onRetry} className="rounded-lg bg-white/10 px-4 py-2 text-sm font-bold transition hover:bg-white/20">
                Try again
              </button>
              <button type="button" onClick={onDemo} className="rounded-lg bg-amber-400 px-4 py-2 text-sm font-bold text-black transition hover:bg-amber-300">
                Open demo mode
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function AboutData({ sourceLabel, loadedAt }: { sourceLabel: string | null; loadedAt: number | null }) {
  return (
    <Card className="mt-6 p-5 text-sm text-zinc-400">
      <p className="flex items-center gap-2 font-bold uppercase tracking-wider text-zinc-200">
        <Database className="size-4 text-f1-red" /> About this data
      </p>
      <div className="mt-3 grid gap-4 md:grid-cols-3">
        <div>
          <p className="font-semibold text-zinc-300">Now showing</p>
          <p>{sourceLabel ?? '—'}</p>
          {loadedAt && <p className="mt-1 text-xs">Downloaded at {new Date(loadedAt).toLocaleTimeString('en-GB', { timeZone: 'Europe/Brussels' })}</p>}
        </div>
        <div>
          <p className="font-semibold text-zinc-300">Circuit</p>
          <p>
            Track shape, elevation, sectors, DRS zones and pit lane come from real OpenF1 GPS data; corners from MultiViewer. Track
            width, kerbs, run-off, barriers, grandstands and buildings are generated approximations – not an exact survey.
          </p>
        </div>
        <div>
          <p className="font-semibold text-zinc-300">Modes</p>
          <p className="flex items-start gap-1.5">
            <Info className="mt-0.5 size-3.5 shrink-0" />
            <span>
              <b className="text-zinc-300">Historical replay</b> uses real recorded data. <b className="text-zinc-300">Demo</b> shows simulated cars.
              <b className="text-zinc-300"> Live</b> needs OpenF1's paid real-time access and is not available. Cars are generic Formula-style models
              in team colours, not official car designs.
            </span>
          </p>
        </div>
      </div>
    </Card>
  )
}
