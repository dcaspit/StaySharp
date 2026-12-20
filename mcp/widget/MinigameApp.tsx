import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { useApp, useHostStyleVariables, type App } from '@modelcontextprotocol/ext-apps/react'
import type { Frame } from '../../src/engine/dungeon.ts'
import {
  STAYSHARP_WEB_URL,
  evaluateRoomSolution,
  getDefaultFreeRoom,
  getFreeRoomById,
  getFreeRooms,
  getNextFreeRoom,
  getRandomFreeRoom,
  serializeRoomPayload,
  serializeRoomSummary,
  type MinigameRoomPayload,
  type MinigameRoomSummary,
  type RoomEvaluationResult,
} from '../rooms.ts'
import { MiniBoard } from './MiniBoard.tsx'

type Mode = 'ready' | 'running' | 'playing' | 'paused'

interface HostBridgeProps {
  onAppReady: (app: App | null) => void
  onRoomFromHost: (room: MinigameRoomPayload, rooms?: MinigameRoomSummary[]) => void
}

function McpHostBridge({ onAppReady, onRoomFromHost }: HostBridgeProps) {
  const onRoomRef = useRef(onRoomFromHost)

  useEffect(() => {
    onRoomRef.current = onRoomFromHost
  }, [onRoomFromHost])

  const { app, isConnected } = useApp({
    appInfo: { name: 'staysharp-minigame-widget', version: '0.1.0' },
    capabilities: {},
    onAppCreated: (createdApp) => {
      createdApp.ontoolresult = (result) => {
        const structured = result.structuredContent as
          | { room?: MinigameRoomPayload; rooms?: MinigameRoomSummary[] }
          | undefined
        if (structured?.room) {
          onRoomRef.current(structured.room, structured.rooms)
        }
      }
    },
  })

  useHostStyleVariables(app, app?.getHostContext())

  useEffect(() => {
    onAppReady(isConnected ? app : null)
  }, [app, isConnected, onAppReady])

  return null
}

const DEFAULT_ROOMS = getFreeRooms().map(serializeRoomSummary)
const DEFAULT_ROOM = serializeRoomPayload(getDefaultFreeRoom())

function isEmbeddedInIframe(): boolean {
  try {
    return typeof window !== 'undefined' && window.parent !== window
  } catch {
    return false
  }
}

