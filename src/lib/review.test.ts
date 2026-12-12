import { describe, expect, it } from 'vitest'
import type { RecordedAnswer, SessionStateResponse } from '../api/types.ts'
import { isComplete, reviewOf, toRecorded, toReviewed } from './review.ts'

const answer: RecordedAnswer = {
  questionId: 'q1',
  selectedLine: 4,
  timeSpentMs: 1500,
  isCorrect: false,
  correctOptionIndex: 0,
  explanation: 'Because.',
  highlightLines: [3],
  correctLines: [3],
}

const session: SessionStateResponse = {
  sessionId: 'ses_00000001',
  createdAt: '2026-12-12T08:00:00.000Z',
  questions: [
    { id: 'q1', kind: 'tap-line', language: 'go', category: 'bug', difficulty: 'medium', prompt: 'p', code: 'a' },
    { id: 'q2', language: 'go', category: 'bug', difficulty: 'medium', prompt: 'p', code: 'a', options: ['a', 'b', 'c', 'd'] },
  ],
  answers: [answer],
  daily: { number: 3, date: '2026-12-14' },
}

describe('review helpers', () => {
  it('converts between the wire and UI shapes without loss', () => {
    const reviewed = toReviewed(answer)
    expect(reviewed.selectedOptionIndex).toBeNull()
    expect(reviewed.selectedLine).toBe(4)
    expect(toRecorded(reviewed)).toEqual(answer)
  })

  it('builds a review from a partly answered session', () => {
    const review = reviewOf(session)
    expect(review.endedEarly).toBe(true)
    expect(review.elapsedMs).toBe(1500)
    expect(review.daily).toEqual({ number: 3, date: '2026-12-14' })
    expect(isComplete(session)).toBe(false)
    expect(isComplete({ ...session, answers: [answer, { ...answer, questionId: 'q2' }] })).toBe(true)
  })
})
