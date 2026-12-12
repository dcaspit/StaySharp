import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../api/index.ts'
import type { CreateSessionRequest, CreateSessionResponse, QuestionFix, QuestionKind } from '../api/types.ts'
import { questionKind } from '../api/types.ts'
import { Banner } from '../components/Banner.tsx'
import { Brand } from '../components/Brand.tsx'
import { CodeBlock } from '../components/CodeBlock.tsx'
import { DiffCard } from '../components/DiffCard.tsx'
import { RichText } from '../components/RichText.tsx'
import { TapLines } from '../components/TapLines.tsx'
import { formatApiError } from '../lib/format.ts'
import { CATEGORY_SHORT, LANGUAGE_LABEL, LETTERS } from '../lib/labels.ts'
import type { ReviewedAnswer, SessionReview } from '../lib/review.ts'
import { plainText } from '../lib/text.ts'
import { useCodeWrap, useMediaQuery } from '../lib/viewport.ts'

interface PendingSubmission {
  optionIndex: number | null
  line: number | null
  timeSpentMs: number
  error: string | null
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function optionNote(
  optionIndex: number,
  answer: ReviewedAnswer | null,
  explanations: Record<string, string> | undefined,
  explanation: string,
): string | null {
  if (!answer || answer.selectedOptionIndex === null) return null
  const letter = LETTERS[optionIndex] ?? 'A'
  const specific = explanations?.[letter]
  const isCorrect = optionIndex === answer.feedback.correctOptionIndex
  const isWrongPick = optionIndex === answer.selectedOptionIndex && !answer.feedback.isCorrect
  if (isCorrect) return `Correct. ${specific ?? explanation}`
  if (isWrongPick) return specific ? `Not quite. ${specific}` : 'Not quite.'
  return specific ?? null
}

export function SessionScreen({
  session,
  request,
  startedAt,
  drill,
  onComplete,
  onAbandon,
}: {
  session: CreateSessionResponse
  request: CreateSessionRequest
  startedAt: number
  drill: boolean
  onComplete: (review: SessionReview) => void
  onAbandon: () => void
}) {
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<ReviewedAnswer[]>([])
  const [pending, setPending] = useState<PendingSubmission | null>(null)
  const [showFix, setShowFix] = useState(false)
  const [ending, setEnding] = useState(false)
  const [line, setLine] = useState<number | null>(null)
  const [wrap, setWrap] = useCodeWrap()
  const narrow = useMediaQuery('(max-width: 1023px)')
  const shownAt = useRef(startedAt)
  const optionsRef = useRef<HTMLDivElement>(null)
  const question = session.questions[index]
  const kind: QuestionKind = question ? questionKind(question) : 'mcq'

  const answer = question ? (answers.find((item) => item.questionId === question.id) ?? null) : null
  const locked = pending !== null || answer !== null
  const fix: QuestionFix | null = answer?.feedback.fix ?? null
  const questionId = question?.id
  const revealedKey = answer ? answer.questionId : pending?.error ? `err:${questionId ?? ''}` : null
  const [sheetQuestion, setSheetQuestion] = useState(questionId)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [openedFor, setOpenedFor] = useState<string | null>(null)
  if (questionId !== sheetQuestion) {
    setSheetQuestion(questionId)
    setSheetOpen(false)
    setOpenedFor(null)
  } else if (narrow && revealedKey && openedFor !== revealedKey) {
    setOpenedFor(revealedKey)
    setSheetOpen(true)
  }

  const submit = useCallback(
    async (selection: { optionIndex?: number; line?: number }, timeSpentMs: number) => {
      if (!question || answer || (pending && pending.error === null)) return
      setPending({
        optionIndex: selection.optionIndex ?? null,
        line: selection.line ?? null,
        timeSpentMs,
        error: null,
      })
      try {
        const feedback = await api.submitAnswer(session.sessionId, {
          questionId: question.id,
          timeSpentMs,
          ...(selection.line !== undefined
            ? { selectedLine: selection.line }
            : { selectedOptionIndex: selection.optionIndex ?? 0 }),
        })
        setAnswers((current) => [
          ...current,
          {
            questionId: question.id,
            selectedOptionIndex: selection.optionIndex ?? null,
            selectedLine: selection.line ?? null,
            timeSpentMs,
            feedback,
          },
        ])
        setPending(null)
      } catch (error) {
        setPending({
          optionIndex: selection.optionIndex ?? null,
          line: selection.line ?? null,
          timeSpentMs,
          error: formatApiError(error),
        })
      }
    },
    [answer, pending, question, session.sessionId],
  )

  const choose = useCallback(
    (optionIndex: number) => {
      if (!question || locked || questionKind(question) === 'tap-line') return
      const elapsed = Math.max(0, Math.min(Date.now() - shownAt.current, 30 * 60 * 1000))
      void submit({ optionIndex }, elapsed)
    },
    [locked, question, submit],
  )

  const submitLine = useCallback(() => {
    if (!question || locked || line === null) return
    const elapsed = Math.max(0, Math.min(Date.now() - shownAt.current, 30 * 60 * 1000))
    void submit({ line }, elapsed)
  }, [line, locked, question, submit])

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
        drill,
      })
    },
    [answers, drill, onComplete, question, request, session, startedAt],
  )

  const advance = useCallback(() => {
    if (!answer) return
    setShowFix(false)
    setEnding(false)
    setLine(null)
    if (index + 1 >= session.questions.length) finish(false)
    else {
      shownAt.current = Date.now()
      setIndex((current) => current + 1)
    }
  }, [answer, finish, index, session.questions.length])

  const shortcuts = useRef({
    choose,
    advance,
    hasAnswer: answer !== null,
    kind: 'mcq' as QuestionKind,
  })

  useEffect(() => {
    shortcuts.current = { choose, advance, hasAnswer: answer !== null, kind }
  }, [advance, answer, choose, kind])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target
      if (target instanceof HTMLElement && target.closest('input, textarea, select')) return
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (event.key === 'Escape') {
        if (!narrow || !sheetOpen) return
        event.preventDefault()
        setSheetOpen(false)
        return
      }
      if (event.key >= '1' && event.key <= '4') {
        if (shortcuts.current.kind === 'tap-line') return
        event.preventDefault()
        shortcuts.current.choose(Number(event.key) - 1)
      } else if (event.key === 'Enter' && shortcuts.current.hasAnswer) {
        if (target instanceof HTMLElement && target.closest('button, a')) return
        event.preventDefault()
        shortcuts.current.advance()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [narrow, sheetOpen])

  useEffect(() => {
    if (!answer || narrow) return
    optionsRef.current?.scrollIntoView({
      block: 'nearest',
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    })
  }, [answer, narrow])

  useEffect(() => {
    if (narrow) return
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }, [index, narrow])

  if (!question) return null

  const hotLines = showFix ? [] : (answer?.feedback.highlightLines ?? [])
  const progress = ((index + 1) / session.questions.length) * 100
  const last = index + 1 === session.questions.length
  const progressLabel = drill
    ? `Today's Drill · ${index + 1} of ${session.questions.length}`
    : `Question ${index + 1} of ${session.questions.length}`
  const wrongLine =
    answer && !answer.feedback.isCorrect && answer.selectedLine !== null ? answer.selectedLine : null

  function endSession() {
    if (answers.length === 0) onAbandon()
    else finish(true)
  }

  const prompt = (
    <>
      <p className="font-mono text-xs text-faint">Question {index + 1}</p>
      <h1 className="prompt-text font-serif text-[1.65rem] leading-snug font-medium tracking-tight text-balance text-ink sm:text-[1.7rem]">
        <RichText text={question.prompt} />
      </h1>
    </>
  )

  return (
    <div className="runner" data-sheet={narrow ? (sheetOpen ? 'expanded' : 'collapsed') : undefined}>
      <header className="sticky top-0 z-30 border-b border-line bg-canvas">
        <div className="mx-auto flex h-14 w-full max-w-[1180px] items-center gap-3 px-4 sm:px-6">
          <Brand />
          <p className="min-w-0 flex-1 truncate text-center text-sm text-muted">{progressLabel}</p>
          <button type="button" className="btn btn-quiet shrink-0" onClick={() => setEnding(true)}>
            End
          </button>
        </div>
        {ending ? (
          <div className="border-t border-line">
            <div className="mx-auto flex w-full max-w-[1180px] flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 text-sm text-muted sm:px-6">
              <p>End now? Unanswered questions won't count.</p>
              <button type="button" className="btn btn-quiet" onClick={() => setEnding(false)}>
                Keep going
              </button>
              <button type="button" className="btn btn-secondary !px-3 !py-1.5" onClick={endSession}>
                End session
              </button>
            </div>
          </div>
        ) : null}
        <div
          className="progress-track"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={session.questions.length}
          aria-valuenow={index + 1}
          aria-label={progressLabel}
        >
          <div className="progress-fill" style={{ width: `${progress}%` }} />
        </div>
      </header>

      <div
        key={question.id}
        className="runner-stage stage-enter mx-auto grid w-full max-w-[1180px] lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)]"
      >
        <section
          className="runner-code flex min-w-0 flex-col gap-3.5 border-line px-4 py-5 sm:px-6 lg:sticky lg:top-14 lg:max-h-[calc(100dvh-3.5rem)] lg:overflow-auto lg:border-r lg:px-8 lg:py-7"
          inert={narrow && sheetOpen ? true : undefined}
        >
          <div className="flex flex-wrap items-center gap-3">
            <p className="font-mono text-xs text-faint">
              {LANGUAGE_LABEL[question.language]}
              <span aria-hidden="true"> · </span>
              {CATEGORY_SHORT[question.category]}
            </p>
            {fix ? (
              <div className="ml-auto inline-flex rounded-[9px] border border-line bg-fill p-0.5" role="group" aria-label="Code view">
                <button
                  type="button"
                  aria-pressed={!showFix}
                  onClick={() => setShowFix(false)}
                  className={`rounded-md px-3 py-1 text-xs font-semibold ${!showFix ? 'bg-surface text-ink shadow-[0_0_0_1px_var(--color-line-strong)]' : 'text-muted'}`}
                >
                  Original
                </button>
                <button
                  type="button"
                  aria-pressed={showFix}
                  onClick={() => setShowFix(true)}
                  className={`rounded-md px-3 py-1 text-xs font-semibold ${showFix ? 'bg-surface text-ink shadow-[0_0_0_1px_var(--color-line-strong)]' : 'text-muted'}`}
                >
                  Show fix
                </button>
              </div>
            ) : null}
          </div>
          {narrow ? prompt : null}
          {question.kind === 'tap-line' && !showFix ? (
            <TapLines
              code={question.code}
              language={question.language}
              wrap={wrap}
              onWrapChange={setWrap}
              selected={answer?.selectedLine ?? line}
              onSelect={setLine}
              disabled={locked}
              correctLines={answer?.feedback.correctLines ?? []}
              wrongLine={wrongLine}
            />
          ) : question.kind === 'review-diff' ? (
            <DiffCard
              code={question.code}
              language={question.language}
              header={question.diffHeader}
              lines={question.diffLines}
              wrap={wrap}
              onWrapChange={setWrap}
              highlightLines={hotLines}
            />
          ) : (
            <CodeBlock
              code={question.code}
              language={question.language}
              highlightLines={hotLines}
              fix={showFix ? fix : null}
              wrap={wrap}
              onWrapChange={setWrap}
            />
          )}
          <p className="hidden text-xs text-faint lg:block">Code stays pinned while you answer.</p>
        </section>

        {narrow ? (
          <button
            type="button"
            className={sheetOpen ? 'sheet-scrim is-open' : 'sheet-scrim'}
            aria-label="Hide answers"
            aria-hidden={sheetOpen ? undefined : true}
            tabIndex={sheetOpen ? 0 : -1}
            inert={sheetOpen ? undefined : true}
            onClick={() => setSheetOpen(false)}
          />
        ) : null}

        {narrow ? (
          <div className={sheetOpen ? 'sheet-dock is-covered' : 'sheet-dock'} inert={sheetOpen ? true : undefined} aria-hidden={sheetOpen ? true : undefined}>
            <SheetHandle open={sheetOpen} onToggle={setSheetOpen} label="Show answers" />
            <CollapsedAnswers
              kind={kind}
              answer={answer}
              line={line}
              locked={locked}
              last={last}
              onExpand={() => setSheetOpen(true)}
              onSubmitLine={submitLine}
              onClear={() => setLine(null)}
              onAdvance={advance}
            />
          </div>
        ) : null}

        <section
          ref={optionsRef}
          className={
            narrow
              ? `sheet-drawer flex flex-col gap-4 px-4${sheetOpen ? ' is-open' : ''}`
              : 'runner-sheet flex flex-col gap-4 px-4 py-5 sm:px-6 lg:min-h-[calc(100dvh-3.5rem)] lg:px-8 lg:py-7'
          }
          aria-label={narrow ? 'Answers' : undefined}
          aria-hidden={narrow && !sheetOpen ? true : undefined}
          inert={narrow && !sheetOpen ? true : undefined}
        >
          {narrow ? (
            <div className="sheet-head">
              <SheetHandle open={sheetOpen} onToggle={setSheetOpen} label="Hide answers" />
              <button type="button" className="sheet-hide" aria-label="Hide answers" onClick={() => setSheetOpen(false)}>
                Hide
                <ChevronDown />
              </button>
            </div>
          ) : (
            <span className="sheet-grab" aria-hidden="true" />
          )}
          {narrow ? null : prompt}

          {question.kind === 'tap-line' ? (
            <div className="flex flex-col gap-3">
              {answer ? (
                <div role="status" data-result={answer.feedback.isCorrect ? 'correct' : 'wrong'} className="feedback">
                  <p className={`font-semibold ${answer.feedback.isCorrect ? 'text-ok' : 'text-bad'}`}>
                    {answer.feedback.isCorrect ? 'Correct' : 'Not quite'}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-ink">
                    <RichText text={answer.feedback.explanation} />
                  </p>
                  {answer.feedback.correctLines ? (
                    <p className="mt-3 text-sm text-muted">
                      Line {answer.feedback.correctLines.join(', ')}
                      {answer.selectedLine !== null ? `. You tapped line ${answer.selectedLine}.` : '.'}
                    </p>
                  ) : null}
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn btn-primary" disabled={line === null || locked} onClick={submitLine}>
                    {line === null ? 'Submit line' : `Submit line ${line}`}
                  </button>
                  <button
                    type="button"
                    className="btn btn-quiet"
                    disabled={line === null || locked}
                    onClick={() => setLine(null)}
                  >
                    Clear
                  </button>
                </div>
              )}
            </div>
          ) : question.kind === 'review-diff' ? (
            <ReviewChoices
              options={question.options}
              answer={answer}
              pendingIndex={pending?.optionIndex ?? null}
              locked={locked}
              onChoose={choose}
            />
          ) : (
            <div className="grid gap-2.5" role="group" aria-label="Answer choices">
              {question.options.map((option, optionIndex) => {
                const selectedIndex = answer?.selectedOptionIndex ?? pending?.optionIndex
                const revealed = answer !== null
                const isSelected = selectedIndex === optionIndex
                const isCorrect = revealed && optionIndex === answer.feedback.correctOptionIndex
                const isWrongPick = revealed && isSelected && !answer.feedback.isCorrect
                const state = isCorrect ? 'correct' : isWrongPick ? 'wrong' : revealed ? 'dim' : isSelected ? 'pending' : 'idle'
                const note = optionNote(
                  optionIndex,
                  answer,
                  answer?.feedback.optionExplanations,
                  answer?.feedback.explanation ?? '',
                )
                return (
                  <button
                    key={option}
                    type="button"
                    disabled={locked}
                    aria-keyshortcuts={String(optionIndex + 1)}
                    aria-label={`${LETTERS[optionIndex]}. ${plainText(option)}`}
                    onClick={() => choose(optionIndex)}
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
                    {revealed ? (
                      <span className="choice-result" aria-hidden="true">
                        {isCorrect ? '✓' : isWrongPick ? '✕' : ''}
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
          )}

          {pending?.error ? (
            <div className="flex flex-col gap-3">
              <Banner message={pending.error} />
              <button
                type="button"
                onClick={() =>
                  void submit(
                    pending.line !== null ? { line: pending.line } : { optionIndex: pending.optionIndex ?? 0 },
                    pending.timeSpentMs,
                  )
                }
                className="btn btn-secondary"
              >
                Retry this answer
              </button>
            </div>
          ) : null}

          <div className="mt-auto flex flex-wrap items-end justify-end gap-4 pt-2">
            {answer ? (
              <button type="button" onClick={advance} aria-keyshortcuts="Enter" className="btn btn-primary">
                {last ? 'See the recap' : 'Next question'}
                <span className="kbd" aria-hidden="true">
                  Enter
                </span>
              </button>
            ) : (
              <p className="key-hint flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-faint">
                <span>{kind === 'tap-line' ? 'Tap a line, then submit' : 'Press 1–4 to answer'}</span>
                <span aria-hidden="true">·</span>
                <span>Enter to continue</span>
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}

function SheetHandle({
  open,
  onToggle,
  label,
}: {
  open: boolean
  onToggle: (next: boolean) => void
  label: string
}) {
  const origin = useRef<number | null>(null)
  const dragged = useRef(false)
  const fromPointer = useRef(false)

  return (
    <button
      type="button"
      className="sheet-handle"
      aria-label={label}
      aria-expanded={open}
      onPointerDown={(event) => {
        if (event.button !== 0) return
        // Cancel the compatibility click so a swipe does not also toggle.
        event.preventDefault()
        origin.current = event.clientY
        dragged.current = false
        try {
          event.currentTarget.setPointerCapture(event.pointerId)
        } catch {
          // Pointer capture is unavailable for this event.
        }
      }}
      onPointerMove={(event) => {
        if (origin.current === null) return
        if (Math.abs(event.clientY - origin.current) > 6) dragged.current = true
      }}
      onPointerUp={(event) => {
        if (origin.current === null) return
        const dy = event.clientY - origin.current
        origin.current = null
        fromPointer.current = true
        if (dy > 48) onToggle(false)
        else if (dy < -48) onToggle(true)
        else if (!dragged.current) onToggle(!open)
      }}
      onPointerCancel={() => {
        origin.current = null
      }}
      onClick={() => {
        if (fromPointer.current) {
          fromPointer.current = false
          return
        }
        onToggle(!open)
      }}
    >
      <span className="sheet-grab" />
    </button>
  )
}

function CollapsedAnswers({
  kind,
  answer,
  line,
  locked,
  last,
  onExpand,
  onSubmitLine,
  onClear,
  onAdvance,
}: {
  kind: QuestionKind
  answer: ReviewedAnswer | null
  line: number | null
  locked: boolean
  last: boolean
  onExpand: () => void
  onSubmitLine: () => void
  onClear: () => void
  onAdvance: () => void
}) {
  if (answer) {
    const correct = answer.feedback.isCorrect
    return (
      <div className="sheet-bar">
        <span className="result-pill" data-result={correct ? 'correct' : 'wrong'}>
          {correct ? 'Correct' : 'Not quite'}
        </span>
        <button type="button" className="btn btn-secondary sheet-pill" onClick={onExpand}>
          Details
        </button>
        <button type="button" className="btn btn-primary sheet-pill" onClick={onAdvance}>
          {last ? 'See the recap' : 'Next question'}
        </button>
      </div>
    )
  }

  if (kind === 'tap-line') {
    if (line === null) {
      return (
        <div className="sheet-bar">
          <p className="sheet-hint">Tap a line in the code</p>
        </div>
      )
    }
    return (
      <div className="sheet-bar">
        <button type="button" className="btn btn-primary sheet-pill" disabled={locked} onClick={onSubmitLine}>
          Submit line {line}
        </button>
        <button type="button" className="btn btn-secondary sheet-pill" disabled={locked} onClick={onClear}>
          Clear
        </button>
      </div>
    )
  }

  return (
    <div className="sheet-bar sheet-bar-center">
      <button type="button" className="btn btn-primary sheet-pill" onClick={onExpand}>
        {kind === 'review-diff' ? 'Review PR' : 'Choose answer'}
      </button>
    </div>
  )
}

function ChevronDown() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3.5 6.25 8 10.75l4.5-4.5" />
    </svg>
  )
}

function ReviewChoices({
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
  const revealed = answer !== null
  const selectedIndex = answer?.selectedOptionIndex ?? pendingIndex

  function stateFor(optionIndex: number): string {
    if (!revealed || !answer) return selectedIndex === optionIndex ? 'pending' : 'idle'
    if (optionIndex === answer.feedback.correctOptionIndex) return 'correct'
    if (optionIndex === answer.selectedOptionIndex && !answer.feedback.isCorrect) return 'wrong'
    return 'dim'
  }

  function noteFor(optionIndex: number): string | null {
    if (!answer) return null
    const letter = LETTERS[optionIndex] ?? 'A'
    return answer.feedback.optionExplanations?.[letter] ?? null
  }

  return (
    <div className="flex flex-col gap-3">
      <DecisionButton
        tone="approve"
        label={options[0]}
        state={stateFor(0)}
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
            label={label}
            state={stateFor(offset + 1)}
            note={noteFor(offset + 1)}
            disabled={locked}
            onClick={() => onChoose(offset + 1)}
          />
        ))}
      </div>
      {answer ? (
        <div role="status" data-result={answer.feedback.isCorrect ? 'correct' : 'wrong'} className="feedback">
          <p className={`font-semibold ${answer.feedback.isCorrect ? 'text-ok' : 'text-bad'}`}>
            {answer.feedback.isCorrect ? 'Correct' : 'Not quite'}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-ink">
            <RichText text={answer.feedback.explanation} />
          </p>
        </div>
      ) : null}
    </div>
  )
}

function DecisionButton({
  tone,
  label,
  state,
  note,
  disabled,
  onClick,
}: {
  tone: 'approve' | 'flag'
  label: string
  state: string
  note: string | null
  disabled: boolean
  onClick: () => void
}) {
  return (
    <button type="button" className={tone === 'approve' ? 'approve-card' : 'flag-card'} data-state={state} disabled={disabled} onClick={onClick}>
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
