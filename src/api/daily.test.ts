import { describe, expect, it } from 'vitest'
import { BANK } from './bank.ts'
import { DAILY_EPOCH, DAILY_SIZE, dailyNumber, dailyQuestions, msUntilNextDay } from './daily.ts'
import { addDays } from '../lib/calendar.ts'

describe('dailyNumber', () => {
  it('counts the epoch as #1 and steps by civil day', () => {
    expect(dailyNumber(DAILY_EPOCH)).toBe(1)
    expect(dailyNumber(addDays(DAILY_EPOCH, 1))).toBe(2)
    expect(dailyNumber(addDays(DAILY_EPOCH, 365))).toBe(366)
  })

  it('does not drift across a DST change', () => {
    expect(dailyNumber('2027-03-29') - dailyNumber('2027-03-27')).toBe(2)
    expect(dailyNumber('2027-11-08') - dailyNumber('2027-11-06')).toBe(2)
  })

  it('rejects a malformed day', () => {
    expect(() => dailyNumber('12/12/2026')).toThrow()
  })
})

describe('dailyQuestions', () => {
  it('is the same for the same date, whatever order the bank is in', () => {
    const ids = (bank: typeof BANK) => dailyQuestions(bank, '2027-01-05').map((question) => question.id)
    expect(ids([...BANK].reverse())).toEqual(ids(BANK))
  })

  it('returns five distinct questions that mix formats', () => {
    for (let offset = 0; offset < 60; offset += 1) {
      const set = dailyQuestions(BANK, addDays(DAILY_EPOCH, offset))
      expect(set).toHaveLength(DAILY_SIZE)
      expect(new Set(set.map((question) => question.id)).size).toBe(DAILY_SIZE)
      expect(new Set(set.map((question) => question.kind ?? 'mcq')).size).toBeGreaterThan(1)
    }
  })

  it('uses every question once per cycle when the bank is a multiple of five', () => {
    const days = BANK.length / DAILY_SIZE
    const seen = new Set<string>()
    for (let offset = 0; offset < days; offset += 1) {
      for (const question of dailyQuestions(BANK, addDays(DAILY_EPOCH, offset))) seen.add(question.id)
    }
    expect(seen.size).toBe(BANK.length)
  })

  it('needs at least five questions', () => {
    expect(() => dailyQuestions(BANK.slice(0, 4), DAILY_EPOCH)).toThrow()
  })

  it('works for days before the epoch', () => {
    expect(dailyQuestions(BANK, addDays(DAILY_EPOCH, -3))).toHaveLength(DAILY_SIZE)
  })
})

describe('msUntilNextDay', () => {
  it('measures to local midnight in the given zone', () => {
    // 22:00 in Los Angeles, 06:00 UTC.
    const now = new Date('2026-12-11T06:00:00.000Z')
    expect(msUntilNextDay(now, 'America/Los_Angeles')).toBe(2 * 3_600_000)
    expect(msUntilNextDay(now, 'UTC')).toBe(18 * 3_600_000)
  })
})
