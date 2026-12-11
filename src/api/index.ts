export { api, apiMode, createApi } from './client.ts'
export { ApiError, notEnoughMessage } from './errors.ts'
export { resolveApiMode } from './mode.ts'
export type { ApiEnv } from './mode.ts'
export type {
  Category,
  CategoryAccuracy,
  CreateSessionRequest,
  CreateSessionResponse,
  Difficulty,
  Language,
  LanguageAccuracy,
  QuestionPublic,
  RecentSession,
  SessionLength,
  StatsResponse,
  SubmitAnswerRequest,
  SubmitAnswerResponse,
} from './types.ts'
export { CATEGORIES, DIFFICULTIES, LANGUAGES, SESSION_LENGTHS } from './types.ts'
