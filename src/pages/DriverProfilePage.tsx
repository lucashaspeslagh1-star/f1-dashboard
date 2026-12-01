/**
 * Driver profile (/drivers/:driverId): personal details, career totals
 * and the final championship position of every season.
 */
import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Award,
  CalendarRange,
  Crown,
  ExternalLink,
  Flag as FlagIcon,
  Info,
  Medal,
  Percent,
  Timer,
  Trophy,
} from 'lucide-react'
import type { DriverCareer, DriverSeasonResult } from '../types/f1'
import { useSeason } from '../hooks/useSeason'
import { useDriverCareer, useDriverSeasonResults, useHeadshots, useSchedule } from '../hooks/useF1Data'
import { useNow } from '../hooks/useNow'
import { findNextRace } from '../lib/sessions'
import { teamColor } from '../lib/teams'
import { ageOn, isRecentDriver } from '../lib/age'
import { formatFullDate, dateOnly } from '../lib/time'
import Card from '../components/ui/Card'
import Flag from '../components/ui/Flag'
import Skeleton from '../components/ui/Skeleton'
import EmptyState from '../components/ui/EmptyState'
import AsyncContent from '../components/ui/AsyncContent'
import DataSourceBadge from '../components/ui/DataSourceBadge'
import SectionHeader from '../components/ui/SectionHeader'
import { SkeletonRows } from '../components/ui/Skeleton'
import DriverPhoto from '../components/drivers/DriverPhoto'
import CareerStat from '../components/drivers/CareerStat'
import SeasonHistoryTable from '../components/drivers/SeasonHistoryTable'

function BackLink() {
  return (
    <Link to="/drivers" className="group mb-6 inline-flex items-center gap-2 text-sm font-semibold text-zinc-400 transition hover:text-white">
      <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-0.5" /> All drivers
    </Link>
  )
}

/** Small label/value pair in the header. */
function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-widest text-zinc-500">{label}</p>
      <p className="mt-0.5 font-bold text-zinc-100">{children}</p>
    </div>
  )
}

interface ProfileProps {
  career: DriverCareer
  history: ReturnType<typeof useDriverSeasonResults>
  photoUrl: string | null
  ongoingSeason: number | null
}

