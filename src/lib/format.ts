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
      const available = error.details?.available
      const requested = error.details?.requested
      if (typeof available === 'number' && typeof requested === 'number') {
        if (available === 0) return 'No questions match these filters. Remove one to widen the set.'
        const noun = available === 1 ? 'question matches' : 'questions match'
        const shorter = available >= 5 && requested > 5 ? ' or choose 5 questions' : ''
        return `Only ${available} ${noun} these filters, and this session needs ${requested}. Widen a filter${shorter}.`
      }
      return "There aren't enough questions for these filters. Widen a filter and try again."
    }
    return error.message
  }
  if (error instanceof Error && error.message) return error.message
  return 'Something went wrong. Try again.'
}

/** "5h 12m", "12m", or "under a minute". */
export function formatCountdown(ms: number): string {
  const minutes = Math.floor(ms / 60_000)
  if (minutes < 1) return 'under a minute'
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) return `${rest}m`
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`
}
