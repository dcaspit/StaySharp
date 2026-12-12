import { describe, expect, it } from 'vitest'
import { addDays, calendarWeeks } from './calendar.ts'

const zone = 'UTC'
// Friday 2026-12-11.
const now = new Date('2026-12-11T12:00:00.000Z')

describe('calendarWeeks', () => {
  it('starts on Monday and ends with the current week', () => {
    const weeks = calendarWeeks([], now, zone, 2)
    expect(weeks).toHaveLength(2)
    expect(weeks[0]?.[0]?.day).toBe('2026-11-30')
    expect(weeks[1]?.[6]?.day).toBe('2026-12-13')
  })

  it('marks finished days, the grace day, today, misses, and the future', () => {
    const [week = []] = calendarWeeks(['2026-12-09T10:00:00.000Z', '2026-12-07T10:00:00.000Z'], now, zone, 1)
    const states = Object.fromEntries(week.map((item) => [item.day, item.state]))
    expect(states['2026-12-07']).toBe('done')
    // Walking back from today, Thursday is the week's one forgiven miss; Tuesday is a second miss.
    expect(states['2026-12-08']).toBe('missed')
    expect(states['2026-12-09']).toBe('done')
    expect(states['2026-12-10']).toBe('grace')
    expect(states['2026-12-11']).toBe('today')
    expect(states['2026-12-12']).toBe('future')
  })

  it('treats days before the first session on record as unknown, not missed', () => {
    const [week = []] = calendarWeeks(['2026-12-10T10:00:00.000Z'], now, zone, 1)
    expect(week[0]?.state).toBe('unknown')
    expect(calendarWeeks([], now, zone, 1)[0]?.[0]?.state).toBe('unknown')
  })

  it('adds days across month and year ends', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2024-03-01', -1)).toBe('2024-02-29')
  })
})
