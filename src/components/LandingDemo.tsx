import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { ArrowRight, Play, RotateCcw, StepForward } from 'lucide-react'
import { DEFAULT_TRACK } from '../data/tracks'
import { spawn, type Frame } from '../engine/dungeon'
import { useGame } from '../game'
import { reducedMotion } from '../landing/motion'
import { DungeonBoard } from './DungeonBoard'

const DEMO_ROOM = DEFAULT_TRACK.nodes[0]
const INITIAL_CODE = 'move("right", 4);\nopenDoor();'

type Mode = 'ready' | 'loading' | 'playing' | 'paused'

export default function LandingDemo() {
  const { go, play } = useGame()
  const [code, setCode] = useState<string>(INITIAL_CODE)
  const [frames, setFrames] = useState<Frame[]>([])
  const [index, setIndex] = useState(-1)
  const [mode, setMode] = useState<Mode>('ready')
  const [fast, setFast] = useState(false)
  const [scrollTop, setScrollTop] = useState(0)
  const worker = useRef<Worker | null>(null)
  const timeout = useRef(0)
  const frame = frames[index]
  const lines = code.split('\n')
  const activeLine = frame?.line ?? 0
  const won = Boolean(frame?.opened && index === frames.length - 1 && mode === 'ready')
  const failed = frame?.action === 'error'
  const busy = mode === 'loading' || mode === 'playing'

  function stopWorker() {
    clearTimeout(timeout.current)
    worker.current?.terminate()
    worker.current = null
  }

  function rewind() {
    stopWorker()
    setFrames([])
    setIndex(-1)
    setMode('ready')
  }

  useEffect(() => stopWorker, [])

  function run(step = false) {
    if (worker.current || mode === 'loading') return
    if (mode === 'paused') {
      const nextIdx = step ? Math.min(index + 1, frames.length - 1) : index
      setIndex(nextIdx)
      setMode(step ? 'paused' : 'playing')
      return
    }
    setMode('loading')
    setFrames([])
    setIndex(-1)
    function failure() {
      stopWorker()
      setFrames([
        {
          ...spawn(DEMO_ROOM),
          action: 'error',
          message: 'The interpreter did not respond. Shorten the program and retry.',
          line: 1,
        },
      ])
      setIndex(0)
      setMode('ready')
    }
    try {
      const next = new Worker(new URL('../engine/runner.worker.ts', import.meta.url), { type: 'module' })
      worker.current = next
      next.onerror = failure
      next.onmessage = (event: MessageEvent<Frame[]>) => {
        if (worker.current !== next) return
        stopWorker()
        const trace = event.data
        setFrames(trace)
        if (!step && reducedMotion()) {
          setIndex(Math.max(0, trace.length - 1))
          setMode('ready')
          return
        }
        setIndex(step ? 0 : -1)
        setMode(step ? 'paused' : 'playing')
      }
      timeout.current = window.setTimeout(failure, 5000)
      next.postMessage({ id: DEMO_ROOM.id, code })
    } catch {
      failure()
    }
  }

  const onStepSound = useEffectEvent((f: Frame) => {
    if (f.action === 'attack' || f.message === 'Key collected!') play('hit')
  })

  const finish = useEffectEvent((last?: Frame) => {
    setMode('ready')
    if (last?.action === 'error') play('miss')
    else if (last?.opened) play('win')
  })

  useEffect(() => {
    if (mode === 'ready' || mode === 'loading') return
    if (frame) onStepSound(frame)
    if (index >= frames.length - 1 && frames.length > 0) {
      const timer = window.setTimeout(() => finish(frames[frames.length - 1]), 140)
      return () => window.clearTimeout(timer)
    }
    if (mode !== 'playing') return
    const timer = window.setTimeout(
      () => setIndex((value) => value + 1),
      index < 0 ? 70 : fast ? 165 : 340,
    )
    return () => window.clearTimeout(timer)
  }, [mode, index, frames, fast, frame])

  return (
    <div className="demo-shell">
      <div className="demo-board">
        <DungeonBoard
          room={DEMO_ROOM}
          frames={frames}
          index={index}
          reset={rewind}
          fast={fast}
          toggleSpeed={() => setFast(!fast)}
        />
        <p className="demo-steps" data-testid="demo-step-counter">
          {frames.length
            ? `Step ${Math.max(index + 1, 0)} / ${frames.length}`
            : mode === 'loading'
              ? 'Running…'
              : 'Ctrl/⌘ + Enter'}
        </p>
      </div>
      <div className="demo-code panel">
        <div className="toolbar">
          <span>
            <b className="ts">TS</b> escape.ts
          </span>
          <small>Unlock gate</small>
        </div>
        <div className="demo-editor">
          <div
            className="demo-gutter"
            aria-hidden="true"
            style={{ transform: `translate3d(0, -${scrollTop}px, 0)` }}
          >
            {lines.map((_, i) => (
              <span key={i} className={activeLine === i + 1 ? 'is-active' : ''}>
                {i + 1}
              </span>
            ))}
          </div>
          <div className="demo-source">
            {activeLine > 0 && (
              <i
                className={'demo-line' + (failed ? ' is-fault' : '')}
                style={{
                  transform: `translate3d(0, calc(${(activeLine - 1) * 1.65}em - ${scrollTop}px), 0)`,
                }}
              />
            )}
            <textarea
              data-testid="demo-editor"
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              value={code}
              aria-label="Demo TypeScript program"
              onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
              onChange={(event) => {
                setCode(event.target.value)
                if (frames.length) rewind()
              }}
              onKeyDown={(event) => {
                if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
                  event.preventDefault()
                  run(false)
                  return
                }
                if (event.key === 'Tab') {
                  event.preventDefault()
                  const el = event.currentTarget
                  const start = el.selectionStart
                  const end = el.selectionEnd
                  const next = `${code.slice(0, start)}  ${code.slice(end)}`
                  setCode(next)
                  if (frames.length) rewind()
                  requestAnimationFrame(() => {
                    el.selectionStart = start + 2
                    el.selectionEnd = start + 2
                  })
                }
              }}
            />
          </div>
        </div>
        <div className="demo-controls row">
          <button
            className="icon"
            type="button"
            title="Reset demo"
            aria-label="Reset demo"
            disabled={!frames.length}
            onClick={rewind}
          >
            <RotateCcw />
          </button>
          <button
            className="secondary demo-step"
            type="button"
            disabled={busy}
            onClick={() => run(true)}
          >
            <StepForward /> Step
          </button>
          <button
            className="primary demo-run"
            type="button"
            data-testid="demo-run-btn"
            disabled={busy}
            onClick={() => run(false)}
          >
            <Play /> {mode === 'paused' ? 'Resume' : 'Run code'}
          </button>
        </div>
        {won && (
          <div className="success demo-victory" data-testid="demo-victory" role="status">
            <div className="between wrap">
              <h2>Gate opened</h2>
              <button
                type="button"
                className="primary"
                onClick={() => go(`room/${DEMO_ROOM.id}`)}
              >
                Play now <ArrowRight />
              </button>
            </div>
          </div>
        )}
        {failed && (
          <p className="demo-error bad" role="alert">
            {frame?.message}
          </p>
        )}
      </div>
    </div>
  )
}
