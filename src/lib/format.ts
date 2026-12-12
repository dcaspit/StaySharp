import { ApiError } from '../api/index.ts'
import { browserTimeZone, calendarDay, previousDay } from '../api/stats.ts'

export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000))
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

export function formatPercent(accuracy: number, answered: number): string {
  if (answered <= 0) return '—'
  return `${Math.round(accuracy * 100)}%`
}

export function formatWhen(iso: string, now = new Date()): string {
  const zone = browserTimeZone()
  const key = calendarDay(new Date(iso), zone)
  const today = calendarDay(now, zone)
  if (key === today) return 'Today'
  if (key === previousDay(today)) return 'Yesterday'
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date(iso))
}

export function formatApiError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === 'NOT_ENOUGH_QUESTIONS') {
      return "There aren't enough questions for that filter. Try adding a language or category."
    }
    return error.message
  }
  if (error instanceof Error && error.message) return error.message
  return 'Something went wrong. Try again.'
}
