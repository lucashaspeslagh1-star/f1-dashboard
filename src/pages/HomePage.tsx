/**
 * HOME page. Loads four real data sets for the selected season and
 * passes them to the home components. Each block handles its own
 * loading / error state, so one failing request doesn't break the page.
 */
import { CalendarClock, Flag as FlagIcon, Trophy, Users, Wrench } from 'lucide-react'
import { useSeason } from '../hooks/useSeason'
import { useConstructorStandings, useDriverStandings, useLatestResult, useSchedule } from '../hooks/useF1Data'
import { useNow } from '../hooks/useNow'
import { findNextRace } from '../lib/sessions'
import { teamColor } from '../lib/teams'
import type { ConstructorStanding, DriverStanding } from '../types/f1'
import Card from '../components/ui/Card'
import Skeleton from '../components/ui/Skeleton'
import SectionHeader from '../components/ui/SectionHeader'
import AsyncContent from '../components/ui/AsyncContent'
import EmptyState from '../components/ui/EmptyState'
import DataSourceBadge from '../components/ui/DataSourceBadge'
import NextRaceHero from '../components/home/NextRaceHero'
import SeasonOverview from '../components/home/SeasonOverview'
import StandingsPreview, { type StandingEntry } from '../components/home/StandingsPreview'
import UpcomingRaces from '../components/home/UpcomingRaces'
import LatestResult from '../components/home/LatestResult'

// Convert standings into the generic format StandingsPreview understands
const driverEntry = (s: DriverStanding): StandingEntry => {
  const team = s.constructors[s.constructors.length - 1]
  return {
    id: s.driver.id,
    positionText: s.positionText,
    firstName: s.driver.givenName,
    name: s.driver.familyName,
    detail: team?.name ?? '',
    nationality: s.driver.nationality,
    points: s.points,
    wins: s.wins,
    color: teamColor(team?.id),
  }
}

const constructorEntry = (s: ConstructorStanding): StandingEntry => ({
  id: s.constructor.id,
  positionText: s.positionText,
  name: s.constructor.name,
  detail: s.constructor.nationality,
  nationality: s.constructor.nationality,
  points: s.points,
  wins: s.wins,
  color: teamColor(s.constructor.id),
})

export default function HomePage() {
  const { season } = useSeason()
  const schedule = useSchedule(season)
  const drivers = useDriverStandings(season)
  const constructors = useConstructorStandings(season)
  const latest = useLatestResult(season)
  const now = useNow(60_000)

  // Once every race is done, the leader is the champion
  const seasonOver = schedule.data !== undefined && schedule.data.length > 0 && !findNextRace(schedule.data, now)
  const leaderLabel = seasonOver ? 'Champion' : 'Championship leader'

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-zinc-500">
          <span className="text-f1-red">{season}</span> Formula 1 World Championship
        </p>
        <DataSourceBadge />
      </div>

      {/* Next Grand Prix + countdown */}
      <AsyncContent state={schedule} loading={<Skeleton className="h-[28rem] rounded-2xl" />}>
        {(races) => <NextRaceHero races={races} season={season} leader={drivers.data?.[0]} />}
      </AsyncContent>

      {/* Season overview */}
      <section>
        <SectionHeader title="Season overview" icon={CalendarClock} link={{ to: '/season', label: 'Full calendar' }} />
        <AsyncContent state={schedule} loading={<Skeleton className="h-40 rounded-2xl" />}>
          {(races) => <SeasonOverview races={races} />}
        </AsyncContent>
      </section>

      {/* Championship leaders & top 3 */}
      <section>
        <SectionHeader title="Championship top 3" icon={Trophy} link={{ to: '/standings', label: 'Full standings' }} />
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <h3 className="flex items-center gap-2 border-b border-white/5 px-5 py-3 text-sm font-bold uppercase tracking-wider text-zinc-300 sm:px-6">
              <Users className="size-4 text-f1-red" /> Drivers
            </h3>
            <AsyncContent state={drivers}>
              {(list) =>
                list.length ? (
                  <StandingsPreview entries={list.slice(0, 3).map(driverEntry)} leaderLabel={leaderLabel} />
                ) : (
                  <EmptyState message="No drivers' standings yet for this season." />
                )
              }
            </AsyncContent>
          </Card>
          <Card>
            <h3 className="flex items-center gap-2 border-b border-white/5 px-5 py-3 text-sm font-bold uppercase tracking-wider text-zinc-300 sm:px-6">
              <Wrench className="size-4 text-f1-red" /> Constructors
            </h3>
            <AsyncContent state={constructors}>
              {(list) =>
                list.length ? (
                  <StandingsPreview entries={list.slice(0, 3).map(constructorEntry)} leaderLabel={leaderLabel} />
                ) : (
                  <EmptyState
                    message={
                      Number(season) < 1958
                        ? "The Constructors' Championship started in 1958."
                        : "No constructors' standings yet for this season."
                    }
                  />
                )
              }
            </AsyncContent>
          </Card>
        </div>
      </section>

      {/* Latest result + upcoming races */}
      <div className="grid gap-6 lg:grid-cols-5">
        <section className="lg:col-span-3">
          <SectionHeader title="Latest result" icon={FlagIcon} />
          <Card>
            <AsyncContent state={latest}>
              {(result) =>
                result ? <LatestResult data={result} /> : <EmptyState message="No race has been held yet this season." />
              }
            </AsyncContent>
          </Card>
        </section>
        <section className="lg:col-span-2">
          <SectionHeader title="Upcoming races" icon={CalendarClock} link={{ to: '/season', label: 'Calendar' }} />
          <Card>
            <AsyncContent state={schedule}>{(races) => <UpcomingRaces races={races} />}</AsyncContent>
          </Card>
        </section>
      </div>
    </div>
  )
}
