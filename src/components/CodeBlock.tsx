import { useEffect, useState } from 'react'
import type { Language, QuestionFix } from '../api/types.ts'
import { getHighlighter, SHIKI_THEME } from '../lib/highlighter.ts'
import { LANGUAGE_LABEL } from '../lib/labels.ts'
import { useCodeWrap } from '../lib/viewport.ts'
import { RichText } from './RichText.tsx'
import { WrapToggle } from './WrapToggle.tsx'

interface Paint {
  content: string
  color?: string
}

interface Painted {
  lines: Paint[][]
  replacement: Paint[] | null
}

function paints(tokens: { content: string; color?: string }[]): Paint[] {
  return tokens
    .filter((token) => token.content !== '\n')
    .map((token) => ({ content: token.content, color: token.color }))
}

export function CodeBlock({
  code,
  language,
  highlightLines,
  fix,
  wrap,
  onWrapChange,
}: {
  code: string
  language: Language
  highlightLines: readonly number[]
  /** When set, `removeLine` is drawn as a rose deletion and `replacement` as an emerald addition. */
  fix?: QuestionFix | null
  /** Controlled wrap. Omit both wrap props to let the card follow the viewport until toggled. */
  wrap?: boolean
  onWrapChange?: (next: boolean) => void
}) {
  const [localWrap, setLocalWrap] = useCodeWrap()
  const wrapped = onWrapChange ? Boolean(wrap) : localWrap
  const [painted, setPainted] = useState<Painted | null>(null)
  const hotKey = highlightLines.join(',')
  const replacement = fix?.replacement ?? ''

  useEffect(() => {
    let cancelled = false
    void getHighlighter()
      .then((highlighter) => {
        const source = highlighter.codeToTokens(code, { lang: language, theme: SHIKI_THEME })
        const next: Painted = {
          lines: source.tokens.map((line) => paints(line)),
          replacement: null,
        }
        if (replacement) {
          const fixed = highlighter.codeToTokens(replacement, { lang: language, theme: SHIKI_THEME })
          next.replacement = paints(fixed.tokens[0] ?? [])
        }
        if (!cancelled) setPainted(next)
      })
      .catch(() => {
        if (!cancelled) setPainted(null)
      })
    return () => {
      cancelled = true
    }
  }, [code, language, replacement])

  const plain = code.split('\n')
  const signed = fix != null
  const removeLine = fix?.removeLine ?? 0
  const hot = new Set(
    hotKey
      .split(',')
      .filter((line) => line !== '')
      .map((line) => Number(line)),
  )

  return (
    <div
      className={wrapped ? 'code-shell is-wrapped' : 'code-shell'}
      role="region"
      aria-label={`${LANGUAGE_LABEL[language]} code`}
      spellCheck={false}
    >
      <div className="code-card-head">
        <span>{LANGUAGE_LABEL[language]}</span>
        <WrapToggle
          on={wrapped}
          onToggle={() => {
            const next = !wrapped
            if (onWrapChange) onWrapChange(next)
            else setLocalWrap(next)
          }}
        />
      </div>
      {highlightLines.length > 0 ? (
        <p className="sr-only">Lines that explain the answer: {highlightLines.join(', ')}.</p>
      ) : null}
      <div className="code-rows">
        {plain.map((row, index) => {
          const lineNo = index + 1
          const tokens = painted?.lines[index]
          const isFix = fix != null && lineNo === removeLine
          return (
            <div key={lineNo}>
              {isFix && fix ? (
                <>
                  <CodeRow lineNo={lineNo} sign="−" signed={signed} tone="del" text={row} tokens={tokens} />
                  <CodeRow
                    sign="+"
                    signed={signed}
                    tone="add"
                    text={fix.replacement}
                    tokens={painted?.replacement ?? undefined}
                  />
                  <div className="line-note">
                    <RichText text={fix.note} />
                  </div>
                </>
              ) : (
                <CodeRow lineNo={lineNo} signed={signed} hot={hot.has(lineNo)} text={row} tokens={tokens} />
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function CodeRow({
  lineNo,
  sign,
  signed,
  tone,
  hot,
  text,
  tokens,
}: {
  lineNo?: number
  sign?: string
  signed: boolean
  tone?: 'del' | 'add'
  hot?: boolean
  text: string
  tokens?: Paint[]
}) {
  const toneClass = tone === 'del' ? 'is-del' : tone === 'add' ? 'is-add' : hot ? 'is-hot' : ''
  return (
    <div className={`code-row ${toneClass}`} data-signed={signed ? 'true' : 'false'}>
      <span className="code-gutter">{lineNo ?? ''}</span>
      {signed ? <span className="code-sign">{sign ?? ''}</span> : null}
      <span className="code-text">
        {tokens && tokens.length > 0 ? (
          tokens.map((token, index) => (
            <span key={index} style={token.color ? { color: token.color } : undefined}>
              {token.content}
            </span>
          ))
        ) : text.length > 0 ? (
          text
        ) : (
          ' '
        )}
      </span>
    </div>
  )
}
