/**
 * Date & time formatting. Everything is shown in Belgian time (Europe/Brussels),
 * which automatically switches between CET (winter) and CEST (summer).
 */

export const TIME_ZONE = 'Europe/Brussels'
const LOCALE = 'en-GB'

function format(date: Date, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, ...options }).format(date)
}

/** "Sat 6 Dec" */
export const formatDayDate = (d: Date) =>
  format(d, { weekday: 'short', day: 'numeric', month: 'short' })

/** "6 Dec 2026" */
export const formatFullDate = (d: Date) =>
  format(d, { day: 'numeric', month: 'short', year: 'numeric' })

/** "14:00" */
export const formatTime = (d: Date) => format(d, { hour: '2-digit', minute: '2-digit', hour12: false })

/** "CET" or "CEST", depending on the date */
export function timeZoneName(d: Date): string {
  const part = new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, timeZoneName: 'short' })
    .formatToParts(d)
    .find((p) => p.type === 'timeZoneName')
  return part?.value ?? 'CET'
}

/** A "YYYY-MM-DD" string as a Date at noon UTC (safe for showing just the day). */
export const dateOnly = (iso: string) => new Date(`${iso}T12:00:00Z`)

/** "4 – 6 Dec" or "28 Feb – 2 Mar" */
export function formatDateRange(start: Date, end: Date): string {
  // Only one day (e.g. old seasons where we only know the race date)
  if (formatFullDate(start) === formatFullDate(end)) return format(end, { day: 'numeric', month: 'short' })

  const sameMonth =
    format(start, { month: 'short', year: 'numeric' }) === format(end, { month: 'short', year: 'numeric' })
  const startText = sameMonth ? format(start, { day: 'numeric' }) : format(start, { day: 'numeric', month: 'short' })
  return `${startText} – ${format(end, { day: 'numeric', month: 'short' })}`
}
