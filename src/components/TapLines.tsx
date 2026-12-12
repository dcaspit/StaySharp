import { useRef, useState } from 'react'
import type { Language } from '../api/types.ts'
import { LANGUAGE_LABEL } from '../lib/labels.ts'
import { useLinePaints } from '../lib/linePaints.ts'
import { PaintedText } from './PaintedText.tsx'
import { WrapToggle } from './WrapToggle.tsx'

export function TapLines({
  code,
  language,
  wrap,
  onWrapChange,
  selected,
  onSelect,
  disabled,
  correctLines,
  wrongLine,
}: {
  code: string
  language: Language
  wrap: boolean
  onWrapChange: (next: boolean) => void
  selected: number | null
  onSelect: (line: number) => void
  disabled: boolean
  correctLines: readonly number[]
  wrongLine: number | null
}) {
  const paints = useLinePaints(code, language)
  const rows = code.split('\n')
  const buttons = useRef<Array<HTMLButtonElement | null>>([])
  const correct = new Set(correctLines)
  const [cursor, setCursor] = useState(1)

  function move(from: number, key: string) {
    const count = rows.length
    if (key === 'Home') return 1
    if (key === 'End') return count
    if (key === 'ArrowDown') return Math.min(count, from + 1)
    return Math.max(1, from - 1)
  }

  return (
    <div
      className={wrap ? 'code-shell is-wrapped' : 'code-shell'}
      role="group"
      aria-label={`${LANGUAGE_LABEL[language]} lines`}
      onKeyDown={(event) => {
        if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
        event.preventDefault()
        const next = move(cursor, event.key)
        setCursor(next)
        buttons.current[next - 1]?.focus()
      }}
    >
      <div className="code-card-head">
        <span>{LANGUAGE_LABEL[language]}</span>
        <WrapToggle on={wrap} onToggle={() => onWrapChange(!wrap)} />
      </div>
      <div className="code-rows">
        {rows.map((row, index) => {
          const lineNo = index + 1
          const state = disabled
            ? correct.has(lineNo)
              ? 'correct'
              : wrongLine === lineNo
                ? 'wrong'
                : 'idle'
            : selected === lineNo
              ? 'selected'
              : 'idle'
          return (
            <button
              key={lineNo}
              ref={(node) => {
                buttons.current[index] = node
              }}
              type="button"
              className="tap-line"
              data-state={state}
              disabled={disabled}
              tabIndex={lineNo === cursor ? 0 : -1}
              aria-pressed={selected === lineNo}
              aria-label={`Line ${lineNo}`}
              onClick={() => {
                setCursor(lineNo)
                onSelect(lineNo)
              }}
            >
              <span className="code-gutter">{lineNo}</span>
              <span className="code-text">
                <PaintedText tokens={paints?.[index]} text={row} />
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
