import type { Category, Language, QuestionKind } from '../api/types.ts'

/**
 * One name per category and one order per list, used on every screen.
 * Order always follows CATEGORIES and LANGUAGES in api/types.ts.
 */
export const LANGUAGE_LABEL: Record<Language, string> = {
  typescript: 'TypeScript',
  python: 'Python',
  swift: 'Swift',
  kotlin: 'Kotlin',
  go: 'Go',
  rust: 'Rust',
}

/** For tight spaces such as mastery-map column headers. */
export const LANGUAGE_SHORT: Record<Language, string> = {
  typescript: 'TS',
  python: 'Py',
  swift: 'Swift',
  kotlin: 'Kotlin',
  go: 'Go',
  rust: 'Rust',
}

export const CATEGORY_LABEL: Record<Category, string> = {
  bug: 'Spot the bug',
  output: 'Predict output',
  systems: 'Concurrency & cost',
  architecture: 'Architecture',
}

/** One line on what each category asks of the reader. */
export const CATEGORY_DESCRIPTION: Record<Category, string> = {
  bug: 'Off-by-one errors, empty inputs, nil and null, boundary conditions.',
  output: 'Work out what the code does before you run it.',
  systems: 'Races, ordering, allocations, memory, and the cost of a choice.',
  architecture: 'Decide whether a design or a change holds up.',
}

export const LETTERS = ['A', 'B', 'C', 'D'] as const

export const FORMAT_LABEL: Record<QuestionKind, string> = {
  mcq: 'A–D choice',
  'tap-line': 'Tap the line',
  'review-diff': 'Review the diff',
}
