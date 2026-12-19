import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import {
  ArrowRight,
  Check,
  ChevronRight,
  Flag,
  Flame,
  FlaskConical,
  List,
  LockKeyhole,
  Map,
  PackageOpen,
  Skull,
  Swords,
} from 'lucide-react'
import { DEFAULT_TRACK as track } from '../data/tracks'
import { getEquipmentUnlockedByNode } from '../data/equipment'
import { getLocalDateKey, questGems } from '../engine/progression'
import { preference, remember, useGame } from '../game'
import type { QuestNode } from '../types/rpg'
import { Dialog } from './UI'
import { HeroSprite, MonsterSprite } from './Sprites'

const compact = [
  [12, 78],
  [37, 66],
  [63, 81],
  [88, 65],
  [66, 42],
  [39, 29],
  [13, 44],
]
const points = track.nodes.map(({ mapPosition: { x, y } }) => [x, y])
function trail(coords: number[][]) {
  return coords
    .map(([x, y], i) => {
      if (!i) return `M ${x} ${y}`
      const [a, b] = coords[i - 1]
      return `C ${(x + a) / 2} ${b} ${(x + a) / 2} ${y} ${x} ${y}`
    })
    .join(' ')
}

// Remember the last map position, not intermediate quest screens. The marker
// travels only on return after progress, never when switching to list view.
let lastIsland = 0
function PlayerMarker({ order }: { order: number }) {
  const { progress, save } = useGame()
  const marker = useRef<HTMLDivElement>(null)
  const index = order - 1
  const [x, y] = points[index]
  const [cx, cy] = compact[index] ?? points[index]
  useLayoutEffect(() => {
    const previous = lastIsland
    lastIsland = order
    if (!previous || previous >= order || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const positions = matchMedia('(max-width:630px)').matches ? compact : points
    marker.current?.animate(
      positions.slice(previous - 1, order).map(([px, py]) => ({ left: px + '%', top: py + '%' })),
      { duration: Math.min(1600, 550 * (order - previous)), easing: 'ease-in-out' },
    )
  }, [order])
  return (
    <div
      className="marker"
      ref={marker}
      style={{ '--x': x + '%', '--y': y + '%', '--cx': cx + '%', '--cy': cy + '%' } as CSSProperties}
    >
      <HeroSprite level={progress.level} equippedGear={save.equippedGear} />
    </div>
  )
}

export function WorldMap() {
  const { save, progress: p, go, showVictory } = useGame()
  const [list, setList] = useState(() => preference('list'))
  const [preview, setPreview] = useState<QuestNode>()
  const current = track.nodes.find((n) => n.id === p.currentNodeId)!
  const today = save.lastActiveDate === getLocalDateKey()
  const xp = (node: QuestNode) => node.xpReward * (save.activeXpBoost ? 2 : 1)
  function state(node: QuestNode) {
    return save.completedNodeIds.includes(node.id) ? 'Completed' : node === current ? 'Current' : 'Locked'
  }
  function start(node: QuestNode) {
    go(`room/${node.id}`)
  }
  const resume = current.kind === 'boss' ? save.bossAttempt : save.codeDrafts[current.id]
  return (
    <div className="stack path">
      <div className="between path-head">
        <div>
          <p className="eyebrow">
            TypeScript <span>/</span> Dungeon
          </p>
          <h1>Escape route</h1>
          <p className="demo-steam-badge" data-testid="demo-steam-badge">
            Free Browser Demo · 7 Rooms. Full roguelite coming to Steam.
          </p>
        </div>
        <div className="toggle" role="group" aria-label="Room view">
          {(
            [
              ['Map', Map],
              ['List', List],
            ] as const
          ).map(([label, Icon], i) => (
            <button
              key={label}
              aria-label={label}
              aria-pressed={list === !!i}
              onClick={() => {
                setList(!!i)
                remember('list', !!i)
              }}
            >
              <Icon />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>
      <section className={'panel world' + (list ? ' list' : '')} aria-label="Dungeon rooms">
        <div className="journey">
          <div className="counter" data-testid="hud-quests">
            <Flag /> ROOMS {p.completedCount}/{p.totalNodes}
          </div>
          {!list && (
            <svg className="trail" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              {[points, compact].map((coords, i) => (
                <g key={i} className={i ? 'compact-route' : 'wide-route'}>
                  <path d={trail(coords)} />
                  <path d={trail(coords)} />
                </g>
              ))}
            </svg>
          )}
          {track.nodes.map((node, i) => {
            const status = state(node)
            const Icon =
              status === 'Completed'
                ? Check
                : node.kind === 'boss'
                  ? Skull
                  : status === 'Current'
                    ? Swords
                    : LockKeyhole
            const [x, y] = points[i],
              [cx, cy] = compact[i] ?? points[i]
            return (
              <button
                key={node.id}
                className={`node ${status} ${node.kind}`}
                onClick={() => setPreview(node)}
                style={
                  { '--x': x + '%', '--y': y + '%', '--cx': cx + '%', '--cy': cy + '%' } as CSSProperties
                }
                aria-label={list ? undefined : `Room ${i + 1}: ${node.title}, ${status}`}
              >
                <span className="pin">
                  <Icon />
                </span>
                {!list && (
                  <span className="map-tip" aria-hidden="true">
                    {node.order}. {node.title}
                  </span>
                )}
                {list && (
                  <>
                    <span>
                      <strong>
                        Room {node.order}: {node.title}
                      </strong>
                      <small>
                        {node.concept} · {status}
                      </small>
                    </span>
                    <ChevronRight />
                  </>
                )}
              </button>
            )
          })}
          {!list && <PlayerMarker order={current.order} />}
        </div>
        <div className="next-quest">
          <div className="enemy-tile">
            <MonsterSprite sprite={current.kind === 'boss' ? 'lord-jank' : 'flex-slime'} size={68} />
          </div>
          <div>
            <p className="eyebrow gold">
              {p.bossDefeated ? 'Dungeon complete' : `Room 0${current.order} · ${current.concept}`}
              {!p.bossDefeated && <span className="xp-tag">+{xp(current)} XP</span>}
            </p>
            <h2>{p.bossDefeated ? 'The last gate is open' : current.title}</h2>
            <p className="muted">
              {p.bossDefeated ? 'Replay any room or challenge your best grade.' : current.subtitle}
            </p>
          </div>
          <button
            className="primary"
            data-testid="continue-quest-btn"
            onClick={() => (p.bossDefeated ? showVictory() : start(current))}
          >
            {p.bossDefeated
              ? 'Victory card'
              : resume
                ? 'Resume room'
                : !p.completedCount
                  ? 'Start room'
                  : 'Continue room'}{' '}
            <ArrowRight />
          </button>
        </div>
      </section>
      <div className="quick-grid">
        <button className="panel" onClick={() => go('inventory')}>
          <Flame className="fire" />
          <span>
            <strong>{save.streakDays ? `${save.streakDays}-day streak` : 'Daily streak'}</strong>
            <small>{today ? 'Room cleared today' : 'Clear a room today'}</small>
          </span>
          <ChevronRight />
        </button>
        <button className="panel" onClick={() => go('inventory')}>
          <PackageOpen className="gold" />
          <span>
            <strong>Loot chests</strong>
            <small>
              {save.pendingChests.length
                ? `${save.pendingChests.length} ready to open`
                : 'Earn one per new room'}
            </small>
          </span>
          <ChevronRight />
        </button>
        <button className="panel" onClick={() => go('inventory')}>
          <FlaskConical className="purple" />
          <span>
            <strong>XP potion</strong>
            <small>
              {save.activeXpBoost ? 'Double XP active' : `${save.inventory.xpPotions} in inventory`}
            </small>
          </span>
          <ChevronRight />
        </button>
      </div>
      {preview && (
        <Dialog title={preview.title} close={() => setPreview(undefined)}>
          <div className="row">
            <MonsterSprite sprite={preview.kind === 'boss' ? 'lord-jank' : 'flex-slime'} />
            <div>
              {preview.concept}
              <p className="muted">
                {preview.kind === 'boss' ? 'Final battle' : 'TypeScript'} ·{' '}
                {preview.order < 3 ? 'Beginner' : preview.kind === 'boss' ? 'Advanced' : 'Intermediate'}
              </p>
            </div>
          </div>
          <p>{preview.subtitle}</p>
          <p className="gold">
            {state(preview) === 'Completed'
              ? 'Rewards collected'
              : `+${xp(preview)} XP · +${questGems(save)} gems · Loot chest`}
          </p>
          <p>
            Equipment:{' '}
            {getEquipmentUnlockedByNode(preview.id)
              .map((item) => item.name)
              .join(', ')}
          </p>
          {state(preview) === 'Locked' ? (
            <p className="muted">Finish {track.nodes[preview.order - 2].title} to unlock.</p>
          ) : (
            <button className="primary" onClick={() => start(preview)}>
              {state(preview) === 'Completed' ? 'Replay' : 'Enter room'} <ArrowRight />
            </button>
          )}
        </Dialog>
      )}
    </div>
  )
}
