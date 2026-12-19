import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { ArrowRight, Play, RotateCcw, StepForward } from 'lucide-react'
import { DEFAULT_TRACK } from '../data/tracks'
import { spawn, type Frame } from '../engine/dungeon'
import { useGame } from '../game'
import { reducedMotion } from '../landing/motion'
import { DungeonBoard } from './DungeonBoard'

const rooms = {
  gate: DEFAULT_TRACK.nodes[0],
  stairs: DEFAULT_TRACK.nodes[3],
}

const presets = [
  {
    id: 'unlock',
    label: 'Unlock gate',
    room: rooms.gate,
    code: 'move("right", 4);\nopenDoor();',
  },
  {
    id: 'walk',
    label: 'Walk to key',
    room: rooms.gate,
    code: '// Try adding openDoor(); below!\nmove("right", 4);',
  },
  {
    id: 'loop',
    label: 'Loop stairs',
    room: rooms.stairs,
    code: 'for (let i = 0; i < 3; i++) {\n  move("right", 2);\n  move("up", 1);\n}\nopenDoor();',
  },
] as const

type PresetId = (typeof presets)[number]['id']
type Mode = 'ready' | 'loading' | 'playing' | 'paused'

export default function LandingDemo() {
  const { go, play } = useGame()
  const [preset, setPreset] = useState<PresetId>('unlock')
  const current = presets.find((item) => item.id === preset)!
  const [code, setCode] = useState<string>(current.code)
  const [frames, setFrames] = useState<Frame[]>([])
  const [index, setIndex] = useState(-1)
  const [mode, setMode] = useState<Mode>('ready')
  const [fast, setFast] = useState(false)
  const [swap, setSwap] = useState(false)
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

  function choose(id: PresetId) {
    const next = presets.find((item) => item.id === id)!
    rewind()
    setPreset(id)
    setCode(next.code)
    setSwap(true)
    window.setTimeout(() => setSwap(false), 260)
  }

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
          ...spawn(current.room),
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
      next.postMessage({ id: current.room.id, code })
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
    <div className={'demo-shell' + (swap ? ' is-swap' : '')}>
      <div className="demo-board">
        <DungeonBoard
          room={current.room}
          frames={frames}
          index={index}
          reset={rewind}
          fast={fast}
          toggleSpeed={() => setFast(!fast)}
        />
        <p className="demo-steps" data-testid="demo-step-counter">
          {frames.length
            ? `Step ${Math.max(index + 1, 0)} of ${frames.length}`
            : mode === 'loading'
              ? 'Compiling TypeScript…'
              : 'Tip: Press Ctrl/⌘ + Enter to run'}
        </p>
      </div>
      <div className="demo-code panel">
        <div className="toolbar">
          <span>
            <b className="ts">TS</b> escape.ts
          </span>
          <small>{current.room.title}</small>
        </div>
        <div className="preset-row" role="group" aria-label="Demo presets">
          {presets.map((item) => (
            <button
              key={item.id}
              type="button"
              className="preset"
              data-testid={'demo-preset-' + item.id}
              aria-pressed={preset === item.id}
              onClick={() => choose(item.id)}
            >
              {item.label}
            </button>
          ))}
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
          <small>Sandboxed Web Worker interpreter</small>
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
              <div>
                <h2>Gate opened</h2>
                <p>
                  {current.room.title} is clear in this demo. Enter the dungeon to keep XP, gear, and
                  your streak.
                </p>
              </div>
              <button
                type="button"
                className="primary"
                onClick={() => go(`room/${current.room.id}`)}
              >
                Play for real <ArrowRight />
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
