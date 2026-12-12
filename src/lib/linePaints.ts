import { useEffect, useState } from 'react'
import type { Language } from '../api/types.ts'
import { getHighlighter, SHIKI_THEME } from './highlighter.ts'

export interface Paint {
  content: string
  color?: string
}

export function useLinePaints(code: string, language: Language): Paint[][] | null {
  const [lines, setLines] = useState<Paint[][] | null>(null)

  useEffect(() => {
    let cancelled = false
    void getHighlighter()
      .then((highlighter) => {
        const source = highlighter.codeToTokens(code, { lang: language, theme: SHIKI_THEME })
        const next = source.tokens.map((line) =>
          line
            .filter((token) => token.content !== '\n')
            .map((token) => ({ content: token.content, color: token.color })),
        )
        if (!cancelled) setLines(next)
      })
      .catch(() => {
        if (!cancelled) setLines(null)
      })
    return () => {
      cancelled = true
    }
  }, [code, language])

  return lines
}
