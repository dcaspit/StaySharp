import { useState } from 'react'
import { Banner } from '../components/Banner.tsx'
import { CodeBlock } from '../components/CodeBlock.tsx'
import { formatDuration, formatPercent } from '../lib/format.ts'
import { LETTERS } from '../lib/labels.ts'
import type { ReviewedAnswer, SessionReview } from '../lib/review.ts'

function answerFor(review: SessionReview, questionId: string): ReviewedAnswer | undefined {
  return review.answers.find((answer) => answer.questionId === questionId)
}

function encouragement(correct: number, total: number): string {
  if (total > 0 && correct === total) return `All ${total} correct. Clean reading today.`
  if (correct * 2 > total) return `${correct} of ${total}. Solid session.`
  return `${correct} of ${total}. The misses are worth a second look below.`
}

function resultLine(review: SessionReview): string {
  const marks = review.questions.flatMap((question) => {
    const row = answerFor(review, question.id)
    if (!row) return []
    return [row.feedback.isCorrect ? '■' : '□']
  })
  const correct = review.answers.filter((answer) => answer.feedback.isCorrect).length
  return `MorningDiff · ${correct}/${review.answers.length} · ${marks.join(' ')}`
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
  const line = resultLine(review)
  const [copied, setCopied] = useState(false)

  async function copyResult() {
    try {
      await navigator.clipboard.writeText(line)
    } catch {
      const area = document.createElement('textarea')
      area.value = line
      area.setAttribute('readonly', '')
      area.style.position = 'fixed'
      area.style.left = '-9999px'
      document.body.appendChild(area)
      area.select()
      document.execCommand('copy')
      area.remove()
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="stage-enter mx-auto flex w-full max-w-3xl flex-col gap-8 px-5 py-10 sm:px-8 sm:py-14">
      <header className="flex flex-col gap-6">
        <div className="flex items-end justify-between gap-6">
          <div>
            <p className="text-sm font-medium text-faint">{review.endedEarly ? 'Session complete' : 'Done for today'}</p>
            <h1 className="mt-3 max-w-md font-serif text-3xl leading-snug font-medium tracking-tight text-balance text-ink sm:text-4xl">
              {encouragement(correct, answered)}
            </h1>
          </div>
          <p className="font-serif text-5xl font-medium tracking-tight text-ink tabular-nums sm:text-6xl">
            {correct}
            <span className="text-faint">/{answered}</span>
          </p>
        </div>
        <dl className="grid grid-cols-3 gap-3 border-y border-line py-4">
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
          <p className="text-sm leading-relaxed text-faint">
            Unanswered questions are left out. Your streak updates when every question in the session is answered.
          </p>
        ) : null}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <p className="result-line min-w-0 flex-1">{line}</p>
          <button type="button" className="btn btn-primary shrink-0" onClick={() => void copyResult()}>
            <span aria-live="polite">{copied ? 'Copied' : 'Copy result'}</span>
          </button>
        </div>
      </header>

      {error ? <Banner message={error} /> : null}

      <div className="flex flex-col gap-3 sm:flex-row">
        <button type="button" disabled={busy} onClick={onAgain} className="btn btn-primary">
          {busy ? 'Preparing your session…' : `Another ${review.request.count}`}
        </button>
        <button type="button" onClick={onHome} className="btn btn-secondary">
          Back to start
        </button>
      </div>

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
  return (
    <article className={missed ? 'review is-missed' : 'review'}>
      <div className="px-4 py-4">
        <p className="flex items-center gap-2 text-xs font-semibold">
          <span className="font-mono font-medium text-faint">{number}</span>
          <span className={missed ? 'text-bad' : 'text-ok'}>{missed ? 'Missed' : 'Correct'}</span>
        </p>
        <h3 className="mt-1 text-sm leading-relaxed font-medium text-ink">{prompt}</h3>
      </div>
      <div className="flex flex-col gap-3 border-t border-line px-4 py-4">
        <CodeBlock code={code} language={language} highlightLines={answer.feedback.highlightLines} />
        <div>
          <p className="text-xs font-medium text-faint">Explanation</p>
          <p className="mt-1 text-sm leading-relaxed text-ink">{answer.feedback.explanation}</p>
        </div>
        <p className="text-sm text-muted">
          You chose {LETTERS[answer.selectedOptionIndex]}. The answer is {LETTERS[answer.feedback.correctOptionIndex]}
          {missed ? `: ${options[answer.feedback.correctOptionIndex]}` : '.'}
        </p>
      </div>
    </article>
  )
}
