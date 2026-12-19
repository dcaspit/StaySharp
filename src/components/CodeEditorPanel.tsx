import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import type { EditorView } from '@codemirror/view'
import { Expand, Lightbulb, Minimize, Play, RotateCcw, WrapText } from 'lucide-react'
import type { CodingPayload } from '../types/rpg'
import type { CodeRunSummary } from '../engine/codeRunner'
import { useGame } from '../game'
import { Source } from './CodeSnippet'
import { Dialog, Text } from './UI'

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

export default function CodeEditorPanel({
  coding,
  draftKey,
  solved,
  answered,
  boss,
  hintOpened,
  onHint,
}: {
  coding: CodingPayload
  draftKey: string
  solved: boolean
  answered: (ok: boolean, fraction: number) => void
  boss: boolean
  hintOpened: boolean
  onHint: () => void
}) {
  const { save, saved } = useGame()
  const draft = useDraft(draftKey, coding.starterCode)
  const editor = useRef<EditorView | null>(null)
  const worker = useRef<Worker | null>(null)
  const timeout = useRef<number>(0)
  const [tab, setTab] = useState('Code')
  const [wrap, setWrap] = useState(true)
  const [full, setFull] = useState(false)
  const [split, setSplit] = useState(56)
  const [running, setRunning] = useState(false)
  const [summary, setSummary] = useState<CodeRunSummary>()
  const [error, setError] = useState('')
  const [failed, setFailed] = useState(false)
  const [hint, setHint] = useState(hintOpened)
  const [confirm, setConfirm] = useState<'Reset' | 'Load solution'>()
  const workspace = useRef<HTMLDivElement>(null)
  const tests = useRef<HTMLDivElement>(null)
  const hintBox = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (hint) hintBox.current?.scrollIntoView({ block: 'nearest' })
  }, [hint])
  const resultHandler = useRef(answered)
  useLayoutEffect(() => {
    resultHandler.current = answered
  })
  function stop() {
    clearTimeout(timeout.current)
    worker.current?.terminate()
    worker.current = null
  }
  useLayoutEffect(() => stop, [])
  function run() {
    if (worker.current || solved || !editor.current) return
    draft.flush()
    setError('')
    setSummary(undefined)
    setRunning(true)
    function finish(result?: CodeRunSummary, message = '') {
      stop()
      setRunning(false)
      setFull(false)
      setTab('Tests')
      setError(message)
      setSummary(result)
      if (result) {
        setFailed(!result.passedAll)
        resultHandler.current(result.passedAll, result.passedCount / result.totalCount)
      }
      if (!result?.passedAll) requestAnimationFrame(() => tests.current?.focus())
    }
    try {
      const w = new Worker(new URL('../engine/runner.worker.ts', import.meta.url), { type: 'module' })
      worker.current = w
      w.onmessage = (e: MessageEvent<CodeRunSummary>) => {
        if (worker.current === w) finish(e.data)
      }
      w.onerror = () => finish(undefined, 'Could not run the tests. Try again.')
      timeout.current = window.setTimeout(
        () => finish(undefined, 'Timed out after 3 seconds. Check your loops and try again.'),
        3000,
      )
      w.postMessage({ key: draftKey, code: editor.current.state.doc.toString() })
    } catch {
      finish(undefined, 'Worker unavailable. Try a supported browser.')
    }
  }
  function changeTab(name: string) {
    setTab(name)
    if (name === 'Code') requestAnimationFrame(() => editor.current?.requestMeasure())
  }
  function replaceCode(value: string) {
    const view = editor.current!
    view.dispatch({
      changes: { from: 0, to: view.state.doc.length, insert: value },
      selection: { anchor: 0 },
    })
    setConfirm(undefined)
    view.focus()
  }
  const objective = (
    <div className="objective stack">
      <p className="prompt">
        <Text>{coding.prompt}</Text>
      </p>
      <p className="muted">
        <Text>{coding.storyContext}</Text>
      </p>
    </div>
  )
  return (
    <div
      className={`lab ${full ? 'fullscreen' : ''}`}
      data-tab={tab}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !confirm) setFull(false)
      }}
    >
      <div className="toggle lab-tabs" role="group" aria-label="Workspace">
        {['Objective', 'Code', 'Tests'].map((name) => (
          <button key={name} aria-pressed={name === tab} onClick={() => changeTab(name)}>
            {name}
            {name === 'Tests' && summary ? ` ${summary.passedCount}/${summary.totalCount}` : ''}
          </button>
        ))}
      </div>
      {objective}
      <div
        ref={workspace}
        className="workspace"
        style={{ gridTemplateColumns: `minmax(0,${split}fr) 18px minmax(0,${100 - split}fr)` }}
      >
        <div className="panel editor">
          <div className="toolbar">
            <span>{coding.filename}</span>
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
                aria-label="Reset code"
                title="Reset code"
                disabled={running || solved}
                onClick={() => setConfirm('Reset')}
              >
                <RotateCcw />
              </button>
              <button
                className="icon"
                aria-label={full ? 'Exit fullscreen' : 'Fullscreen editor'}
                title="Fullscreen"
                onClick={() => {
                  setFull(!full)
                  requestAnimationFrame(() => editor.current?.focus())
                }}
              >
                {full ? <Minimize /> : <Expand />}
              </button>
            </div>
          </div>
          <Source
            editorRef={editor}
            code={draft.initial}
            filename={coding.filename}
            wrap={wrap}
            run={run}
            locked={running || solved}
            changed={(value) => {
              draft.edit(value)
              setSummary(undefined)
              setError('')
            }}
          />
          <div className="shortcuts">
            {['{', '}', '(', ')', '[', ']', '=>', ';', ':'].map((s) => (
              <button
                key={s}
                disabled={running || solved}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  const v = editor.current!
                  v.dispatch(v.state.replaceSelection(s))
                  v.focus()
                }}
              >
                {s}
              </button>
            ))}
          </div>
          <div className="toolbar actions">
            <button
              className="flat"
              aria-expanded={hint}
              disabled={running || solved}
              onClick={() => {
                if (!hint) onHint()
                setHint(!hint)
              }}
            >
              <Lightbulb />
              {hint ? 'Hide hint' : 'Hint'}
            </button>
            <small>{draft.dirty ? 'Saving…' : saved ? 'Saved locally' : 'Not saved'} · Ctrl/⌘ Enter</small>
            <button className="primary" data-testid="run-code-btn" disabled={running || solved} onClick={run}>
              <Play />
              {running ? 'Running…' : solved ? 'Passed' : 'Run & attack'}
            </button>
          </div>
          {boss && !hintOpened && !solved && (
            <small className="hint">
              {save.inventory.hintScrolls
                ? 'Hint uses 1 scroll to protect your grade.'
                : 'No scrolls left. Revealing a hint counts toward your grade.'}
            </small>
          )}
          {hint && (
            <div className="hint" ref={hintBox} role="status">
              <Text>{coding.hint}</Text>{' '}
              {failed && !solved && (
                <button className="secondary" disabled={running} onClick={() => setConfirm('Load solution')}>
                  Load solution
                </button>
              )}
            </div>
          )}
        </div>
        <div
          role="separator"
          className="divider"
          aria-orientation="vertical"
          tabIndex={0}
          aria-valuemin={35}
          aria-valuemax={72}
          aria-valuenow={split}
          aria-label="Editor width"
          onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
          onPointerMove={(e) => {
            if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
            const bounds = workspace.current!.getBoundingClientRect()
            setSplit(Math.max(35, Math.min(72, Math.round((100 * (e.clientX - bounds.left)) / bounds.width))))
          }}
          onKeyDown={(e) => {
            if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return
            e.preventDefault()
            setSplit(Math.max(35, Math.min(72, split + (e.key === 'ArrowLeft' ? -2 : 2))))
          }}
        />
        <div className="panel tests pad stack" ref={tests} tabIndex={-1}>
          <h2 aria-live="polite">
            Tests{' '}
            {running ? 'running…' : summary ? `· ${summary.passedCount}/${summary.totalCount} passed` : ''}
          </h2>
          {(error || summary?.compileError) && (
            <p className="bad" role="alert">
              {error || summary?.compileError}
            </p>
          )}
          {coding.testCases.map((tc, i) => {
            const res = summary?.results[i]
            return (
              <details key={tc.name} open={res ? !res.passed : i === 0}>
                <summary>
                  <span className={res ? (res.passed ? 'good' : 'bad') : ''}>
                    {res ? (res.passed ? 'Pass' : 'Fail') : i + 1} ·{' '}
                  </span>
                  <Text>{tc.name}</Text>
                </summary>
                <p>Input</p>
                <code>{tc.inputDisplay}</code>
                <p>Expected</p>
                <code>{tc.expectedDisplay}</code>
                {res && !res.passed && (
                  <>
                    <p className="bad">Received</p>
                    <code>{res.error ?? res.actualDisplay ?? 'No output'}</code>
                  </>
                )}
              </details>
            )
          })}
          <button className="secondary back-code" onClick={() => changeTab('Code')}>
            Back to code
          </button>
        </div>
      </div>
      {confirm && (
        <Dialog title={confirm + '?'} close={() => setConfirm(undefined)}>
          <p>This replaces your current draft.</p>
          <button
            className="primary"
            onClick={() => replaceCode(confirm === 'Reset' ? coding.starterCode : coding.solutionCode)}
          >
            {confirm}
          </button>
          <button className="secondary" onClick={() => setConfirm(undefined)}>
            Cancel
          </button>
        </Dialog>
      )}
    </div>
  )
}
