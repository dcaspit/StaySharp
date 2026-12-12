import { RichText } from '../../components/RichText.tsx'
import { LETTERS } from '../../lib/labels.ts'
import type { ReviewedAnswer } from '../../lib/review.ts'
import { plainText } from '../../lib/text.ts'

type ChoiceState = 'idle' | 'pending' | 'correct' | 'wrong' | 'dim'

function stateFor(optionIndex: number, answer: ReviewedAnswer | null, pendingIndex: number | null): ChoiceState {
  if (!answer) return pendingIndex === optionIndex ? 'pending' : 'idle'
  if (optionIndex === answer.feedback.correctOptionIndex) return 'correct'
  if (optionIndex === answer.selectedOptionIndex && !answer.feedback.isCorrect) return 'wrong'
  return 'dim'
}

function mcqNote(optionIndex: number, answer: ReviewedAnswer | null): string | null {
  if (!answer || answer.selectedOptionIndex === null) return null
  const specific = answer.feedback.optionExplanations?.[LETTERS[optionIndex] ?? 'A']
  const isCorrect = optionIndex === answer.feedback.correctOptionIndex
  const isWrongPick = optionIndex === answer.selectedOptionIndex && !answer.feedback.isCorrect
  if (isCorrect) return `Correct. ${specific ?? answer.feedback.explanation}`
  if (isWrongPick) return specific ? `Not quite. ${specific}` : 'Not quite.'
  return specific ?? null
}

export function McqChoices({
  options,
  answer,
  pendingIndex,
  locked,
  onChoose,
}: {
  options: readonly string[]
  answer: ReviewedAnswer | null
  pendingIndex: number | null
  locked: boolean
  onChoose: (index: number) => void
}) {
  return (
    <div className="grid gap-2.5" role="group" aria-label="Answer choices">
      {options.map((option, optionIndex) => {
        const state = stateFor(optionIndex, answer, pendingIndex)
        const note = mcqNote(optionIndex, answer)
        return (
          <button
            key={option}
            type="button"
            disabled={locked}
            aria-keyshortcuts={String(optionIndex + 1)}
            aria-label={`${LETTERS[optionIndex]}. ${plainText(option)}`}
            onClick={() => onChoose(optionIndex)}
            className="choice"
            data-state={state}
          >
            <span className="choice-letter" aria-hidden="true">
              {LETTERS[optionIndex]}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm leading-relaxed">
                <RichText text={option} />
              </span>
              {note ? (
                <span className="choice-note">
                  <RichText text={note} />
                </span>
              ) : null}
            </span>
            {answer ? (
              <span className="choice-result" aria-hidden="true">
                {state === 'correct' ? '✓' : state === 'wrong' ? '✕' : ''}
              </span>
            ) : (
              <span className="kbd" aria-hidden="true">
                {optionIndex + 1}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

export function ReviewChoices({
  options,
  answer,
  pendingIndex,
  locked,
  onChoose,
}: {
  options: readonly [string, string, string, string]
  answer: ReviewedAnswer | null
  pendingIndex: number | null
  locked: boolean
  onChoose: (index: number) => void
}) {
  const noteFor = (optionIndex: number) =>
    answer ? (answer.feedback.optionExplanations?.[LETTERS[optionIndex] ?? 'A'] ?? null) : null
  return (
    <div className="flex flex-col gap-3" role="group" aria-label="Review decision">
      <DecisionButton
        tone="approve"
        shortcut={1}
        label={options[0]}
        state={stateFor(0, answer, pendingIndex)}
        note={noteFor(0)}
        disabled={locked}
        onClick={() => onChoose(0)}
      />
      <p className="or-flag">or flag one issue</p>
      <div className="flag-grid">
        {options.slice(1).map((label, offset) => (
          <DecisionButton
            key={label}
            tone="flag"
            shortcut={offset + 2}
            label={label}
            state={stateFor(offset + 1, answer, pendingIndex)}
            note={noteFor(offset + 1)}
            disabled={locked}
            onClick={() => onChoose(offset + 1)}
          />
        ))}
      </div>
    </div>
  )
}

function DecisionButton({
  tone,
  shortcut,
  label,
  state,
  note,
  disabled,
  onClick,
}: {
  tone: 'approve' | 'flag'
  shortcut: number
  label: string
  state: ChoiceState
  note: string | null
  disabled: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      className={tone === 'approve' ? 'approve-card' : 'flag-card'}
      data-state={state}
      disabled={disabled}
      aria-keyshortcuts={String(shortcut)}
      aria-label={plainText(label)}
      onClick={onClick}
    >
      {tone === 'approve' ? <CheckIcon /> : <FlagIcon />}
      <span className="min-w-0 flex-1">
        <span className="block">
          <RichText text={label} />
        </span>
        {note ? (
          <span className="choice-note">
            <RichText text={note} />
          </span>
        ) : null}
      </span>
      {state === 'idle' || state === 'pending' ? (
        <span className="kbd" aria-hidden="true">
          {shortcut}
        </span>
      ) : null}
    </button>
  )
}

function CheckIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 8.5l3.3 3.2L13 4.5" />
    </svg>
  )
}

function FlagIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 14V2.5M4 3h8l-1.6 3L12 9H4" />
    </svg>
  )
}
