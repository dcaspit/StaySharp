import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, KeyRound, Pause, Play, RotateCcw, Swords, Terminal } from 'lucide-react'
import { Dungeon, spawn, type Direction, type Frame } from '../engine/dungeon'
import { useGame } from '../game'
import type { QuestNode } from '../types/rpg'
import { HeroSprite, MonsterSprite } from './Sprites'

interface ShowcaseStep {
  dir: Direction
  dist: number
  leap?: boolean
}

const SHOWCASE_ROOM: QuestNode = {
  id: 'hero-gauntlet',
  order: 7,
  kind: 'boss',
  title: 'Obsidian Gauntlet',
  concept: 'Loops, jumps & boss combat',
  lesson: 'array',
  xpReward: 360,
  subtitle: '',
  tip: '',
  hint: '',
  explanation: '',
  starter: '',
  mapPosition: { x: 0, y: 0 },
  badgeReward: { id: 'hero', name: 'Hero', description: '', icon: 'crown', rarity: 'legendary' },
  tiles: [
    '###########',
    '#S.M~K.M..#',
    '####~##.###',
    '##..###K.##',
    '##..##~~~##',
    '##DW.K...##',
    '###....####',
    '###########',
  ],
}

const PLAN: ShowcaseStep[] = [
  { dir: 'right', dist: 1, leap: true },
  { dir: 'right', dist: 1 },
  { dir: 'down', dist: 2, leap: true },
  { dir: 'left', dist: 3 },
]

// Concise, challenging TypeScript program whose line numbers match the live interpreter trace.
const CODE_LINES: { line: number; tokens: [string, string][] }[] = [
  {
    line: 1,
    tokens: [
      ['kw', 'type '],
      ['ty', 'Step'],
      ['op', ' = { '],
      ['id', 'dir'],
      ['op', ': '],
      ['ty', 'Direction'],
      ['op', '; '],
      ['id', 'dist'],
      ['op', ': '],
      ['ty', 'number'],
      ['op', '; '],
      ['id', 'leap'],
      ['op', '?: '],
      ['ty', 'boolean'],
      ['op', ' };'],
    ],
  },
  {
    line: 2,
    tokens: [
      ['kw', 'const '],
      ['id', 'plan'],
      ['op', ': '],
      ['ty', 'Step'],
      ['op', '[] = ['],
      ['op', '{ '],
      ['str', '"right"'],
      ['op', ', '],
      ['num', '1'],
      ['op', ', leap: '],
      ['kw', 'true'],
      ['op', ' }, '],
      ['cm', '/* ×4 */'],
      ['op', '];'],
    ],
  },
  {
    line: 3,
    tokens: [
      ['kw', 'for '],
      ['op', '('],
      ['kw', 'const '],
      ['op', '{ '],
      ['id', 'dir'],
      ['op', ', '],
      ['id', 'dist'],
      ['op', ', '],
      ['id', 'leap'],
      ['op', ' } '],
      ['kw', 'of '],
      ['id', 'plan'],
      ['op', ') {'],
    ],
  },
  {
    line: 4,
    tokens: [
      ['op', '  '],
      ['fn', 'move'],
      ['op', '('],
      ['id', 'dir'],
      ['op', ', '],
      ['id', 'dist'],
      ['op', ');'],
    ],
  },
  {
    line: 5,
    tokens: [
      ['op', '  '],
      ['kw', 'if '],
      ['op', '('],
      ['fn', 'enemyAhead'],
      ['op', '()) { '],
      ['fn', 'attack'],
      ['op', '(); '],
      ['fn', 'move'],
      ['op', '('],
      ['id', 'dir'],
      ['op', ', '],
      ['num', '1'],
      ['op', '); }'],
    ],
  },
  {
    line: 6,
    tokens: [
      ['op', '  '],
      ['kw', 'if '],
      ['op', '('],
      ['id', 'leap'],
      ['op', ') '],
      ['fn', 'jump'],
      ['op', '();'],
    ],
  },
  {
    line: 7,
    tokens: [['op', '}']],
  },
  {
    line: 8,
    tokens: [
      ['fn', 'openDoor'],
      ['op', '();'],
    ],
  },
]

interface ShowcaseFrame extends Frame {
  badge?: string
  pass: number
  cmd: string
}

