import { describe, expect, it } from 'vitest'
import { ApiError } from '../api/errors.ts'
import { formatApiError, formatCountdown, formatDuration, formatPercent } from './format.ts'
import { plainText } from './text.ts'

describe('format', () => {
  it('formats countdowns', () => {
    expect(formatCountdown(30_000)).toBe('under a minute')
    expect(formatCountdown(12 * 60_000)).toBe('12m')
    expect(formatCountdown(5 * 3_600_000 + 12 * 60_000)).toBe('5h 12m')
    expect(formatCountdown(2 * 3_600_000)).toBe('2h')
  })

  it('formats durations and percents', () => {
    expect(formatDuration(65_000)).toBe('1:05')
    expect(formatPercent(0.5, 0)).toBe('—')
    expect(formatPercent(0.666, 3)).toBe('67%')
  })

  it('uses the available count in a not-enough-questions error', () => {
    const error = (available: number, requested: number) =>
      new ApiError(422, 'NOT_ENOUGH_QUESTIONS', 'x', { available, requested })
    expect(formatApiError(error(3, 10))).toBe('Only 3 questions match these filters, and this session needs 10. Widen a filter.')
    expect(formatApiError(error(7, 10))).toContain('or choose 5 questions')
    expect(formatApiError(error(1, 5))).toContain('Only 1 question matches')
    expect(formatApiError(error(0, 5))).toBe('No questions match these filters. Remove one to widen the set.')
  })

  it('strips backticks for labels', () => {
    expect(plainText('Call `foo()` then `bar`')).toBe('Call foo() then bar')
  })
})
