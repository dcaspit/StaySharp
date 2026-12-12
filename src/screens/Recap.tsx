import { useState } from 'react'
import { apiMode } from '../api/index.ts'
import type { QuestionPublic } from '../api/types.ts'
import { Banner } from '../components/Banner.tsx'
import { CodeView } from '../components/CodeView.tsx'
import { RichText } from '../components/RichText.tsx'
import { formatDuration, formatPercent } from '../lib/format.ts'
import { LETTERS } from '../lib/labels.ts'
import type { ReviewedAnswer, SessionReview } from '../lib/review.ts'
import { useCodeWrap } from '../lib/viewport.ts'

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
  const name = review.daily ? `MorningDiff #${review.daily.number}` : 'MorningDiff practice'
  return `${name} · ${correct}/${review.answers.length} · ${marks.join(' ')}`
}

export function Recap({
  review,
  busy,
  error,
  practiceCount,
  onAgain,
  onPractice,
  onHome,
}: {
  review: SessionReview
  busy: boolean
  error: string | null
  practiceCount: number
  onAgain: () => void
  onPractice: () => void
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
            <p className="text-sm font-medium text-faint">
              {review.daily
                ? `MorningDiff #${review.daily.number}${review.endedEarly ? ' · in progress' : ' · done for today'}`
                : review.endedEarly
                  ? 'Practice · ended early'
                  : 'Practice · complete'}
            </p>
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
        {apiMode === 'mock' && missed > 0 ? (
          <div className="queue-strip">
            <p>
              {missed === 1
                ? '1 missed question queued for tomorrow'
                : `${missed} missed questions queued for tomorrow`}
            </p>
            <p className="queue-scale" aria-label="Review intervals: 1 day, then 3 days, then 7 days">
              <span className="queue-step is-on">1d</span>
              <span className="queue-arrow" aria-hidden="true">
                →
              </span>
              <span className="queue-step">3d</span>
              <span className="queue-arrow" aria-hidden="true">
                →
              </span>
              <span className="queue-step">7d</span>
            </p>
          </div>
        ) : null}
      </header>

      {error ? <Banner message={error} /> : null}

      <div className="flex flex-col gap-3 sm:flex-row">
        {review.daily ? (
          <>
            <button type="button" onClick={onHome} className="btn btn-primary">
              Back to Today
            </button>
            <button type="button" onClick={onPractice} className="btn btn-secondary">
              Practice more
            </button>
          </>
        ) : (
          <>
            <button type="button" disabled={busy} onClick={onAgain} className="btn btn-primary">
              {busy ? 'Preparing your session…' : `Another ${practiceCount}`}
            </button>
            <button type="button" onClick={onHome} className="btn btn-secondary">
              Back to Today
            </button>
          </>
        )}
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-ink">Review</h2>
        {review.questions.map((question, index) => {
          const row = answerFor(review, question.id)
          if (!row) return null
          return (
            <ReviewCard key={question.id} number={index + 1} question={question} answer={row} />
          )
        })}
      </section>
    </div>
  )
}

function ReviewCard({
  number,
  question,
  answer,
}: {
  number: number
  question: QuestionPublic
  answer: ReviewedAnswer
}) {
  const missed = !answer.feedback.isCorrect
  const [wrap, setWrap] = useCodeWrap()
  return (
    <article className={missed ? 'review is-missed' : 'review'}>
      <div className="px-4 py-4">
        <p className="flex items-center gap-2 text-xs font-semibold">
          <span className="font-mono font-medium text-faint">{number}</span>
          <span className={missed ? 'text-bad' : 'text-ok'}>{missed ? 'Missed' : 'Correct'}</span>
        </p>
        <h3 className="mt-1 text-sm leading-relaxed font-medium text-ink">
          <RichText text={question.prompt} />
        </h3>
      </div>
      <div className="flex flex-col gap-3 border-t border-line px-4 py-4">
        <CodeView
          code={question.code}
          language={question.language}
          header={question.kind === 'review-diff' ? question.diffHeader : undefined}
          diff={question.kind === 'review-diff' ? question.diffLines : undefined}
          highlightLines={answer.feedback.highlightLines}
          fix={question.kind === 'tap-line' ? (answer.feedback.fix ?? null) : null}
          wrap={wrap}
          onWrapChange={setWrap}
        />
        <div>
          <p className="text-xs font-medium text-faint">Explanation</p>
          <p className="mt-1 text-sm leading-relaxed text-ink">
            <RichText text={answer.feedback.explanation} />
          </p>
        </div>
        <p className="text-sm text-muted">
          <RichText text={choiceSummary(question, answer)} />
        </p>
      </div>
    </article>
  )
}

function choiceSummary(question: QuestionPublic, answer: ReviewedAnswer): string {
  const missed = !answer.feedback.isCorrect
  if (question.kind === 'tap-line') {
    const lines = answer.feedback.correctLines?.join(', ') ?? 'the marked line'
    const tapped = answer.selectedLine === null ? 'no line' : `line ${answer.selectedLine}`
    return missed ? `You tapped ${tapped}. The line is ${lines}.` : `You tapped ${tapped}.`
  }
  if (question.kind === 'review-diff') {
    const picked = question.options[answer.selectedOptionIndex ?? 0]
    const right = question.options[answer.feedback.correctOptionIndex]
    return missed ? `You chose ${picked}. The review is ${right}.` : `You chose ${picked}.`
  }
  const picked = LETTERS[answer.selectedOptionIndex ?? 0]
  const right = LETTERS[answer.feedback.correctOptionIndex]
  return missed
    ? `You chose ${picked}. The answer is ${right}: ${question.options[answer.feedback.correctOptionIndex]}`
    : `You chose ${picked}. The answer is ${right}.`
}
