import { useState } from 'react'
import { apiMode } from '../api/index.ts'
import type { QuestionPublic, StatsResponse } from '../api/types.ts'
import { Banner } from '../components/Banner.tsx'
import { CodeView } from '../components/CodeView.tsx'
import { ProOffer } from '../components/ProOffer.tsx'
import { RichText } from '../components/RichText.tsx'
import { formatDuration } from '../lib/format.ts'
import { LETTERS } from '../lib/labels.ts'
import type { ReviewedAnswer, SessionReview } from '../lib/review.ts'
import { useCodeWrap } from '../lib/viewport.ts'

function answerFor(review: SessionReview, questionId: string): ReviewedAnswer | undefined {
  return review.answers.find((answer) => answer.questionId === questionId)
}

/** Day number, score, one square per question, and a link. Unanswered questions are left out. */
function shareText(review: SessionReview, origin: string): { line: string; full: string } {
  const marks = review.questions.flatMap((question) => {
    const row = answerFor(review, question.id)
    return row ? [row.feedback.isCorrect ? '■' : '□'] : []
  })
  const correct = review.answers.filter((answer) => answer.feedback.isCorrect).length
  const name = review.daily ? `MorningDiff #${review.daily.number}` : 'MorningDiff practice'
  const line = `${name} · ${correct}/${review.answers.length} · ${marks.join(' ')}`
  return { line, full: `${line}\n${origin}` }
}

function headline(review: SessionReview, stats: StatsResponse | null): { title: string; note: string } {
  const correct = review.answers.filter((answer) => answer.feedback.isCorrect).length
  const total = review.questions.length
  const score =
    correct === total ? `All ${total} correct.` : correct * 2 > total ? `${correct} of ${total} correct.` : `${correct} of ${total}. The misses are below.`
  if (review.endedEarly) {
    return review.daily
      ? { title: 'Not finished yet.', note: `Answer all ${total} to count today. Your answers are saved.` }
      : { title: 'Ended early.', note: 'Only a finished session counts toward your streak.' }
  }
  const counted = stats?.recentSessions.some((session) => session.sessionId === review.sessionId)
  if (!stats || !counted) return { title: score, note: '' }
  if (stats.streak <= 1) return { title: 'Day 1. Your streak starts here.', note: score }
  return { title: `Day ${stats.streak} of your streak.`, note: score }
}