function buildShowcaseFrames(): ShowcaseFrame[] {
  const dungeon = new Dungeon(SHOWCASE_ROOM)
  const meta: { badge?: string; pass: number; cmd: string }[] = []

  const snapshotMeta = (pass: number, cmd: string, badge?: string) => {
    while (meta.length < dungeon.frames.length) {
      const f = dungeon.frames[meta.length]
      let autoBadge = badge
      if (!autoBadge && f.message === 'Key collected!') autoBadge = '+1 KEY'
      if (!autoBadge && f.action === 'jump') autoBadge = 'LEAP'
      if (!autoBadge && f.message === 'Guard defeated!') autoBadge = 'SLASH!'
      if (!autoBadge && f.message === 'The Warden falls!') autoBadge = 'BOSS SLAIN!'
      if (!autoBadge && f.action === 'openDoor') autoBadge = 'ESCAPED!'
      meta.push({ pass, cmd, badge: autoBadge })
    }
  }

  PLAN.forEach((step, idx) => {
    const pass = idx + 1
    dungeon.variables = [
      `pass=${pass}/4`,
      `dir="${step.dir}"`,
      `dist=${step.dist}`,
      `leap=${Boolean(step.leap)}`,
    ]
    dungeon.move(4, step.dir, step.dist)
    snapshotMeta(pass, `move("${step.dir}", ${step.dist})`)

    const found = dungeon.enemyAhead(5)
    snapshotMeta(pass, `enemyAhead() → ${found}`)

    if (found) {
      dungeon.attack(5, step.dir)
      snapshotMeta(pass, `attack("${step.dir}")`)
      dungeon.move(5, step.dir, 1)
      snapshotMeta(pass, `move("${step.dir}", 1)`)
    }

    if (step.leap) {
      dungeon.move(6, step.dir, 1, true)
      snapshotMeta(pass, `jump("${step.dir}")`)
    }
  })

  dungeon.variables = ['keys=3/3', 'foes=3/3', 'gate="unlocked"']
  dungeon.open(8)
  snapshotMeta(4, 'openDoor()')

  return dungeon.frames.map((frame, i) => ({
    ...frame,
    ...meta[i],
  }))
}

function texture(index: number) {
  return { backgroundPosition: `${((index % 4) * 100) / 3}% ${Math.floor(index / 4) * 25}%` }
}

function terrain(x: number, y: number) {
  const tile = SHOWCASE_ROOM.tiles[y][x]
  const seed = (x * 31 + y * 47 + x * y * 11 + SHOWCASE_ROOM.order * 13) % 37
  if (tile === '~') return 12 + (seed % 2)
  if (tile !== '#') return 8 + (seed % 4)
  const below = SHOWCASE_ROOM.tiles[y + 1]?.[x]
  if (below && below !== '#') return x % 4 === 2 ? 5 : seed % 5 === 1 ? 7 : seed % 2 ? 6 : 4
  return seed % 11 === 0 ? 2 : seed % 7 === 0 ? 1 : seed % 9 === 0 ? 3 : 0
}

const TOTAL_KEYS = SHOWCASE_ROOM.tiles.join('').split('K').length - 1
const TOTAL_GUARDS = SHOWCASE_ROOM.tiles.join('').split(/[MW]/).length - 1

function frameDelay(frame: ShowcaseFrame | undefined) {
  if (!frame) return 650
  if (frame.action === 'attack') return 560
  if (frame.action === 'jump') return 520
  if (frame.action === 'check') return 360
  return 340
}

