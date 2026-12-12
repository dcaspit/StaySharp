import type { Category, Language } from './types.ts'
import { CATEGORIES, LANGUAGES } from './types.ts'

export const REVIEW_INTERVALS = ['1d', '3d', '7d'] as const
export type ReviewInterval = (typeof REVIEW_INTERVALS)[number]

const DAY_MS = 24 * 60 * 60 * 1000

const INTERVAL_DAYS: Record<ReviewInterval, number> = {
  '1d': 1,
  '3d': 3,
  '7d': 7,
}

/** A missed question waiting to come back. Absent entirely on states written before Sprint 2. */
export interface ReviewQueueEntry {
  questionId: string
  interval: ReviewInterval
  /** ISO timestamp. The item is due when this is at or before now. */
  dueAt: string
  language: Language
  category: Category
}

export function isDue(entry: ReviewQueueEntry, now: Date): boolean {
  const due = Date.parse(entry.dueAt)
  return Number.isFinite(due) && due <= now.getTime()
}

/** Next interval after a correct review. `null` means the 7d review was passed and the item leaves the queue. */
export function advanceInterval(interval: ReviewInterval): ReviewInterval | null {
  if (interval === '1d') return '3d'
  if (interval === '3d') return '7d'
  return null
}

function dueAtFor(interval: ReviewInterval, now: Date): string {
  return new Date(now.getTime() + INTERVAL_DAYS[interval] * DAY_MS).toISOString()
}

function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && LANGUAGES.includes(value as Language)
}

function isCategory(value: unknown): value is Category {
  return typeof value === 'string' && CATEGORIES.includes(value as Category)
}

function isInterval(value: unknown): value is ReviewInterval {
  return value === '1d' || value === '3d' || value === '7d'
}

function isEntry(value: unknown): value is ReviewQueueEntry {
  if (typeof value !== 'object' || value === null) return false
  const record = value as Partial<ReviewQueueEntry>
  return (
    typeof record.questionId === 'string' &&
    record.questionId.trim() !== '' &&
    isInterval(record.interval) &&
    typeof record.dueAt === 'string' &&
    Number.isFinite(Date.parse(record.dueAt)) &&
    isLanguage(record.language) &&
    isCategory(record.category)
  )
}

/** Drops malformed rows. A missing or non-array field is an empty queue, not a reset of the rest of the state. */
export function readReviewQueue(value: unknown): ReviewQueueEntry[] {
  if (!Array.isArray(value)) return []
  return value.filter(isEntry)
}

export interface ReviewSubject {
  id: string
  language: Language
  category: Category
}

/**
 * Misses enqueue at 1d, or reset an existing item to 1d.
 * A correct answer on a queued item advances 1d → 3d → 7d, then drops it.
 * A correct answer on something that was never missed does not enqueue it.
 */
export function applyReviewResult(
  queue: readonly ReviewQueueEntry[],
  question: ReviewSubject,
  correct: boolean,
  now: Date,
): ReviewQueueEntry[] {
  const existing = queue.find((entry) => entry.questionId === question.id)
  const rest = queue.filter((entry) => entry.questionId !== question.id)
  if (!correct) {
    return [
      ...rest,
      {
        questionId: question.id,
        interval: '1d',
        dueAt: dueAtFor('1d', now),
        language: question.language,
        category: question.category,
      },
    ]
  }
  if (!existing) return [...queue]
  const next = advanceInterval(existing.interval)
  if (!next) return rest
  return [
    ...rest,
    {
      questionId: question.id,
      interval: next,
      dueAt: dueAtFor(next, now),
      language: question.language,
      category: question.category,
    },
  ]
}
