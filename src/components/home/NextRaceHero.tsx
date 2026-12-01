import { Link } from 'react-router-dom'
import { ArrowRight, CalendarDays, Flag as FlagIcon, MapPin, Trophy } from 'lucide-react'
import type { DriverStanding, Race } from '../../types/f1'
import { useNow } from '../../hooks/useNow'
import { findNextRace, getWeekendStatus, weekendDateRange } from '../../lib/sessions'
import { formatDayDate, formatTime, timeZoneName } from '../../lib/time'
import Card from '../ui/Card'
import Flag from '../ui/Flag'
import StatusBadge from '../ui/StatusBadge'
import SprintBadge from '../ui/SprintBadge'
import EmptyState from '../ui/EmptyState'
import SessionList from '../race/SessionList'
import Countdown from './Countdown'

interface Props {
  races: Race[]
  season: string
  /** Current championship leader, used when the season is over */
  leader?: DriverStanding
}

function Glow() {
  return (
    <>
      <div className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-f1-red/20 blur-3xl" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-f1-red via-f1-red/40 to-transparent" />
    </>
  )
}

export default function NextRaceHero({ races, season, leader }: Props) {
  const now = useNow(1000)

  if (races.length === 0) {
    return (
      <Card>
        <EmptyState icon={CalendarDays} message={`The ${season} race calendar is not available yet.`} />
      </Card>
    )
  }

  const next = findNextRace(races, now)

  // Season is over: show the champion instead of a countdown
  if (!next) {
    return (
      <Card className="bg-speed-lines">
        <Glow />
        <div className="relative p-6 sm:p-10">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-f1-red">Season complete</p>
          <h1 className="mt-3 text-4xl font-black uppercase italic leading-none tracking-tight sm:text-6xl">
            {season} Formula 1 season
          </h1>
          <p className="mt-3 text-zinc-400">All {races.length} rounds have been completed.</p>
          {leader && (
            <div className="mt-8 inline-flex items-center gap-4 rounded-2xl border border-amber-400/20 bg-amber-400/5 px-5 py-4">
              <Trophy className="size-8 text-amber-300" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-amber-300/80">Drivers' Champion</p>
                <p className="text-2xl font-black uppercase">{leader.driver.fullName}</p>
                <p className="text-sm text-zinc-400">
                  {leader.points} points · {leader.wins} wins
                </p>
              </div>
            </div>
          )}
        </div>
      </Card>
    )
  }

  const status = getWeekendStatus(next, now)
  const raceStart = next.start
  const raceStarted = raceStart !== null && now >= raceStart

  return (
    <Card className="bg-speed-lines">
      <Glow />
      <div className="relative grid grid-cols-1 gap-8 p-5 sm:p-8 lg:grid-cols-[1.35fr_1fr] lg:p-10">
        {/* Left: race info + countdown (min-w-0 lets long content shrink on small screens) */}
        <div className="flex min-w-0 flex-col">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-[0.25em] text-f1-red">Next Grand Prix</span>
            <span className="text-xs font-semibold text-zinc-500">
              Round {next.round} / {races.length}
            </span>
            {status !== 'upcoming' && <StatusBadge status={status} />}
            {next.isSprintWeekend && <SprintBadge />}
          </div>

          <h1 className="mt-3 text-3xl font-black uppercase italic leading-[0.95] tracking-tight break-words sm:text-6xl">
            {next.name}
          </h1>

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-zinc-300">
            <span className="flex items-center gap-2">
              <Flag country={next.country} className="h-4 w-6" />
              {next.locality}, {next.country}
            </span>
            <span className="flex items-center gap-2">
              <MapPin className="size-4 text-zinc-500" />
              {next.circuitName}
            </span>
            <span className="flex items-center gap-2">
              <CalendarDays className="size-4 text-zinc-500" />
              {weekendDateRange(next)}
            </span>
          </div>

          <div className="mt-8">
            {raceStart && !raceStarted && (
              <>
                <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-zinc-500">Lights out in</p>
                <Countdown target={raceStart} now={now} />
                <p className="mt-4 text-sm text-zinc-400">
                  Race start: {formatDayDate(raceStart)} at{' '}
                  <strong className="text-white">{formatTime(raceStart)}</strong> {timeZoneName(raceStart)}
                </p>
              </>
            )}
            {raceStarted && (
              <p className="flex items-center gap-3 text-2xl font-black uppercase italic">
                <FlagIcon className="size-7 text-f1-red" /> Race in progress
              </p>
            )}
            {!raceStart && <p className="text-zinc-400">The race start time has not been announced yet.</p>}
          </div>

          <Link
            to={`/season/${next.round}`}
            className="group mt-8 inline-flex w-fit items-center gap-2 rounded-lg bg-f1-red px-5 py-3 text-sm font-bold uppercase tracking-wider text-white shadow-lg shadow-f1-red/20 transition hover:bg-f1-red-light hover:shadow-f1-red/40"
          >
            Weekend details
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        {/* Right: weekend schedule */}
        <div className="min-w-0">
          <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-zinc-500">
            Weekend schedule · Belgian time
          </p>
          <SessionList race={next} now={now} />
        </div>
      </div>
    </Card>
  )
}
