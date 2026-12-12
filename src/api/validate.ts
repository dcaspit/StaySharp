import { ERROR_CODES, MAX_TIME_SPENT_MS } from './constants.ts'
import { ApiError } from './errors.ts'
import {
  CATEGORIES,
  DIFFICULTIES,
  LANGUAGES,
  QUESTION_KINDS,
  SESSION_LENGTHS,
  type Category,
  type CreateSessionRequest,
  type Difficulty,
  type Language,
  type QuestionKind,
  type SessionLength,
  type SubmitAnswerRequest,
} from './types.ts'

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function isUuid(value: string): boolean {
  return UUID_RE.test(value)
}

export function isValidTimeZone(value: string): boolean {
  if (value.trim() === '' || value.length > 100) return false
  try {
    Intl.DateTimeFormat('en-US', { timeZone: value })
    return true
  } catch {
    return false
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function validation(message: string): ApiError {
  return new ApiError(400, ERROR_CODES.VALIDATION_ERROR, message)
}

function assertOnlyKeys(body: Record<string, unknown>, allowed: readonly string[]): void {
  for (const key of Object.keys(body)) {
    if (!allowed.includes(key)) {
      throw validation(`Unknown field "${key}".`)
    }
  }
}

function readEnumArray<T extends string>(
  value: unknown,
  field: string,
  allowed: readonly T[],
): T[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw validation(`${field} must be a non-empty array when provided.`)
  }
  const out: T[] = []
  for (const item of value) {
    if (typeof item !== 'string' || !allowed.includes(item as T)) {
      throw validation(`${field} contains an unknown value.`)
    }
    const typed = item as T
    if (out.includes(typed)) {
      throw validation(`${field} must not contain duplicates.`)
    }
    out.push(typed)
  }
  return out
}

export function validateCreateSession(body: unknown): CreateSessionRequest {
  if (!isRecord(body)) throw validation('Request body must be a JSON object.')
  assertOnlyKeys(body, ['count', 'languages', 'categories', 'difficulty', 'formats'])

  if (!SESSION_LENGTHS.includes(body.count as SessionLength)) {
    throw validation('count must be 5 or 10.')
  }

  const request: CreateSessionRequest = { count: body.count as SessionLength }

  if (body.languages !== undefined) {
    request.languages = readEnumArray<Language>(body.languages, 'languages', LANGUAGES)
  }
  if (body.categories !== undefined) {
    request.categories = readEnumArray<Category>(body.categories, 'categories', CATEGORIES)
  }
  if (body.difficulty !== undefined) {
    if (
      typeof body.difficulty !== 'string' ||
      !DIFFICULTIES.includes(body.difficulty as Difficulty)
    ) {
      throw validation('difficulty must be easy, medium, or hard.')
    }
    request.difficulty = body.difficulty as Difficulty
  }
  if (body.formats !== undefined) {
    request.formats = readEnumArray<QuestionKind>(body.formats, 'formats', QUESTION_KINDS)
  }

  return request
}

export function validateSubmitAnswer(body: unknown): SubmitAnswerRequest {
  if (!isRecord(body)) throw validation('Request body must be a JSON object.')
  assertOnlyKeys(body, ['questionId', 'selectedOptionIndex', 'selectedLine', 'timeSpentMs'])

  if (typeof body.questionId !== 'string' || body.questionId.trim() === '') {
    throw validation('questionId must be a non-empty string.')
  }
  const hasIndex = body.selectedOptionIndex !== undefined
  const hasLine = body.selectedLine !== undefined
  if (hasIndex === hasLine) {
    throw validation('Send selectedOptionIndex or selectedLine, not both.')
  }
  if (hasIndex) {
    if (
      typeof body.selectedOptionIndex !== 'number' ||
      !Number.isInteger(body.selectedOptionIndex) ||
      body.selectedOptionIndex < 0 ||
      body.selectedOptionIndex > 3
    ) {
      throw validation('selectedOptionIndex must be an integer from 0 to 3.')
    }
  }
  if (hasLine) {
    if (
      typeof body.selectedLine !== 'number' ||
      !Number.isInteger(body.selectedLine) ||
      body.selectedLine < 1
    ) {
      throw validation('selectedLine must be an integer line number.')
    }
  }
  if (
    typeof body.timeSpentMs !== 'number' ||
    !Number.isInteger(body.timeSpentMs) ||
    body.timeSpentMs < 0 ||
    body.timeSpentMs > MAX_TIME_SPENT_MS
  ) {
    throw validation(`timeSpentMs must be an integer from 0 to ${MAX_TIME_SPENT_MS}.`)
  }

  return {
    questionId: body.questionId,
    ...(hasIndex ? { selectedOptionIndex: body.selectedOptionIndex as number } : {}),
    ...(hasLine ? { selectedLine: body.selectedLine as number } : {}),
    timeSpentMs: body.timeSpentMs,
  }
}
