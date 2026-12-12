import { browserTimeZone } from '../api/stats.ts'
import type { StatsResponse } from '../api/types.ts'
import { calendarWeeks, DAY_STATE_LABEL } from '../lib/calendar.ts'

const NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

/** This ISO week, Monday to Sunday: finished days, the grace day, misses, and today. */
export function WeekStrip({ stats, now }: { stats: StatsResponse; now: Date }) {
  const [week = []] = calendarWeeks(
    stats.recentSessions.map((session) => session.completedAt),
    now,
    browserTimeZone(),
    1,
  )
  return (
    <ol className="week-strip" aria-label="This week">
      {week.map((item, index) => (
        <li key={item.day} className="week-day" data-state={item.state} aria-label={`${NAMES[index]}, ${DAY_STATE_LABEL[item.state]}`}>
          <span className="week-dot" aria-hidden="true" />
          <span className="week-name" aria-hidden="true">
            {NAMES[index]?.slice(0, 1)}
          </span>
        </li>
      ))}
    </ol>
  )
}
