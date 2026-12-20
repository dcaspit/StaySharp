import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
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
import {
  CAMPAIGN_TRACK,
  DUNGEONS,
  dungeonIndexForRoom,
  roomsForDungeon,
  type RoomMeta,
} from '../data/dungeons'
import { getEquipmentUnlockedByNode } from '../data/equipment'
import { getLocalDateKey, questGems } from '../engine/progression'
import { preference, remember, useGame } from '../game'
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
function trail(coords: number[][]) {
  return coords
    .map(([x, y], i) => {
      if (!i) return `M ${x} ${y}`
      const [a, b] = coords[i - 1]
      return `C ${(x + a) / 2} ${b} ${(x + a) / 2} ${y} ${x} ${y}`
    })
    .join(' ')
}

let lastIsland = 0
function PlayerMarker({ order, rooms }: { order: number; rooms: RoomMeta[] }) {
  const { progress, save } = useGame()
  const marker = useRef<HTMLDivElement>(null)
  const index = rooms.findIndex((room) => room.order === order)
  const points = rooms.map(({ mapPosition: { x, y } }) => [x, y])
  const [x, y] = points[index] ?? points[0]
  const [cx, cy] = compact[index] ?? points[index] ?? points[0]
  useLayoutEffect(() => {
    const previous = lastIsland
    lastIsland = order
    if (!previous || previous >= order || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const positions = matchMedia('(max-width:630px)').matches ? compact : points
    const from = rooms.findIndex((room) => room.order === previous)
    const to = rooms.findIndex((room) => room.order === order)
    if (from < 0 || to < 0) return
    marker.current?.animate(
      positions.slice(from, to + 1).map(([px, py]) => ({ left: px + '%', top: py + '%' })),
      { duration: Math.min(1600, 550 * (order - previous)), easing: 'ease-in-out' },
    )
  }, [order, rooms, points])
  if (index < 0) return null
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
  const [preview, setPreview] = useState<RoomMeta>()
  const current = CAMPAIGN_TRACK.nodes.find((n) => n.id === p.currentNodeId)!
  const [dungeon, setDungeon] = useState(() => dungeonIndexForRoom(current.id))
  const rooms = useMemo(() => roomsForDungeon(dungeon), [dungeon])
  const points = rooms.map(({ mapPosition: { x, y } }) => [x, y])
  const today = save.lastActiveDate === getLocalDateKey()
  const xp = (node: RoomMeta) => node.xpReward * (save.activeXpBoost ? 2 : 1)
  function state(node: RoomMeta) {
    if (save.completedNodeIds.includes(node.id)) return 'Completed'
    if (p.unlockedNodeIds.has(node.id)) return node.id === current.id ? 'Current' : 'Open'
    return 'Locked'
  }
  function start(node: RoomMeta) {
    go(`room/${node.id}`)
  }
  const resume = current.kind === 'boss' ? save.bossAttempt : save.codeDrafts[current.id]
  const campaignDone = p.completedCount === p.totalNodes
  const info = DUNGEONS[dungeon - 1]
  return (
    <div className="stack path">
      <div className="between path-head">
        <div>
          <p className="eyebrow">
            TypeScript <span>/</span> Dungeon
          </p>
          <h1>Campaign map</h1>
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
      <div className="dungeon-picker" aria-label="Ten TypeScript dungeons">
        {DUNGEONS.map((item) => {
          const halls = roomsForDungeon(item.index)
          const cleared = halls.filter((room) => save.completedNodeIds.includes(room.id)).length
          const unlocked = halls.some((room) => p.unlockedNodeIds.has(room.id))
          const bossDown = halls.some((room) => room.kind === 'boss' && save.completedNodeIds.includes(room.id))
          return (
            <button
              key={item.id}
              className={'dungeon-card' + (dungeon === item.index ? ' is-active' : '') + (unlocked ? '' : ' is-locked')}
              aria-pressed={dungeon === item.index}
              aria-label={`${item.name}, ${cleared} of 7 cleared`}
              onClick={() => setDungeon(item.index)}
            >
              <span className="dungeon-num">{item.index}</span>
              <span>
                <strong>{item.name}</strong>
                <small>
                  {item.topic} · {cleared}/7
                  {bossDown ? ' · Boss down' : ''}
                  {!unlocked ? ' · Locked' : ''}
                </small>
              </span>
              {item.index === 10 || halls[6]?.kind === 'boss' ? <Skull aria-hidden="true" /> : null}
            </button>
          )
        })}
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
          {rooms.map((node, i) => {
            const status = state(node)
            const Icon =
              status === 'Completed'
                ? Check
                : node.kind === 'boss'
                  ? Skull
                  : status === 'Current' || status === 'Open'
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
                aria-label={list ? undefined : `Room ${node.order}: ${node.title}, ${status}`}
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
          {!list && current.dungeonIndex === dungeon && <PlayerMarker order={current.order} rooms={rooms} />}
        </div>
        <div className="next-quest">
          <div className="enemy-tile">
            <MonsterSprite sprite={current.kind === 'boss' ? 'lord-jank' : 'flex-slime'} size={68} />
          </div>
          <div>
            <p className="eyebrow gold">
              {campaignDone
                ? 'Campaign complete'
                : `Dungeon ${current.dungeonIndex} · Room ${current.order} · ${current.concept}`}
              {!campaignDone && <span className="xp-tag">+{xp(current)} XP</span>}
            </p>
            <h2>{campaignDone ? 'The Grandmaster has fallen' : current.title}</h2>
            <p className="muted">
              {campaignDone
                ? 'Replay any room or challenge your best grade.'
                : `${info.name}: ${current.subtitle}`}
            </p>
          </div>
          <button
            className="primary"
            data-testid="continue-quest-btn"
            onClick={() => (campaignDone ? showVictory() : start(current))}
          >
            {campaignDone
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
                {preview.kind === 'boss' ? 'Dungeon boss' : 'TypeScript'} · Dungeon {preview.dungeonIndex} ·{' '}
                {preview.order < 8 ? 'Beginner' : preview.kind === 'boss' ? 'Advanced' : 'Intermediate'}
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
              .join(', ') || 'None this room'}
          </p>
          {state(preview) === 'Locked' ? (
            <p className="muted">
              Finish {CAMPAIGN_TRACK.nodes[preview.order - 2]?.title ?? 'the previous room'} to unlock.
            </p>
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
