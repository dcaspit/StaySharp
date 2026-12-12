import { msUntilNextDay } from '../api/daily.ts'
import { browserTimeZone } from '../api/stats.ts'
import type { SessionStateResponse } from '../api/types.ts'
import { formatCountdown } from './format.ts'

export type DailyStatus =
  | { state: 'loading' }
  | { state: 'ready'; number: number; total: number }
  | { state: 'in-progress'; number: number; answered: number; total: number }
  | { state: 'done'; number: number; correct: number; total: number; nextIn: string }

export function dailyStatus(daily: SessionStateResponse | null, now: Date): DailyStatus {
  if (!daily?.daily) return { state: 'loading' }
  const total = daily.questions.length
  const answered = daily.answers.length
  const number = daily.daily.number
  if (answered === 0) return { state: 'ready', number, total }
  if (answered < total) return { state: 'in-progress', number, answered, total }
  return {
    state: 'done',
    number,
    correct: daily.answers.filter((answer) => answer.isCorrect).length,
    total,
    nextIn: formatCountdown(msUntilNextDay(now, browserTimeZone())),
  }
}
