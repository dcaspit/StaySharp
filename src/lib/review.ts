import type {
  CreateSessionRequest,
  QuestionPublic,
  SubmitAnswerResponse,
} from '../api/types.ts'

export interface ReviewedAnswer {
  questionId: string
  selectedOptionIndex: number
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
