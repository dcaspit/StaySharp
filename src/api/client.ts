import { createHttpApi } from './http.ts'
import { createMockApi } from './mock.ts'
import { resolveApiMode, type ApiEnv } from './mode.ts'
import type { MorningDiffApi } from './types.ts'

export function createApi(env: ApiEnv = import.meta.env): MorningDiffApi {
  if (resolveApiMode(env) === 'mock') return createMockApi()
  const base = env.VITE_API_BASE_URL?.trim()
  if (!base) return createMockApi()
  return createHttpApi(base)
}

export const api = createApi()
export const apiMode = resolveApiMode(import.meta.env)
