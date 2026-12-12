import type { Paint } from '../lib/linePaints.ts'

export function PaintedText({ tokens, text }: { tokens?: Paint[]; text: string }) {
  if (tokens && tokens.length > 0) {
    return tokens.map((token, index) => (
      <span key={index} style={token.color ? { color: token.color } : undefined}>
        {token.content}
      </span>
    ))
  }
  return text.length > 0 ? text : ' '
}
