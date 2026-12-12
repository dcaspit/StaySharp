import type { DiffLine, Language } from '../api/types.ts'
import { CodeText } from './PaintedText.tsx'
import { useLinePaints } from '../lib/linePaints.ts'
import { WrapToggle } from './WrapToggle.tsx'

const MARK: Record<DiffLine['op'], string> = {
  context: '',
  add: '+',
  del: '−',
}

export function DiffCard({
  code,
  language,
  header,
  lines,
  wrap,
  onWrapChange,
  highlightLines,
}: {
  code: string
  language: Language
  header: string
  lines: readonly DiffLine[]
  wrap: boolean
  onWrapChange: (next: boolean) => void
  highlightLines: readonly number[]
}) {
  const paints = useLinePaints(code, language)
  const hot = new Set(highlightLines)

  return (
    <div className={wrap ? 'code-shell is-wrapped' : 'code-shell'} role="region" aria-label={header}>
      <div className="code-card-head">
        <span className="min-w-0 truncate font-mono">{header}</span>
        <WrapToggle on={wrap} onToggle={() => onWrapChange(!wrap)} />
      </div>
      <div className="code-rows">
        {lines.map((line, index) => {
          const lineNo = index + 1
          // The highlight is the point of the reveal, so it wins over add/remove colouring.
          // The +/− mark keeps its colour, so the change is still readable.
          const tone = hot.has(lineNo) ? 'is-hot' : line.op === 'add' ? 'is-add' : line.op === 'del' ? 'is-del' : ''
          return (
            <div key={lineNo} className={`code-row diff-row ${tone}`}>
              <span className={`code-sign diff-mark is-${line.op}`}>{MARK[line.op]}</span>
              <CodeText tokens={paints?.[index]} text={line.text} />
            </div>
          )
        })}
      </div>
    </div>
  )
}
