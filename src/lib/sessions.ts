/**
 * Logic to decide whether a session / race weekend is completed, live or upcoming.
 *
 * The API gives start times but no end times, so we use typical session
 * lengths. "Live" is therefore an estimate based on the official schedule.
 */
import type { Race, Session, SessionKey, SessionStatus, WeekendStatus } from '../types/f1'
import { dateOnly, formatDateRange } from './time'

const DURATION_MINUTES: Record<SessionKey, number> = {
  FP1: 60,
  FP2: 60,
  FP3: 60,
  SprintQualifying: 45,
  Sprint: 60,
  Qualifying: 60,
  Race: 120,
}

const DAY_MS = 24 * 60 * 60 * 1000

/** Start and (estimated) end of a session. Without a known time we use the whole day. */
function sessionWindow(session: Session): { start: Date; end: Date } {
  if (session.start) {
    return {
      start: session.start,
      end: new Date(session.start.getTime() + DURATION_MINUTES[session.key] * 60 * 1000),
    }
  }
  const dayStart = new Date(`${session.date}T00:00:00Z`)
  return { start: dayStart, end: new Date(dayStart.getTime() + DAY_MS) }
}

export function getSessionStatus(session: Session, now: Date): SessionStatus {
  const { start, end } = sessionWindow(session)
  if (now < start) return 'upcoming'
  if (now < end) return session.start ? 'live' : 'upcoming'
  return 'completed'
}

/** The race session of a weekend (always present). */
export const raceSession = (race: Race): Session =>
  race.sessions.find((s) => s.key === 'Race') ?? race.sessions[race.sessions.length - 1]

export function getWeekendStatus(race: Race, now: Date): WeekendStatus {
  const statuses = race.sessions.map((s) => getSessionStatus(s, now))
  if (getSessionStatus(raceSession(race), now) === 'completed') return 'completed'
  if (statuses.includes('live')) return 'live'
  // Weekend counts as "this weekend" from 2 days before the first session
  const first = race.sessions[0]
  const firstStart = first.start ?? dateOnly(first.date)
  if (now.getTime() > firstStart.getTime() - 2 * DAY_MS) return 'this-weekend'
  return 'upcoming'
}

/** The first race weekend that is not completed yet (or undefined when the season is over). */
export const findNextRace = (races: Race[], now: Date) =>
  races.find((race) => getWeekendStatus(race, now) !== 'completed')

/** The next session of a weekend that has not finished yet. */
export const findNextSession = (race: Race, now: Date) =>
  race.sessions.find((s) => getSessionStatus(s, now) !== 'completed')

/** "4 – 6 Dec" for a whole race weekend. */
export function weekendDateRange(race: Race): string {
  const first = race.sessions[0]
  const start = first?.start ?? dateOnly(first?.date ?? race.date)
  const end = race.start ?? dateOnly(race.date)
  return formatDateRange(start, end)
}
