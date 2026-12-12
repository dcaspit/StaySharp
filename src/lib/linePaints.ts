import { useEffect, useState } from 'react'
import type { Language } from '../api/types.ts'
import { getHighlighter, SHIKI_THEMES } from './highlighter.ts'

export interface Paint {
  content: string
  light?: string
  dark?: string
}

export function useLinePaints(code: string, language: Language): Paint[][] | null {
  const [lines, setLines] = useState<Paint[][] | null>(null)

  useEffect(() => {
    let cancelled = false
    if (code === '') return
    void getHighlighter()
      .then((highlighter) => {
        const source = highlighter.codeToTokens(code, { lang: language, themes: SHIKI_THEMES, defaultColor: false })
        const next = source.tokens.map((line) =>
          line
            .filter((token) => token.content !== '\n')
            .map((token) => {
              const style = (token.htmlStyle ?? {}) as Record<string, string>
              return { content: token.content, light: style['--shiki-light'], dark: style['--shiki-dark'] }
            }),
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
