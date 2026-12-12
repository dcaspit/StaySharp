import { CATEGORIES, LANGUAGES } from './types.ts'
import type {
  Category,
  CategoryAccuracy,
  Language,
  LanguageAccuracy,
  MasteryCell,
  RecentSession,
  StatsResponse,
} from './types.ts'
import type { ReviewQueueEntry } from './reviewQueue.ts'
import { RECENT_SESSION_LIMIT } from './constants.ts'

/** Rolling window for the mastery map and for weak-cell scheduling. */
export const MASTERY_WINDOW_MS = 30 * 24 * 60 * 60 * 1000

export type MasteryBand = 'empty' | 'weak' | 'building' | 'solid' | 'strong'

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

/** A selection as the mock stores it. The grade is recomputed from the bank on read. */
export interface StoredSelection {
  questionId: string
  selectedOptionIndex: number | null
  selectedLine: number | null
  timeSpentMs: number
}

/** A session that may still be in progress, kept so a reload can resume it. */
export interface StoredLiveSession {
  sessionId: string
  createdAt: string
  questionIds: string[]
  selections: StoredSelection[]
  daily?: { number: number; date: string }
}

export interface StoredState {
  version: 1
  answers: StoredAnswer[]
  sessions: StoredSession[]
  /**
   * Optional, like `reviewQueue`. Older blobs omit it; a missing or malformed
   * field means no resumable sessions, never a reset of the streak.
   */
  liveSessions?: StoredLiveSession[]
  /**
   * Optional so a `staysharp.mock.v1` blob written before the review queue
   * still loads. Missing means an empty queue, not a wiped history.
   */
  reviewQueue?: ReviewQueueEntry[]
}

export function emptyState(): StoredState {
  return { version: 1, answers: [], sessions: [] }
}

export function accuracyRatio(correct: number, answered: number): number {
  if (answered <= 0) return 0
  return Math.round((correct / answered) * 10_000) / 10_000
}

/**
 * Band for a cell, using the same rounded percent the map prints.
 * Weak is under 55, Building is 55–69, Solid is 70–84, Strong is 85 and up.
 */
export function masteryBand(accuracy: number | null): MasteryBand {
  if (accuracy === null) return 'empty'
  const percent = Math.round(accuracy * 100)
  if (percent < 55) return 'weak'
  if (percent < 70) return 'building'
  if (percent < 85) return 'solid'
  return 'strong'
}

/** 24 cells, category-major, then canonical language order. Answers older than 30 days are ignored. */
export function masteryCells(answers: readonly StoredAnswer[], now: Date): MasteryCell[] {
  const cutoff = now.getTime() - MASTERY_WINDOW_MS
  return CATEGORIES.flatMap((category) =>
    LANGUAGES.map((language) => {
      const rows = answers.filter(
        (answer) =>
          answer.language === language &&
          answer.category === category &&
          Date.parse(answer.answeredAt) >= cutoff,
      )
      const correct = rows.filter((answer) => answer.isCorrect).length
      return {
        language,
        category,
        answered: rows.length,
        correct,
        accuracy: rows.length === 0 ? null : accuracyRatio(correct, rows.length),
      }
    }),
  )
}

export function weakCellKeys(answers: readonly StoredAnswer[], now: Date): Set<string> {
  const keys = new Set<string>()
  for (const cell of masteryCells(answers, now)) {
    if (masteryBand(cell.accuracy) === 'weak') keys.add(`${cell.language}:${cell.category}`)
  }
  return keys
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

/** Monday of the ISO week that contains `day` (`YYYY-MM-DD`), as `YYYY-MM-DD`. */
export function isoWeekStart(day: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day)
  if (!match) throw new Error(`Invalid calendar day: ${day}`)
  const utc = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
  const dow = utc.getUTCDay()
  const sinceMonday = dow === 0 ? 6 : dow - 1
  utc.setUTCDate(utc.getUTCDate() - sinceMonday)
  const year = String(utc.getUTCFullYear()).padStart(4, '0')
  const month = String(utc.getUTCMonth() + 1).padStart(2, '0')
  const date = String(utc.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${date}`
}

export interface StreakAnalysis {
  /** Completed days in the current run. Forgiven days are not included. */
  streak: number
  /** Missed days that were forgiven so the run could continue. Oldest last. */
  graceDays: readonly string[]
  /** True when one of those forgiven days falls in the current ISO week. */
  graceUsedThisWeek: boolean
}

/**
 * Streak counts completed-session days, walking backward from today
 * (or from yesterday, when today has none yet). One missed calendar day
 * per ISO week is forgiven and does not increment the count. A second miss
 * in that same week ends the walk. Today is never itself a miss.
 */
export function analyzeStreak(
  completedAt: readonly string[],
  now: Date,
  timeZone: string,
): StreakAnalysis {
  const days = new Set(completedAt.map((iso) => calendarDay(new Date(iso), timeZone)))
  const today = calendarDay(now, timeZone)
  if (days.size === 0) {
    return { streak: 0, graceDays: [], graceUsedThisWeek: false }
  }

  const earliest = [...days].reduce((min, day) => (day < min ? day : min))
  let cursor = days.has(today) ? today : previousDay(today)
  let streak = 0
  const graceDays: string[] = []
  const usedInWeek = new Map<string, number>()

  while (cursor >= earliest) {
    if (days.has(cursor)) {
      streak += 1
      cursor = previousDay(cursor)
      continue
    }

    const gap: string[] = []
    const tentative = new Map(usedInWeek)
    let probe = cursor
    let legal = true
    while (probe >= earliest && !days.has(probe)) {
      const week = isoWeekStart(probe)
      const used = tentative.get(week) ?? 0
      if (used >= 1) {
        legal = false
        break
      }
      tentative.set(week, used + 1)
      gap.push(probe)
      probe = previousDay(probe)
    }

    if (!legal || !days.has(probe)) break
    for (const [week, count] of tentative) usedInWeek.set(week, count)
    graceDays.push(...gap)
    cursor = probe
  }

  const thisWeek = isoWeekStart(today)
  return {
    streak,
    graceDays,
    graceUsedThisWeek: graceDays.some((day) => isoWeekStart(day) === thisWeek),
  }
}

export function computeStreak(completedAt: readonly string[], now: Date, timeZone: string): number {
  return analyzeStreak(completedAt, now, timeZone).streak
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
    mastery: masteryCells(state.answers, now),
  }
}
