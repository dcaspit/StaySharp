import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../api/index.ts'
import type { CreateSessionRequest, CreateSessionResponse } from '../api/types.ts'
import { Banner } from '../components/Banner.tsx'
import { Brand } from '../components/Brand.tsx'
import { CodeBlock } from '../components/CodeBlock.tsx'
import { formatApiError, formatDuration } from '../lib/format.ts'
import {
  CATEGORY_LABEL,
  CATEGORY_SHORT,
  DIFFICULTY_LABEL,
  LANGUAGE_LABEL,
  LETTERS,
} from '../lib/labels.ts'
import type { ReviewedAnswer, SessionReview } from '../lib/review.ts'

interface PendingSubmission {
  index: number
  timeSpentMs: number
  error: string | null
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function SessionScreen({
  session,
  request,
  startedAt,
  onComplete,
  onAbandon,
}: {
  session: CreateSessionResponse
  request: CreateSessionRequest
  startedAt: number
  onComplete: (review: SessionReview) => void
  onAbandon: () => void
}) {
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<ReviewedAnswer[]>([])
  const [pending, setPending] = useState<PendingSubmission | null>(null)
  const [now, setNow] = useState(startedAt)
  const shownAt = useRef(startedAt)
  const feedbackRef = useRef<HTMLDivElement>(null)
  const question = session.questions[index]

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  const answer = question ? answers.find((item) => item.questionId === question.id) ?? null : null
  const locked = pending !== null || answer !== null

  const submit = useCallback(
    async (optionIndex: number, timeSpentMs: number) => {
      if (!question || answer || (pending && pending.error === null)) return
      setPending({ index: optionIndex, timeSpentMs, error: null })
      try {
        const feedback = await api.submitAnswer(session.sessionId, {
          questionId: question.id,
          selectedOptionIndex: optionIndex,
          timeSpentMs,
        })
        setAnswers((current) => [
          ...current,
          {
            questionId: question.id,
            selectedOptionIndex: optionIndex,
            timeSpentMs,
            feedback,
          },
        ])
        setPending(null)
      } catch (error) {
        setPending({ index: optionIndex, timeSpentMs, error: formatApiError(error) })
      }
    },
    [answer, pending, question, session.sessionId],
  )

  const choose = useCallback(
    (optionIndex: number) => {
      if (!question || locked) return
      const elapsed = Math.max(0, Math.min(Date.now() - shownAt.current, 30 * 60 * 1000))
      void submit(optionIndex, elapsed)
    },
    [locked, question, submit],
  )

  const finish = useCallback(
    (endedEarly: boolean) => {
      if (!question) return
      onComplete({
        sessionId: session.sessionId,
        questions: session.questions,
        answers,
        elapsedMs: Date.now() - startedAt,
        request,
        endedEarly,
      })
    },
    [answers, onComplete, question, request, session, startedAt],
  )

  const advance = useCallback(() => {
    if (!answer) return
    if (index + 1 >= session.questions.length) finish(false)
    else {
      shownAt.current = Date.now()
      setIndex((current) => current + 1)
    }
  }, [answer, finish, index, session.questions.length])

  const shortcuts = useRef({ choose, advance, hasAnswer: answer !== null })

  useEffect(() => {
    shortcuts.current = { choose, advance, hasAnswer: answer !== null }
  }, [advance, answer, choose])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target
      if (target instanceof HTMLElement && target.closest('input, textarea, select')) return
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (event.key >= '1' && event.key <= '4') {
        event.preventDefault()
        shortcuts.current.choose(Number(event.key) - 1)
      } else if (event.key === 'Enter' && shortcuts.current.hasAnswer) {
        event.preventDefault()
        shortcuts.current.advance()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (!answer) return
    feedbackRef.current?.scrollIntoView({
      block: 'nearest',
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    })
  }, [answer])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }, [index])

  if (!question) return null

  const hotLines = answer?.feedback.highlightLines ?? []
  const progress = ((index + (answer ? 1 : 0)) / session.questions.length) * 100
  const last = index + 1 === session.questions.length
  const answeredCount = index + (answer ? 1 : 0)

  return (
    <div>
      <header className="sticky top-0 z-30 border-b border-line bg-canvas">
        <div
          className="progress-track"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={session.questions.length}
          aria-valuenow={answeredCount}
          aria-label="Session progress"
        >
          <div className="progress-fill" style={{ width: `${progress}%` }} />
        </div>
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Brand detail={`${index + 1} of ${session.questions.length}`} />
          <div className="flex shrink-0 items-center gap-1.5">
            <p className="px-1 font-mono text-sm text-muted tabular-nums" aria-label="Elapsed session time">
              {formatDuration(now - startedAt)}
            </p>
            <button
              type="button"
              onClick={() => {
                if (answers.length === 0) onAbandon()
                else finish(true)
              }}
              className="btn btn-quiet"
            >
              End
            </button>
          </div>
        </div>
      </header>

      <div key={question.id} className="stage-enter mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6 sm:px-6 sm:py-8">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
          <span className="font-medium text-ink">{LANGUAGE_LABEL[question.language]}</span>
          <span aria-hidden="true" className="text-faint">
            ·
          </span>
          <span title={CATEGORY_LABEL[question.category]}>{CATEGORY_SHORT[question.category]}</span>
          <span aria-hidden="true" className="text-faint">
            ·
          </span>
          <span>{DIFFICULTY_LABEL[question.difficulty]}</span>
        </p>

        <h1 className="font-serif text-[1.65rem] leading-snug font-medium tracking-tight text-balance text-ink sm:text-[1.85rem]">
          {question.prompt}
        </h1>

        <CodeBlock code={question.code} language={question.language} highlightLines={hotLines} />

        <div className="grid gap-2" role="group" aria-label="Answer choices">
          {question.options.map((option, optionIndex) => {
            const selectedIndex = answer?.selectedOptionIndex ?? pending?.index
            const revealed = answer !== null
            const isSelected = selectedIndex === optionIndex
            const isCorrect = revealed && optionIndex === answer.feedback.correctOptionIndex
            const isWrongPick = revealed && isSelected && !answer.feedback.isCorrect
            const state = isCorrect ? 'correct' : isWrongPick ? 'wrong' : revealed ? 'dim' : isSelected ? 'pending' : 'idle'
            return (
              <button
                key={option}
                type="button"
                disabled={locked}
                aria-keyshortcuts={String(optionIndex + 1)}
                aria-label={`${LETTERS[optionIndex]}. ${option}`}
                onClick={() => choose(optionIndex)}
                className="choice"
                data-state={state}
              >
                <span className="choice-mark" aria-hidden="true">
                  {LETTERS[optionIndex]}
                </span>
                <span className="min-w-0 flex-1 text-sm leading-relaxed">{option}</span>
                <span className="kbd" aria-hidden="true">
                  {optionIndex + 1}
                </span>
              </button>
            )
          })}
        </div>

        {pending?.error ? (
          <div className="flex flex-col gap-3">
            <Banner message={pending.error} />
            <button
              type="button"
              onClick={() => void submit(pending.index, pending.timeSpentMs)}
              className="btn btn-secondary"
            >
              Retry this answer
            </button>
          </div>
        ) : null}

        {answer ? (
          <div
            ref={feedbackRef}
            role="status"
            data-result={answer.feedback.isCorrect ? 'correct' : 'wrong'}
            className="feedback"
          >
            <p className={`font-semibold ${answer.feedback.isCorrect ? 'text-ok' : 'text-bad'}`}>
              {answer.feedback.isCorrect ? 'Correct' : 'Not quite'}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-ink">{answer.feedback.explanation}</p>
            {!answer.feedback.isCorrect ? (
              <p className="mt-3 text-sm text-muted">
                The right answer is {LETTERS[answer.feedback.correctOptionIndex]}.{' '}
                {question.options[answer.feedback.correctOptionIndex]}
              </p>
            ) : null}
            <button type="button" onClick={advance} aria-keyshortcuts="Enter" className="btn btn-primary mt-4">
              {last ? 'See the recap' : 'Next question'}
              <span className="kbd" aria-hidden="true">
                Enter
              </span>
            </button>
          </div>
        ) : (
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-faint">
            <span className="inline-flex items-center gap-1" aria-hidden="true">
              <span className="kbd">1</span>
              <span className="kbd">2</span>
              <span className="kbd">3</span>
              <span className="kbd">4</span>
            </span>
            <span>to answer</span>
            <span aria-hidden="true">·</span>
            <span className="kbd" aria-hidden="true">
              Enter
            </span>
            <span>to continue</span>
          </p>
        )}
      </div>
    </div>
  )
}
