import { useState, useLayoutEffect, useRef, useCallback } from 'react'
import { flushSync } from 'react-dom'
import { EditorView, Decoration, highlightActiveLine, keymap, lineNumbers } from '@codemirror/view'
import { EditorState, Compartment } from '@codemirror/state'
import { bracketMatching } from '@codemirror/language'
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands'
import { javascript } from '@codemirror/lang-javascript'
import { oneDark } from '@codemirror/theme-one-dark'
import { Expand, Minimize, Pause, Play, RotateCcw, StepForward, WrapText } from 'lucide-react'
import { useGame } from '../game'
import type { QuestNode } from '../types/rpg'
import { Dialog } from './UI'
import type { Frame } from '../engine/dungeon'

function useDraft(key: string, starter: string) {
  const { save, update } = useGame()
  const [initial] = useState(() => save.codeDrafts[key] ?? starter)
  const pending = useRef<string | null>(null)
  const timer = useRef<number>(0)
  const [dirty, setDirty] = useState(false)
  const flush = useCallback(() => {
    clearTimeout(timer.current)
    const value = pending.current
    if (value === null) return
    pending.current = null
    update((s) => ({ ...s, codeDrafts: { ...s.codeDrafts, [key]: value } }))
    setDirty(false)
  }, [key, update])
  function edit(value: string) {
    clearTimeout(timer.current)
    pending.current = value
    setDirty(true)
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
  return { initial, dirty, edit, flush }
}

const access = new Compartment(),
  marker = new Compartment(),
  wrapping = new Compartment()
export default function CodeEditorPanel({
  room,
  frame,
  mode,
  onRun,
  onPause,
  onEdit,
}: {
  room: QuestNode
  frame?: Frame
  mode: 'ready' | 'loading' | 'playing' | 'paused'
  onRun: (code: string, step: boolean) => void
  onPause: () => void
  onEdit: () => void
}) {
  const draft = useDraft(room.id, room.starter)
  const { saved } = useGame()
  const mount = useRef<HTMLDivElement>(null)
  const view = useRef<EditorView | null>(null)
  const [full, setFull] = useState(false)
  const [wrap, setWrap] = useState(true)
  const [reset, setReset] = useState(false)
  const busy = mode === 'playing' || mode === 'loading'
  function run(step = false) {
    if (mode === 'playing') {
      onPause()
      return
    }
    if (mode === 'loading' || !view.current) return
    setFull(false)
    draft.flush()
    onRun(view.current.state.doc.toString(), step)
  }
  const callbacks = useRef({ run, edit: draft.edit, onEdit })
  useLayoutEffect(() => {
    callbacks.current = { run, edit: draft.edit, onEdit }
  })
  useLayoutEffect(() => {
    const instance = new EditorView({
      parent: mount.current!,
      doc: draft.initial,
      extensions: [
        lineNumbers(),
        oneDark,
        javascript({ typescript: true }),
        highlightActiveLine(),
        bracketMatching(),
        history(),
        wrapping.of([]),
        marker.of([]),
        access.of([]),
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
          ...defaultKeymap,
          ...historyKeymap,
        ]),
        EditorView.updateListener.of((u) => {
          if (u.docChanged) {
            callbacks.current.edit(u.state.doc.toString())
            callbacks.current.onEdit()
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
    const v = view.current!
    const line = frame?.line && frame.line <= v.state.doc.lines ? v.state.doc.line(frame.line) : null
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
        wrapping.reconfigure(wrap ? EditorView.lineWrapping : []),
        access.reconfigure([EditorState.readOnly.of(busy), EditorView.editable.of(!busy)]),
      ],
    })
    // Scroll the editor, never the entire board, when tracing long programs.
    if (line) {
      const block = v.lineBlockAt(line.from),
        box = v.scrollDOM
      if (block.top < box.scrollTop || block.bottom + 24 > box.scrollTop + box.clientHeight)
        box.scrollTop = Math.max(0, block.top - box.clientHeight / 3)
    }
  }, [busy, wrap, frame])
  return (
    <div
      className={'console panel' + (full ? ' fullscreen' : '')}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !reset) setFull(false)
      }}
    >
      <div className="toolbar">
        <span>
          <b className="ts">TS</b> escape.ts
        </span>
        <div className="row">
          <button
            className="icon"
            aria-label="Wrap lines"
            title="Wrap lines"
            aria-pressed={wrap}
            onClick={() => setWrap(!wrap)}
          >
            <WrapText />
          </button>
          <button
            className="icon"
            disabled={busy}
            title="Reset code"
            aria-label="Reset code"
            onClick={() => setReset(true)}
          >
            <RotateCcw />
          </button>
          <button
            className="icon"
            disabled={busy}
            title="Fullscreen"
            aria-label={full ? 'Exit fullscreen' : 'Fullscreen editor'}
            onClick={() => {
              setFull(!full)
              view.current?.focus()
            }}
          >
            {full ? <Minimize /> : <Expand />}
          </button>
        </div>
      </div>
      <div className="source" ref={mount} />
      <div className="shortcuts" role="group" aria-label="Insert code symbols">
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
      <div className="control-bar row">
        <small>{draft.dirty ? 'Saving…' : saved ? 'Saved locally' : 'Not saved'}</small>
        <button
          className="secondary"
          disabled={busy}
          onClick={() => run(true)}
          title="Run one tile or action"
        >
          <StepForward /> Step
        </button>
        <button
          className="primary"
          data-testid="run-code-btn"
          disabled={mode === 'loading'}
          onClick={() => run()}
          aria-keyshortcuts="Control+Enter Meta+Enter"
        >
          {mode === 'playing' ? <Pause /> : <Play />}
          {mode === 'playing'
            ? 'Pause'
            : mode === 'paused'
              ? 'Resume'
              : mode === 'loading'
                ? 'Checking…'
                : 'Run code'}{' '}
          <kbd>Ctrl ↵</kbd>
        </button>
      </div>
      {reset && (
        <Dialog title="Reset code?" close={() => setReset(false)}>
          <p>Replace this draft with the starter code. Your room progress stays saved.</p>
          <button
            className="primary"
            onClick={() => {
              const v = view.current!
              v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: room.starter } })
              setReset(false)
              onEdit()
            }}
          >
            Restore starter
          </button>
          <button className="secondary" onClick={() => setReset(false)}>
            Cancel
          </button>
        </Dialog>
      )}
    </div>
  )
}
