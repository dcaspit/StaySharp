import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_FILTERS, loadFilters, saveFilters } from './prefs.ts'

describe('practice filters', () => {
  beforeEach(() => localStorage.clear())

  it('defaults when nothing is stored', () => {
    expect(loadFilters()).toEqual(DEFAULT_FILTERS)
  })

  it('round-trips and keeps other keys in the same blob', () => {
    localStorage.setItem('staysharp.ui.v1', JSON.stringify({ other: 1 }))
    saveFilters({ count: 10, languages: ['go'], categories: ['bug'], formats: ['tap-line'] })
    expect(loadFilters()).toEqual({ count: 10, languages: ['go'], categories: ['bug'], formats: ['tap-line'] })
    expect(JSON.parse(localStorage.getItem('staysharp.ui.v1') ?? '{}').other).toBe(1)
  })

  it('drops unknown or duplicate values and survives bad JSON', () => {
    localStorage.setItem(
      'staysharp.ui.v1',
      JSON.stringify({ practice: { count: 7, languages: ['go', 'go', 'cobol'], formats: 'mcq' } }),
    )
    expect(loadFilters()).toEqual({ count: 5, languages: ['go'], categories: [], formats: [] })
    localStorage.setItem('staysharp.ui.v1', '{')
    expect(loadFilters()).toEqual(DEFAULT_FILTERS)
  })

  it('never touches the stats key', () => {
    localStorage.setItem('staysharp.mock.v1', 'keep')
    saveFilters(DEFAULT_FILTERS)
    expect(localStorage.getItem('staysharp.mock.v1')).toBe('keep')
  })
})
