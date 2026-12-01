import { useState } from 'react'
import { Hourglass } from 'lucide-react'
import type { Race, SessionKey } from '../../types/f1'
import { getSessionStatus } from '../../lib/sessions'
import { useQualifyingResults, useRaceResults, useSprintResults } from '../../hooks/useF1Data'
import { cn } from '../../lib/cn'
import AsyncContent from '../ui/AsyncContent'
import EmptyState from '../ui/EmptyState'
import ResultsTable from './ResultsTable'
import QualifyingTable from './QualifyingTable'

type Tab = 'Race' | 'Sprint' | 'Qualifying'

const TAB_LABELS: Record<Tab, string> = { Race: 'Race', Sprint: 'Sprint', Qualifying: 'Qualifying' }
const NO_DATA = 'No classification available for this session.'

// Each tab is its own component, so its data is only fetched when the tab is opened.
function RaceTab({ season, round }: { season: string; round: number }) {
  const state = useRaceResults(season, round)
  return <AsyncContent state={state}>{(r) => (r.length ? <ResultsTable results={r} /> : <EmptyState message={NO_DATA} />)}</AsyncContent>
}

function SprintTab({ season, round }: { season: string; round: number }) {
  const state = useSprintResults(season, round)
  return <AsyncContent state={state}>{(r) => (r.length ? <ResultsTable results={r} /> : <EmptyState message={NO_DATA} />)}</AsyncContent>
}

function QualifyingTab({ season, round }: { season: string; round: number }) {
  const state = useQualifyingResults(season, round)
  return <AsyncContent state={state}>{(r) => (r.length ? <QualifyingTable results={r} /> : <EmptyState message={NO_DATA} />)}</AsyncContent>
}

/** Results of the weekend's completed sessions, one tab per session. */
export default function ResultsTabs({ race, now }: { race: Race; now: Date }) {
  const isDone = (key: SessionKey) => {
    const session = race.sessions.find((s) => s.key === key)
    return session ? getSessionStatus(session, now) === 'completed' : false
  }

  // Only show tabs for sessions that have finished, most recent first
  const tabs: Tab[] = (['Race', 'Sprint', 'Qualifying'] as const).filter((t) => isDone(t))
  const [selected, setSelected] = useState<Tab | null>(null)
  const active = selected && tabs.includes(selected) ? selected : tabs[0]

  if (!active) {
    return <EmptyState icon={Hourglass} message="Results will appear here once qualifying and the race have been completed." />
  }

  return (
    <div>
      <div className="flex gap-1 border-b border-white/5 px-3 pt-3" role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={tab === active}
            onClick={() => setSelected(tab)}
            className={cn(
              '-mb-px border-b-2 px-4 py-2.5 text-sm font-bold uppercase tracking-wider transition',
              tab === active ? 'border-f1-red text-white' : 'border-transparent text-zinc-500 hover:text-zinc-200',
            )}
          >
            {TAB_LABELS[tab]}
          </button>
        ))}
      </div>
      <div key={active} className="animate-fade-up">
        {active === 'Race' && <RaceTab season={race.season} round={race.round} />}
        {active === 'Sprint' && <SprintTab season={race.season} round={race.round} />}
        {active === 'Qualifying' && <QualifyingTab season={race.season} round={race.round} />}
      </div>
    </div>
  )
}
