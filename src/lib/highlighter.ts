import type { createHighlighterCore } from 'shiki/core'

type Highlighter = Awaited<ReturnType<typeof createHighlighterCore>>

let pending: Promise<Highlighter> | null = null

async function loadHighlighter(): Promise<Highlighter> {
  const [
    { createHighlighterCore: create },
    { createOnigurumaEngine },
    githubLight,
    githubDark,
    typescript,
    python,
    swift,
    kotlin,
    go,
    rust,
  ] = await Promise.all([
    import('shiki/core'),
    import('shiki/engine/oniguruma'),
    import('@shikijs/themes/github-light'),
    import('@shikijs/themes/github-dark'),
    import('@shikijs/langs/typescript'),
    import('@shikijs/langs/python'),
    import('@shikijs/langs/swift'),
    import('@shikijs/langs/kotlin'),
    import('@shikijs/langs/go'),
    import('@shikijs/langs/rust'),
  ])

  return create({
    themes: [githubLight.default, githubDark.default],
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

/** Tokenise once with both themes; each token carries --shiki-light and --shiki-dark, and CSS picks one. */
export const SHIKI_THEMES = { light: 'github-light', dark: 'github-dark' } as const
