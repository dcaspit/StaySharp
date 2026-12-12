import { analyzeStreak, browserTimeZone, calendarDay, isoWeekStart } from '../api/stats.ts'
import type { StatsResponse } from '../api/types.ts'

type DayState = 'done' | 'grace' | 'missed' | 'today' | 'future'

const NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const LABEL: Record<DayState, string> = {
  done: 'finished',
  grace: 'missed, forgiven by the grace day',
  missed: 'missed',
  today: 'today, not finished yet',
  future: 'still to come',
}

function addDays(day: string, count: number): string {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(Date.UTC(y ?? 0, (m ?? 1) - 1, (d ?? 1) + count)).toISOString().slice(0, 10)
}

/** This ISO week, Monday to Sunday: finished days, the grace day, misses, and today. */
export function WeekStrip({ stats, now }: { stats: StatsResponse; now: Date }) {
  const zone = browserTimeZone()
  const today = calendarDay(now, zone)
  const completed = stats.recentSessions.map((session) => session.completedAt)
  const done = new Set(completed.map((iso) => calendarDay(new Date(iso), zone)))
  const grace = new Set(analyzeStreak(completed, now, zone).graceDays)
  const monday = isoWeekStart(today)
  const days = NAMES.map((name, index) => {
    const day = addDays(monday, index)
    const state: DayState = done.has(day)
      ? 'done'
      : grace.has(day)
        ? 'grace'
        : day === today
          ? 'today'
          : day < today
            ? 'missed'
            : 'future'
    return { name, day, state }
  })

  return (
    <ol className="week-strip" aria-label="This week">
      {days.map((item) => (
        <li key={item.day} className="week-day" data-state={item.state} aria-label={`${item.name}, ${LABEL[item.state]}`}>
          <span className="week-dot" aria-hidden="true" />
          <span className="week-name" aria-hidden="true">
            {item.name.slice(0, 1)}
          </span>
        </li>
      ))}
    </ol>
  )
}
