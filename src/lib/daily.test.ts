import { describe, expect, it } from 'vitest'
import type { SessionStateResponse } from '../api/types.ts'
import { dailyStatus } from './daily.ts'

const base: SessionStateResponse = {
  sessionId: 'ses_00000001',
  createdAt: '2026-12-12T08:00:00.000Z',
  questions: Array.from({ length: 5 }, (_, index) => ({
    id: `q${index}`,
    kind: 'tap-line' as const,
    language: 'go' as const,
    category: 'bug' as const,
    difficulty: 'medium' as const,
    prompt: 'p',
    code: 'a',
  })),
  answers: [],
  daily: { number: 12, date: '2026-12-23' },
}

const graded = (index: number, isCorrect: boolean) => ({
  questionId: `q${index}`,
  selectedLine: 1,
  timeSpentMs: 1,
  isCorrect,
  correctOptionIndex: 0,
  explanation: 'x',
  highlightLines: [1],
})

describe('dailyStatus', () => {
  const now = new Date()
  it('is loading without a daily session', () => {
    expect(dailyStatus(null, now).state).toBe('loading')
  })

  it('moves from ready to in progress to done', () => {
    expect(dailyStatus(base, now)).toEqual({ state: 'ready', number: 12, total: 5 })
    expect(dailyStatus({ ...base, answers: [graded(0, true)] }, now)).toMatchObject({ state: 'in-progress', answered: 1 })
    const done = dailyStatus({ ...base, answers: [0, 1, 2, 3, 4].map((index) => graded(index, index !== 2)) }, now)
    expect(done).toMatchObject({ state: 'done', correct: 4, total: 5 })
  })
})
