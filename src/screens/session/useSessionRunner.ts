import { useCallback, useRef, useState } from 'react'
import { api } from '../../api/index.ts'
import type { RecordedAnswer, SessionStateResponse } from '../../api/types.ts'
import { MAX_TIME_SPENT_MS } from '../../api/constants.ts'
import { formatApiError } from '../../lib/format.ts'
import { toRecorded, toReviewed, type ReviewedAnswer } from '../../lib/review.ts'

export interface PendingSubmission {
  optionIndex: number | null
  line: number | null
  timeSpentMs: number
  error: string | null
}

export type Selection = { optionIndex: number } | { line: number }

/** First question without an accepted answer, so a reload lands where the reader left off. */
function firstOpen(session: SessionStateResponse): number {
  const answered = new Set(session.answers.map((answer) => answer.questionId))
  const index = session.questions.findIndex((question) => !answered.has(question.id))
  return index === -1 ? Math.max(0, session.questions.length - 1) : index
}

export function useSessionRunner(session: SessionStateResponse, onAnswer: (answer: RecordedAnswer) => void) {
  const [index, setIndex] = useState(() => firstOpen(session))
  const [answers, setAnswers] = useState<ReviewedAnswer[]>(() => session.answers.map(toReviewed))
  const [pending, setPending] = useState<PendingSubmission | null>(null)
  const [openedAt] = useState(() => Date.now())
  const shownAt = useRef(openedAt)
  const question = session.questions[index]
  const answer = question ? (answers.find((item) => item.questionId === question.id) ?? null) : null
  const locked = pending !== null || answer !== null

  const send = useCallback(
    async (selection: Selection, timeSpentMs: number) => {
      if (!question || answer || (pending && pending.error === null)) return
      const optionIndex = 'optionIndex' in selection ? selection.optionIndex : null
      const line = 'line' in selection ? selection.line : null
      setPending({ optionIndex, line, timeSpentMs, error: null })
      try {
        const feedback = await api.submitAnswer(session.sessionId, {
          questionId: question.id,
          timeSpentMs,
          ...(line !== null ? { selectedLine: line } : { selectedOptionIndex: optionIndex ?? 0 }),
        })
        const reviewed: ReviewedAnswer = {
          questionId: question.id,
          selectedOptionIndex: optionIndex,
          selectedLine: line,
          timeSpentMs,
          feedback,
        }
        setAnswers((current) => [...current, reviewed])
        setPending(null)
        onAnswer(toRecorded(reviewed))
      } catch (error) {
        setPending({ optionIndex, line, timeSpentMs, error: formatApiError(error) })
      }
    },
    [answer, onAnswer, pending, question, session.sessionId],
  )

  const submit = useCallback(
    (selection: Selection) => {
      if (locked) return
      const elapsed = Math.max(0, Math.min(Date.now() - shownAt.current, MAX_TIME_SPENT_MS))
      void send(selection, elapsed)
    },
    [locked, send],
  )

  const retry = useCallback(() => {
    if (!pending?.error) return
    void send(
      pending.line !== null ? { line: pending.line } : { optionIndex: pending.optionIndex ?? 0 },
      pending.timeSpentMs,
    )
  }, [pending, send])

  /** Moves on. Returns false on the last question so the caller can finish. */
  const next = useCallback((): boolean => {
    if (index + 1 >= session.questions.length) return false
    shownAt.current = Date.now()
    setPending(null)
    setIndex(index + 1)
    return true
  }, [index, session.questions.length])

  return { index, question, answer, answers, pending, locked, submit, retry, next }
}
