import { useRef, useState, type KeyboardEvent } from 'react'
import type { DiffLine, Language, QuestionFix } from '../api/types.ts'
import { LANGUAGE_LABEL } from '../lib/labels.ts'
import { useLinePaints, type Paint } from '../lib/linePaints.ts'
import { useCodeWrap } from '../lib/viewport.ts'
import { CodeText } from './PaintedText.tsx'
import { RichText } from './RichText.tsx'
import { WrapToggle } from './WrapToggle.tsx'

/** Tap-the-line mode: each row is a button. */
export interface TapMode {
  selected: number | null
  onSelect: (line: number) => void
  /** Enter on the line that is already selected submits it. */
  onSubmit?: () => void
  disabled: boolean
  correctLines: readonly number[]
  wrongLine: number | null
}

const MARK: Record<DiffLine['op'], string> = { context: '', add: '+', del: '−' }

/**
 * The one code renderer: plain snippets, review-the-diff hunks, the one-line fix,
 * and tap-the-line. Rows share one grid, one tokeniser, and one wrap behaviour.
 */
export function CodeView({
  code,
  language,
  header,
  diff,
  highlightLines = [],
  fix = null,
  tap,
  wrap,
  onWrapChange,
}: {
  code: string
  language: Language
  /** Card header. Defaults to the language name. A diff passes its `@@ file · symbol`. */
  header?: string
  /** Review-the-diff: one entry per line of `code`, drawn with +/− marks instead of numbers. */
  diff?: readonly DiffLine[]
  /** 1-based lines that explain the answer. The highlight wins over add/remove colouring. */
  highlightLines?: readonly number[]
  /** When set, `removeLine` is drawn as a deletion followed by `replacement` and its note. */
  fix?: QuestionFix | null
  tap?: TapMode
  /** Controlled wrap. Omit both to follow the viewport until toggled. */
  wrap?: boolean
  onWrapChange?: (next: boolean) => void
}) {
  const [localWrap, setLocalWrap] = useCodeWrap()
  const wrapped = onWrapChange ? Boolean(wrap) : localWrap
  const paints = useLinePaints(code, language)
  const replacementPaints = useLinePaints(fix?.replacement ?? '', language)
  const rows = code.split('\n')
  const hot = new Set(highlightLines)
  const layout = diff ? 'diff' : fix ? 'signed' : 'numbered'
  const buttons = useRef<Array<HTMLButtonElement | null>>([])
  const [cursor, setCursor] = useState(1)
  const label = header ?? LANGUAGE_LABEL[language]

  function toggleWrap() {
    const next = !wrapped
    if (onWrapChange) onWrapChange(next)
    else setLocalWrap(next)
  }

  function onKeyDown(event: KeyboardEvent) {
    if (!tap || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const count = rows.length
    const next =
      event.key === 'Home'
        ? 1
        : event.key === 'End'
          ? count
          : event.key === 'ArrowDown'
            ? Math.min(count, cursor + 1)
            : Math.max(1, cursor - 1)
    setCursor(next)
    buttons.current[next - 1]?.focus()
  }

  return (
    <div
      className={wrapped ? 'code-shell is-wrapped' : 'code-shell'}
      data-layout={layout}
      role={tap ? 'group' : 'region'}
      aria-label={tap ? `${LANGUAGE_LABEL[language]} lines. Choose one.` : diff ? label : `${label} code`}
      spellCheck={false}
      onKeyDown={tap ? onKeyDown : undefined}
    >
      <div className="code-card-head">
        <span className={diff ? 'min-w-0 truncate font-mono' : undefined}>{label}</span>
        <WrapToggle on={wrapped} onToggle={toggleWrap} />
      </div>
      {highlightLines.length > 0 ? (
        <p className="sr-only">Lines that explain the answer: {highlightLines.join(', ')}.</p>
      ) : null}
      <div className="code-rows">
        {rows.map((text, index) => {
          const lineNo = index + 1
          const tokens = paints?.[index]
          if (fix && !tap && lineNo === fix.removeLine) {
            return (
              <div key={lineNo}>
                <Row layout={layout} lineNo={lineNo} sign="−" tone="del" text={text} tokens={tokens} />
                <Row layout={layout} sign="+" tone="add" text={fix.replacement} tokens={replacementPaints?.[0]} />
                <div className="line-note">
                  <RichText text={fix.note} />
                </div>
              </div>
            )
          }
          const op = diff?.[index]?.op
          const tone = hot.has(lineNo) ? 'hot' : op === 'add' ? 'add' : op === 'del' ? 'del' : undefined
          if (tap) {
            const state = tap.disabled
              ? tap.correctLines.includes(lineNo)
                ? 'correct'
                : tap.wrongLine === lineNo
                  ? 'wrong'
                  : 'idle'
              : tap.selected === lineNo
                ? 'selected'
                : 'idle'
            return (
              <button
                key={lineNo}
                ref={(node) => {
                  buttons.current[index] = node
                }}
                type="button"
                className="code-row tap-line"
                data-state={state}
                disabled={tap.disabled}
                tabIndex={lineNo === cursor ? 0 : -1}
                aria-pressed={tap.selected === lineNo}
                aria-label={`Line ${lineNo}`}
                onClick={(event) => {
                  setCursor(lineNo)
                  // Keyboard activation reports detail 0. Only the keyboard submits on a second press,
                  // so a double tap on a phone cannot submit by accident.
                  if (event.detail === 0 && tap.selected === lineNo && tap.onSubmit) tap.onSubmit()
                  else tap.onSelect(lineNo)
                }}
              >
                <span className="code-gutter">{lineNo}</span>
                <CodeText tokens={tokens} text={text} />
              </button>
            )
          }
          return (
            <Row
              key={lineNo}
              layout={layout}
              lineNo={diff ? undefined : lineNo}
              sign={op ? MARK[op] : undefined}
              signTone={op}
              tone={tone}
              text={text}
              tokens={tokens}
            />
          )
        })}
      </div>
    </div>
  )
}

function Row({
  layout,
  lineNo,
  sign,
  signTone,
  tone,
  text,
  tokens,
}: {
  layout: 'diff' | 'signed' | 'numbered'
  lineNo?: number
  sign?: string
  signTone?: DiffLine['op']
  tone?: 'hot' | 'add' | 'del'
  text: string
  tokens?: Paint[]
}) {
  return (
    <div className={tone ? `code-row is-${tone}` : 'code-row'}>
      {layout === 'diff' ? null : <span className="code-gutter">{lineNo ?? ''}</span>}
      {layout === 'numbered' ? null : (
        <span className={`code-sign${signTone ? ` is-${signTone}` : ''}`}>{sign ?? ''}</span>
      )}
      <CodeText tokens={tokens} text={text} />
    </div>
  )
}
