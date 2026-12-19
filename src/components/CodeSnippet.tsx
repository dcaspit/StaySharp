import { useEffect, useState } from 'react'
import { getHighlighter, RPG_CODE_THEME } from '../engine/highlighter.ts'

export function CodeSnippet({
  code,
  filename,
  highlightLines = [],
}: {
  code: string
  filename: string
  highlightLines?: number[]
}) {
  const [highlightedHtml, setHighlightedHtml] = useState<string | null>(null)
  const highlightKey = highlightLines.join(',')

  useEffect(() => {
    let cancelled = false
    const lineSet = new Set(
      highlightKey
        ? highlightKey
            .split(',')
            .map(Number)
            .filter((n) => !Number.isNaN(n))
        : [],
    )

    getHighlighter()
      .then((highlighter) => {
        if (cancelled) return
        const html = highlighter.codeToHtml(code, {
          lang: filename.endsWith('.tsx') ? 'tsx' : 'typescript',
          theme: RPG_CODE_THEME,
          transformers: [
            {
              line(node, line) {
                if (lineSet.has(line)) {
                  this.addClassToHast(node, 'highlighted-line')
                }
              },
            },
          ],
        })
        setHighlightedHtml(html)
      })
      .catch(() => {
        // Fallback plain rendering handles highlighter failures gracefully
      })

    return () => {
      cancelled = true
    }
  }, [code, filename, highlightKey])

  const lines = code.split('\n')

  return (
    <div className="rounded-xl overflow-hidden border-[2.5px] border-[#0e1625] bg-[#161926] shadow-lg">
      {/* File Tab Bar */}
      <div className="flex items-center justify-between px-3.5 py-2 bg-[#0f1320] border-b border-slate-700/70">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
          <span className="w-2.5 h-2.5 rounded-full bg-amber-300" />
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
          <span className="font-code text-xs text-sky-200 ml-1.5">{filename}</span>
        </div>
        <span className="font-pixel text-[9px] text-amber-300/90 uppercase">
          React Native · TSX
        </span>
      </div>

      {/* Code Area */}
      <div className="overflow-x-auto py-3">
        <div className="flex min-w-full">
          {/* Line Numbers */}
          <div
            aria-hidden="true"
            className="select-none text-right pr-3 pl-3 font-code text-[0.8rem] leading-[1.65] text-slate-500 border-r border-slate-700/50 shrink-0"
          >
            {lines.map((_, idx) => {
              const lineNum = idx + 1
              const isHighlighted = highlightLines.includes(lineNum)
              return (
                <div
                  key={lineNum}
                  className={isHighlighted ? 'text-amber-300 font-bold' : undefined}
                >
                  {lineNum}
                </div>
              )
            })}
          </div>

          {/* Code Body */}
          <div className="rpg-code flex-1 min-w-0">
            {highlightedHtml ? (
              <div dangerouslySetInnerHTML={{ __html: highlightedHtml }} />
            ) : (
              <pre className="m-0 py-0 px-3 font-code text-[0.84rem] leading-[1.65] text-slate-100">
                <code>{code}</code>
              </pre>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
