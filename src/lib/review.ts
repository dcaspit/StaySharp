import type { DailyInfo, QuestionPublic, RecordedAnswer, SessionStateResponse, SubmitAnswerResponse } from '../api/types.ts'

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
  /** Sum of time on each question. Survives a reload, unlike a wall clock. */
  elapsedMs: number
  endedEarly: boolean
  daily: DailyInfo | null
}

export function toReviewed(answer: RecordedAnswer): ReviewedAnswer {
  const { questionId, selectedOptionIndex, selectedLine, timeSpentMs, ...feedback } = answer
  return {
    questionId,
    selectedOptionIndex: selectedOptionIndex ?? null,
    selectedLine: selectedLine ?? null,
    timeSpentMs,
    feedback,
  }
}

export function toRecorded(answer: ReviewedAnswer): RecordedAnswer {
  return {
    ...answer.feedback,
    questionId: answer.questionId,
    ...(answer.selectedOptionIndex !== null ? { selectedOptionIndex: answer.selectedOptionIndex } : {}),
    ...(answer.selectedLine !== null ? { selectedLine: answer.selectedLine } : {}),
    timeSpentMs: answer.timeSpentMs,
  }
}

export function reviewOf(session: SessionStateResponse): SessionReview {
  const answers = session.answers.map(toReviewed)
  return {
    sessionId: session.sessionId,
    questions: session.questions,
    answers,
    elapsedMs: answers.reduce((sum, answer) => sum + answer.timeSpentMs, 0),
    endedEarly: answers.length < session.questions.length,
    daily: session.daily ?? null,
  }
}

export function isComplete(session: SessionStateResponse): boolean {
  return session.answers.length >= session.questions.length
}
