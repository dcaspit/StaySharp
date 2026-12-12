import { analyzeStreak, calendarDay, isoWeekStart } from '../api/stats.ts'

export type DayState = 'done' | 'grace' | 'missed' | 'today' | 'future' | 'unknown'

export interface CalendarDay {
  day: string
  state: DayState
}

export const DAY_STATE_LABEL: Record<DayState, string> = {
  done: 'finished',
  grace: 'missed, forgiven by the grace day',
  missed: 'missed',
  today: 'today, not finished yet',
  future: 'still to come',
  unknown: 'no record',
}

export function addDays(day: string, count: number): string {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(Date.UTC(y ?? 0, (m ?? 1) - 1, (d ?? 1) + count)).toISOString().slice(0, 10)
}

/**
 * The last `weeks` ISO weeks, Monday first, ending with the current week.
 * Days before the oldest session in `completedAt` are unknown rather than missed: either the
 * reader had not started, or the stats API cut the list off at 20 sessions.
 */
export function calendarWeeks(
  completedAt: readonly string[],
  now: Date,
  timeZone: string,
  weeks: number,
): CalendarDay[][] {
  const today = calendarDay(now, timeZone)
  const done = new Set(completedAt.map((iso) => calendarDay(new Date(iso), timeZone)))
  const grace = new Set(analyzeStreak(completedAt, now, timeZone).graceDays)
  const oldest = completedAt.reduce<string | null>((min, iso) => {
    const day = calendarDay(new Date(iso), timeZone)
    return min === null || day < min ? day : min
  }, null)
  const start = addDays(isoWeekStart(today), -7 * (weeks - 1))
  return Array.from({ length: weeks }, (_, week) =>
    Array.from({ length: 7 }, (_, offset) => {
      const day = addDays(start, week * 7 + offset)
      const state: DayState = done.has(day)
        ? 'done'
        : grace.has(day)
          ? 'grace'
          : day === today
            ? 'today'
            : day > today
              ? 'future'
              : oldest === null || day < oldest
                ? // Before the first session on record, a day was not missed; there is just nothing to show.
                  // With a full (cut-off) history the record may be incomplete, which reads the same way.
                  'unknown'
                : 'missed'
      return { day, state }
    }),
  )
}
