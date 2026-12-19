import { useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { Decoration, EditorView, keymap, lineNumbers, highlightActiveLine } from '@codemirror/view'
import { Compartment, EditorState } from '@codemirror/state'
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands'
import { bracketMatching } from '@codemirror/language'
import { javascript } from '@codemirror/lang-javascript'
import { oneDark } from '@codemirror/theme-one-dark'
import { WrapText } from 'lucide-react'

const wrapping = new Compartment()
const access = new Compartment()
const empty: number[] = []

export function Source({
  code,
  filename,
  highlighted = empty,
  editorRef,
  changed,
  run,
  locked = false,
  wrap,
}: {
  code: string
  filename: string
  highlighted?: number[]
  editorRef?: RefObject<EditorView | null>
  changed?: (value: string) => void
  run?: () => void
  locked?: boolean
  wrap: boolean
}) {
  const mount = useRef<HTMLDivElement>(null)
  const view = useRef<EditorView | null>(null)
  const callbacks = useRef({ changed, run })
  useLayoutEffect(() => {
    callbacks.current = { changed, run }
  })
  useLayoutEffect(() => {
    const instance = new EditorView({
      parent: mount.current!,
      doc: code,
      extensions: [
        lineNumbers(),
        oneDark,
        javascript({ typescript: true, jsx: filename.endsWith('tsx') }),
        wrapping.of([]),
        access.of([]),
        EditorView.contentAttributes.of({
          'aria-label': (editorRef ? 'Code editor for ' : 'Source code: ') + filename,
          ...(editorRef
            ? {
                'data-testid': 'code-editor',
                tabindex: '0',
                autocapitalize: 'off',
                autocorrect: 'off',
                spellcheck: 'false',
              }
            : { tabindex: '0' }),
        }),
        editorRef
          ? [
              history(),
              bracketMatching(),
              highlightActiveLine(),
              keymap.of([
                {
                  key: 'Mod-Enter',
                  run: () => {
                    callbacks.current.run?.()
                    return true
                  },
                },
                ...defaultKeymap,
                ...historyKeymap,
              ]),
              EditorView.updateListener.of((update) => {
                if (update.docChanged) callbacks.current.changed?.(update.state.doc.toString())
              }),
            ]
          : EditorView.decorations.of((v) =>
              Decoration.set(
                highlighted
                  .filter((n) => n > 0 && n <= v.state.doc.lines)
                  .map((n) => Decoration.line({ class: 'important-line' }).range(v.state.doc.line(n).from)),
                true,
              ),
            ),
      ],
    })
    view.current = instance
    if (editorRef) {
      editorRef.current = instance
      // On phones the introductory comment can fill the entire editor.
      const todo = code.indexOf('// TODO:')
      if (todo >= 0) instance.dispatch({ effects: EditorView.scrollIntoView(todo, { y: 'center' }) })
    }
    return () => {
      instance.destroy()
      view.current = null
      if (editorRef) editorRef.current = null
    }
  }, [code, filename, highlighted, editorRef])
  useLayoutEffect(() => {
    const readOnly = !editorRef || locked
    view.current?.dispatch({
      effects: [
        wrapping.reconfigure(wrap ? EditorView.lineWrapping : []),
        access.reconfigure([EditorState.readOnly.of(readOnly), EditorView.editable.of(!readOnly)]),
      ],
    })
  }, [wrap, locked, code, filename, highlighted, editorRef])
  return <div ref={mount} className="source" />
}

export function CodeSnippet({
  code,
  filename,
  highlightLines,
}: {
  code: string
  filename: string
  highlightLines?: number[]
}) {
  const [wrap, setWrap] = useState(true)
  return (
    <div className="panel snippet">
      <div className="toolbar">
        <span>{filename}</span>
        <button
          className="icon"
          aria-label="Wrap lines"
          aria-pressed={wrap}
          title="Wrap lines"
          onClick={() => setWrap(!wrap)}
        >
          <WrapText />
        </button>
      </div>
      <Source code={code} filename={filename} highlighted={highlightLines} wrap={wrap} />
    </div>
  )
}
