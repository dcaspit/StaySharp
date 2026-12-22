import {
  useState,
  useLayoutEffect,
  useRef,
  useCallback,
  useImperativeHandle,
  forwardRef,
  type PointerEvent as ReactPointerEvent,
} from 'react'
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
import { clampWindowLayout, type WindowLayout } from '../engine/heroWindow'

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
  blur: () => void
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
    layout: WindowLayout
    phone: boolean
    viewW: number
    viewH: number
    error?: string
    focusLine?: number
    onRun: (code: string, step: boolean) => void
    onPause: () => void
    onResume: () => void
    onStop: () => void
    onStep: () => void
    onEdit: (code: string) => void
    onClose: () => void
    onMinimize: () => void
    onLayout: (layout: WindowLayout) => void
  }
>(function CodeEditorPanel(
  {
    room,
    frame,
    mode,
    layout,
    phone,
    viewW,
    viewH,
    error,
    focusLine,
    onRun,
    onPause,
    onResume,
    onStop,
    onStep,
    onEdit,
    onClose,
    onMinimize,
    onLayout,
  },
  ref,
) {
  const draft = useDraft(room.id, room.starter)
  const mount = useRef<HTMLDivElement>(null)
  const view = useRef<EditorView | null>(null)
  const drag = useRef<{ dx: number; dy: number } | null>(null)
  const resize = useRef<{ x: number; y: number; w: number; h: number } | null>(null)
  const running = mode === 'playing' || mode === 'loading' || mode === 'paused'
  const busy = mode === 'playing' || mode === 'loading'

  function run(step = false) {
    if (mode === 'loading' || !view.current) return
    draft.flush()
    onRun(view.current.state.doc.toString(), step)
  }
  const callbacks = useRef({ run, edit: draft.edit, onEdit, onStop, running })
  useLayoutEffect(() => {
    callbacks.current = { run, edit: draft.edit, onEdit, onStop, running }
  })
  useImperativeHandle(ref, () => ({
    focus: () => view.current?.focus(),
    blur: () => view.current?.contentDOM.blur(),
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
              if (callbacks.current.running) callbacks.current.onStop()
              else instance.contentDOM.blur()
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
      effects: [
        marker.reconfigure(mark),
        access.reconfigure([EditorState.readOnly.of(busy), EditorView.editable.of(!busy)]),
      ],
    })
    if (line) v.dispatch({ selection: { anchor: line.from }, scrollIntoView: true })
  }, [busy, frame, focusLine])

  function startDrag(event: ReactPointerEvent<HTMLDivElement>) {
    if (phone || event.button !== 0) return
    if ((event.target as HTMLElement).closest('button')) return
    drag.current = { dx: event.clientX - layout.left, dy: event.clientY - layout.top }
    const move = (ev: PointerEvent) => {
      if (!drag.current) return
      onLayout(
        clampWindowLayout(
          { ...layout, left: ev.clientX - drag.current.dx, top: ev.clientY - drag.current.dy },
          viewW,
          viewH,
        ),
      )
    }
    const stop = () => {
      drag.current = null
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', stop)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', stop)
  }
  function startResize(event: ReactPointerEvent<HTMLButtonElement>) {
    if (phone) return
    event.preventDefault()
    event.stopPropagation()
    resize.current = { x: event.clientX, y: event.clientY, w: layout.width, h: layout.height }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  function moveResize(event: ReactPointerEvent<HTMLButtonElement>) {
    if (!resize.current) return
    onLayout(
      clampWindowLayout(
        {
          ...layout,
          width: resize.current.w + (event.clientX - resize.current.x),
          height: resize.current.h + (event.clientY - resize.current.y),
        },
        viewW,
        viewH,
      ),
    )
  }

  const style = phone
    ? undefined
    : { left: layout.left, top: layout.minimized ? undefined : layout.top, width: layout.minimized ? 220 : layout.width, height: layout.minimized ? 36 : layout.height }

  return (
    <div
      className={'hero-window' + (phone ? ' is-docked' : '') + (layout.minimized ? ' is-min' : '')}
      data-testid="hero-window"
      style={style}
      role="dialog"
      aria-label="hero.ts"
    >
      <div
        className={'hero-window-head' + (running ? ' is-running' : '')}
        data-testid="hero-window-title"
        onPointerDown={startDrag}
      >
        <div className="hero-window-run">
          {running ? (
            <>
              <button type="button" className="hero-icon is-live" aria-label="Stop" onClick={onStop}>
                ■
              </button>
              <button
                type="button"
                className="hero-icon is-live"
                aria-label={mode === 'paused' ? 'Resume' : 'Pause'}
                onClick={() => (mode === 'paused' ? onResume() : onPause())}
              >
                {mode === 'paused' ? '▶' : '⏸'}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="hero-icon"
                data-testid="run-code-btn"
                aria-label="Run"
                aria-keyshortcuts="Control+Enter Meta+Enter"
                onClick={() => run()}
              >
                ▶
              </button>
              <button type="button" className="hero-icon" aria-label="Step" onClick={onStep}>
                ▷|
              </button>
            </>
          )}
          <span>hero.ts</span>
        </div>
        <div className="hero-window-win">
          <button type="button" className="hero-icon" data-testid="hero-window-minimize" aria-label="Minimize" onClick={onMinimize}>
            —
          </button>
          <button type="button" className="hero-icon" data-testid="hero-window-close" aria-label="Close" onClick={onClose}>
            ×
          </button>
        </div>
      </div>
      <div className="hero-window-body" hidden={layout.minimized}>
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
          <div
            className={'hero-error-strip' + (error ? ' bad' : frame?.opened ? ' good' : '')}
            data-testid={error ? 'feedback' : undefined}
            role="status"
          >
            {error ?? frame?.message ?? 'Ready. Write your route, then Run.'}
          </div>
          {!phone && (
            <button
              type="button"
              className="hero-resize"
              data-testid="hero-window-resize"
              aria-label="Resize hero.ts"
              onPointerDown={startResize}
              onPointerMove={moveResize}
              onPointerUp={() => {
                resize.current = null
              }}
            />
          )}
      </div>
    </div>
  )
})

export default CodeEditorPanel
