import { useState } from 'react'
import { CATEGORIES } from '../api/types.ts'
import { Brand } from '../components/Brand.tsx'
import { CodeBlock } from '../components/CodeBlock.tsx'
import { Banner } from '../components/Banner.tsx'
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
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10">
      <Brand detail="Recap" />
      <header>
        <p className="font-mono text-[11px] tracking-[0.18em] text-faint uppercase">
          {summarizeFilters(review.request)}
          {review.endedEarly ? ' · ended early' : ''}
        </p>
        <h1 className="mt-3 font-serif text-5xl tracking-tight sm:text-6xl">
          {correct}
          <span className="text-muted">/{answered}</span>
        </h1>
        <p className="mt-3 text-muted">
          {formatPercent(accuracy, answered)} accurate · {formatDuration(review.elapsedMs)} on the clock
          {missed > 0 ? ` · ${missed} to revisit` : ' · clean run'}
        </p>
        {review.endedEarly ? (
          <p className="mt-2 text-sm text-faint">
            Unanswered questions are left out. A streak updates when every question in the session is answered.
          </p>
        ) : null}
      </header>

      {error ? <Banner message={error} /> : null}

      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          disabled={busy}
          onClick={onAgain}
          className="rounded-xl bg-lime px-4 py-3 font-semibold text-ink disabled:opacity-60"
        >
          {busy ? 'Preparing…' : `Another ${review.request.count}`}
        </button>
        <button
          type="button"
          onClick={onHome}
          className="rounded-xl border border-line px-4 py-3 font-semibold text-paper"
        >
          Back to launcher
        </button>
      </div>

      {breakdown.length > 0 ? (
        <section>
          <h2 className="font-mono text-[11px] tracking-[0.18em] text-faint uppercase">
            This session
          </h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {breakdown.map((row) => (
              <li key={row.category} className="rounded-xl border border-line bg-panel px-3 py-3 text-sm">
                <p>{CATEGORY_SHORT[row.category]}</p>
                <p className="mt-1 font-mono text-muted">
                  {row.correct}/{row.total}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="flex flex-col gap-3">
        <h2 className="font-mono text-[11px] tracking-[0.18em] text-faint uppercase">Review</h2>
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
    <article className={`rounded-2xl border bg-panel/80 ${missed ? 'border-coral/50' : 'border-line'}`}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="flex w-full items-start justify-between gap-3 px-4 py-3 text-left"
      >
        <span>
          <span className="font-mono text-xs text-faint">
            {number} · {missed ? 'Missed' : 'Correct'}
          </span>
          <span className="mt-1 block text-sm leading-relaxed">{prompt}</span>
        </span>
        <span className="font-mono text-xs text-faint">{open ? 'Hide' : 'Show'}</span>
      </button>
      {open ? (
        <div className="flex flex-col gap-3 px-4 pb-4">
          <CodeBlock code={code} language={language} highlightLines={answer.feedback.highlightLines} />
          <p className="text-sm leading-relaxed text-paper">{answer.feedback.explanation}</p>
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
