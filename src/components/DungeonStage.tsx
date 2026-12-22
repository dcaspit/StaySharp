import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { useGame } from '../game'
import type { QuestNode } from '../types/rpg'
import { spawn, type Frame } from '../engine/dungeon'
import { ROOM_COLS, ROOM_ROWS, TILE, roomPixelSize } from '../engine/heroWindow'
import { HeroSprite, MonsterSprite } from './Sprites'

function texture(index: number) {
  return { backgroundPosition: `${((index % 4) * 100) / 3}% ${Math.floor(index / 4) * 25}%` }
}
function terrain(room: QuestNode, x: number, y: number) {
  const tile = room.tiles[y][x]
  const seed = (x * 31 + y * 47 + x * y * 11 + room.order * 13) % 37
  if (tile === '~') return 12 + (seed % 2)
  if (tile !== '#') return 8 + (seed % 4)
  const below = room.tiles[y + 1]?.[x]
  if (below && below !== '#') return x % 4 === 2 ? 5 : seed % 5 === 1 ? 7 : seed % 2 ? 6 : 4
  return seed % 11 === 0 ? 2 : seed % 7 === 0 ? 1 : seed % 9 === 0 ? 3 : 0
}
function wallIndex(x: number, y: number, order: number) {
  const seed = (x * 31 + y * 47 + x * y * 11 + order * 13) % 37
  return seed % 11 === 0 ? 2 : seed % 7 === 0 ? 1 : seed % 9 === 0 ? 3 : 0
}
function tileClass(tile: number) {
  if (tile === 5) return 'torch'
  if (tile === 2 || tile === 7) return 'crystal'
  if (tile >= 12) return 'lava'
  if (tile >= 8) return 'floor'
  return ''
}

export type HeroAnchor = {
  x: number
  y: number
  top: number
  bottom: number
  viewW: number
  viewH: number
}

export function DungeonStage({
  room,
  frames,
  index,
  fast,
  biome,
  onHeroActivate,
  onAnchor,
}: {
  room: QuestNode
  frames: Frame[]
  index: number
  fast: boolean
  biome?: string
  onHeroActivate: () => void
  onAnchor: (anchor: HeroAnchor) => void
}) {
  const { save, progress } = useGame()
  const stage = useRef<HTMLDivElement>(null)
  const frame = frames[index]
  const board = frame ?? spawn(room)
  const trail = new Set(frames.slice(0, index).map((f) => f.x + ',' + f.y))
  const [view, setView] = useState({ w: 0, h: 0 })
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const roomSize = roomPixelSize()

  useEffect(() => {
    const el = stage.current
    if (!el) return
    const measure = () => setView({ w: el.clientWidth, h: el.clientHeight })
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const cols = Math.max(ROOM_COLS, Math.ceil(view.w / TILE) || ROOM_COLS)
  const rows = Math.max(ROOM_ROWS, Math.ceil(view.h / TILE) || ROOM_ROWS)
  const overflowX = Math.max(0, roomSize.width - view.w)
  const overflowY = Math.max(0, roomSize.height - view.h)
  const panX = Math.max(-overflowX, Math.min(overflowX, pan.x))
  const panY = Math.max(-overflowY, Math.min(overflowY, pan.y))
  const originX = view.w ? Math.round((view.w - roomSize.width) / 2) + panX : 0
  const originY = view.h ? Math.round((view.h - roomSize.height) / 2) + panY : 0

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target
      if (target instanceof HTMLElement) {
        const tag = target.tagName
        if (tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable || target.closest('.cm-editor'))
          return
      }
      const key = event.key.toLowerCase()
      if (!['w', 'a', 's', 'd'].includes(key)) return
      if (!overflowX && !overflowY) return
      event.preventDefault()
      const step = TILE
      setPan((current) => {
        let x = current.x
        let y = current.y
        if (key === 'a') x += step
        if (key === 'd') x -= step
        if (key === 'w') y += step
        if (key === 's') y -= step
        return {
          x: Math.max(-overflowX, Math.min(overflowX, x)),
          y: Math.max(-overflowY, Math.min(overflowY, y)),
        }
      })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [overflowX, overflowY])

  const heroLeft = originX + board.x * TILE
  const heroTop = originY + board.y * TILE
  useEffect(() => {
    if (!view.w || !view.h) return
    onAnchor({
      x: heroLeft + TILE / 2,
      y: heroTop + TILE / 2,
      top: heroTop,
      bottom: heroTop + TILE,
      viewW: view.w,
      viewH: view.h,
    })
  }, [heroLeft, heroTop, view.w, view.h, onAnchor])

  const backdrop = useMemo(
    () =>
      Array.from({ length: cols * rows }, (_, i) => {
        const x = i % cols
        const y = Math.floor(i / cols)
        return { x, y, tile: wallIndex(x, y, room.order) }
      }),
    [cols, rows, room.order],
  )

  const description = board.tiles
    .map(
      (row, y) =>
        `Row ${y + 1}: ` +
        [...row].map((ch, x) => (board.y === y && board.x === x ? 'you' : ch === '#' ? 'wall' : 'tile')).join(', '),
    )
    .join('. ')

  return (
    <div
      ref={stage}
      className={'dungeon-stage' + (fast ? ' fast' : '')}
      data-biome={biome}
      role="img"
      aria-label={`Dungeon. You are at column ${board.x + 1}, row ${board.y + 1}, facing ${board.facing}. ${description}`}
    >
      <div
        className="stage-backdrop"
        style={{ width: cols * TILE, height: rows * TILE } as CSSProperties}
        aria-hidden="true"
      >
        {backdrop.map(({ x, y, tile }) => (
          <div
            key={x + ',' + y}
            className={'stone stage-tile ' + tileClass(tile)}
            style={{ ...texture(tile), width: TILE, height: TILE, left: x * TILE, top: y * TILE }}
          />
        ))}
      </div>
      <div
        className="stage-room"
        style={{
          width: roomSize.width,
          height: roomSize.height,
          transform: `translate3d(${originX}px, ${originY}px, 0)`,
        }}
      >
        {board.tiles.flatMap((row, y) =>
          [...row].map((ch, x) => {
            const tile = terrain(room, x, y)
            const pos = x + ',' + y
            return (
              <div
                key={pos}
                className={'stone stage-tile ' + tileClass(tile)}
                style={{ ...texture(tile), width: TILE, height: TILE, left: x * TILE, top: y * TILE }}
              >
                {trail.has(pos) && <i className="footprint" />}
                {ch === 'D' && (
                  <div
                    className={'stone door' + (board.opened ? ' open' : '')}
                    style={texture(board.opened ? 15 : 14)}
                  />
                )}
                {ch === 'K' && <div className="stone key" style={texture(16)} />}
                {(ch === 'M' || ch === 'W') && (
                  <MonsterSprite className="foe" size={32} sprite={ch === 'W' ? 'lord-jank' : 'async-imp'} />
                )}
              </div>
            )
          }),
        )}
        <button
          type="button"
          data-testid="hero"
          data-position={board.x + ',' + board.y}
          className="explorer stage-hero"
          style={{ transform: `translate3d(${board.x * TILE}px, ${board.y * TILE}px, 0)` }}
          aria-label="Open hero.ts"
          onClick={onHeroActivate}
        >
          <span key={index} className={frame?.action}>
            <HeroSprite size={32} level={progress.level} equippedGear={save.equippedGear} />
          </span>
        </button>
      </div>
    </div>
  )
}
