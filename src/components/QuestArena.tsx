import { lazy, Suspense, useEffect, useEffectEvent, useRef, useState } from 'react'
import { ArrowRight, BookOpen, Check, Lightbulb, Terminal, Trophy } from 'lucide-react'
import { getBiome } from '../data/biomes'
import { CAMPAIGN_TRACK, dungeonIndexForRoom, getRoomMeta } from '../data/dungeons'
import { requiresFullEdition } from '../engine/entitlement'
import { focusDungeonMap } from '../engine/mapFocus'
import { useGame } from '../game'
import { applyNodeCompletion, calculateBossGrade } from '../engine/progression'
import { spawn, type Frame } from '../engine/dungeon'
import type { QuestNode } from '../types/rpg'
import { DungeonBoard } from './DungeonBoard'
import { GuestProgressBanner } from './GuestProgressBanner'
import { Dialog } from './UI'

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
const empty = { frames: [] as Frame[], index: -1, mode: 'ready' as const }
type Playback = { frames: Frame[]; index: number; mode: 'ready' | 'loading' | 'playing' | 'paused' }
const noAttempt = { mistakes: 0, hintsUsed: 0, revealed: false }

export default function QuestArena({ node }: { node: QuestNode }) {
  const { save, update, play, progress, go, showVictory } = useGame()
  const [trace, setTrace] = useState<Playback>(empty)
  const [fast, setFast] = useState(false)
  const [help, setHelp] = useState<'commands' | 'hint' | 'lesson'>()
  const [reward, setReward] = useState<ReturnType<typeof applyNodeCompletion>>()
  const [grade, setGrade] = useState('')
  const [paywall, setPaywall] = useState(false)
  const biome = getBiome(dungeonIndexForRoom(node.id))
  const worker = useRef<Worker | null>(null)
  const timeout = useRef(0)
  const board = useRef<HTMLDivElement>(null)
  const { frames, index, mode } = trace
  const boss = node.kind === 'boss'
  const attempt = save.bossAttempt ?? noAttempt
  const current = frames[index]
  const cleared = save.completedNodeIds.includes(node.id)
  const busy = mode === 'loading' || mode === 'playing'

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
  }
  function run(code: string, step: boolean) {
    if (worker.current) return
    if (window.matchMedia('(max-width: 850px)').matches) {
      const active = document.activeElement
      if (active instanceof HTMLElement && active.isContentEditable) active.blur()
      board.current?.scrollIntoView({ block: 'nearest' })
    }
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
      w.postMessage({ id: node.id, code })
    } catch {
      failure()
    }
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
    setHelp('hint')
  }
  const next = getRoomMeta(CAMPAIGN_TRACK.nodes[node.order]?.id ?? '')
  return (
    <div className="dungeon" data-biome={biome.id}>
      <div className="between room-title">
        <div>
          <p className="eyebrow">
            TypeScript <span>/</span> {biome.name} <span>/</span> Room {String(node.order).padStart(2, '0')} of{' '}
            {String(progress.totalNodes).padStart(2, '0')}
          </p>
          <h1>
            {node.title} {cleared && <Check className="good" aria-label="Cleared" />}
          </h1>
        </div>
        <div className="row">
          <button className="flat" onClick={() => setHelp('commands')}>
            <BookOpen />
            Commands
          </button>
          <button className="secondary" disabled={busy || !!reward} onClick={revealHint}>
            <Lightbulb className="gold" />
            Hint
          </button>
        </div>
      </div>
      <div className="mission">
        <strong>{node.concept}</strong>
        <p>{node.subtitle}</p>
        {!cleared && <b className="gold">+{node.xpReward * (save.activeXpBoost ? 2 : 1)} XP</b>}
      </div>
      <div className="playfield">
        <div ref={board} className="board-wrap">
          <DungeonBoard
            room={node}
            frames={frames}
            index={index}
            reset={rewind}
            fast={fast}
            toggleSpeed={() => setFast(!fast)}
            biome={biome.id}
          />
        </div>
        <div className="workspace-stack">
          <Suspense
            fallback={
              <div className="console panel" role="status">
                <div className="toolbar">
                  <span>
                    <b className="ts">TS</b> escape.ts
                  </span>
                </div>
                <div className="source">
                  <pre>{save.codeDrafts[node.id] ?? node.starter}</pre>
                </div>
                <div className="control-bar row">Loading editor…</div>
              </div>
            }
          >
            <CodeEditorPanel
              room={node}
              frame={current}
              mode={mode}
              onRun={run}
              onPause={() => setTrace({ ...trace, mode: 'paused' })}
              onEdit={() => {
                if (frames.length) rewind()
              }}
            />
          </Suspense>
          {!reward ? (
            <div className="lesson panel">
              <div className="between">
                <h2>
                  <Terminal /> {node.concept}
                </h2>
                <button className="flat" onClick={() => setHelp('lesson')}>
                  Example <ArrowRight />
                </button>
              </div>
              <p>{node.tip}</p>
              {boss && (
                <small>
                  {attempt.mistakes} failed runs ·{' '}
                  {attempt.revealed
                    ? 'Hint revealed'
                    : save.inventory.hintScrolls
                      ? 'Hint costs 1 scroll, protecting your grade.'
                      : 'A hint adds one grade penalty.'}
                </small>
              )}
            </div>
          ) : (
            <div className="success panel stack" data-testid="quest-victory-banner" role="status">
              <h2>
                <Trophy /> {boss ? 'Dungeon escaped! Grade ' + grade : 'Room cleared!'}
              </h2>
              <p>{node.explanation}</p>
              <small>
                {reward.xpGained
                  ? `+${reward.xpGained} XP · +${reward.gemsGained} gems · ${reward.unlockedEquipment.map((item) => item.name).join(', ')}`
                  : 'Replay complete · Rewards already collected'}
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
                    Next room <ArrowRight />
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
        </div>
      </div>
      {help && (
        <Dialog
          title={help === 'commands' ? 'Dungeon commands' : help === 'lesson' ? node.concept : 'Room hint'}
          close={() => setHelp(undefined)}
        >
          {help === 'commands' ? (
            <>
              {commands.map(([name, desc]) => (
                <div key={name}>
                  <code>{name}</code>
                  <p>{desc}</p>
                </div>
              ))}
              <small>
                You start facing right. This guided TypeScript subset supports variables, objects, unions,
                arrays, functions, classes, and safe error handling. It does not run arbitrary JavaScript.
              </small>
            </>
          ) : help === 'hint' ? (
            <p>{node.hint}</p>
          ) : (
            <>
              <p>{node.tip}</p>
              <pre>
                <code>{examples[node.lesson] ?? node.tip}</code>
              </pre>
            </>
          )}
        </Dialog>
      )}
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

const examples: Record<string, string> = {
  calls: 'move("up", 2);\nopenDoor();',
  sequence: 'move("right", 1);\njump();\nattack();',
  types: 'const distance: number = 2;\nmove("left", distance);',
  loop: 'for (let i = 0; i < 2; i++) {\n  move("right", 1);\n}',
  condition: 'if (enemyAhead()) {\n  attack();\n}',
  function: 'function walk(n: number): void {\n  move("right", n);\n}\nwalk(3);',
  array: 'const path: Direction[] = ["up", "left"];\nfor (const dir of path) {\n  move(dir, 1);\n}',
}