export function MinigameApp() {
  const [hostApp, setHostApp] = useState<App | null>(null)
  const [rooms, setRooms] = useState<MinigameRoomSummary[]>(DEFAULT_ROOMS)
  const [room, setRoom] = useState<MinigameRoomPayload>(DEFAULT_ROOM)
  const [code, setCode] = useState<string>(DEFAULT_ROOM.starter)
  const [frames, setFrames] = useState<Frame[]>([])
  const [index, setIndex] = useState(-1)
  const [mode, setMode] = useState<Mode>('ready')
  const [fast, setFast] = useState(false)
  const [showHint, setShowHint] = useState(false)
  const [streak, setStreak] = useState(0)
  const [clearedIds, setClearedIds] = useState<string[]>([])
  const [lastResult, setLastResult] = useState<RoomEvaluationResult | null>(null)
  const [scrollTop, setScrollTop] = useState(0)
  const pendingResultRef = useRef<RoomEvaluationResult | null>(null)

  const inIframe = isEmbeddedInIframe()
  const frame = frames[index]
  const lines = code.split('\n')
  const activeLine = frame?.line ?? 0
  const isErrorFrame = frame?.action === 'error'
  const won = Boolean(lastResult?.passed && mode === 'ready' && index === frames.length - 1 && frames.length > 0)
  const busy = mode === 'running' || mode === 'playing'

  function applyRoom(nextRoom: MinigameRoomPayload, nextRooms?: MinigameRoomSummary[]) {
    if (nextRooms && nextRooms.length > 0) setRooms(nextRooms)
    setRoom(nextRoom)
    setCode(nextRoom.starter)
    setFrames([])
    setIndex(-1)
    setMode('ready')
    setShowHint(false)
    setLastResult(null)
    pendingResultRef.current = null
  }

  function rewind() {
    setFrames([])
    setIndex(-1)
    setMode('ready')
    setLastResult(null)
    pendingResultRef.current = null
  }

  async function switchRoom(params: { roomId?: string; random?: boolean; excludeRoomId?: string }) {
    if (hostApp) {
      try {
        const res = await hostApp.callServerTool({
          name: 'start_room',
          arguments: params,
        })
        const structured = res.structuredContent as
          | { room?: MinigameRoomPayload; rooms?: MinigameRoomSummary[] }
          | undefined
        if (structured?.room) {
          applyRoom(structured.room, structured.rooms)
          return
        }
      } catch {
        // Fall back to local room catalog below.
      }
    }

    const chosen = params.roomId
      ? (getFreeRoomById(params.roomId) ?? getDefaultFreeRoom())
      : params.random
        ? getRandomFreeRoom(params.excludeRoomId)
        : getDefaultFreeRoom()
    applyRoom(serializeRoomPayload(chosen))
  }

  async function runCode(stepMode = false) {
    if (mode === 'running' || mode === 'playing') return

    if (mode === 'paused' && frames.length > 0) {
      if (stepMode) {
        const nextIdx = Math.min(index + 1, frames.length - 1)
        setIndex(nextIdx)
        if (nextIdx >= frames.length - 1) {
          setMode('ready')
          finalizeRun(pendingResultRef.current)
        }
      } else {
        setMode('playing')
      }
      return
    }

    setMode('running')
    setFrames([])
    setIndex(-1)
    setLastResult(null)

    let evalResult: RoomEvaluationResult | null = null

    if (hostApp) {
      try {
        const toolRes = await hostApp.callServerTool({
          name: 'submit_solution',
          arguments: { roomId: room.id, code },
        })
        const structured = toolRes.structuredContent as unknown as RoomEvaluationResult | undefined
        if (structured && Array.isArray(structured.frames)) {
          evalResult = structured
        }
      } catch {
        // Fall back to local evaluation below.
      }
    }

    if (!evalResult) {
      evalResult = evaluateRoomSolution(room.id, code)
    }

    pendingResultRef.current = evalResult
    setFrames(evalResult.frames)

    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (!stepMode && prefersReduced) {
      setIndex(Math.max(0, evalResult.frames.length - 1))
      setMode('ready')
      finalizeRun(evalResult)
      return
    }

    if (stepMode) {
      setIndex(0)
      if (evalResult.frames.length <= 1) {
        setMode('ready')
        finalizeRun(evalResult)
      } else {
        setMode('paused')
      }
    } else {
      setIndex(0)
      if (evalResult.frames.length <= 1) {
        setMode('ready')
        finalizeRun(evalResult)
      } else {
        setMode('playing')
      }
    }
  }

  function finalizeRun(result: RoomEvaluationResult | null) {
    if (!result) return
    setLastResult(result)
    if (result.passed) {
      setStreak((prev) => prev + 1)
      setClearedIds((prev) => (prev.includes(result.roomId) ? prev : [...prev, result.roomId]))
      if (hostApp) {
        hostApp
          .updateModelContext({
            content: [
              {
                type: 'text',
                text: `Player cleared StaySharp room "${result.roomTitle}" (${result.roomId}) in ${result.steps} steps.`,
              },
            ],
          })
          .catch(() => {})
      }
    } else {
      setStreak(0)
    }
  }

  const onPlaybackFinished = useEffectEvent(() => {
    setMode('ready')
    finalizeRun(pendingResultRef.current)
  })

  useEffect(() => {
    if (mode !== 'playing') return
    if (index >= frames.length - 1) {
      const doneTimer = window.setTimeout(() => {
        onPlaybackFinished()
      }, 90)
      return () => window.clearTimeout(doneTimer)
    }
    const timer = window.setTimeout(
      () => setIndex((prev) => prev + 1),
      fast ? 95 : 210,
    )
    return () => window.clearTimeout(timer)
  }, [mode, index, frames.length, fast])

  function handleNextRoom() {
    const next = getNextFreeRoom(room.id)
    void switchRoom({ roomId: next.id })
  }

  function handleOpenFullGame(event: React.MouseEvent<HTMLAnchorElement>) {
    if (!hostApp) return
    event.preventDefault()
    hostApp.openLink({ url: STAYSHARP_WEB_URL }).catch(() => {
      window.open(STAYSHARP_WEB_URL, '_blank', 'noopener,noreferrer')
    })
  }

  const dungeonGroups = [1, 2, 3].map((dungeonIndex) => ({
    dungeonIndex,
    rooms: rooms.filter((r) => r.dungeonIndex === dungeonIndex),
  }))

  return (
    <div className="ss-shell" data-testid="staysharp-minigame">
      {inIframe && <McpHostBridge onAppReady={setHostApp} onRoomFromHost={applyRoom} />}

      <header className="ss-header">
        <div className="ss-brand-row">
          <span className="ss-logo">StaySharp</span>
          <span className="ss-badge">Minigame</span>
          <span className="ss-streak" data-testid="mini-streak" title="Consecutive clears this session">
            Streak: {streak} · {clearedIds.length}/{rooms.length}
          </span>
        </div>

        <div className="ss-controls">
          <select
            aria-label="Select dungeon room"
            className="ss-select"
            data-testid="room-select"
            value={room.id}
            onChange={(event) => void switchRoom({ roomId: event.target.value })}
          >
            {dungeonGroups.map((group) => (
              <optgroup
                key={group.dungeonIndex}
                label={`Dungeon ${group.dungeonIndex}: ${group.rooms[0]?.dungeonName ?? ''}`}
              >
                {group.rooms.map((item) => (
                  <option key={item.id} value={item.id}>
                    {clearedIds.includes(item.id) ? '✓ ' : ''}#{item.order} {item.title}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>

          <button
            type="button"
            data-testid="random-room-btn"
            onClick={() => void switchRoom({ random: true, excludeRoomId: room.id })}
            title="Pick a random room"
          >
            Random
          </button>

          <button
            type="button"
            data-testid="skip-room-btn"
            onClick={handleNextRoom}
            title="Skip to next room"
          >
            Next
          </button>
        </div>
      </header>

      <section className="ss-brief">
        <div className="ss-brief-title">
          <h1 data-testid="room-title">
            #{room.order} {room.title}
          </h1>
          <span className="ss-concept">{room.concept}</span>
          {room.kind === 'boss' && <span className="ss-boss-tag">Boss</span>}
        </div>
        <button
          type="button"
          className="ghost"
          data-testid="hint-toggle-btn"
          aria-expanded={showHint}
          onClick={() => setShowHint((prev) => !prev)}
        >
          {showHint ? 'Hide hint' : 'Hint'}
        </button>
        <p className="ss-subtitle">{room.subtitle}</p>
      </section>

      {showHint && (
        <div className="ss-hint-box" data-testid="hint-panel">
          <div>
            <strong>Tip:</strong> {room.tip}
          </div>
          <div>
            <strong>Route hint:</strong> {room.hint}
          </div>
          <div>
            <strong>Commands:</strong>{' '}
            <code>move(dir, steps)</code> · <code>jump(dir?)</code> · <code>attack(dir?)</code> ·{' '}
            <code>enemyAhead()</code> · <code>openDoor()</code>
          </div>
        </div>
      )}

      <main className="ss-main">
        <MiniBoard
          room={room}
          frames={frames}
          index={index}
          fast={fast}
          onToggleSpeed={() => setFast((prev) => !prev)}
          onRewind={rewind}
        />

        <div className="ss-card">
          <div className="ss-card-top">
            <strong>escape.ts</strong>
            <span style={{ color: 'var(--ss-muted)', fontSize: '11px' }}>
              {frames.length > 0 ? `Step ${Math.max(index + 1, 0)}/${frames.length}` : 'Ctrl/Cmd + Enter'}
            </span>
          </div>

          <div className="ss-editor-wrap">
            <div
              className="ss-gutter"
              aria-hidden="true"
              style={{ transform: `translateY(-${scrollTop}px)` }}
            >
              {lines.map((_, lineIdx) => {
                const lineNumber = lineIdx + 1
                const cls =
                  activeLine === lineNumber ? (isErrorFrame ? 'is-error' : 'is-active') : undefined
                return (
                  <span key={lineNumber} className={cls}>
                    {lineNumber}
                  </span>
                )
              })}
            </div>
            <textarea
              className="ss-textarea"
              data-testid="mini-editor"
              aria-label="TypeScript solution editor"
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              value={code}
              onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
              onChange={(event) => {
                setCode(event.target.value)
                if (frames.length > 0) rewind()
              }}
              onKeyDown={(event) => {
                if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
                  event.preventDefault()
                  void runCode(false)
                }
              }}
            />
          </div>

          <div className="ss-editor-actions">
            <div className="ss-action-group">
              <button
                type="button"
                data-testid="reset-code-btn"
                onClick={() => {
                  setCode(room.starter)
                  rewind()
                }}
              >
                Reset
              </button>
              <button
                type="button"
                data-testid="step-code-btn"
                disabled={busy}
                onClick={() => void runCode(true)}
              >
                Step
              </button>
            </div>

            <button
              type="button"
              className="primary"
              data-testid="run-code-btn"
              disabled={busy}
              onClick={() => void runCode(false)}
            >
              {mode === 'paused' ? 'Resume' : busy ? 'Running…' : 'Run code'}
            </button>
          </div>

          {won && lastResult && (
            <div className="ss-victory" data-testid="mini-victory" role="status">
              <div>
                <strong>Room cleared!</strong> +{lastResult.xpReward} XP · {lastResult.steps} steps
              </div>
              <button
                type="button"
                className="primary"
                data-testid="victory-next-btn"
                onClick={handleNextRoom}
              >
                Next room
              </button>
            </div>
          )}
        </div>
      </main>

      <footer className="ss-footer">
        <span>Handwritten TypeScript · Dungeons 1–3 ({rooms.length} free rooms)</span>
        <a
          className="ss-link"
          href={STAYSHARP_WEB_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleOpenFullGame}
          data-testid="full-game-link"
        >
          Play full 70-room campaign ↗
        </a>
      </footer>
    </div>
  )
}
