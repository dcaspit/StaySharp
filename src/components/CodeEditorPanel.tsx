import { useState, useLayoutEffect, useRef, useCallback, useImperativeHandle, forwardRef } from 'react'
import { flushSync } from 'react-dom'
import { EditorView, Decoration, highlightActiveLine, keymap, lineNumbers } from '@codemirror/view'
import { EditorState, Compartment } from '@codemirror/state'
import { bracketMatching, defaultHighlightStyle, syntaxHighlighting } from '@codemirror/language'
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands'
import { javascript } from '@codemirror/lang-javascript'
import { oneDarkHighlightStyle } from '@codemirror/theme-one-dark'
import { useGame } from '../game'
import type { QuestNode } from '../types/rpg'
import type { Frame } from '../engine/dungeon'
import type { PlacedWindow } from '../engine/heroWindow'

function useDraft(key: string, starter: string) {
  const { save, update } = useGame()
  const [initial] = useState(() => save.codeDrafts[key] ?? starter)
  const pending = useRef<string | null>(null)
  const timer = useRef<number>(0)
  const flush = useCallback(() => {
    clearTimeout(timer.current)
    const value = pending.current
    if (value === null) return
    pending.current = null
    update((s) => ({ ...s, codeDrafts: { ...s.codeDrafts, [key]: value } }))
  }, [key, update])
  function edit(value: string) {
    clearTimeout(timer.current)
    pending.current = value
    timer.current = window.setTimeout(flush, 400)
  }
  useLayoutEffect(() => {
    const saveNow = () => flushSync(flush)
    const onVisibility = () => {
      if (document.hidden) saveNow()
    }
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', saveNow)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', saveNow)
      flush()
    }
  }, [flush])
  return { initial, edit, flush }
}

const access = new Compartment(),
  marker = new Compartment()

const flatTheme = EditorView.theme(
  {
    '&': {
      backgroundColor: '#111521',
      color: '#eceef7',
      height: '100%',
    },
    '.cm-scroller': {
      fontFamily: 'JetBrains Mono, monospace',
      lineHeight: '25px',
    },
    '.cm-content': {
      caretColor: '#eceef7',
      padding: '8px 0',
    },
    '.cm-gutters': {
      backgroundColor: '#111521',
      color: '#4f5670',
      borderRight: '1px solid #232939',
    },
    '.cm-activeLine': {
      backgroundColor: '#ffffff08',
    },
    '.cm-activeLineGutter': {
      backgroundColor: 'transparent',
      color: '#7d84a0',
    },
    '&.cm-focused': {
      outline: 'none',
    },
  },
  { dark: true },
)

export type CodeEditorHandle = {
  focus: () => void
  getCode: () => string
  goToLine: (line: number) => void
  flush: () => void
}

const CodeEditorPanel = forwardRef<
  CodeEditorHandle,
  {
    room: QuestNode
    frame?: Frame
    mode: 'ready' | 'loading' | 'playing' | 'paused'
    commands: string
    placed: PlacedWindow
    width: number
    focusLine?: number
    onRun: (code: string, step: boolean) => void
    onEdit: (code: string) => void
    onClose: () => void
    onMeasure: (height: number) => void
  }
