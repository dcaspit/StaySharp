import { useCallback, useEffect, useRef, useState } from 'react'
import type { QuestionFix, RecordedAnswer, SessionStateResponse } from '../../api/types.ts'
import { questionKind } from '../../api/types.ts'
import { Banner } from '../../components/Banner.tsx'
import { Brand } from '../../components/Brand.tsx'
import { CodeView } from '../../components/CodeView.tsx'
import { RichText } from '../../components/RichText.tsx'
import { CATEGORY_LABEL, LANGUAGE_LABEL } from '../../lib/labels.ts'
import { prefersReducedMotion, useCodeWrap, useMediaQuery } from '../../lib/viewport.ts'
import { McqChoices, ReviewChoices } from './Choices.tsx'
import { Feedback } from './Feedback.tsx'
import { useSessionRunner } from './useSessionRunner.ts'

export function SessionScreen({
  session,
  onAnswer,
  onFinish,
  onLeave,
}: {
  session: SessionStateResponse
  onAnswer: (answer: RecordedAnswer) => void
  /** Every question answered, or a practice session ended early with at least one answer. */
  onFinish: () => void
  /** Leave without a recap. A daily set stays resumable from Today. */
  onLeave: () => void
}) {
  const runner = useSessionRunner(session, onAnswer)
  const { index, question, answer, answers, pending, locked } = runner
  const [line, setLine] = useState<number | null>(null)
  const [showFix, setShowFix] = useState(false)
  const [ending, setEnding] = useState(false)
  const [wrap, setWrap] = useCodeWrap()
  const narrow = useMediaQuery('(max-width: 1023px)')
  const promptRef = useRef<HTMLHeadingElement>(null)
  const codeRef = useRef<HTMLElement>(null)
  const answerRef = useRef<HTMLElement>(null)
  const nextRef = useRef<HTMLButtonElement>(null)
  const barNextRef = useRef<HTMLButtonElement>(null)
  const daily = session.daily ?? null
  const total = session.questions.length
  const last = index + 1 >= total
  const kind = question ? questionKind(question) : 'mcq'
  const fix: QuestionFix | null = answer?.feedback.fix ?? null

  const choose = useCallback(
    (optionIndex: number) => {
      if (!question || question.kind === 'tap-line') return
      runner.submit({ optionIndex })
    },
    [question, runner],
  )

  const submitLine = useCallback(() => {
    if (line === null) return
    runner.submit({ line })
  }, [line, runner])

  const advance = useCallback(() => {
    if (!answer) return
    setShowFix(false)
    setEnding(false)
    setLine(null)
    if (!runner.next()) onFinish()
  }, [answer, onFinish, runner])

  function end() {
    if (daily || answers.length === 0) onLeave()
    else onFinish()
  }

  // Keyboard: 1–4 answer, Enter moves on. Read through a ref so the listener is bound once.
  const keys = useRef({ choose, advance, answered: false, tap: false })
  useEffect(() => {
    keys.current = { choose, advance, answered: answer !== null, tap: kind === 'tap-line' }
  }, [advance, answer, choose, kind])
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target
      if (target instanceof HTMLElement && target.closest('input, textarea, select')) return
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && keys.current.tap && !keys.current.answered) {
        // Arrow keys from anywhere step into the lines; inside the list they move between them.
        if (target instanceof HTMLElement && target.closest('.tap-line')) return
        const line = codeRef.current?.querySelector<HTMLButtonElement>('.tap-line[tabindex="0"]')
        if (line) {
          event.preventDefault()
          line.focus()
        }
        return
      }
      if (event.key >= '1' && event.key <= '4' && !keys.current.tap) {
        event.preventDefault()
        keys.current.choose(Number(event.key) - 1)
      } else if (event.key === 'Enter' && keys.current.answered) {
        if (target instanceof HTMLElement && target.closest('button, a')) return
        event.preventDefault()
        keys.current.advance()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Each new question starts at the top with focus on its prompt, not on <body>.
  useEffect(() => {
    window.scrollTo({ top: 0 })
    codeRef.current?.scrollTo({ top: 0 })
    promptRef.current?.focus({ preventScroll: true })
  }, [index])

  // After an answer: bring the lines that explain it into view, then focus Next.
  const answeredId = answer?.questionId ?? null
  useEffect(() => {
    if (!answeredId) return
    const behavior = prefersReducedMotion() ? 'auto' : 'smooth'
    const hotRow = codeRef.current?.querySelector<HTMLElement>(
      '.code-row.is-hot, .tap-line[data-state="correct"]',
    )
    if (narrow) {
      hotRow?.scrollIntoView({ block: 'nearest', behavior })
      barNextRef.current?.focus({ preventScroll: true })
    } else {
      hotRow?.scrollIntoView({ block: 'nearest', behavior })
      answerRef.current?.querySelector('.feedback, .choice[data-state="correct"]')?.scrollIntoView({
        block: 'nearest',
        behavior,
      })
      nextRef.current?.focus({ preventScroll: true })
    }
  }, [answeredId, narrow])

  if (!question) return null

  const hotLines = showFix ? [] : (answer?.feedback.highlightLines ?? [])
  const progressLabel = daily
    ? `MorningDiff #${daily.number} · ${index + 1} of ${total}`
    : `Question ${index + 1} of ${total}`
  const wrongLine = answer && !answer.feedback.isCorrect ? answer.selectedLine : null
  const nextLabel = last ? 'See the recap' : 'Next question'
  const showBar = narrow && (answer !== null || (kind === 'tap-line' && !pending?.error))

  const prompt = (
    <div className="flex flex-col gap-1.5">
      <p className="font-mono text-xs text-faint">
        {LANGUAGE_LABEL[question.language]}
        <span aria-hidden="true"> · </span>
        {CATEGORY_LABEL[question.category]}
      </p>
      <h1
        ref={promptRef}
        tabIndex={-1}
        className="prompt-text font-serif text-[1.5rem] leading-snug font-medium tracking-tight text-balance text-ink outline-none sm:text-[1.7rem]"
      >
        <RichText text={question.prompt} />
      </h1>
    </div>
  )

  return (
    <div className="runner" data-bar={showBar ? 'on' : 'off'}>
      <header className="sticky top-0 z-30 border-b border-line bg-canvas">
        <div className="mx-auto flex h-14 w-full max-w-[1180px] items-center gap-3 px-4 sm:px-6">
          <Brand />
          <p className="min-w-0 flex-1 truncate text-center text-sm text-muted" aria-live="polite">
            {progressLabel}
          </p>
          <button type="button" className="btn btn-quiet shrink-0" onClick={() => setEnding(true)}>
            {daily ? 'Leave' : 'End'}
          </button>
        </div>
        {ending ? (
          <div className="border-t border-line">
            <div className="mx-auto flex w-full max-w-[1180px] flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 text-sm text-muted sm:px-6">
              <p>
                {daily
                  ? 'Leave for now? Your answers are saved. Pick up from Today.'
                  : "End now? Unanswered questions won't count toward your streak."}
              </p>
              <button type="button" className="btn btn-quiet" onClick={() => setEnding(false)}>
                Keep going
              </button>
              <button type="button" className="btn btn-secondary !px-3 !py-1.5" onClick={end}>
                {daily ? 'Leave' : 'End session'}
              </button>
            </div>
          </div>
        ) : null}
        <div
          className="progress-track"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={answers.length}
          aria-label={`${answers.length} of ${total} answered`}
        >
          <div className="progress-fill" style={{ width: `${(answers.length / total) * 100}%` }} />
        </div>
      </header>

      <main
        id="main"
        key={question.id}
        className="runner-stage stage-enter mx-auto grid w-full max-w-[1180px] lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)]"
      >
        <section
          ref={codeRef}
          className="runner-code flex min-w-0 flex-col gap-4 border-line px-4 pt-5 sm:px-6 lg:sticky lg:top-14 lg:max-h-[calc(100dvh-3.5rem)] lg:overflow-auto lg:border-r lg:px-8 lg:py-7"
        >
          {narrow ? prompt : null}
          {fix ? (
            <div className="inline-flex self-start rounded-[9px] border border-line bg-fill p-0.5 lg:self-end" role="group" aria-label="Code view">
              <button
                type="button"
                aria-pressed={!showFix}
                onClick={() => setShowFix(false)}
                className={`seg ${!showFix ? 'is-on' : ''}`}
              >
                Original
              </button>
              <button
                type="button"
                aria-pressed={showFix}
                onClick={() => setShowFix(true)}
                className={`seg ${showFix ? 'is-on' : ''}`}
              >
                Show fix
              </button>
            </div>
          ) : null}
          <CodeView
            code={question.code}
            language={question.language}
            header={question.kind === 'review-diff' ? question.diffHeader : undefined}
            diff={question.kind === 'review-diff' ? question.diffLines : undefined}
            highlightLines={hotLines}
            fix={showFix ? fix : null}
            wrap={wrap}
            onWrapChange={setWrap}
            tap={
              question.kind === 'tap-line' && !showFix
                ? {
                    selected: answer?.selectedLine ?? line,
                    onSelect: setLine,
                    onSubmit: submitLine,
                    disabled: locked,
                    correctLines: answer?.feedback.correctLines ?? [],
                    wrongLine,
                  }
                : undefined
            }
          />
          {question.kind === 'tap-line' && !answer ? (
            <p className="text-sm text-faint">
              Tap the line, then submit.
              <span className="key-copy"> Arrow keys move, Enter picks, Enter again submits.</span>
            </p>
          ) : null}
        </section>

        <section
          ref={answerRef}
          className="runner-answer flex flex-col gap-4 px-4 pt-4 pb-6 sm:px-6 lg:min-h-[calc(100dvh-3.5rem)] lg:px-8 lg:py-7"
          aria-label="Answer"
        >
          {narrow ? null : prompt}

          {question.kind === 'tap-line' ? (
            answer ? (
              <Feedback
                answer={answer}
                detail={
                  answer.feedback.correctLines
                    ? `Line ${answer.feedback.correctLines.join(', ')}${answer.selectedLine !== null ? `. You tapped line ${answer.selectedLine}.` : '.'}`
                    : null
                }
              />
            ) : narrow ? null : (
              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn btn-primary" disabled={line === null || locked} onClick={submitLine}>
                  {line === null ? 'Submit line' : `Submit line ${line}`}
                </button>
                <button type="button" className="btn btn-quiet" disabled={line === null || locked} onClick={() => setLine(null)}>
                  Clear
                </button>
              </div>
            )
          ) : question.kind === 'review-diff' ? (
            <>
              <ReviewChoices
                options={question.options}
                answer={answer}
                pendingIndex={pending?.optionIndex ?? null}
                locked={locked}
                onChoose={choose}
              />
              {answer ? <Feedback answer={answer} /> : null}
            </>
          ) : (
            <McqChoices
              options={question.options}
              answer={answer}
              pendingIndex={pending?.optionIndex ?? null}
              locked={locked}
              onChoose={choose}
            />
          )}

          {pending?.error ? (
            <div className="flex flex-col gap-3">
              <Banner message={pending.error} />
              <button type="button" onClick={runner.retry} className="btn btn-secondary">
                Retry this answer
              </button>
            </div>
          ) : null}

          {narrow ? null : (
            <div className="mt-auto flex flex-wrap items-end justify-end gap-4 pt-2">
              {answer ? (
                <button ref={nextRef} type="button" onClick={advance} aria-keyshortcuts="Enter" className="btn btn-primary">
                  {nextLabel}
                  <span className="kbd" aria-hidden="true">
                    Enter
                  </span>
                </button>
              ) : (
                <p className="key-hint text-sm text-faint">
                  {kind === 'tap-line' ? 'Pick a line, then submit' : 'Press 1–4 to answer'}
                </p>
              )}
            </div>
          )}
        </section>
      </main>

      {showBar ? (
        <div className="runner-bar">
          {answer ? (
            <>
              <span className="result-pill" data-result={answer.feedback.isCorrect ? 'correct' : 'wrong'}>
                {answer.feedback.isCorrect ? 'Correct' : 'Not quite'}
              </span>
              <button ref={barNextRef} type="button" className="btn btn-primary bar-btn" onClick={advance}>
                {nextLabel}
              </button>
            </>
          ) : line === null ? (
            <p className="bar-hint">Tap a line in the code</p>
          ) : (
            <>
              <button type="button" className="btn btn-quiet bar-btn" disabled={locked} onClick={() => setLine(null)}>
                Clear
              </button>
              <button type="button" className="btn btn-primary bar-btn" disabled={locked} onClick={submitLine}>
                Submit line {line}
              </button>
            </>
          )}
        </div>
      ) : null}
    </div>
  )
}
