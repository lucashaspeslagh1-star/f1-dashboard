/**
 * SEASON page: the full race calendar of the selected season.
 * Each card links to the weekend detail page (/season/:round).
 */
import { useState } from 'react'
import { CalendarX } from 'lucide-react'
import PageHeader from '../components/ui/PageHeader'
import AsyncContent from '../components/ui/AsyncContent'
import EmptyState from '../components/ui/EmptyState'
import Skeleton from '../components/ui/Skeleton'
import DataSourceBadge from '../components/ui/DataSourceBadge'
import Card from '../components/ui/Card'
import RaceCard from '../components/season/RaceCard'
import CalendarFilters, { type CalendarFilter } from '../components/season/CalendarFilters'
import { useSeason } from '../hooks/useSeason'
import { useRaceWinners, useSchedule } from '../hooks/useF1Data'
import { useNow } from '../hooks/useNow'
import { findNextRace, getWeekendStatus } from '../lib/sessions'
import { TIME_ZONE } from '../lib/time'

function CalendarSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 9 }, (_, i) => (
        <Skeleton key={i} className="h-52 rounded-2xl" />
      ))}
    </div>
  )
}

export default function SeasonPage() {
  const { season } = useSeason()
  const schedule = useSchedule(season)
  const winners = useRaceWinners(season)
  const now = useNow(30_000)
  const [filter, setFilter] = useState<CalendarFilter>('all')
  const [sprintOnly, setSprintOnly] = useState(false)

  return (
    <>
      <PageHeader
        eyebrow={`${season} season`}
        title="Race Calendar"
        description={`Every race weekend of the season. Click a weekend for the full schedule and results. All times in Belgian time (${TIME_ZONE}).`}
        actions={<DataSourceBadge />}
      />

      <AsyncContent state={schedule} loading={<CalendarSkeleton />}>
        {(races) => {
          if (races.length === 0) {
            return (
              <Card>
                <EmptyState icon={CalendarX} message={`The ${season} calendar is not available yet.`} />
              </Card>
            )
          }

          const next = findNextRace(races, now)
          const withStatus = races.map((race) => ({ race, status: getWeekendStatus(race, now) }))
          const pool = sprintOnly ? withStatus.filter((r) => r.race.isSprintWeekend) : withStatus
          const counts = {
            all: pool.length,
            upcoming: pool.filter((r) => r.status !== 'completed').length,
            completed: pool.filter((r) => r.status === 'completed').length,
          }
          const visible = pool.filter((r) =>
            filter === 'all' ? true : filter === 'completed' ? r.status === 'completed' : r.status !== 'completed',
          )

          return (
            <>
              <CalendarFilters
                filter={filter}
                onFilterChange={setFilter}
                sprintOnly={sprintOnly}
                onSprintOnlyChange={setSprintOnly}
                counts={counts}
              />
              {visible.length === 0 ? (
                <Card>
                  <EmptyState icon={CalendarX} message="No race weekends match this filter." />
                </Card>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {visible.map(({ race, status }, i) => (
                    <RaceCard
                      key={race.round}
                      race={race}
                      status={status}
                      winner={winners.data?.get(race.round)}
                      isNext={race.round === next?.round}
                      now={now}
                      index={i}
                    />
                  ))}
                </div>
              )}
            </>
          )
        }}
      </AsyncContent>
    </>
  )
}
