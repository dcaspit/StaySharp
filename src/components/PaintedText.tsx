import type { CSSProperties } from 'react'
import type { Paint } from '../lib/linePaints.ts'

/** Columns of leading whitespace. The bank uses spaces; a tab counts as four. */
function indentOf(text: string): number {
  let columns = 0
  for (const char of text) {
    if (char === ' ') columns += 1
    else if (char === '\t') columns += 4
    else break
  }
  return columns
}

/** Drops the first `count` leading whitespace characters from the painted tokens. */
function trimLeading(tokens: readonly Paint[], count: number): Paint[] {
  let left = count
  const out: Paint[] = []
  for (const token of tokens) {
    if (left === 0) {
      out.push(token)
      continue
    }
    let cut = 0
    while (cut < token.content.length && left > 0 && /[ \t]/.test(token.content[cut] ?? '')) {
      cut += 1
      left -= 1
    }
    const rest = token.content.slice(cut)
    if (rest.length > 0) out.push({ ...token, content: rest })
  }
  return out
}

/**
 * One line of code. Leading indentation becomes padding, so a wrapped line
 * keeps a hanging indent under its first character instead of falling back
 * to the left edge or breaking straight after the indent.
 */
export function CodeText({ tokens, text }: { tokens?: Paint[]; text: string }) {
  const leading = /^[ \t]*/.exec(text)?.[0].length ?? 0
  const indent = indentOf(text)
  const body = text.slice(leading)
  const style = { '--indent': indent } as CSSProperties
  return (
    <span className="code-text" style={style}>
      {leading > 0 ? <span className="code-indent">{text.slice(0, leading)}</span> : null}
      {tokens && tokens.length > 0 ? (
        trimLeading(tokens, leading).map((token, index) => (
          <span
            key={index}
            style={token.light ? ({ '--shiki-light': token.light, '--shiki-dark': token.dark } as CSSProperties) : undefined}
          >
            {token.content}
          </span>
        ))
      ) : body.length > 0 ? (
        body
      ) : (
        ' '
      )}
    </span>
  )
}
