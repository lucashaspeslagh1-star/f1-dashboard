/**
 * Race weekend detail page (/season/:round):
 * header, countdown to the next session, full schedule and results.
 */
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, CalendarDays, ChevronLeft, ChevronRight, ExternalLink, Info, ListChecks, MapPin, Medal } from 'lucide-react'
import type { Race } from '../types/f1'
import { useSeason } from '../hooks/useSeason'
import { useSchedule } from '../hooks/useF1Data'
import { useNow } from '../hooks/useNow'
import { getWeekendStatus, weekendDateRange } from '../lib/sessions'
import { TIME_ZONE } from '../lib/time'
import Card from '../components/ui/Card'
import Flag from '../components/ui/Flag'
import Skeleton from '../components/ui/Skeleton'
import StatusBadge from '../components/ui/StatusBadge'
import SprintBadge from '../components/ui/SprintBadge'
import EmptyState from '../components/ui/EmptyState'
import AsyncContent from '../components/ui/AsyncContent'
import DataSourceBadge from '../components/ui/DataSourceBadge'
import SessionList from '../components/race/SessionList'
import ResultsTabs from '../components/season/ResultsTabs'
import NextSessionCountdown from '../components/season/NextSessionCountdown'

function BackLink() {
  return (
    <Link to="/season" className="group mb-6 inline-flex items-center gap-2 text-sm font-semibold text-zinc-400 transition hover:text-white">
      <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-0.5" /> Race calendar
    </Link>
  )
}

/** Links to the previous and next round. */
function RoundNavigation({ prev, next }: { prev?: Race; next?: Race }) {
  const base =
    'group flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-carbon-900/80 p-4 transition hover:border-f1-red/30'
  return (
    <div className="mt-8 grid gap-4 sm:grid-cols-2">
      {prev ? (
        <Link to={`/season/${prev.round}`} className={base}>
          <ChevronLeft className="size-5 text-zinc-500 transition group-hover:-translate-x-0.5 group-hover:text-f1-red" />
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-wider text-zinc-500">Round {prev.round}</p>
            <p className="truncate font-bold">{prev.name}</p>
          </div>
        </Link>
      ) : (
        <div />
      )}
      {next && (
        <Link to={`/season/${next.round}`} className={`${base} justify-end text-right`}>
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-wider text-zinc-500">Round {next.round}</p>
            <p className="truncate font-bold">{next.name}</p>
          </div>
          <ChevronRight className="size-5 text-zinc-500 transition group-hover:translate-x-0.5 group-hover:text-f1-red" />
        </Link>
      )}
    </div>
  )
}

export default function RaceWeekendPage() {
  const { round } = useParams()
  const roundNumber = Number(round)
  const { season } = useSeason()
  const schedule = useSchedule(season)
  const now = useNow(30_000)

  return (
    <>
      <BackLink />
      <AsyncContent
        state={schedule}
        loading={
          <div className="space-y-6">
            <Skeleton className="h-64 rounded-2xl" />
            <Skeleton className="h-96 rounded-2xl" />
          </div>
        }
      >
        {(races) => {
          const index = races.findIndex((r) => r.round === roundNumber)
          const race = races[index]
          if (!race) {
            return (
              <Card>
                <EmptyState message={`There is no round ${round} in the ${season} season.`} />
              </Card>
            )
          }
          const status = getWeekendStatus(race, now)

          return (
            <>
              {/* Header */}
              <Card className="bg-speed-lines">
                <div className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-f1-red/15 blur-3xl" />
                <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-f1-red via-f1-red/40 to-transparent" />
                <div className="relative grid grid-cols-1 gap-8 p-5 sm:p-8 lg:grid-cols-[1.3fr_1fr] lg:items-center lg:p-10">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-[0.25em] text-f1-red">
                        Round {race.round} / {races.length}
                      </span>
                      <StatusBadge status={status} />
                      {race.isSprintWeekend && <SprintBadge />}
                    </div>
                    <h1 className="mt-3 break-words text-3xl font-black uppercase italic leading-[0.95] tracking-tight sm:text-6xl">
                      {race.name}
                    </h1>
                    <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-zinc-300">
                      <span className="flex items-center gap-2">
                        <Flag country={race.country} className="h-4 w-6" />
                        {race.locality}, {race.country}
                      </span>
                      <span className="flex items-center gap-2">
                        <MapPin className="size-4 text-zinc-500" /> {race.circuitName}
                      </span>
                      <span className="flex items-center gap-2">
                        <CalendarDays className="size-4 text-zinc-500" /> {weekendDateRange(race)} {race.season}
                      </span>
                    </div>
                    <a
                      href={race.wikiUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-400 underline decoration-white/20 underline-offset-4 transition hover:text-white hover:decoration-f1-red"
                    >
                      Read more on Wikipedia <ExternalLink className="size-3.5" />
                    </a>
                  </div>
                  <div className="min-w-0">
                    <NextSessionCountdown race={race} />
                  </div>
                </div>
              </Card>

              {/* Schedule + results */}
              <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
                <section className="min-w-0">
                  <h2 className="mb-4 flex items-center gap-2.5 text-xl font-bold uppercase tracking-wide">
                    <span className="h-6 w-1.5 -skew-x-[20deg] rounded-sm bg-f1-red" aria-hidden />
                    <ListChecks className="size-5 text-zinc-400" /> Schedule
                  </h2>
                  <Card className="p-4">
                    <p className="mb-3 px-1 text-xs font-semibold uppercase tracking-widest text-zinc-500">
                      {race.isSprintWeekend ? 'Sprint weekend format' : 'Standard weekend format'}
                    </p>
                    <SessionList race={race} now={now} />
                    <p className="mt-4 flex items-start gap-2 px-1 text-xs text-zinc-500">
                      <Info className="mt-0.5 size-3.5 shrink-0" />
                      Times in Belgian time ({TIME_ZONE}). "Live" is estimated from typical session lengths.
                    </p>
                  </Card>
                </section>

                <section className="min-w-0">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <h2 className="flex items-center gap-2.5 text-xl font-bold uppercase tracking-wide">
                      <span className="h-6 w-1.5 -skew-x-[20deg] rounded-sm bg-f1-red" aria-hidden />
                      <Medal className="size-5 text-zinc-400" /> Results
                    </h2>
                    <DataSourceBadge />
                  </div>
                  <Card>
                    {/* key resets the selected tab when you go to another round */}
                    <ResultsTabs key={`${race.season}-${race.round}`} race={race} now={now} />
                  </Card>
                </section>
              </div>

              <RoundNavigation prev={races[index - 1]} next={races[index + 1]} />
            </>
          )
        }}
      </AsyncContent>
    </>
  )
}
