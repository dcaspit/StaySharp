import type { createHighlighterCore } from 'shiki/core'

type Highlighter = Awaited<ReturnType<typeof createHighlighterCore>>

let pending: Promise<Highlighter> | null = null

async function loadHighlighter(): Promise<Highlighter> {
  const [{ createHighlighterCore: create }, { createOnigurumaEngine }, tokyoNight, tsx, typescript] =
    await Promise.all([
      import('shiki/core'),
      import('shiki/engine/oniguruma'),
      import('@shikijs/themes/tokyo-night'),
      import('@shikijs/langs/tsx'),
      import('@shikijs/langs/typescript'),
    ])

  return create({
    themes: [tokyoNight.default],
    langs: [tsx.default, typescript.default],
    engine: createOnigurumaEngine(import('shiki/wasm')),
  })
}

export function getHighlighter(): Promise<Highlighter> {
  pending ??= loadHighlighter()
  return pending
}

export const RPG_CODE_THEME = 'tokyo-night' as const