function Profile({ career, history, photoUrl, ongoingSeason }: ProfileProps) {
  const { driver, seasons } = career
  const lastSeason = seasons[seasons.length - 1]
  const recent = isRecentDriver(lastSeason)
  const historyRows: DriverSeasonResult[] = history.data?.rows ?? []
  const failedSeasons = history.data?.failedSeasons ?? []
  const incomplete = failedSeasons.length > 0

  // Team: taken from the most recent season in the history
  const lastRow = historyRows[historyRows.length - 1]
  const lastTeam = lastRow?.teams[lastRow.teams.length - 1]
  const color = teamColor(lastTeam?.id)
  const isCurrent = lastSeason === new Date().getFullYear()

  // Titles = seasons finished P1, but not a season that is still running
  const titles = historyRows.filter((r) => r.position === 1 && r.season !== ongoingSeason).map((r) => r.season)
  // The API has no qualifying results at all before 1994
  const noQualifyingData = lastSeason !== undefined && lastSeason < 1994
  const winRate = career.entries > 0 ? (career.wins / career.entries) * 100 : 0

  return (
    <>
      {/* Header */}
      <Card className="bg-speed-lines">
        <div className="absolute inset-x-0 top-0 z-10 h-1" style={{ backgroundColor: color }} />
        <div className="grid grid-cols-1 md:grid-cols-[18rem_1fr]">
          <div className="group relative h-72 md:h-full md:min-h-80">
            <DriverPhoto
              photoUrl={photoUrl}
              givenName={driver.givenName}
              familyName={driver.familyName}
              color={color}
              className="absolute inset-0"
            />
          </div>
          <div className="relative min-w-0 p-6 sm:p-8">
            <span className="pointer-events-none absolute right-6 top-4 text-8xl font-black italic leading-none text-white/[0.06] sm:text-9xl">
              {driver.number ?? ''}
            </span>
            <div className="relative">
              <div className="flex flex-wrap items-center gap-2">
                {driver.code && (
                  <span className="rounded-md bg-white/5 px-2 py-0.5 text-xs font-black tracking-widest text-zinc-300 ring-1 ring-white/10">
                    {driver.code}
                  </span>
                )}
                {titles.length > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-300/10 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-300 ring-1 ring-amber-300/30">
                    <Crown className="size-3" /> {titles.length}× World Champion
                  </span>
                )}
              </div>
              <p className="mt-3 text-xl text-zinc-400">{driver.givenName}</p>
              <h1 className="break-words text-4xl font-black uppercase italic leading-none tracking-tight sm:text-6xl">
                {driver.familyName}
              </h1>
              <p className="mt-3 flex items-center gap-2 text-zinc-300">
                <Flag nationality={driver.nationality} className="h-4 w-6" />
                {driver.nationality}
              </p>

              <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
                <Detail label="Born">
                  {driver.dateOfBirth ? formatFullDate(dateOnly(driver.dateOfBirth)) : 'Unknown'}
                </Detail>
                {driver.dateOfBirth && recent && <Detail label="Age">{ageOn(driver.dateOfBirth, new Date())}</Detail>}
                <Detail label="Debut season">{seasons[0] ?? '–'}</Detail>
                <Detail label={isCurrent ? 'Current team' : 'Last team'}>
                  {lastTeam ? (
                    <span className="flex items-center gap-2">
                      <span className="h-4 w-1 rounded-full" style={{ backgroundColor: color }} />
                      {lastTeam.name}
                    </span>
                  ) : history.loading ? (
                    <Skeleton className="h-5 w-24" />
                  ) : (
                    '–'
                  )}
                </Detail>
                <Detail label="Driver number">{driver.number ?? '–'}</Detail>
                <Detail label="Seasons">
                  {seasons.length} {seasons.length > 0 && <span className="font-normal text-zinc-500">({seasons[0]}–{lastSeason})</span>}
                </Detail>
              </div>

              <a
                href={driver.wikiUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-400 underline decoration-white/20 underline-offset-4 transition hover:text-white hover:decoration-f1-red"
              >
                Read more on Wikipedia <ExternalLink className="size-3.5" />
              </a>
            </div>
          </div>
        </div>
      </Card>

      {/* Career statistics */}
      <section className="mt-10">
        <SectionHeader title="Career statistics" icon={Award} subtitle="Grand Prix only – sprint races are not included." />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          <CareerStat
            icon={Crown}
            label="World titles"
            value={
              history.loading ? <Skeleton className="h-9 w-10" /> : history.error ? '–' : incomplete ? `${titles.length}+` : titles.length
            }
            hint={
              <>
                {titles.length > 0 && titles.join(', ')}
                {(incomplete || history.error) && <span className="block">Some seasons could not be loaded</span>}
              </>
            }
            highlight={titles.length > 0}
          />
          <CareerStat icon={FlagIcon} label="Grand Prix entries" value={career.entries} delay={50} />
          <CareerStat icon={Trophy} label="Wins" value={career.wins} delay={100} />
          <CareerStat icon={Medal} label="Podiums" value={career.podiums} delay={150} />
          <CareerStat
            icon={Timer}
            label="Pole positions"
            value={noQualifyingData ? 'n/a' : career.polesComplete ? career.poles : `${career.poles}*`}
            hint={
              noQualifyingData
                ? 'No qualifying data before 1994'
                : career.polesComplete
                  ? undefined
                  : '* qualifying data incomplete before 2003'
            }
            delay={200}
          />
          <CareerStat icon={Percent} label="Win rate" value={`${winRate.toFixed(1)}%`} delay={250} />
        </div>
      </section>

      {/* Season by season */}
      <section className="mt-10">
        <SectionHeader
          title="Season by season"
          icon={CalendarRange}
          subtitle="Final championship position each season. Click a season to see its standings."
        />
        <Card>
          <AsyncContent state={history} loading={<SkeletonRows rows={Math.min(seasons.length, 8)} />}>
            {({ rows }) =>
              rows.length ? (
                <>
                  {incomplete && (
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 bg-amber-400/5 px-4 py-3 text-sm text-amber-200">
                      <span>Could not load: {failedSeasons.join(', ')}. The data service may be busy.</span>
                      <button
                        type="button"
                        onClick={history.reload}
                        className="rounded-lg px-3 py-1 font-semibold ring-1 ring-amber-300/30 transition hover:bg-amber-300/10"
                      >
                        Try again
                      </button>
                    </div>
                  )}
                  <SeasonHistoryTable rows={rows} ongoingSeason={ongoingSeason} />
                </>
              ) : (
                <EmptyState message="No championship results available." />
              )
            }
          </AsyncContent>
        </Card>
      </section>

      <p className="mt-4 flex items-start gap-2 text-xs text-zinc-500">
        <Info className="mt-0.5 size-3.5 shrink-0" />
        Statistics are calculated from the Jolpica F1 database. Photos are provided by OpenF1 for the current grid only.
      </p>
    </>
  )
}

export default function DriverProfilePage() {
  const { driverId = '' } = useParams()
  const { currentYear } = useSeason()
  const career = useDriverCareer(driverId)
  const history = useDriverSeasonResults(driverId, career.data?.seasons)
  const headshots = useHeadshots()
  const currentSchedule = useSchedule(currentYear)
  const now = useNow(60_000)

  // While the current season is running, a P1 in it doesn't count as a title yet.
  // (If the schedule can't be loaded we play it safe and treat it as running.)
  const races = currentSchedule.data
  const currentSeasonOver = races !== undefined && races.length > 0 && !findNextRace(races, now)
  const ongoingSeason = currentSeasonOver ? null : Number(currentYear)

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <BackLink />
        <DataSourceBadge className="mb-6" />
      </div>
      <AsyncContent
        state={career}
        loading={
          <div className="space-y-6">
            <Skeleton className="h-80 rounded-2xl" />
            <Skeleton className="h-32 rounded-2xl" />
          </div>
        }
      >
        {(data) =>
          data ? (
            <Profile
              career={data}
              history={history}
              photoUrl={headshots.data?.find(data.driver.code, data.driver.familyName) ?? null}
              ongoingSeason={ongoingSeason}
            />
          ) : (
            <Card>
              <EmptyState message="This driver could not be found." />
            </Card>
          )
        }
      </AsyncContent>
    </>
  )
}
