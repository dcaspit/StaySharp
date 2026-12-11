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
    feedbackRef.current?.scrollIntoView({ block: 'nearest' })
  }, [answer])

  if (!question) return null

  const hotLines = answer?.feedback.highlightLines ?? []
  const progress = ((index + (answer ? 1 : 0)) / session.questions.length) * 100
  const last = index + 1 === session.questions.length

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6 sm:px-6 sm:py-8">
      <header className="sticky top-0 z-20 -mx-4 border-b border-line/80 bg-ink/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <Brand detail={`${index + 1} of ${session.questions.length}`} />
          <div className="flex items-center gap-3">
            <p className="font-mono text-sm text-muted" aria-label="Elapsed session time">
              {formatDuration(now - startedAt)}
            </p>
            <button
              type="button"
              onClick={() => {
                if (answers.length === 0) onAbandon()
                else finish(true)
              }}
              className="rounded-lg border border-line px-3 py-1.5 text-sm text-muted hover:text-paper"
            >
              End
            </button>
          </div>
        </div>
        <div
          className="mt-3 h-1 overflow-hidden rounded-full bg-raised"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={session.questions.length}
          aria-valuenow={index + (answer ? 1 : 0)}
          aria-label="Session progress"
        >
          <div className="h-full bg-lime" style={{ width: `${progress}%` }} />
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full border border-line bg-raised px-2.5 py-1 font-mono text-[11px] tracking-wide text-steel uppercase">
          {LANGUAGE_LABEL[question.language]}
        </span>
        <span className="rounded-full border border-line bg-raised px-2.5 py-1 text-[11px] tracking-wide text-copper uppercase" title={CATEGORY_LABEL[question.category]}>
          {CATEGORY_SHORT[question.category]}
        </span>
        <span className="font-mono text-[11px] tracking-wide text-faint uppercase">
          {DIFFICULTY_LABEL[question.difficulty]}
        </span>
      </div>

      <h1 className="font-serif text-2xl leading-snug tracking-tight text-balance sm:text-3xl">
        {question.prompt}
      </h1>

      <CodeBlock
        key={`${question.id}:${hotLines.join(',')}`}
        code={question.code}
        language={question.language}
        highlightLines={hotLines}
      />

      <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label="Answer choices">
        {question.options.map((option, optionIndex) => {
          const selectedIndex = answer?.selectedOptionIndex ?? pending?.index
          const revealed = answer !== null
          const isSelected = selectedIndex === optionIndex
          const isCorrect = revealed && optionIndex === answer.feedback.correctOptionIndex
          const isWrongPick = revealed && isSelected && !answer.feedback.isCorrect
          const className = [
            'flex w-full items-start gap-3 rounded-xl border px-3 py-3 text-left',
            revealed && isCorrect
              ? 'border-moss bg-moss/15'
              : revealed && isWrongPick
                ? 'border-coral bg-coral/10'
                : isSelected
                  ? 'border-lime bg-lime/10'
                  : 'border-line bg-panel hover:border-faint',
            revealed && !isCorrect && !isWrongPick ? 'opacity-60' : '',
          ].join(' ')
          return (
            <button
              key={option}
              type="button"
              disabled={locked}
              onClick={() => choose(optionIndex)}
              className={className}
            >
              <span className="mt-0.5 flex flex-col items-center">
                <span className="font-mono text-xs text-lime">{LETTERS[optionIndex]}</span>
                <span className="font-mono text-[10px] text-faint">{optionIndex + 1}</span>
              </span>
              <span className="text-sm leading-relaxed">{option}</span>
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
            className="rounded-xl border border-lime px-4 py-3 text-sm font-semibold text-lime"
          >
            Retry this answer
          </button>
        </div>
      ) : null}

      {answer ? (
        <div
          ref={feedbackRef}
          role="status"
          className={`rounded-2xl border px-4 py-4 ${
            answer.feedback.isCorrect ? 'border-moss/50 bg-moss/10' : 'border-coral/40 bg-coral/10'
          }`}
        >
          <p className="font-semibold">{answer.feedback.isCorrect ? 'Correct' : 'Not quite'}</p>
          <p className="mt-2 text-sm leading-relaxed text-paper">{answer.feedback.explanation}</p>
          {!answer.feedback.isCorrect ? (
            <p className="mt-3 text-sm text-muted">
              The right answer is {LETTERS[answer.feedback.correctOptionIndex]}.{' '}
              {question.options[answer.feedback.correctOptionIndex]}
            </p>
          ) : null}
          <button
            type="button"
            onClick={advance}
            className="mt-4 rounded-xl bg-lime px-4 py-2.5 text-sm font-semibold text-ink"
          >
            {last ? 'See the recap' : 'Next question'}
          </button>
          <p className="mt-2 font-mono text-[11px] tracking-wide text-faint uppercase">
            Enter to continue
          </p>
        </div>
      ) : (
        <p className="font-mono text-[11px] tracking-wide text-faint uppercase">
          Keys 1–4 answer · Enter continues after feedback
        </p>
      )}
    </div>
  )
}
