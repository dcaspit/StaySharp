import { CATEGORIES, LANGUAGES } from './types.ts'
import type {
  Category,
  CategoryAccuracy,
  Language,
  LanguageAccuracy,
  RecentSession,
  StatsResponse,
} from './types.ts'
import { RECENT_SESSION_LIMIT } from './constants.ts'

export interface StoredAnswer {
  questionId: string
  sessionId: string
  category: Category
  language: Language
  isCorrect: boolean
  answeredAt: string
  timeSpentMs: number
}

export interface StoredSession {
  sessionId: string
  completedAt: string
  questionCount: number
  correctCount: number
  elapsedMs: number
  languages: Language[]
  categories: Category[]
}

export interface StoredState {
  version: 1
  answers: StoredAnswer[]
  sessions: StoredSession[]
}

export function emptyState(): StoredState {
  return { version: 1, answers: [], sessions: [] }
}

export function accuracyRatio(correct: number, answered: number): number {
  if (answered <= 0) return 0
  return Math.round((correct / answered) * 10_000) / 10_000
}

/** Calendar day as `YYYY-MM-DD` in `timeZone`. */
export function calendarDay(instant: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(instant)
  const year = parts.find((part) => part.type === 'year')?.value
  const month = parts.find((part) => part.type === 'month')?.value
  const day = parts.find((part) => part.type === 'day')?.value
  if (!year || !month || !day) {
    throw new Error(`Could not format a calendar day in ${timeZone}.`)
  }
  return `${year}-${month}-${day}`
}

/** The previous civil day. This does not subtract 24 hours, so DST does not skip a day. */
export function previousDay(day: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day)
  if (!match) throw new Error(`Invalid calendar day: ${day}`)
  const year = Number(match[1])
  const month = Number(match[2])
  const date = Number(match[3])
  const utc = new Date(Date.UTC(year, month - 1, date))
  utc.setUTCDate(utc.getUTCDate() - 1)
  const y = String(utc.getUTCFullYear()).padStart(4, '0')
  const m = String(utc.getUTCMonth() + 1).padStart(2, '0')
  const d = String(utc.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/**
 * Streak counts consecutive calendar days that contain a completed session,
 * ending today if one was completed today, otherwise ending yesterday.
 * A gap before yesterday resets it to 0.
 */
export function computeStreak(completedAt: readonly string[], now: Date, timeZone: string): number {
  const days = new Set(completedAt.map((iso) => calendarDay(new Date(iso), timeZone)))
  let cursor = calendarDay(now, timeZone)
  if (!days.has(cursor)) {
    cursor = previousDay(cursor)
    if (!days.has(cursor)) return 0
  }
  let streak = 0
  while (days.has(cursor)) {
    streak += 1
    cursor = previousDay(cursor)
  }
  return streak
}

export function browserTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
}

export function buildStats(state: StoredState, now: Date, timeZone: string): StatsResponse {
  const accuracyByCategory: CategoryAccuracy[] = CATEGORIES.map((category) => {
    const rows = state.answers.filter((answer) => answer.category === category)
    const correct = rows.filter((answer) => answer.isCorrect).length
    return {
      category,
      answered: rows.length,
      correct,
      accuracy: accuracyRatio(correct, rows.length),
    }
  })

  const accuracyByLanguage: LanguageAccuracy[] = LANGUAGES.map((language) => {
    const rows = state.answers.filter((answer) => answer.language === language)
    const correct = rows.filter((answer) => answer.isCorrect).length
    return {
      language,
      answered: rows.length,
      correct,
      accuracy: accuracyRatio(correct, rows.length),
    }
  })

  const recentSessions: RecentSession[] = [...state.sessions]
    .sort((a, b) => {
      if (a.completedAt === b.completedAt) return a.sessionId < b.sessionId ? 1 : -1
      return a.completedAt < b.completedAt ? 1 : -1
    })
    .slice(0, RECENT_SESSION_LIMIT)
    .map((session) => ({
      sessionId: session.sessionId,
      completedAt: session.completedAt,
      questionCount: session.questionCount,
      correctCount: session.correctCount,
      accuracy: accuracyRatio(session.correctCount, session.questionCount),
      elapsedMs: session.elapsedMs,
      languages: [...session.languages],
      categories: [...session.categories],
    }))

  return {
    streak: computeStreak(
      state.sessions.map((session) => session.completedAt),
      now,
      timeZone,
    ),
    totalAnswered: state.answers.length,
    accuracyByCategory,
    accuracyByLanguage,
    recentSessions,
  }
}
