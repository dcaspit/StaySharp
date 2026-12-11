import { useState } from 'react'
import { CATEGORIES } from '../api/types.ts'
import { Banner } from '../components/Banner.tsx'
import { Brand } from '../components/Brand.tsx'
import { CodeBlock } from '../components/CodeBlock.tsx'
import { formatDuration, formatPercent } from '../lib/format.ts'
import { CATEGORY_SHORT, LETTERS, summarizeFilters } from '../lib/labels.ts'
import type { ReviewedAnswer, SessionReview } from '../lib/review.ts'

function answerFor(review: SessionReview, questionId: string): ReviewedAnswer | undefined {
  return review.answers.find((answer) => answer.questionId === questionId)
}

export function Recap({
  review,
  busy,
  error,
  onAgain,
  onHome,
}: {
  review: SessionReview
  busy: boolean
  error: string | null
  onAgain: () => void
  onHome: () => void
}) {
  const correct = review.answers.filter((answer) => answer.feedback.isCorrect).length
  const answered = review.answers.length
  const accuracy = answered === 0 ? 0 : correct / answered
  const missed = review.answers.filter((answer) => !answer.feedback.isCorrect).length

  const breakdown = CATEGORIES.map((category) => {
    const rows = review.questions.filter(
      (question) => question.category === category && answerFor(review, question.id),
    )
    const right = rows.filter((question) => answerFor(review, question.id)?.feedback.isCorrect).length
    return { category, total: rows.length, correct: right }
  }).filter((row) => row.total > 0)

  return (
    <div className="stage-enter mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-8 sm:px-6 sm:py-12">
      <header>
        <Brand detail="Recap" />
        <p className="mt-6 text-sm text-muted">
          {summarizeFilters(review.request)}
          {review.endedEarly ? ' · ended early' : ''}
        </p>
        <h1 className="mt-3 font-serif text-6xl font-medium tracking-tight text-ink tabular-nums">
          {correct}
          <span className="text-faint">/{answered}</span>
        </h1>
        <dl className="mt-6 grid grid-cols-3 gap-3 border-y border-line py-4">
          <div>
            <dt className="text-xs text-faint">Accuracy</dt>
            <dd className="mt-1 text-lg font-semibold text-ink tabular-nums">{formatPercent(accuracy, answered)}</dd>
          </div>
          <div>
            <dt className="text-xs text-faint">Time</dt>
            <dd className="mt-1 text-lg font-semibold text-ink tabular-nums">{formatDuration(review.elapsedMs)}</dd>
          </div>
          <div>
            <dt className="text-xs text-faint">To revisit</dt>
            <dd className="mt-1 text-lg font-semibold text-ink tabular-nums">{missed}</dd>
          </div>
        </dl>
        {review.endedEarly ? (
          <p className="mt-3 text-sm leading-relaxed text-faint">
            Unanswered questions are left out. A streak updates when every question in the session is answered.
          </p>
        ) : null}
      </header>

      {error ? <Banner message={error} /> : null}

      <div className="flex flex-col gap-3 sm:flex-row">
        <button type="button" disabled={busy} onClick={onAgain} className="btn btn-primary">
          {busy ? 'Preparing…' : `Another ${review.request.count}`}
        </button>
        <button type="button" onClick={onHome} className="btn btn-secondary">
          Back to launcher
        </button>
      </div>

      {breakdown.length > 0 ? (
        <section>
          <h2 className="text-sm font-medium text-ink">This session</h2>
          <ul className="panel mt-3 divide-y divide-line">
            {breakdown.map((row) => (
              <li key={row.category} className="flex items-baseline justify-between gap-3 px-4 py-3 text-sm">
                <span>{CATEGORY_SHORT[row.category]}</span>
                <span className="font-mono text-xs text-muted tabular-nums">
                  {row.correct}/{row.total}
                  <span className="text-faint"> · {formatPercent(row.correct / row.total, row.total)}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-ink">Review</h2>
        {review.questions.map((question, index) => {
          const row = answerFor(review, question.id)
          if (!row) return null
          return (
            <ReviewCard
              key={question.id}
              number={index + 1}
              prompt={question.prompt}
              code={question.code}
              language={question.language}
              options={question.options}
              answer={row}
            />
          )
        })}
      </section>
    </div>
  )
}

function ReviewCard({
  number,
  prompt,
  code,
  language,
  options,
  answer,
}: {
  number: number
  prompt: string
  code: string
  language: SessionReview['questions'][number]['language']
  options: SessionReview['questions'][number]['options']
  answer: ReviewedAnswer
}) {
  const missed = !answer.feedback.isCorrect
  const [open, setOpen] = useState(missed)
  return (
    <article className={missed ? 'review is-missed' : 'review'}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="review-toggle"
      >
        <span className="flex items-start justify-between gap-3">
          <span>
            <span className="flex items-center gap-2 text-xs font-semibold">
              <span className="font-mono font-medium text-faint">{number}</span>
              <span className={missed ? 'text-bad' : 'text-ok'}>{missed ? 'Missed' : 'Correct'}</span>
            </span>
            <span className="mt-1 block text-sm leading-relaxed text-ink">{prompt}</span>
          </span>
          <span className="shrink-0 text-xs text-faint">{open ? 'Hide' : 'Show'}</span>
        </span>
      </button>
      {open ? (
        <div className="flex flex-col gap-3 border-t border-line px-4 py-4">
          <CodeBlock code={code} language={language} highlightLines={answer.feedback.highlightLines} />
          <div>
            <p className="text-xs font-medium text-faint">Explanation</p>
            <p className="mt-1 text-sm leading-relaxed text-ink">{answer.feedback.explanation}</p>
          </div>
          <p className="text-sm text-muted">
            You chose {LETTERS[answer.selectedOptionIndex]}. The answer is{' '}
            {LETTERS[answer.feedback.correctOptionIndex]}
            {missed ? `: ${options[answer.feedback.correctOptionIndex]}` : '.'}
          </p>
        </div>
      ) : null}
    </article>
  )
}
