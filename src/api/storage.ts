import { MOCK_STATE_STORAGE_KEY, STORAGE_PREFIX } from './constants.ts'
import { emptyState, type StoredState } from './stats.ts'

export interface Kv {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  keys(): string[]
}

/**
 * Earlier builds stored client id and mock history under this prefix.
 * On first read, each `staysharp.*` / `staysharp_*` value is copied to the
 * matching `morningdiff` key when that key is empty. Old keys are left in place.
 */
const LEGACY_STORAGE_PREFIX = 'staysharp'

const migratedStores = new WeakSet<Kv>()

function isLegacyStorageKey(key: string): boolean {
  return key.startsWith(`${LEGACY_STORAGE_PREFIX}.`) || key.startsWith(`${LEGACY_STORAGE_PREFIX}_`)
}

export function migrateLegacyStorage(kv: Kv): void {
  if (migratedStores.has(kv)) return
  const legacyKeys = kv.keys().filter(isLegacyStorageKey)
  for (const legacyKey of legacyKeys) {
    const nextKey = STORAGE_PREFIX + legacyKey.slice(LEGACY_STORAGE_PREFIX.length)
    if (kv.getItem(nextKey) !== null) continue
    const value = kv.getItem(legacyKey)
    if (value !== null) kv.setItem(nextKey, value)
  }
  migratedStores.add(kv)
}

export function browserStorage(): Kv {
  return {
    getItem(key) {
      return localStorage.getItem(key)
    },
    setItem(key, value) {
      localStorage.setItem(key, value)
    },
    keys() {
      const names: string[] = []
      for (let index = 0; index < localStorage.length; index += 1) {
        const key = localStorage.key(index)
        if (key) names.push(key)
      }
      return names
    },
  }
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
    keys() {
      return [...map.keys()]
    },
  }
}

function isStoredState(value: unknown): value is StoredState {
  if (typeof value !== 'object' || value === null) return false
  const record = value as Partial<StoredState>
  return record.version === 1 && Array.isArray(record.answers) && Array.isArray(record.sessions)
}

export function loadState(kv: Kv): StoredState {
  migrateLegacyStorage(kv)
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
