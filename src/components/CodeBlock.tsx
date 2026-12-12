import { useEffect, useState } from 'react'
import type { Language } from '../api/types.ts'
import { LANGUAGE_LABEL } from '../lib/labels.ts'
import { getHighlighter, SHIKI_THEME } from '../lib/highlighter.ts'

export function CodeBlock({
  code,
  language,
  highlightLines,
}: {
  code: string
  language: Language
  highlightLines: readonly number[]
}) {
  const [html, setHtml] = useState<string | null>(null)
  const hotKey = highlightLines.join(',')

  useEffect(() => {
    let cancelled = false
    const hot = new Set(
      hotKey
        .split(',')
        .filter((line) => line !== '')
        .map((line) => Number(line)),
    )
    void getHighlighter()
      .then((highlighter) => {
        const next = highlighter.codeToHtml(code, {
          lang: language,
          theme: SHIKI_THEME,
          tabindex: false,
          transformers: [
            {
              name: 'morningdiff-line-marks',
              line(node, line) {
                if (hot.has(line)) this.addClassToHast(node, 'is-hot')
              },
            },
          ],
        })
        if (!cancelled) setHtml(next)
      })
      .catch(() => {
        if (!cancelled) setHtml(null)
      })
    return () => {
      cancelled = true
    }
  }, [code, language, hotKey])

  const rows = code.split('\n')

  return (
    <div className="code-shell" role="region" aria-label={`${LANGUAGE_LABEL[language]} code`} spellCheck={false}>
      {highlightLines.length > 0 ? (
        <p className="sr-only">Lines that explain the answer: {highlightLines.join(', ')}.</p>
      ) : null}
      {html ? (
        <div dangerouslySetInnerHTML={{ __html: html }} />
      ) : (
        <pre className="plain-code">
          {rows.map((row, index) => (
            <span
              key={index}
              className={highlightLines.includes(index + 1) ? 'code-line is-hot' : 'code-line'}
            >
              {row.length === 0 ? ' ' : row}
            </span>
          ))}
        </pre>
      )}
    </div>
  )
}
