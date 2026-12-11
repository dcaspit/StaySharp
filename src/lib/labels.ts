import type { Category, CreateSessionRequest, Difficulty, Language } from '../api/types.ts'

export const LANGUAGE_LABEL: Record<Language, string> = {
  typescript: 'TypeScript',
  python: 'Python',
  swift: 'Swift',
  kotlin: 'Kotlin',
  go: 'Go',
  rust: 'Rust',
}

export const CATEGORY_LABEL: Record<Category, string> = {
  bug: 'Spot the bug or edge case',
  output: 'Predict the output or behavior',
  systems: 'Concurrency, memory, or performance',
  architecture: 'Architecture and best practices',
}

export const CATEGORY_SHORT: Record<Category, string> = {
  bug: 'Spot the bug',
  output: 'Predict output',
  systems: 'Concurrency & cost',
  architecture: 'Architecture',
}

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
}

export const LETTERS = ['A', 'B', 'C', 'D'] as const

export function summarizeFilters(request: CreateSessionRequest): string {
  const languages = request.languages?.map((language) => LANGUAGE_LABEL[language]).join(', ')
  const categories = request.categories?.map((category) => CATEGORY_SHORT[category]).join(', ')
  return `${languages ?? 'All languages'} · ${categories ?? 'All categories'}`
}
