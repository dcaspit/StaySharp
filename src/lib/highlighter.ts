import type { createHighlighterCore } from 'shiki/core'

type Highlighter = Awaited<ReturnType<typeof createHighlighterCore>>

let pending: Promise<Highlighter> | null = null

async function loadHighlighter(): Promise<Highlighter> {
  const [
    { createHighlighterCore: create },
    { createOnigurumaEngine },
    githubDarkDimmed,
    typescript,
    python,
    swift,
    kotlin,
    go,
    rust,
  ] = await Promise.all([
    import('shiki/core'),
    import('shiki/engine/oniguruma'),
    import('@shikijs/themes/github-dark-dimmed'),
    import('@shikijs/langs/typescript'),
    import('@shikijs/langs/python'),
    import('@shikijs/langs/swift'),
    import('@shikijs/langs/kotlin'),
    import('@shikijs/langs/go'),
    import('@shikijs/langs/rust'),
  ])

  return create({
    themes: [githubDarkDimmed.default],
    langs: [
      typescript.default,
      python.default,
      swift.default,
      kotlin.default,
      go.default,
      rust.default,
    ],
    engine: createOnigurumaEngine(import('shiki/wasm')),
  })
}

export function getHighlighter(): Promise<Highlighter> {
  pending ??= loadHighlighter()
  return pending
}

export const SHIKI_THEME = 'github-dark-dimmed'
