import { lazy, Suspense, useCallback, useEffect, useEffectEvent, useRef, useState } from 'react'
import { Check, Trophy } from 'lucide-react'
import { getBiome } from '../data/biomes'
import { CAMPAIGN_TRACK, dungeonIndexForRoom, getRoomMeta } from '../data/dungeons'
import { requiresFullEdition } from '../engine/entitlement'
import {
  desktopWindowWidth,
  phoneWindowWidth,
  placeHeroWindow,
  TRACE_HEIGHT,
  type PlacedWindow,
} from '../engine/heroWindow'
import { focusDungeonMap } from '../engine/mapFocus'
import { useGame } from '../game'
import { applyNodeCompletion, calculateBossGrade } from '../engine/progression'
import { spawn, type Frame } from '../engine/dungeon'
import type { QuestNode } from '../types/rpg'
import { DungeonStage, type HeroAnchor } from './DungeonStage'
import { GuestProgressBanner } from './GuestProgressBanner'
import type { CodeEditorHandle } from './CodeEditorPanel'

const CodeEditorPanel = lazy(() => import('./CodeEditorPanel'))
const FullEditionPaywall = lazy(() =>
  import('./FullEditionPaywall').then((mod) => ({ default: mod.FullEditionPaywall })),
)
const commands = [
  [
    'move("right", 4);',
    'Walk 4 tiles, facing right. Use "left", "right", "up" or "down". Stepping on a key picks it up.',
  ],
  [
    'openDoor();',
    'Stand beside the door (not diagonally) after collecting all keys and defeating all guards. Use this last.',
  ],
  ['jump();', 'Leap over a single lava tile in the direction you face. You can also use jump("down").'],
  ['attack();', 'Strike the enemy one tile ahead. To choose a direction, try attack("left").'],
  ['enemyAhead()', 'Returns true if the next tile has an enemy. Try if (enemyAhead()) { attack(); }'],
]
const commandList = 'move  jump  attack  enemyAhead  openDoor'
const empty = { frames: [] as Frame[], index: -1, mode: 'ready' as const }
type Playback = { frames: Frame[]; index: number; mode: 'ready' | 'loading' | 'playing' | 'paused' }
const noAttempt = { mistakes: 0, hintsUsed: 0, revealed: false }

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  const tag = target.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || Boolean(target.closest('.cm-editor, .hero-window'))
}

function currentStatement(code: string, line?: number) {
  if (!line) return ''
  return code.split('\n')[line - 1]?.trim() ?? ''
}