export function HeroDiorama() {
  const { save, progress } = useGame()
  const frames = useMemo(() => buildShowcaseFrames(), [])
  const containerRef = useRef<HTMLDivElement>(null)
  const hasStarted = useRef(false)
  const [reducedMotion, setReducedMotion] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const [playing, setPlaying] = useState(
    () => !reducedMotion && typeof IntersectionObserver === 'undefined',
  )
  // -1 represents the initial spawn frame before step 0 begins
  const [index, setIndex] = useState(() => (reducedMotion ? frames.length - 1 : -1))
  const finished = index >= frames.length - 1

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => {
      setReducedMotion(mq.matches)
      if (mq.matches) setPlaying(false)
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    const el = containerRef.current
    if (!el || reducedMotion || hasStarted.current || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          hasStarted.current = true
          setPlaying(true)
          observer.disconnect()
        }
      },
      { threshold: 0.25 },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [reducedMotion])

  useEffect(() => {
    if (!playing || finished) return
    const current = index >= 0 ? frames[index] : undefined
    const timer = window.setTimeout(() => {
      setIndex((prev) => {
        const next = Math.min(prev + 1, frames.length - 1)
        if (next >= frames.length - 1) setPlaying(false)
        return next
      })
    }, frameDelay(current))
    return () => window.clearTimeout(timer)
  }, [playing, finished, index, frames])

  function replay() {
    setIndex(-1)
    setPlaying(true)
  }

  const frame = index >= 0 ? frames[index] : undefined
  const board = frame ?? spawn(SHOWCASE_ROOM)
  const trail = useMemo(
    () => new Set(index >= 0 ? frames.slice(0, index).map((f) => `${f.x},${f.y}`) : []),
    [frames, index],
  )
  const activeLine = frame?.line ?? 2
  const actionKind = frame?.action ?? 'ready'

  return (
    <div className="diorama" ref={containerRef} data-testid="hero-diorama">
      <div className="diorama-shadow" aria-hidden="true" />
      <div className="diorama-frame">
        <div className="diorama-top">
          <div className="diorama-counters">
            <span className="gold">
              <KeyRound /> {board.keys}/{TOTAL_KEYS}
            </span>
            <span className="diorama-foe-count">
              <Swords /> {board.guards}/{TOTAL_GUARDS}
            </span>
          </div>
          <div className="diorama-live">
            {finished ? (
              <button
                type="button"
                className="diorama-replay"
                aria-label="Replay level simulation"
                onClick={replay}
              >
                <RotateCcw /> Replay
              </button>
            ) : (
              <>
                <span className={'diorama-dot' + (playing ? ' is-live' : '')} aria-hidden="true" />
                <span>{playing ? 'Live' : 'Paused'}</span>
                <button
                  type="button"
                  className="diorama-toggle"
                  aria-label={playing ? 'Pause level simulation' : 'Play level simulation'}
                  title={playing ? 'Pause simulation' : 'Resume simulation'}
                  onClick={() => setPlaying((p) => !p)}
                >
                  {playing ? <Pause /> : <Play />}
                </button>
              </>
            )}
          </div>
        </div>

        <div className="diorama-board" aria-hidden="true">
          {board.tiles.flatMap((row, y) =>
            [...row].map((ch, x) => {
              const tile = terrain(x, y)
              const cls =
                tile === 5
                  ? 'torch'
                  : tile === 2 || tile === 7
                    ? 'crystal'
                    : tile >= 12
                      ? 'lava'
                      : tile >= 8
                        ? 'floor'
                        : ''
              const pos = `${x},${y}`
              return (
                <div key={pos} className={'stone ' + cls} style={texture(tile)}>
                  {trail.has(pos) && <i className="footprint" />}
                  {ch === 'D' && (
                    <div
                      className={'stone door' + (board.opened ? ' open' : '')}
                      style={texture(board.opened ? 15 : 14)}
                    />
                  )}
                  {ch === 'K' && <div className="stone key" style={texture(16)} />}
                  {(ch === 'M' || ch === 'W') && (
                    <MonsterSprite
                      className="foe"
                      size={44}
                      sprite={ch === 'W' ? 'lord-jank' : 'async-imp'}
                    />
                  )}
                </div>
              )
            }),
          )}

          <div
            data-testid="diorama-hero"
            data-position={`${board.x},${board.y}`}
            className={
              'explorer diorama-explorer is-' + actionKind + (index === -1 ? ' is-reset' : '')
            }
            style={{
              left: `${(board.x * 100) / 11}%`,
              top: `${(board.y * 100) / 8}%`,
            }}
          >
            <div key={index} className={frame?.action}>
              <HeroSprite size={54} level={progress.level} equippedGear={save.equippedGear} />
              <ChevronDown className={'direction ' + board.facing} />
              {frame?.action === 'attack' && (
                <span className={'diorama-slash dir-' + board.facing} aria-hidden="true" />
              )}
              {frame?.badge && (
                <span className={'diorama-callout is-' + actionKind}>{frame.badge}</span>
              )}
            </div>
          </div>
        </div>

        <div className="diorama-runner" aria-label="Live TypeScript interpreter preview">
          <div className="diorama-runner-bar">
            <span className="diorama-file">
              <Terminal /> gauntlet.ts
            </span>
            <span className={'diorama-cmd is-' + actionKind}>
              {frame ? frame.cmd : 'spawn(1, 1)'}
            </span>
          </div>

          <div className="diorama-code" aria-hidden="true">
            {CODE_LINES.map(({ line, tokens }) => {
              const isActive = line === activeLine
              return (
                <div
                  key={line}
                  className={
                    'diorama-code-line' + (isActive ? ' is-active is-' + actionKind : '')
                  }
                >
                  <span className="diorama-ln">{line}</span>
                  <code>
                    {tokens.map(([kind, text], ti) => (
                      <span key={ti} className={'tok-' + kind}>
                        {text}
                      </span>
                    ))}
                  </code>
                </div>
              )
            })}
          </div>

          <div className="diorama-watch">
            <span className={'diorama-line-tag is-' + actionKind}>
              {frame ? `L${frame.line}` : 'INIT'}
            </span>
            <div className="diorama-vars">
              {(frame?.variables ?? ['pass=0/4', 'keys=0/3']).slice(0, 3).map((v) => (
                <code key={v}>{v}</code>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
