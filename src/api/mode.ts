export interface ApiEnv {
  VITE_USE_MOCK?: string
  VITE_API_BASE_URL?: string
}

/**
 * HTTP is used only when a base URL is set and mock mode is not forced on.
 * `VITE_USE_MOCK=true`, or a missing/blank base URL, selects the local mock.
 */
export function resolveApiMode(env: ApiEnv): 'mock' | 'http' {
  const flag = env.VITE_USE_MOCK?.trim().toLowerCase()
  const base = env.VITE_API_BASE_URL?.trim()
  if (flag === 'true') return 'mock'
  if (!base) return 'mock'
  return 'http'
}

export function normalizeBaseUrl(base: string): string {
  const trimmed = base.trim().replace(/\/+$/, '')
  if (!/^https?:\/\//.test(trimmed)) {
    throw new Error('VITE_API_BASE_URL must be an absolute http(s) URL.')
  }
  return trimmed
}