export default function QuestArena({ node }: { node: QuestNode }) {
  const { save, update, play, go, showVictory } = useGame()
  const [trace, setTrace] = useState<Playback>(empty)
  const [fast, setFast] = useState(false)
  const [help, setHelp] = useState<'commands' | 'hint'>()
  const [reward, setReward] = useState<ReturnType<typeof applyNodeCompletion>>()
  const [grade, setGrade] = useState('')
  const [paywall, setPaywall] = useState(false)
  const [editorOpen, setEditorOpen] = useState(false)
  const [focusLine, setFocusLine] = useState<number>()
  const [code, setCode] = useState(() => save.codeDrafts[node.id] ?? node.starter)
  const [anchor, setAnchor] = useState<HeroAnchor>()
  const [windowH, setWindowH] = useState(280)
  const biome = getBiome(dungeonIndexForRoom(node.id))
  const worker = useRef<Worker | null>(null)
  const timeout = useRef(0)
  const editor = useRef<CodeEditorHandle>(null)
  const { frames, index, mode } = trace
  const boss = node.kind === 'boss'
  const attempt = save.bossAttempt ?? noAttempt
  const current = frames[index]
  const cleared = save.completedNodeIds.includes(node.id)
  const busy = mode === 'loading' || mode === 'playing'
  const running = mode === 'loading' || mode === 'playing' || mode === 'paused'
  const failed = current?.action === 'error' && mode === 'ready'
  const mac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
  const viewW = anchor?.viewW ?? (typeof window === 'undefined' ? 1440 : window.innerWidth)
  const viewH = anchor?.viewH ?? (typeof window === 'undefined' ? 800 : Math.max(320, window.innerHeight - 120))
  const phone = viewW <= 520
  const windowW = phone ? phoneWindowWidth(viewW) : desktopWindowWidth(viewW)
  const placed: PlacedWindow = placeHeroWindow({
    heroX: anchor?.x ?? viewW / 2,
    heroTop: anchor?.top ?? viewH / 2,
    heroBottom: anchor?.bottom ?? viewH / 2 + 32,
    windowW,
    windowH: editorOpen ? windowH : failed ? 88 : TRACE_HEIGHT,
    viewW,
    viewH,
  })

  const onAnchor = useCallback((next: HeroAnchor) => setAnchor(next), [])
  const onMeasure = useCallback((height: number) => setWindowH(height), [])

  function stopWorker() {
    clearTimeout(timeout.current)
    worker.current?.terminate()
    worker.current = null
  }
  useEffect(() => stopWorker, [])
  function rewind() {
    stopWorker()
    setTrace(empty)
    setReward(undefined)
    setFocusLine(undefined)
  }
  function openEditor(line?: number) {
    if (busy) return
    setHelp(undefined)
    setFocusLine(line)
    setEditorOpen(true)
  }
  function closeEditor() {
    editor.current?.flush()
    setEditorOpen(false)
    setFocusLine(undefined)
  }
  function run(source: string, step: boolean) {
    if (worker.current) return
    setCode(source)
    setEditorOpen(false)
    setHelp(undefined)
    if (mode === 'paused') {
      setTrace({ ...trace, mode: step ? 'paused' : 'playing', index: step ? index + 1 : index })
      return
    }
    setReward(undefined)
    setTrace({ ...empty, mode: 'loading' })
    function failure() {
      stopWorker()
      setTrace({
        frames: [
          {
            ...spawn(node),
            action: 'error',
            message:
              'The interpreter did not respond. Check your connection or shorten the program and retry.',
            line: 1,
          },
        ],
        index: 0,
        mode: 'ready',
      })
    }
    try {
      const w = new Worker(new URL('../engine/runner.worker.ts', import.meta.url), { type: 'module' })
      worker.current = w
      w.onerror = failure
      w.onmessage = (event: MessageEvent<Frame[]>) => {
        if (worker.current !== w) return
        stopWorker()
        setTrace({ frames: event.data, index: step ? 0 : -1, mode: step ? 'paused' : 'playing' })
      }
      timeout.current = window.setTimeout(failure, 5000)
      w.postMessage({ id: node.id, code: source })
    } catch {
      failure()
    }
  }
  function runCurrent(step = false) {
    const source = editor.current?.getCode() ?? code
    editor.current?.flush()
    run(source, step)
  }
  function stopRun() {
    rewind()
  }
  const finish = useEffectEvent((frame: Frame) => {
    setTrace((t) => ({ ...t, mode: 'ready' }))
    if (frame.action === 'error') {
      play('miss')
      if (boss) update((s) => ({ ...s, bossAttempt: { ...attempt, mistakes: attempt.mistakes + 1 } }))
      return
    }
    if (!frame.opened) return
    const outcome = applyNodeCompletion(save, node.id, node.xpReward, node.badgeReward.id, {
      sourceTitle: node.title,
      chestRarity: boss ? 'legendary' : node.order >= 5 ? 'epic' : 'common',
    })
    if (boss) {
      const { mistakes, hintsUsed } = attempt
      const result = calculateBossGrade(mistakes, hintsUsed)
      setGrade(result)
      const victoryKey = node.id === 'warden' ? CAMPAIGN_TRACK.id : node.id
      const best = save.bossVictories[victoryKey]
      if (!best || 'SABC'.indexOf(result) <= 'SABC'.indexOf(best.grade)) {
        outcome.nextSave.bossVictories = {
          ...save.bossVictories,
          [victoryKey]: {
            trackId: victoryKey,
            grade: result,
            mistakes,
            hintsUsed,
            defeatedAtIso: new Date().toISOString(),
          },
        }
      }
      outcome.nextSave.bossAttempt = undefined
    }
    update(outcome.nextSave)
    setReward(outcome)
    play('win')
  })
  const sound = useEffectEvent(() => play('hit'))
  useEffect(() => {
    if (mode === 'ready' || mode === 'loading') return
    if (current && index === frames.length - 1) {
      const timer = window.setTimeout(() => finish(current), 0)
      return () => window.clearTimeout(timer)
    }
    if (current?.action === 'attack' || current?.message === 'Key collected!') sound()
    if (mode !== 'playing') return
    const timer = window.setTimeout(
      () => setTrace((t) => ({ ...t, index: t.index + 1 })),
      index < 0 ? 70 : fast ? 185 : 385,
    )
    return () => window.clearTimeout(timer)
  }, [current, mode, index, frames, fast])

  function revealHint() {
    if (boss && !attempt.revealed) {
      const spend = save.inventory.hintScrolls > 0
      update((s) => ({
        ...s,
        bossAttempt: { ...attempt, revealed: true, hintsUsed: attempt.hintsUsed + Number(!spend) },
        inventory: { ...s.inventory, hintScrolls: s.inventory.hintScrolls - Number(spend) },
      }))
    }
    setHelp((value) => (value === 'hint' ? undefined : 'hint'))
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const typing = isTypingTarget(event.target)
      if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
        if (typing) return
        event.preventDefault()
        if (mode === 'paused') setTrace({ ...trace, mode: 'playing' })
        else if (!busy) runCurrent()
        return
      }
      if (event.key === 'Escape') {
        if (help) {
          setHelp(undefined)
          return
        }
        if (editorOpen) {
          event.preventDefault()
          closeEditor()
          return
        }
        if (running) {
          event.preventDefault()
          stopRun()
        }
        return
      }
      if (typing) return
      if (event.key === 'e' || event.key === 'E' || event.key === 'Enter') {
        if (event.key === 'Enter' && event.target instanceof HTMLElement) {
          const tag = event.target.tagName
          if (tag === 'BUTTON' || tag === 'A' || event.target.closest('button, a, dialog')) return
        }
        event.preventDefault()
        if (failed && current?.line) openEditor(current.line)
        else openEditor()
        return
      }
      if (event.key === 'h' || event.key === 'H') {
        event.preventDefault()
        revealHint()
        return
      }
      if (event.key === 'r' || event.key === 'R') {
        event.preventDefault()
        rewind()
        return
      }
      if (event.key === ' ' && running) {
        event.preventDefault()
        if (mode === 'playing') setTrace({ ...trace, mode: 'paused' })
        else if (mode === 'paused') setTrace({ ...trace, mode: 'playing' })
        return
      }
      if (event.key === '.' && (mode === 'paused' || mode === 'playing' || mode === 'ready')) {
        event.preventDefault()
        if (mode === 'ready') runCurrent(true)
        else if (mode === 'paused') setTrace({ ...trace, mode: 'paused', index: Math.min(index + 1, frames.length - 1) })
        else setTrace({ ...trace, mode: 'paused' })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const next = getRoomMeta(CAMPAIGN_TRACK.nodes[node.order]?.id ?? '')
  const statement = currentStatement(code, current?.line)
  return (
    <div className="dungeon dungeon-stage-root" data-biome={biome.id}>
      <DungeonStage
        room={node}
        frames={frames}
        index={index}
        fast={fast}
        biome={biome.id}
        onHeroActivate={() => (failed && current?.line ? openEditor(current.line) : openEditor())}
        onAnchor={onAnchor}
      />
      <div className="stage-header">
        <h1>
          Room {node.order} · {node.title} {cleared && <Check className="good" aria-label="Cleared" />}
        </h1>
        <p>
          <span className="stage-dash">—</span> {node.subtitle}
        </p>
      </div>
      <div className="stage-tools">
        <button type="button" className="stage-quiet" onClick={() => setHelp(help === 'commands' ? undefined : 'commands')}>
          Commands
        </button>
        <button type="button" className="stage-quiet" disabled={busy || !!reward} onClick={revealHint}>
          Hint
        </button>
      </div>
      {help && (
        <div className={'stage-pop' + (help === 'hint' ? ' is-hint' : '')} role="dialog" aria-label={help === 'commands' ? 'Dungeon commands' : 'Room hint'}>
          {help === 'commands' ? (
            <>
              {commands.map(([name, desc]) => (
                <div key={name}>
                  <code>{name}</code>
                  <p>{desc}</p>
                </div>
              ))}
            </>
          ) : (
            <>
              <p>{node.hint}</p>
              {boss && (
                <small>
                  {attempt.mistakes} failed runs.{' '}
                  {attempt.revealed
                    ? 'Hint revealed.'
                    : save.inventory.hintScrolls
                      ? 'Hint costs 1 scroll, protecting your grade.'
                      : 'A hint adds one grade penalty.'}
                </small>
              )}
            </>
          )}
        </div>
      )}
      {editorOpen && (
        <Suspense
          fallback={
            <div className="hero-window" style={{ left: placed.left, top: placed.top, width: windowW }} role="status">
              Loading editor…
            </div>
          }
        >
          <CodeEditorPanel
            ref={editor}
            room={node}
            frame={current}
            mode={mode}
            commands={commandList}
            placed={placed}
            width={windowW}
            focusLine={focusLine}
            onRun={run}
            onEdit={(nextCode) => {
              setCode(nextCode)
              if (frames.length) rewind()
            }}
            onClose={closeEditor}
            onMeasure={onMeasure}
          />
        </Suspense>
      )}
      {running && !editorOpen && (
        <div
          className={'run-trace' + (placed.placement === 'below' ? ' is-below' : '')}
          data-testid="run-trace"
          style={{ left: placed.left, top: placed.top, width: Math.min(windowW, Math.max(280, windowW)) }}
        >
          <i className="hero-notch" style={{ left: placed.notchX }} aria-hidden="true" />
          <span className="run-play" aria-hidden="true">
            ▶
          </span>
          <span className="run-line">L{current?.line ?? 1}</span>
          <span className="run-stmt">{mode === 'loading' ? 'Checking…' : statement || current?.message || 'Running'}</span>
          <button type="button" className="run-ctrl" onClick={() => (mode === 'playing' ? setTrace({ ...trace, mode: 'paused' }) : setTrace({ ...trace, mode: 'playing' }))}>
            {mode === 'paused' ? 'Resume' : 'Pause'}
          </button>
          <button
            type="button"
            className="run-ctrl"
            onClick={() =>
              mode === 'paused'
                ? setTrace({ ...trace, mode: 'paused', index: Math.min(index + 1, frames.length - 1) })
                : setTrace({ ...trace, mode: 'paused' })
            }
          >
            Step
          </button>
          <button type="button" className="run-stop" onClick={stopRun}>
            Esc Stop
          </button>
        </div>
      )}
      {failed && !editorOpen && (
        <div
          className={'hero-error' + (placed.placement === 'below' ? ' is-below' : '')}
          data-testid="feedback"
          role="status"
          style={{ left: placed.left, top: placed.top, width: windowW }}
        >
          <i className="hero-notch" style={{ left: placed.notchX }} aria-hidden="true" />
          <p>{current?.message}</p>
          <button type="button" onClick={() => openEditor(current?.line)}>
            E Open hero.ts
          </button>
        </div>
      )}
      {!failed && !running && (
        <div className="sr-feedback" data-testid="feedback" role="status">
          {current?.message ?? 'Ready'}
        </div>
      )}
      {reward && (
        <div className="success panel stack stage-victory" data-testid="quest-victory-banner" role="status">
          <h2>
            <Trophy /> {boss ? 'Dungeon escaped! Grade ' + grade : 'Room cleared!'}
          </h2>
          <p>{node.explanation}</p>
          <small>
            {reward.xpGained
              ? `+${reward.xpGained} XP, +${reward.gemsGained} gems, ${reward.unlockedEquipment.map((item) => item.name).join(', ')}`
              : 'Replay complete, rewards already collected'}
          </small>
          <GuestProgressBanner />
          <div className="row wrap">
            {boss && (
              <button className="primary" onClick={showVictory}>
                Victory card
              </button>
            )}
            {next ? (
              <button
                className={boss ? 'secondary' : 'primary'}
                onClick={() => (requiresFullEdition(next.id) ? setPaywall(true) : go(`room/${next.id}`))}
              >
                Next room
              </button>
            ) : (
              !boss && (
                <button className="primary" onClick={showVictory}>
                  Victory card
                </button>
              )
            )}
            <button className="flat" onClick={() => go('character')}>
              Inspect gear
            </button>
          </div>
        </div>
      )}
      <div className="key-hints" data-testid="key-hints">
        <button type="button" onClick={() => openEditor()}>
          <kbd>E</kbd> Code
        </button>
        <button type="button" onClick={() => runCurrent()}>
          <kbd>{mac ? '⌘↵' : 'Ctrl↵'}</kbd> Run
        </button>
        <button type="button" onClick={rewind}>
          <kbd>R</kbd> Reset
        </button>
        <button type="button" onClick={revealHint}>
          <kbd>H</kbd> Hint
        </button>
        {running && (
          <>
            <button type="button" onClick={() => (mode === 'playing' ? setTrace({ ...trace, mode: 'paused' }) : setTrace({ ...trace, mode: 'playing' }))}>
              <kbd>Space</kbd> {mode === 'paused' ? 'Resume' : 'Pause'}
            </button>
            <button
              type="button"
              onClick={() =>
                mode === 'paused'
                  ? setTrace({ ...trace, mode: 'paused', index: Math.min(index + 1, frames.length - 1) })
                  : setTrace({ ...trace, mode: 'paused' })
              }
            >
              <kbd>.</kbd> Step
            </button>
          </>
        )}
        <button
          type="button"
          className="stage-speed"
          aria-label={`${fast ? '2×' : '1×'} playback speed`}
          aria-pressed={fast}
          onClick={() => setFast(!fast)}
        >
          {fast ? '2×' : '1×'}
        </button>
      </div>
      {paywall && (
        <Suspense fallback={<p role="status">Opening the Frontier Gate…</p>}>
          <FullEditionPaywall
            close={() => setPaywall(false)}
            backToDungeon3={() => {
              setPaywall(false)
              focusDungeonMap(3)
              go('path')
            }}
            exploreMaps={() => {
              setPaywall(false)
              focusDungeonMap(4)
              go('path')
            }}
          />
        </Suspense>
      )}
    </div>
  )
}