export function Recap({
  review,
  stats,
  busy,
  error,
  practiceCount,
  practiceLocked,
  onAgain,
  onPractice,
  onHome,
}: {
  review: SessionReview
  stats: StatsResponse | null
  busy: boolean
  error: string | null
  practiceCount: number
  /** Practice needs Pro for this visitor. */
  practiceLocked: boolean
  onAgain: () => void
  onPractice: () => void
  onHome: () => void
}) {
  const correct = review.answers.filter((answer) => answer.feedback.isCorrect).length
  const missed = review.answers.length - correct
  const share = shareText(review, window.location.origin)
  const head = headline(review, stats)
  const [copied, setCopied] = useState(false)
  const canShare = typeof navigator.share === 'function' && window.matchMedia('(hover: none)').matches

  async function shareResult() {
    if (canShare) {
      try {
        await navigator.share({ text: share.full })
        return
      } catch {
        // Cancelled or refused; fall back to copying.
      }
    }
    try {
      await navigator.clipboard.writeText(share.full)
    } catch {
      const area = document.createElement('textarea')
      area.value = share.full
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

  const shareLabel = copied ? 'Copied' : canShare ? 'Share result' : 'Copy result'

  return (
    <div className="stage-enter mx-auto flex w-full max-w-3xl flex-col gap-7 px-5 py-10 sm:px-8 sm:py-12">
      <header className="flex items-end justify-between gap-6">
        <div className="min-w-0">
          <p className="text-sm font-medium text-faint">
            {review.daily ? `MorningDiff #${review.daily.number}` : 'Practice'}
          </p>
          <h1 className="mt-2 font-serif text-3xl leading-snug font-medium tracking-tight text-balance text-ink sm:text-4xl">
            {head.title}
          </h1>
          {head.note ? <p className="mt-2 text-base text-muted">{head.note}</p> : null}
        </div>
        <p className="font-serif text-5xl font-medium tracking-tight text-ink tabular-nums sm:text-6xl" aria-label={`${correct} of ${review.answers.length} correct`}>
          {correct}
          <span className="text-faint">/{review.answers.length}</span>
        </p>
      </header>

      <section className="flex flex-col gap-3" aria-label="Share">
        <div className="result-line">
          <p className="overflow-x-auto whitespace-nowrap">{share.line}</p>
          <p className="mt-1 truncate text-xs text-faint">{window.location.host}</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          {review.daily ? (
            <button type="button" className="btn btn-primary" onClick={() => void shareResult()}>
              <span aria-live="polite">{shareLabel}</span>
            </button>
          ) : (
            <>
              <button type="button" disabled={busy || practiceLocked} onClick={onAgain} className="btn btn-primary">
                {busy ? 'Preparing your session…' : `Another ${practiceCount}`}
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => void shareResult()}>
                <span aria-live="polite">{shareLabel}</span>
              </button>
            </>
          )}
          <p className="text-sm text-faint tabular-nums">
            {formatDuration(review.elapsedMs)} on questions
            {missed > 0 ? ` · ${missed} to revisit` : ''}
          </p>
        </div>
      </section>

      {error ? <Banner message={error} /> : null}

      {review.daily && practiceLocked ? (
        <ProOffer
          placement="recap"
          heading="Want more today?"
          intro="Today's five are done. Pro opens Practice for as many more as you like."
        />
      ) : null}

      <nav className="flex flex-wrap gap-x-5 gap-y-2 text-sm" aria-label="Next">
        <button type="button" className="link-quiet" onClick={onHome}>
          Back to Today
        </button>
        {review.daily && !practiceLocked ? (
          <button type="button" className="link-quiet" onClick={onPractice}>
            Practice more
          </button>
        ) : null}
      </nav>

      {apiMode === 'mock' && missed > 0 && !practiceLocked ? (
        <p className="text-sm leading-relaxed text-muted">
          {missed === 1 ? 'Your miss comes' : `Your ${missed} misses come`} back in Practice tomorrow, then after 3 and 7
          days.
        </p>
      ) : null}

      <section className="flex flex-col gap-2.5">
        <h2 className="text-sm font-medium text-ink">Your answers</h2>
        {review.questions.map((question, index) => {
          const row = answerFor(review, question.id)
          if (!row) return null
          return <ReviewCard key={question.id} number={index + 1} question={question} answer={row} />
        })}
      </section>
    </div>
  )
}

function ReviewCard({ number, question, answer }: { number: number; question: QuestionPublic; answer: ReviewedAnswer }) {
  const missed = !answer.feedback.isCorrect
  const [wrap, setWrap] = useCodeWrap()
  const [open, setOpen] = useState(missed)
  return (
    <details
      className={missed ? 'review recap-item is-missed' : 'review recap-item'}
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary>
        <span className="font-mono text-xs text-faint">{number}</span>
        <span className={`text-xs font-semibold ${missed ? 'text-bad' : 'text-ok'}`}>{missed ? 'Missed' : 'Correct'}</span>
        <span className="min-w-0 flex-1 text-sm leading-relaxed font-medium text-ink">
          <RichText text={question.prompt} />
        </span>
      </summary>
      {open ? (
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
          <p className="text-sm leading-relaxed text-ink">
            <RichText text={answer.feedback.explanation} />
          </p>
          <p className="text-sm text-muted">
            <RichText text={choiceSummary(question, answer)} />
          </p>
        </div>
      ) : null}
    </details>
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
