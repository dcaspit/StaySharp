import { BANK, toPublic } from './bank.ts'
import { ERROR_CODES } from './constants.ts'
import { ApiError, notEnoughMessage } from './errors.ts'
import { applyReviewResult, isDue, readReviewQueue } from './reviewQueue.ts'
import {
  browserTimeZone,
  buildStats,
  weakCellKeys,
  type StoredAnswer,
  type StoredSession,
  type StoredState,
} from './stats.ts'
import { loadState, saveState, type Kv } from './storage.ts'
import type {
  BankQuestion,
  CreateSessionResponse,
  MorningDiffApi,
  SubmitAnswerRequest,
  SubmitAnswerResponse,
} from './types.ts'
import { questionKind } from './types.ts'
import { validateCreateSession, validateSubmitAnswer } from './validate.ts'

interface StoredGrade {
  selectedOptionIndex: number | null
  selectedLine: number | null
  timeSpentMs: number
  response: SubmitAnswerResponse
}

interface LiveSession {
  id: string
  questions: BankQuestion[]
  grades: Map<string, StoredGrade>
}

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

function sameSelection(existing: StoredGrade, body: SubmitAnswerRequest): boolean {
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

export function createMockApi(kv: Kv = defaultKv()): MorningDiffApi {
  const sessions = new Map<string, LiveSession>()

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
      const questions = pickQuestions(filtered, body.count, loadState(kv), new Date())
      const id = newSessionId()
      sessions.set(id, { id, questions, grades: new Map() })
      const response: CreateSessionResponse = {
        sessionId: id,
        questions: questions.map(toPublic),
      }
      return response
    },

    async submitAnswer(sessionId, request) {
      const body = validateSubmitAnswer(request)
      const session = sessions.get(sessionId)
      if (!session) {
        throw new ApiError(404, ERROR_CODES.SESSION_NOT_FOUND, 'Session not found.')
      }
      const question = session.questions.find((item) => item.id === body.questionId)
      if (!question) {
        throw new ApiError(
          404,
          ERROR_CODES.QUESTION_NOT_FOUND,
          'That question is not part of this session.',
        )
      }

      const existing = session.grades.get(question.id)
      if (existing) {
        if (sameSelection(existing, body)) return copyResponse(existing.response)
        throw new ApiError(
          409,
          ERROR_CODES.ALREADY_ANSWERED,
          'This question was already answered with a different choice.',
          {
            ...(existing.selectedOptionIndex !== null
              ? { selectedOptionIndex: existing.selectedOptionIndex }
              : {}),
            ...(existing.selectedLine !== null ? { selectedLine: existing.selectedLine } : {}),
            ...existing.response,
          },
        )
      }

      const response = gradeOf(question, body)
      session.grades.set(question.id, {
        selectedOptionIndex: body.selectedOptionIndex ?? null,
        selectedLine: body.selectedLine ?? null,
        timeSpentMs: body.timeSpentMs,
        response,
      })

      const state = loadState(kv)
      const answer: StoredAnswer = {
        questionId: question.id,
        sessionId: session.id,
        category: question.category,
        language: question.language,
        isCorrect: response.isCorrect,
        answeredAt: new Date().toISOString(),
        timeSpentMs: body.timeSpentMs,
      }
      state.answers.push(answer)

      if (session.grades.size === session.questions.length) {
        const grades = session.questions.map((item) => {
          const grade = session.grades.get(item.id)
          if (!grade) throw new Error('Completed session is missing a grade.')
          return grade
        })
        const completed: StoredSession = {
          sessionId: session.id,
          completedAt: new Date().toISOString(),
          questionCount: session.questions.length,
          correctCount: grades.filter((grade) => grade.response.isCorrect).length,
          elapsedMs: grades.reduce((sum, grade) => sum + grade.timeSpentMs, 0),
          languages: unique(session.questions.map((item) => item.language)),
          categories: unique(session.questions.map((item) => item.category)),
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

      saveState(kv, state)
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
