import { BANK, toPublic } from './bank.ts'
import { ERROR_CODES } from './constants.ts'
import { ApiError, notEnoughMessage } from './errors.ts'
import { browserTimeZone, buildStats, type StoredAnswer, type StoredSession } from './stats.ts'
import { loadState, saveState, type Kv } from './storage.ts'
import type {
  BankQuestion,
  CreateSessionResponse,
  MorningDiffApi,
  SubmitAnswerResponse,
} from './types.ts'
import { validateCreateSession, validateSubmitAnswer } from './validate.ts'

interface StoredGrade {
  selectedOptionIndex: number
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

function gradeOf(question: BankQuestion, selectedOptionIndex: number): SubmitAnswerResponse {
  return {
    isCorrect: selectedOptionIndex === question.correctOptionIndex,
    correctOptionIndex: question.correctOptionIndex,
    explanation: question.explanation,
    highlightLines: [...question.highlightLines],
    ...(question.optionExplanations
      ? { optionExplanations: { ...question.optionExplanations } }
      : {}),
    ...(question.fix ? { fix: { ...question.fix } } : {}),
  }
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
      if (matched.length < body.count) {
        throw new ApiError(
          422,
          ERROR_CODES.NOT_ENOUGH_QUESTIONS,
          notEnoughMessage(matched.length, body.count),
          { available: matched.length, requested: body.count },
        )
      }
      const questions = shuffle(matched).slice(0, body.count)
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
        if (existing.selectedOptionIndex === body.selectedOptionIndex) {
          return {
            ...existing.response,
            highlightLines: [...existing.response.highlightLines],
            ...(existing.response.optionExplanations
              ? { optionExplanations: { ...existing.response.optionExplanations } }
              : {}),
            ...(existing.response.fix ? { fix: { ...existing.response.fix } } : {}),
          }
        }
        throw new ApiError(
          409,
          ERROR_CODES.ALREADY_ANSWERED,
          'This question was already answered with a different choice.',
          {
            selectedOptionIndex: existing.selectedOptionIndex,
            ...existing.response,
          },
        )
      }

      const response = gradeOf(question, body.selectedOptionIndex)
      session.grades.set(question.id, {
        selectedOptionIndex: body.selectedOptionIndex,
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

      saveState(kv, state)
      return { ...response, highlightLines: [...response.highlightLines] }
    },

    async getStats() {
      return buildStats(loadState(kv), new Date(), browserTimeZone())
    },
  }
}

function unique<T>(items: T[]): T[] {
  return [...new Set(items)]
}
