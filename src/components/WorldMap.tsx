import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import {
  ArrowLeft,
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
import { DUNGEON_BIOMES, getBiome } from '../data/biomes'
import {
  CAMPAIGN_TRACK,
  DUNGEONS,
  dungeonIndexForRoom,
  roomsForDungeon,
  type RoomMeta,
} from '../data/dungeons'
import { getEquipmentUnlockedByNode } from '../data/equipment'
import { isDungeonPaywalled, requiresFullEdition } from '../engine/entitlement'
import { clearFocusedDungeon, peekFocusedDungeon } from '../engine/mapFocus'
import { getLocalDateKey, questGems } from '../engine/progression'
import { preference, remember, useGame } from '../game'
import { BiomeBackdrop } from './BiomeBackdrop'
import { Dialog } from './UI'
import { HeroSprite, MonsterSprite } from './Sprites'

const FullEditionPaywall = lazy(() =>
  import('./FullEditionPaywall').then((mod) => ({ default: mod.FullEditionPaywall })),
)

function trail(coords: readonly (readonly [number, number])[]) {
  return coords
    .map(([x, y], i) => {
      if (!i) return `M ${x} ${y}`
      const [a, b] = coords[i - 1]
      return `C ${(x + a) / 2} ${b} ${(x + a) / 2} ${y} ${x} ${y}`
    })
    .join(' ')
}

let lastIsland = 0
function PlayerMarker({
  order,
  rooms,
  points,
  compact,
}: {
  order: number
  rooms: RoomMeta[]
  points: readonly (readonly [number, number])[]
  compact: readonly (readonly [number, number])[]
}) {
  const { progress, save } = useGame()
  const marker = useRef<HTMLDivElement>(null)
  const index = rooms.findIndex((room) => room.order === order)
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
  }, [order, rooms, points, compact])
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
  const { save, progress: p, go, showVictory, route } = useGame()
  const [list, setList] = useState(() => preference('list'))
  const [preview, setPreview] = useState<RoomMeta>()
  const current = CAMPAIGN_TRACK.nodes.find((n) => n.id === p.currentNodeId)!
  const routeRoomId = route.startsWith('room/') ? route.slice(5) : ''
  const routePaywalled = Boolean(routeRoomId && requiresFullEdition(routeRoomId))
  const [dungeon, setDungeon] = useState(() => {
    const focused = peekFocusedDungeon()
    if (focused) return focused
    return routePaywalled ? dungeonIndexForRoom(routeRoomId) : dungeonIndexForRoom(current.id)
  })
  const [slide, setSlide] = useState<'next' | 'prev' | ''>('')
  const [paywallOpen, setPaywallOpen] = useState(false)
  const [paywallDismissed, setPaywallDismissed] = useState(false)
  const paywall = paywallOpen || (routePaywalled && !paywallDismissed)
  const rooms = useMemo(() => roomsForDungeon(dungeon), [dungeon])
  const biome = getBiome(dungeon)
  const points = biome.positions
  const compact = biome.compact
  const today = save.lastActiveDate === getLocalDateKey()
  const xp = (node: RoomMeta) => node.xpReward * (save.activeXpBoost ? 2 : 1)
  function state(node: RoomMeta) {
    if (requiresFullEdition(node.id)) return 'Full Edition'
    if (save.completedNodeIds.includes(node.id)) return 'Completed'
    if (p.unlockedNodeIds.has(node.id)) return node.id === current.id ? 'Current' : 'Open'
    return 'Locked'
  }
  function travel(next: number) {
    if (next < 1 || next > 10 || next === dungeon) return
    setSlide(next > dungeon ? 'next' : 'prev')
    setDungeon(next)
  }
  function start(node: RoomMeta) {
    if (requiresFullEdition(node.id)) {
      setPreview(undefined)
      setPaywallDismissed(false)
      setPaywallOpen(true)
      return
    }
    go(`room/${node.id}`)
  }
  function inspect(node: RoomMeta) {
    if (requiresFullEdition(node.id)) {
      setPaywallDismissed(false)
      setPaywallOpen(true)
      return
    }
    setPreview(node)
  }
  const resume = current.kind === 'boss' ? save.bossAttempt : save.codeDrafts[current.id]
  const campaignDone = p.completedCount === p.totalNodes
  const currentPaywalled = requiresFullEdition(current.id)
  const info = DUNGEONS[dungeon - 1]
  const prevBiome = dungeon > 1 ? getBiome(dungeon - 1) : undefined
  const nextBiome = dungeon < 10 ? getBiome(dungeon + 1) : undefined
  useEffect(() => {
    clearFocusedDungeon()
  }, [])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (preview || paywall) return
      const target = event.target
      if (target instanceof HTMLElement && target.closest('input, textarea, [contenteditable="true"]')) return
      if (event.key === 'ArrowRight' && dungeon < 10) {
        event.preventDefault()
        setSlide('next')
        setDungeon(dungeon + 1)
      }
      if (event.key === 'ArrowLeft' && dungeon > 1) {
        event.preventDefault()
        setSlide('prev')
        setDungeon(dungeon - 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [dungeon, preview, paywall])

  function closePaywallToMaps() {
    setPaywallOpen(false)
    setPaywallDismissed(true)
    if (route.startsWith('room/')) go('path')
  }
  function backToDungeon3() {
    setPaywallOpen(false)
    setPaywallDismissed(true)
    setSlide('prev')
    setDungeon(3)
    if (route.startsWith('room/')) go('path')
  }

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
      <div className="journey-bar" aria-label="Ten TypeScript dungeons" data-testid="journey-bar">
        {DUNGEON_BIOMES.map((item) => {
          const halls = roomsForDungeon(item.dungeonIndex)
          const cleared = halls.filter((room) => save.completedNodeIds.includes(room.id)).length
          const unlocked = halls.some((room) => p.unlockedNodeIds.has(room.id))
          const paid = isDungeonPaywalled(item.dungeonIndex)
          const meta = DUNGEONS[item.dungeonIndex - 1]
          return (
            <button
              key={item.id}
              className={
                'journey-stop' +
                (dungeon === item.dungeonIndex ? ' is-active' : '') +
                (unlocked ? '' : ' is-locked') +
                (paid ? ' is-paid' : '')
              }
              aria-pressed={dungeon === item.dungeonIndex}
              aria-label={`${meta.name}, ${cleared} of 7 cleared${paid ? ', Full Edition' : ''}`}
              data-testid={`journey-dungeon-${item.dungeonIndex}`}
              style={{ '--biome-accent': item.palette.accent } as CSSProperties}
              onClick={() => travel(item.dungeonIndex)}
            >
              <span className="dungeon-num">{item.dungeonIndex}</span>
              <span className="journey-copy">
                <strong>{meta.name}</strong>
                <small>
                  {item.name} · {cleared}/7
                </small>
              </span>
              {paid ? <LockKeyhole aria-hidden="true" /> : item.dungeonIndex === 10 ? <Skull aria-hidden="true" /> : null}
            </button>
          )
        })}
      </div>
      <div className="map-nav">
        <button
          className="secondary"
          disabled={dungeon === 1}
          onClick={() => travel(dungeon - 1)}
          aria-label={prevBiome ? `Back to ${prevBiome.name}` : 'No previous map'}
        >
          <ArrowLeft /> {prevBiome ? prevBiome.name : 'Start of the keep'}
        </button>
        <p className="biome-heading">
          <span>
            Dungeon {dungeon} · {biome.name}
          </span>
          <small>
            {info.topic}
            {isDungeonPaywalled(dungeon) ? ' · Full Edition' : ' · Free demo'}
          </small>
        </p>
        <button
          className="secondary"
          disabled={dungeon === 10}
          onClick={() => travel(dungeon + 1)}
          aria-label={nextBiome ? `Continue to ${nextBiome.name}` : 'End of the campaign'}
        >
          {nextBiome ? nextBiome.name : 'Crown of Types'} <ArrowRight />
        </button>
      </div>
      <section
        className={'panel world biome-world' + (list ? ' list' : '')}
        aria-label="Dungeon rooms"
        data-biome={biome.id}
        style={
          {
            '--biome-sky': biome.palette.sky,
            '--biome-ground': biome.palette.ground,
            '--biome-path': biome.palette.path,
            '--biome-accent': biome.palette.accent,
            '--biome-glow': biome.palette.glow,
            '--biome-ink': biome.palette.ink,
            '--biome-portal': biome.palette.portal,
            '--next-tint': nextBiome?.palette.accent ?? biome.palette.accent,
          } as CSSProperties
        }
      >
        <div
          className="journey biome-stage"
          data-testid="biome-map"
          data-dungeon={dungeon}
          data-biome={biome.id}
          data-dir={slide}
          key={dungeon}
        >
          <div className="counter" data-testid="hud-quests">
            <Flag /> ROOMS {p.completedCount}/{p.totalNodes}
          </div>
          {!list && <BiomeBackdrop biome={biome} />}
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
          {!list &&
            biome.landmarks.map((mark) => (
              <span
                key={mark.label}
                className="biome-landmark"
                style={{ left: mark.x + '%', top: mark.y + '%' }}
              >
                {mark.label}
              </span>
            ))}
          {!list && biome.west && prevBiome && (
            <button
              className="map-portal west"
              data-testid="map-portal-west"
              onClick={() => travel(dungeon - 1)}
              aria-label={`Back to ${prevBiome.name}`}
            >
              <span>← Back to {prevBiome.name}</span>
              <small>{biome.west.name}</small>
            </button>
          )}
          {!list && biome.east && nextBiome && (
            <button
              className={'map-portal east' + (dungeon === 3 ? ' is-sealed' : '')}
              data-testid="map-portal-east"
              onClick={() => travel(dungeon + 1)}
              aria-label={`Continue to ${nextBiome.name}`}
              style={{ '--next-tint': nextBiome.palette.accent } as CSSProperties}
            >
              <span>Continue to {nextBiome.name} →</span>
              <small>
                {biome.east.name}
                {dungeon === 3 ? ' · Full Edition' : ''}
              </small>
              {dungeon === 3 && <LockKeyhole aria-hidden="true" />}
            </button>
          )}
          {rooms.map((node, i) => {
            const status = state(node)
            const Icon =
              status === 'Completed'
                ? Check
                : status === 'Full Edition'
                  ? LockKeyhole
                  : node.kind === 'boss'
                    ? Skull
                    : status === 'Current' || status === 'Open'
                      ? Swords
                      : LockKeyhole
            const [x, y] = points[i]
            const [cx, cy] = compact[i] ?? points[i]
            const local = ((node.order - 1) % 7) + 1
            return (
              <button
                key={node.id}
                className={`node ${status.replace(' ', '-')} ${node.kind}`}
                onClick={() => inspect(node)}
                style={
                  { '--x': x + '%', '--y': y + '%', '--cx': cx + '%', '--cy': cy + '%' } as CSSProperties
                }
                aria-label={list ? undefined : `Room ${node.order}: ${node.title}, ${status}`}
              >
                <span className="pin">
                  <Icon />
                </span>
                {!list && (
                  <>
                    <span className="node-label">
                      {local}. {node.title}
                    </span>
                    <span className="map-tip" aria-hidden="true">
                      {node.order}. {node.title}
                    </span>
                  </>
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
          {!list && current.dungeonIndex === dungeon && (
            <PlayerMarker order={current.order} rooms={rooms} points={points} compact={compact} />
          )}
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
                : currentPaywalled
                  ? 'The Frontier Gate is sealed. Dungeons 4–10 unlock in DevRealm Full Edition.'
                  : `${info.name}: ${current.subtitle}`}
            </p>
          </div>
          <button
            className="primary"
            data-testid="continue-quest-btn"
            onClick={() => {
              if (campaignDone) showVictory()
              else if (currentPaywalled) {
                setPaywallDismissed(false)
                setPaywallOpen(true)
              } else start(current)
            }}
          >
            {campaignDone
              ? 'Victory card'
              : currentPaywalled
                ? 'Full Edition'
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
      {paywall && (
        <Suspense fallback={<p role="status">Opening the Frontier Gate…</p>}>
          <FullEditionPaywall
            close={closePaywallToMaps}
            backToDungeon3={backToDungeon3}
            exploreMaps={() => {
              closePaywallToMaps()
              if (dungeon < 4) travel(4)
            }}
          />
        </Suspense>
      )}
    </div>
  )
}
