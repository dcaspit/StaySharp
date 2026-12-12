import { RichText } from '../../components/RichText.tsx'
import type { ReviewedAnswer } from '../../lib/review.ts'

export function Feedback({ answer, detail }: { answer: ReviewedAnswer; detail?: string | null }) {
  const correct = answer.feedback.isCorrect
  return (
    <div role="status" data-result={correct ? 'correct' : 'wrong'} className="feedback">
      <p className={`font-semibold ${correct ? 'text-ok' : 'text-bad'}`}>{correct ? 'Correct' : 'Not quite'}</p>
      <p className="mt-2 text-sm leading-relaxed text-ink">
        <RichText text={answer.feedback.explanation} />
      </p>
      {detail ? <p className="mt-3 text-sm text-muted">{detail}</p> : null}
    </div>
  )
}
