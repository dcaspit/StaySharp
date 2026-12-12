import type { Category, Language, QuestionKind, SessionLength } from '../api/types.ts'
import { CATEGORIES, LANGUAGES, QUESTION_KINDS, SESSION_LENGTHS } from '../api/types.ts'

/** UI preferences only. Stats stay in `staysharp.mock.v1`, which this never touches. */
const PREFS_KEY = 'staysharp.ui.v1'

export interface PracticeFilters {
  count: SessionLength
  languages: Language[]
  categories: Category[]
  formats: QuestionKind[]
}

export const DEFAULT_FILTERS: PracticeFilters = { count: 5, languages: [], categories: [], formats: [] }

function only<T extends string>(value: unknown, allowed: readonly T[]): T[] {
  if (!Array.isArray(value)) return []
  return [...new Set(value.filter((item): item is T => allowed.includes(item as T)))]
}

export function loadFilters(): PracticeFilters {
  try {
    const raw = localStorage.getItem(PREFS_KEY)
    if (!raw) return DEFAULT_FILTERS
    const parsed = JSON.parse(raw) as { practice?: Partial<PracticeFilters> }
    const practice = parsed.practice ?? {}
    return {
      count: SESSION_LENGTHS.includes(practice.count as SessionLength) ? (practice.count as SessionLength) : 5,
      languages: only(practice.languages, LANGUAGES),
      categories: only(practice.categories, CATEGORIES),
      formats: only(practice.formats, QUESTION_KINDS),
    }
  } catch {
    return DEFAULT_FILTERS
  }
}

export function saveFilters(filters: PracticeFilters): void {
  try {
    const raw = localStorage.getItem(PREFS_KEY)
    const current = raw ? (JSON.parse(raw) as Record<string, unknown>) : {}
    localStorage.setItem(PREFS_KEY, JSON.stringify({ ...current, practice: filters }))
  } catch {
    // Storage is full or blocked. Filters still work for this visit.
  }
}
