import { useEffect, useRef, useState } from 'react'
import { useGame } from '../game'
import type { QuestNode } from '../types/rpg'
import { spawn, type Frame } from '../engine/dungeon'
import { terrainIndex, texture, tileClass } from '../engine/dungeonTiles'
import { ROOM_COLS, ROOM_ROWS, fitTileSize, layoutStage, type StageLayout } from '../engine/heroWindow'
import { HeroSprite, MonsterSprite } from './Sprites'

export type StageMetrics = StageLayout & { viewW: number; viewH: number }

export function DungeonStage({
  room,
  frames,
  index,
  fast,
  biome,
  phone,
  reservedBottom,
  onHeroActivate,
  onMetrics,
}: {
  room: QuestNode
  frames: Frame[]
  index: number
  fast: boolean
  biome?: string
  phone: boolean
  reservedBottom: number
  onHeroActivate: () => void
  onMetrics: (metrics: StageMetrics) => void
}) {
  const { save, progress } = useGame()
  const stage = useRef<HTMLDivElement>(null)
  const frame = frames[index]
  const board = frame ?? spawn(room)
  const trail = new Set(frames.slice(0, index).map((f) => f.x + ',' + f.y))
  const [view, setView] = useState({ w: 0, h: 0 })

  useEffect(() => {
    const el = stage.current
    if (!el) return
    const measure = () => setView({ w: el.clientWidth, h: el.clientHeight })
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const tile = view.w ? fitTileSize(view.w, view.h, phone, reservedBottom) : phone ? 32 : 56
  const layout = layoutStage({
    viewW: view.w || 1440,
    viewH: view.h || 770,
    phone,
    tile,
  })

  const { tile: stageTile, originX, originY, roomW, roomH } = layout
  useEffect(() => {
    if (!view.w || !view.h) return
    onMetrics({ tile: stageTile, originX, originY, roomW, roomH, viewW: view.w, viewH: view.h })
  }, [stageTile, originX, originY, roomW, roomH, view.w, view.h, onMetrics])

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
        className="stage-room"
        data-testid="stage-room"
        style={{
          width: layout.roomW,
          height: layout.roomH,
          transform: `translate3d(${layout.originX}px, ${layout.originY}px, 0)`,
        }}
      >
        {board.tiles.flatMap((row, y) =>
          [...row].map((ch, x) => {
            const terrainTile = terrainIndex(board.tiles, room.order, x, y)
            const pos = x + ',' + y
            return (
              <div
                key={pos}
                className={'stone stage-tile ' + tileClass(terrainTile, board.tiles, x, y)}
                style={{
                  ...texture(terrainTile),
                  width: layout.tile,
                  height: layout.tile,
                  left: x * layout.tile,
                  top: y * layout.tile,
                }}
              >
                {trail.has(pos) && <i className="footprint" />}
                {ch === 'S' && <div className="stone stairs" style={texture(17)} />}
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
                    size={layout.tile}
                    sprite={ch === 'W' ? 'lord-jank' : 'async-imp'}
                  />
                )}
              </div>
            )
          }),
        )}
        <div className="stage-plinth" aria-hidden="true" />
        <button
          type="button"
          data-testid="hero"
          data-position={board.x + ',' + board.y}
          className="explorer stage-hero"
          style={{
            width: layout.tile,
            height: layout.tile,
            transform: `translate3d(${board.x * layout.tile}px, ${board.y * layout.tile}px, 0)`,
          }}
          aria-label="Open hero.ts"
          onClick={onHeroActivate}
        >
          <span key={index} className={frame?.action}>
            <HeroSprite size={layout.tile} level={progress.level} equippedGear={save.equippedGear} />
          </span>
        </button>
      </div>
    </div>
  )
}

export { ROOM_COLS, ROOM_ROWS }
