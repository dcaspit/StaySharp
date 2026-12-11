import { MOCK_STATE_STORAGE_KEY } from './constants.ts'
import { emptyState, type StoredState } from './stats.ts'

export interface Kv {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

export function memoryKv(initial?: Record<string, string>): Kv {
  const map = new Map<string, string>(Object.entries(initial ?? {}))
  return {
    getItem(key) {
      return map.get(key) ?? null
    },
    setItem(key, value) {
      map.set(key, value)
    },
  }
}

function isStoredState(value: unknown): value is StoredState {
  if (typeof value !== 'object' || value === null) return false
  const record = value as Partial<StoredState>
  return record.version === 1 && Array.isArray(record.answers) && Array.isArray(record.sessions)
}

export function loadState(kv: Kv): StoredState {
  const raw = kv.getItem(MOCK_STATE_STORAGE_KEY)
  if (!raw) return emptyState()
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!isStoredState(parsed)) return emptyState()
    return parsed
  } catch {
    return emptyState()
  }
}

export function saveState(kv: Kv, state: StoredState): void {
  kv.setItem(MOCK_STATE_STORAGE_KEY, JSON.stringify(state))
}