>(function CodeEditorPanel(
  { room, frame, mode, commands, placed, width, focusLine, onRun, onEdit, onClose, onMeasure },
  ref,
) {
  const draft = useDraft(room.id, room.starter)
  const mount = useRef<HTMLDivElement>(null)
  const root = useRef<HTMLDivElement>(null)
  const view = useRef<EditorView | null>(null)
  const busy = mode === 'playing' || mode === 'loading'
  const mac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

  function run(step = false) {
    if (mode === 'loading' || !view.current) return
    draft.flush()
    onRun(view.current.state.doc.toString(), step)
  }
  const callbacks = useRef({ run, edit: draft.edit, onEdit, onClose })
  useLayoutEffect(() => {
    callbacks.current = { run, edit: draft.edit, onEdit, onClose }
  })
  useImperativeHandle(ref, () => ({
    focus: () => view.current?.focus(),
    getCode: () => view.current?.state.doc.toString() ?? draft.initial,
    goToLine: (line: number) => {
      const v = view.current
      if (!v) return
      const target = v.state.doc.line(Math.min(Math.max(1, line), v.state.doc.lines))
      v.dispatch({ selection: { anchor: target.from }, scrollIntoView: true })
      v.focus()
    },
    flush: () => draft.flush(),
  }))
  useLayoutEffect(() => {
    const instance = new EditorView({
      parent: mount.current!,
      doc: draft.initial,
      extensions: [
        lineNumbers(),
        syntaxHighlighting(oneDarkHighlightStyle),
        syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
        javascript({ typescript: true }),
        highlightActiveLine(),
        bracketMatching(),
        history(),
        marker.of([]),
        access.of([]),
        flatTheme,
        EditorView.lineWrapping,
        EditorView.contentAttributes.of({
          'aria-label': 'TypeScript editor',
          'data-testid': 'code-editor',
          tabindex: '0',
          autocapitalize: 'off',
          autocorrect: 'off',
          spellcheck: 'false',
        }),
        keymap.of([
          {
            key: 'Mod-Enter',
            run: () => {
              callbacks.current.run()
              return true
            },
          },
          {
            key: 'Escape',
            run: () => {
              callbacks.current.onClose()
              return true
            },
          },
          ...defaultKeymap,
          ...historyKeymap,
        ]),
        EditorView.updateListener.of((u) => {
          if (u.docChanged) {
            const next = u.state.doc.toString()
            callbacks.current.edit(next)
            callbacks.current.onEdit(next)
          }
        }),
      ],
    })
    view.current = instance
    instance.focus()
    return () => {
      instance.destroy()
      view.current = null
    }
  }, [draft.initial])
  useLayoutEffect(() => {
    const v = view.current
    if (!v) return
    const lineNo = focusLine ?? frame?.line
    const line = lineNo && lineNo <= v.state.doc.lines ? v.state.doc.line(lineNo) : null
    const mark = line
      ? EditorView.decorations.of(
          Decoration.set([
            Decoration.line({ class: frame?.action === 'error' ? 'fault-line' : 'important-line' }).range(
              line.from,
            ),
          ]),
        )
      : []
    v.dispatch({
      effects: [marker.reconfigure(mark), access.reconfigure([EditorState.readOnly.of(busy), EditorView.editable.of(!busy)])],
    })
    if (line) {
      v.dispatch({ selection: { anchor: line.from }, scrollIntoView: true })
    }
  }, [busy, frame, focusLine])
  useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const report = () => onMeasure(el.getBoundingClientRect().height)
    report()
    const observer = new ResizeObserver(report)
    observer.observe(el)
    return () => observer.disconnect()
  }, [onMeasure])

  return (
    <div
      ref={root}
      className={'hero-window' + (placed.placement === 'below' ? ' is-below' : '')}
      data-testid="hero-window"
      style={{ left: placed.left, top: placed.top, width }}
      role="dialog"
      aria-label="hero.ts"
    >
      <i className="hero-notch" style={{ left: placed.notchX }} aria-hidden="true" />
      <div className="hero-window-head">
        <span>
          <b className="ts">TS</b> hero.ts
        </span>
        <small>{commands}</small>
      </div>
      <div className="hero-window-source" ref={mount} />
      <div className="hero-symbols" role="group" aria-label="Insert code symbols">
        {(
          [
            ['(', 'Insert opening parenthesis'],
            [')', 'Insert closing parenthesis'],
            ['"', 'Insert double quote'],
            [',', 'Insert comma'],
            [';', 'Insert semicolon'],
            ['{', 'Insert opening brace'],
            ['}', 'Insert closing brace'],
            [':', 'Insert colon'],
            ['=', 'Insert equals sign'],
          ] as const
        ).map(([key, label]) => (
          <button
            type="button"
            disabled={busy}
            key={key}
            aria-label={label}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              const v = view.current!
              v.dispatch(v.state.replaceSelection(key))
              v.focus()
            }}
          >
            {key}
          </button>
        ))}
      </div>
      <div className="hero-window-foot">
        <button
          type="button"
          className="hero-run"
          data-testid="run-code-btn"
          disabled={mode === 'loading'}
          onClick={() => run()}
          aria-keyshortcuts="Control+Enter Meta+Enter"
        >
          <kbd>{mac ? '⌘↵' : 'Ctrl↵'}</kbd> Run
        </button>
        <button type="button" className="hero-close" onClick={onClose}>
          <kbd>Esc</kbd> Close
        </button>
      </div>
    </div>
  )
})

export default CodeEditorPanel
