import { BANK, toPublic } from './bank.ts'
import { ERROR_CODES } from './constants.ts'
import { DAILY_SIZE, dailyNumber, dailyQuestions } from './daily.ts'
import { ApiError, notEnoughMessage } from './errors.ts'
import { applyReviewResult, isDue, readReviewQueue } from './reviewQueue.ts'
import {
  browserTimeZone,
  buildStats,
  calendarDay,
  weakCellKeys,
  type StoredAnswer,
  type StoredLiveSession,
  type StoredSelection,
  type StoredSession,
  type StoredState,
} from './stats.ts'
import { loadState, saveState, type Kv } from './storage.ts'
import type {
  BankQuestion,
  CreateSessionResponse,
  MorningDiffApi,
  RecordedAnswer,
  SessionStateResponse,
  SubmitAnswerRequest,
  SubmitAnswerResponse,
} from './types.ts'
import { questionKind } from './types.ts'
import { validateCreateSession, validateSubmitAnswer } from './validate.ts'

/** Resumable sessions kept in storage. Older ones are dropped first. */
const LIVE_SESSION_LIMIT = 40
const LIVE_SESSION_MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000

const BANK_BY_ID = new Map(BANK.map((question) => [question.id, question]))

function newSessionId(): string {
  const bytes = new Uint8Array(8)
  crypto.getRandomValues(bytes)
  const suffix = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('')
  return `ses_${suffix}`
}

function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items]
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1))
    const current = copy[index]
    copy[index] = copy[swap] as T
    copy[swap] = current as T
  }
  return copy
}

function copyResponse(response: SubmitAnswerResponse): SubmitAnswerResponse {
  return {
    ...response,
    highlightLines: [...response.highlightLines],
    ...(response.optionExplanations ? { optionExplanations: { ...response.optionExplanations } } : {}),
    ...(response.fix ? { fix: { ...response.fix } } : {}),
    ...(response.correctLines ? { correctLines: [...response.correctLines] } : {}),
  }
}

function validation(message: string): ApiError {
  return new ApiError(400, ERROR_CODES.VALIDATION_ERROR, message)
}

function gradeOf(question: BankQuestion, body: SubmitAnswerRequest): SubmitAnswerResponse {
  if (question.kind === 'tap-line') {
    if (body.selectedLine === undefined) {
      throw validation('This question is answered by selecting a line.')
    }
    const rowCount = question.code.split('\n').length
    if (body.selectedLine > rowCount) {
      throw validation('selectedLine must be a line in this question.')
    }
    return {
      isCorrect: question.targetLines.includes(body.selectedLine),
      correctOptionIndex: 0,
      explanation: question.explanation,
      highlightLines: [...question.highlightLines],
      correctLines: [...question.targetLines],
      fix: { ...question.fix },
    }
  }

  if (body.selectedOptionIndex === undefined) {
    throw validation('This question is answered by selecting an option.')
  }
  const selectedOptionIndex = body.selectedOptionIndex
  if (question.kind === 'review-diff') {
    return {
      isCorrect: selectedOptionIndex === question.correctOptionIndex,
      correctOptionIndex: question.correctOptionIndex,
      explanation: question.explanation,
      highlightLines: [...question.highlightLines],
      optionExplanations: { ...question.optionExplanations },
    }
  }
  return {
    isCorrect: selectedOptionIndex === question.correctOptionIndex,
    correctOptionIndex: question.correctOptionIndex,
    explanation: question.explanation,
    highlightLines: [...question.highlightLines],
    ...(question.optionExplanations ? { optionExplanations: { ...question.optionExplanations } } : {}),
    ...(question.fix ? { fix: { ...question.fix } } : {}),
  }
}

function sameSelection(existing: StoredSelection, body: SubmitAnswerRequest): boolean {
  if (body.selectedLine !== undefined) return existing.selectedLine === body.selectedLine
  return existing.selectedOptionIndex === body.selectedOptionIndex
}

function pickQuestions(
  matched: readonly BankQuestion[],
  count: number,
  state: StoredState,
  now: Date,
): BankQuestion[] {
  const due = new Set(
    readReviewQueue(state.reviewQueue)
      .filter((entry) => isDue(entry, now))
      .map((entry) => entry.questionId),
  )
  const weak = weakCellKeys(state.answers, now)
  const tier = (question: BankQuestion) => {
    if (due.has(question.id)) return 0
    if (weak.has(`${question.language}:${question.category}`)) return 1
    return 2
  }
  return [0, 1, 2]
    .flatMap((level) => shuffle(matched.filter((question) => tier(question) === level)))
    .slice(0, count)
}

