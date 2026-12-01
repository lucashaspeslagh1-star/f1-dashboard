/**
 * STANDINGS page: Drivers' and Constructors' Championship for the selected season.
 * The active tab is kept in the URL (?view=constructors), so it can be linked to.
 */
import { useSearchParams } from 'react-router-dom'
import { Info, Users, Wrench } from 'lucide-react'
import type { ConstructorStanding, DriverStanding, SeasonStats } from '../types/f1'
import type { ChampionshipRow } from '../components/standings/types'
import { useSeason } from '../hooks/useSeason'
import { useConstructorStandings, useDriverStandings, useSchedule, useSeasonStats } from '../hooks/useF1Data'
import { useNow } from '../hooks/useNow'
import { findNextRace } from '../lib/sessions'
import { teamColor } from '../lib/teams'
import { cn } from '../lib/cn'
import PageHeader from '../components/ui/PageHeader'
import SeasonSelect from '../components/ui/SeasonSelect'
import DataSourceBadge from '../components/ui/DataSourceBadge'
import AsyncContent from '../components/ui/AsyncContent'
import EmptyState from '../components/ui/EmptyState'
import Skeleton from '../components/ui/Skeleton'
import Card from '../components/ui/Card'
import TopThree from '../components/standings/TopThree'
import ChampionshipTable from '../components/standings/ChampionshipTable'

type View = 'drivers' | 'constructors'

// ---- convert API standings into table rows ----

function driverRows(list: DriverStanding[], stats?: SeasonStats): ChampionshipRow[] {
  return list.map((s) => {
    const lastTeam = s.constructors[s.constructors.length - 1]
    return {
      id: s.driver.id,
      position: s.position,
      positionText: s.positionText,
      firstName: s.driver.givenName,
      name: s.driver.familyName,
      code: s.driver.code,
      nationality: s.driver.nationality,
      teams: s.constructors.map((c) => ({ id: c.id, name: c.name })),
      points: s.points,
      wins: s.wins,
      podiums: stats ? (stats.driverPodiums.get(s.driver.id) ?? 0) : undefined,
      poles: stats ? (stats.driverPoles.get(s.driver.id) ?? 0) : undefined,
      color: teamColor(lastTeam?.id),
    }
  })
}

function constructorRows(list: ConstructorStanding[], stats?: SeasonStats): ChampionshipRow[] {
  return list.map((s) => ({
    id: s.constructor.id,
    position: s.position,
    positionText: s.positionText,
    name: s.constructor.name,
    nationality: s.constructor.nationality,
    teams: [],
    points: s.points,
    wins: s.wins,
    podiums: stats ? (stats.constructorPodiums.get(s.constructor.id) ?? 0) : undefined,
    poles: stats ? (stats.constructorPoles.get(s.constructor.id) ?? 0) : undefined,
    color: teamColor(s.constructor.id),
  }))
}

function TableSkeleton() {
  return (
    <>
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-48 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-[32rem] rounded-2xl" />
    </>
  )
}

export default function StandingsPage() {
  const { season } = useSeason()
  const [params, setParams] = useSearchParams()
  const view: View = params.get('view') === 'constructors' ? 'constructors' : 'drivers'

  const drivers = useDriverStandings(season)
  const constructors = useConstructorStandings(season)
  const schedule = useSchedule(season)
  const stats = useSeasonStats(season)
  const now = useNow(60_000)

  const races = schedule.data
  const seasonOver = races !== undefined && races.length > 0 && !findNextRace(races, now)
  const leaderLabel = seasonOver ? 'Champion' : 'Leader'
  const hasPoles = stats.data?.hasQualifyingData ?? true

  const description = stats.data && races?.length
    ? seasonOver
      ? `Final standings after all ${races.length} rounds.`
      : `After round ${stats.data.roundsCompleted} of ${races.length}.`
    : 'Championship standings after the latest round.'

  const tabs: { value: View; label: string; icon: typeof Users }[] = [
    { value: 'drivers', label: 'Drivers', icon: Users },
    { value: 'constructors', label: 'Constructors', icon: Wrench },
  ]

  return (
    <>
      <PageHeader
        eyebrow={`${season} season`}
        title="Standings"
        description={description}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <SeasonSelect />
            <DataSourceBadge />
          </div>
        }
      />

      {/* Drivers / Constructors switch */}
      <div className="mb-6 inline-flex rounded-xl bg-carbon-900 p-1 ring-1 ring-white/[0.06]" role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={view === tab.value}
            onClick={() => setParams(tab.value === 'drivers' ? {} : { view: tab.value }, { replace: true })}
            className={cn(
              'flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold uppercase tracking-wider transition sm:px-5',
              view === tab.value ? 'bg-f1-red text-white shadow' : 'text-zinc-400 hover:text-white',
            )}
          >
            <tab.icon className="size-4" />
            {tab.label}
          </button>
        ))}
      </div>

      <div key={view}>
        {view === 'drivers' ? (
          <AsyncContent state={drivers} loading={<TableSkeleton />}>
            {(list) =>
              list.length === 0 ? (
                <Card>
                  <EmptyState message="No drivers' standings yet for this season." />
                </Card>
              ) : (
                <>
                  <TopThree rows={driverRows(list.slice(0, 3), stats.data)} leaderLabel={leaderLabel} />
                  <Card>
                    <ChampionshipTable rows={driverRows(list, stats.data)} showTeams hasPoles={hasPoles} />
                  </Card>
                </>
              )
            }
          </AsyncContent>
        ) : (
          <AsyncContent state={constructors} loading={<TableSkeleton />}>
            {(list) =>
              list.length === 0 ? (
                <Card>
                  <EmptyState
                    message={
                      Number(season) < 1958
                        ? "The Constructors' Championship only started in 1958."
                        : "No constructors' standings yet for this season."
                    }
                  />
                </Card>
              ) : (
                <>
                  <TopThree rows={constructorRows(list.slice(0, 3), stats.data)} leaderLabel={leaderLabel} />
                  <Card>
                    <ChampionshipTable rows={constructorRows(list, stats.data)} showTeams={false} hasPoles={hasPoles} />
                  </Card>
                </>
              )
            }
          </AsyncContent>
        )}
      </div>

      <p className="mt-4 flex items-start gap-2 text-xs text-zinc-500">
        <Info className="mt-0.5 size-3.5 shrink-0" />
        Podiums and poles count Grand Prix results only (sprints not included).
        {!hasPoles && ' Pole positions are not available for this season.'}
        {stats.error && ' Podium and pole statistics could not be loaded.'}
      </p>
    </>
  )
}
