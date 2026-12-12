import { CLIENT_ID_HEADER, CLIENT_ID_STORAGE_KEY, TIMEZONE_HEADER } from './constants.ts'
import { ApiError } from './errors.ts'
import { normalizeBaseUrl } from './mode.ts'
import { browserTimeZone } from './stats.ts'
import type { Kv } from './storage.ts'
import type {
  CreateSessionRequest,
  CreateSessionResponse,
  ErrorBody,
  MorningDiffApi,
  SessionStateResponse,
  StatsResponse,
  SubmitAnswerRequest,
  SubmitAnswerResponse,
} from './types.ts'
import { isUuid } from './validate.ts'

function joinUrl(base: string, path: string): string {
  return `${base}${path}`
}

async function readError(response: Response): Promise<ApiError> {
  let payload: unknown
  try {
    payload = await response.json()
  } catch {
    payload = null
  }
  if (
    typeof payload === 'object' &&
    payload !== null &&
    'error' in payload &&
    typeof payload.error === 'object' &&
    payload.error !== null
  ) {
    const body = payload as ErrorBody
    const code = typeof body.error.code === 'string' ? body.error.code : 'INTERNAL'
    const message =
      typeof body.error.message === 'string' && body.error.message.trim() !== ''
        ? body.error.message
        : response.statusText || 'Request failed.'
    return new ApiError(response.status, code, message, body.error.details)
  }
  return new ApiError(
    response.status,
    'INTERNAL',
    response.statusText || 'Request failed.',
  )
}

export function getOrCreateClientId(kv: Kv): string {
  const existing = kv.getItem(CLIENT_ID_STORAGE_KEY)
  if (existing && isUuid(existing)) return existing
  const id = crypto.randomUUID()
  kv.setItem(CLIENT_ID_STORAGE_KEY, id)
  return id
}

export function createHttpApi(baseUrl: string, kv: Kv = localStorage): MorningDiffApi {
  let resolvedBase: string | null = null

  function base(): string {
    if (resolvedBase) return resolvedBase
    try {
      resolvedBase = normalizeBaseUrl(baseUrl)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Invalid API base URL.'
      throw new ApiError(0, 'VALIDATION_ERROR', message)
    }
    return resolvedBase
  }

  async function request<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
    let response: Response
    try {
      response = await fetch(joinUrl(base(), path), {
        method: init?.method ?? 'GET',
        headers: {
          Accept: 'application/json',
          ...(init?.body === undefined ? {} : { 'Content-Type': 'application/json' }),
          [CLIENT_ID_HEADER]: getOrCreateClientId(kv),
          [TIMEZONE_HEADER]: browserTimeZone(),
        },
        body: init?.body === undefined ? undefined : JSON.stringify(init.body),
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Network request failed.'
      throw new ApiError(0, 'NETWORK', message)
    }
    if (!response.ok) throw await readError(response)
    return (await response.json()) as T
  }

  return {
    createSession(body: CreateSessionRequest) {
      return request<CreateSessionResponse>('/api/sessions', { method: 'POST', body })
    },
    submitAnswer(sessionId: string, body: SubmitAnswerRequest) {
      return request<SubmitAnswerResponse>(
        `/api/sessions/${encodeURIComponent(sessionId)}/answers`,
        { method: 'POST', body },
      )
    },
    getDaily() {
      return request<SessionStateResponse>('/api/daily')
    },
    getSession(sessionId: string) {
      return request<SessionStateResponse>(`/api/sessions/${encodeURIComponent(sessionId)}`)
    },
    getStats() {
      return request<StatsResponse>('/api/stats')
    },
  }
}