function defaultKv(): Kv {
  return localStorage
}

function isSelection(value: unknown): value is StoredSelection {
  if (typeof value !== 'object' || value === null) return false
  const row = value as Partial<StoredSelection>
  return (
    typeof row.questionId === 'string' &&
    (row.selectedOptionIndex === null || typeof row.selectedOptionIndex === 'number') &&
    (row.selectedLine === null || typeof row.selectedLine === 'number') &&
    typeof row.timeSpentMs === 'number'
  )
}

function isLiveSession(value: unknown): value is StoredLiveSession {
  if (typeof value !== 'object' || value === null) return false
  const row = value as Partial<StoredLiveSession>
  return (
    typeof row.sessionId === 'string' &&
    typeof row.createdAt === 'string' &&
    Array.isArray(row.questionIds) &&
    row.questionIds.every((id) => typeof id === 'string' && BANK_BY_ID.has(id)) &&
    Array.isArray(row.selections) &&
    row.selections.every(isSelection)
  )
}

/** Drops malformed rows and sessions whose questions left the bank. */
function readLiveSessions(state: StoredState): StoredLiveSession[] {
  return Array.isArray(state.liveSessions) ? state.liveSessions.filter(isLiveSession) : []
}

function pruneLiveSessions(sessions: StoredLiveSession[], now: Date): StoredLiveSession[] {
  const cutoff = now.getTime() - LIVE_SESSION_MAX_AGE_MS
  return sessions
    .filter((session) => Date.parse(session.createdAt) >= cutoff)
    .slice(-LIVE_SESSION_LIMIT)
}

function questionsOf(session: StoredLiveSession): BankQuestion[] {
  return session.questionIds.map((id) => {
    const question = BANK_BY_ID.get(id)
    if (!question) throw new Error(`Question ${id} is no longer in the bank.`)
    return question
  })
}

function recorded(question: BankQuestion, selection: StoredSelection): RecordedAnswer {
  const response = gradeOf(question, {
    questionId: question.id,
    timeSpentMs: selection.timeSpentMs,
    ...(selection.selectedLine !== null
      ? { selectedLine: selection.selectedLine }
      : { selectedOptionIndex: selection.selectedOptionIndex ?? 0 }),
  })
  return {
    ...response,
    questionId: question.id,
    ...(selection.selectedOptionIndex !== null ? { selectedOptionIndex: selection.selectedOptionIndex } : {}),
    ...(selection.selectedLine !== null ? { selectedLine: selection.selectedLine } : {}),
    timeSpentMs: selection.timeSpentMs,
  }
}

function stateOf(session: StoredLiveSession): SessionStateResponse {
  const questions = questionsOf(session)
  const byId = new Map(questions.map((question) => [question.id, question]))
  return {
    sessionId: session.sessionId,
    createdAt: session.createdAt,
    questions: questions.map(toPublic),
    answers: session.selections.flatMap((selection) => {
      const question = byId.get(selection.questionId)
      return question ? [recorded(question, selection)] : []
    }),
    ...(session.daily ? { daily: { ...session.daily } } : {}),
  }
}

