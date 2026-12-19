import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { Play, RotateCcw } from 'lucide-react'
import { DEFAULT_TRACK } from '../data/tracks'
import { spawn, type Frame } from '../engine/dungeon'
import { reducedMotion } from '../landing/motion'
import { DungeonBoard } from './DungeonBoard'

const rooms = {
  gate: DEFAULT_TRACK.nodes[0],
  stairs: DEFAULT_TRACK.nodes[3],
}

const presets = [
  {
    id: 'walk',
    label: 'Walk to key',
    room: rooms.gate,
    code: 'move("right", 4);',
  },
  {
    id: 'loop',
    label: 'Loop stairs',
    room: rooms.stairs,
    code: 'for (let i = 0; i < 3; i++) {\n  move("right", 2);\n  move("up", 1);\n}\nopenDoor();',
  },
  {
    id: 'unlock',
    label: 'Unlock gate',
    room: rooms.gate,
    code: 'move("right", 4);\nopenDoor();',
  },
] as const

type PresetId = (typeof presets)[number]['id']
type Mode = 'ready' | 'loading' | 'playing'

export default function LandingDemo() {
  const [preset, setPreset] = useState<PresetId>('walk')
  const current = presets.find((item) => item.id === preset)!
  const [code, setCode] = useState<string>(current.code)
  const [frames, setFrames] = useState<Frame[]>([])
  const [index, setIndex] = useState(-1)
  const [mode, setMode] = useState<Mode>('ready')
  const [fast, setFast] = useState(false)
  const [swap, setSwap] = useState(false)
  const worker = useRef<Worker | null>(null)
  const timeout = useRef(0)
  const frame = frames[index]
  const lines = code.split('\n')
  const activeLine = frame?.line ?? 0
  const won = Boolean(frame?.opened && index === frames.length - 1 && mode === 'ready')
  const failed = frame?.action === 'error'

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
    window.setTimeout(() => setSwap(false), 280)
  }

  function run() {
    if (worker.current || mode === 'loading') return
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
        if (reducedMotion()) {
          setIndex(Math.max(0, trace.length - 1))
          setMode('ready')
          return
        }
        setIndex(-1)
        setMode('playing')
      }
      timeout.current = window.setTimeout(failure, 5000)
      next.postMessage({ id: current.room.id, code })
    } catch {
      failure()
    }
  }

  const finish = useEffectEvent(() => setMode('ready'))
  useEffect(() => {
    if (mode !== 'playing') return
    if (index >= frames.length - 1) {
      const timer = window.setTimeout(finish, 180)
      return () => window.clearTimeout(timer)
    }
    const timer = window.setTimeout(() => setIndex((value) => value + 1), index < 0 ? 80 : 340)
    return () => window.clearTimeout(timer)
  }, [mode, index, frames])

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
          {frames.length ? `Step ${Math.max(index + 1, 0)} of ${frames.length}` : 'Ready'}
          {mode === 'loading' ? ' · Running' : ''}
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
          <div className="demo-gutter" aria-hidden="true">
            {lines.map((_, i) => (
              <span key={i} className={activeLine === i + 1 ? 'is-active' : ''}>
                {i + 1}
              </span>
            ))}
          </div>
          <div className="demo-source">
            {activeLine > 0 && (
              <i
                className="demo-line"
                style={{ transform: `translate3d(0, ${(activeLine - 1) * 1.65}em, 0)` }}
              />
            )}
            <textarea
              data-testid="demo-editor"
              spellCheck={false}
              value={code}
              aria-label="Demo TypeScript program"
              onChange={(event) => {
                setCode(event.target.value)
                if (frames.length) rewind()
              }}
              onKeyDown={(event) => {
                if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
                  event.preventDefault()
                  run()
                }
              }}
            />
          </div>
        </div>
        <div className="control-bar row">
          <small>Runs in the same Web Worker interpreter as the dungeon.</small>
          <button className="icon" type="button" aria-label="Reset demo" onClick={rewind}>
            <RotateCcw />
          </button>
          <button
            className="primary demo-run"
            type="button"
            data-testid="demo-run-btn"
            disabled={mode !== 'ready'}
            onClick={run}
          >
            <Play /> Run code
          </button>
        </div>
        {won && (
          <div className="success demo-victory" data-testid="demo-victory" role="status">
            <h2>Gate opened</h2>
            <p>
              {current.room.title} is clear in this demo. Enter the dungeon to keep the XP, gear, and
              streak.
            </p>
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
