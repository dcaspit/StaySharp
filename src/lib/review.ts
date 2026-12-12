import type {
  CreateSessionRequest,
  QuestionPublic,
  SubmitAnswerResponse,
} from '../api/types.ts'

export interface ReviewedAnswer {
  questionId: string
  /** Null for a tap-the-line answer. */
  selectedOptionIndex: number | null
  /** Null for multiple choice and review-the-diff. 1-based. */
  selectedLine: number | null
  timeSpentMs: number
  feedback: SubmitAnswerResponse
}

export interface SessionReview {
  sessionId: string
  questions: QuestionPublic[]
  answers: ReviewedAnswer[]
  elapsedMs: number
  request: CreateSessionRequest
  endedEarly: boolean
  /** Started from the Today sun hero, with no filters. */
  drill: boolean
}