export function createMockApi(kv: Kv = defaultKv()): MorningDiffApi {
  function store(state: StoredState, live: StoredLiveSession[], now: Date): void {
    state.liveSessions = pruneLiveSessions(live, now)
    saveState(kv, state)
  }

  return {
    async createSession(request) {
      const body = validateCreateSession(request)
      const matched = BANK.filter((question) => {
        if (body.languages && !body.languages.includes(question.language)) return false
        if (body.categories && !body.categories.includes(question.category)) return false
        if (body.difficulty && question.difficulty !== body.difficulty) return false
        return true
      })
      const filtered = matched.filter((question) => {
        if (!body.formats) return true
        return body.formats.includes(questionKind(question))
      })
      if (filtered.length < body.count) {
        throw new ApiError(
          422,
          ERROR_CODES.NOT_ENOUGH_QUESTIONS,
          notEnoughMessage(filtered.length, body.count),
          { available: filtered.length, requested: body.count },
        )
      }
      const now = new Date()
      const state = loadState(kv)
      const questions = pickQuestions(filtered, body.count, state, now)
      const id = newSessionId()
      store(
        state,
        [
          ...readLiveSessions(state),
          { sessionId: id, createdAt: now.toISOString(), questionIds: questions.map((q) => q.id), selections: [] },
        ],
        now,
      )
      const response: CreateSessionResponse = {
        sessionId: id,
        questions: questions.map(toPublic),
      }
      return response
    },

    async getDaily() {
      const now = new Date()
      const date = calendarDay(now, browserTimeZone())
      const state = loadState(kv)
      const live = readLiveSessions(state)
      const existing = live.find((session) => session.daily?.date === date)
      if (existing) return stateOf(existing)
      const questions = dailyQuestions(BANK, date)
      if (questions.length !== DAILY_SIZE) throw new Error('The daily set is short.')
      const session: StoredLiveSession = {
        sessionId: newSessionId(),
        createdAt: now.toISOString(),
        questionIds: questions.map((question) => question.id),
        selections: [],
        daily: { number: dailyNumber(date), date },
      }
      store(state, [...live, session], now)
      return stateOf(session)
    },

    async getSession(sessionId) {
      const session = readLiveSessions(loadState(kv)).find((item) => item.sessionId === sessionId)
      if (!session) throw new ApiError(404, ERROR_CODES.SESSION_NOT_FOUND, 'Session not found.')
      return stateOf(session)
    },

    async submitAnswer(sessionId, request) {
      const body = validateSubmitAnswer(request)
      const state = loadState(kv)
      const live = readLiveSessions(state)
      const session = live.find((item) => item.sessionId === sessionId)
      if (!session) {
        throw new ApiError(404, ERROR_CODES.SESSION_NOT_FOUND, 'Session not found.')
      }
      const sessionQuestions = questionsOf(session)
      const question = sessionQuestions.find((item) => item.id === body.questionId)
      if (!question) {
        throw new ApiError(
          404,
          ERROR_CODES.QUESTION_NOT_FOUND,
          'That question is not part of this session.',
        )
      }

      const existing = session.selections.find((item) => item.questionId === question.id)
      if (existing) {
        const stored = recorded(question, existing)
        const { questionId: _id, selectedOptionIndex: _index, selectedLine: _line, timeSpentMs: _time, ...grade } = stored
        if (sameSelection(existing, body)) return copyResponse(grade)
        throw new ApiError(
          409,
          ERROR_CODES.ALREADY_ANSWERED,
          'This question was already answered with a different choice.',
          {
            ...(existing.selectedOptionIndex !== null
              ? { selectedOptionIndex: existing.selectedOptionIndex }
              : {}),
            ...(existing.selectedLine !== null ? { selectedLine: existing.selectedLine } : {}),
            ...grade,
          },
        )
      }

      const response = gradeOf(question, body)
      session.selections.push({
        questionId: question.id,
        selectedOptionIndex: body.selectedOptionIndex ?? null,
        selectedLine: body.selectedLine ?? null,
        timeSpentMs: body.timeSpentMs,
      })

      const answer: StoredAnswer = {
        questionId: question.id,
        sessionId: session.sessionId,
        category: question.category,
        language: question.language,
        isCorrect: response.isCorrect,
        answeredAt: new Date().toISOString(),
        timeSpentMs: body.timeSpentMs,
      }
      state.answers.push(answer)

      if (session.selections.length === sessionQuestions.length) {
        const grades = sessionQuestions.map((item) => {
          const selection = session.selections.find((row) => row.questionId === item.id)
          if (!selection) throw new Error('Completed session is missing a grade.')
          return recorded(item, selection)
        })
        const completed: StoredSession = {
          sessionId: session.sessionId,
          completedAt: new Date().toISOString(),
          questionCount: sessionQuestions.length,
          correctCount: grades.filter((grade) => grade.isCorrect).length,
          elapsedMs: grades.reduce((sum, grade) => sum + grade.timeSpentMs, 0),
          languages: unique(sessionQuestions.map((item) => item.language)),
          categories: unique(sessionQuestions.map((item) => item.category)),
        }
        state.sessions.push(completed)
      }

      const reviewedAt = new Date()
      const nextQueue = applyReviewResult(
        readReviewQueue(state.reviewQueue),
        question,
        response.isCorrect,
        reviewedAt,
      )
      if (nextQueue.length > 0 || state.reviewQueue !== undefined) {
        state.reviewQueue = nextQueue
      }

      store(state, live, reviewedAt)
      return copyResponse(response)
    },

    async getStats() {
      return buildStats(loadState(kv), new Date(), browserTimeZone())
    },
  }
}

function unique<T>(items: T[]): T[] {
  return [...new Set(items)]
}
