import { KeyRound, Swords, RotateCcw, ChevronDown } from 'lucide-react'
import { useGame } from '../game'
import type { QuestNode } from '../types/rpg'
import { spawn, type Frame } from '../engine/dungeon'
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
const tiles: Record<string, string> = {
  '#': 'wall',
  '.': 'floor',
  S: 'start',
  K: 'key',
  D: 'door',
  '~': 'lava',
  M: 'guard',
  W: 'Warden',
}

export function DungeonBoard({
  room,
  frames,
  index,
  reset,
  fast,
  toggleSpeed,
  biome,
}: {
  room: QuestNode
  frames: Frame[]
  index: number
  reset: () => void
  fast: boolean
  toggleSpeed: () => void
  biome?: string
}) {
  const { save, progress } = useGame()
  const frame = frames[index]
  const b = frame ?? spawn(room)
  const totalKeys = room.tiles.join('').split('K').length - 1
  const totalGuards = room.tiles.join('').split(/[MW]/).length - 1
  const trail = new Set(frames.slice(0, index).map((f) => f.x + ',' + f.y))
  const description = b.tiles
    .map(
      (row, y) =>
        `Row ${y + 1}: ` + [...row].map((ch, x) => (b.y === y && b.x === x ? 'you' : tiles[ch])).join(', '),
    )
    .join('. ')
  return (
    <div className="board-panel panel" data-biome={biome}>
      <div className="board-top between">
        <div className="row">
          <span className="gold">
            <KeyRound /> {b.keys}/{totalKeys} {totalKeys === 1 ? 'key' : 'keys'}
          </span>
          {totalGuards > 0 && (
            <span>
              <Swords /> {b.guards}/{totalGuards}
            </span>
          )}
        </div>
        <div className="row">
          <button
            className="flat"
            aria-label={`${fast ? '2×' : '1×'} playback speed`}
            title="Toggle double speed"
            aria-pressed={fast}
            onClick={toggleSpeed}
          >
            {fast ? '2×' : '1×'}
          </button>
          <button
            className="icon"
            title="Rewind board"
            disabled={!frames.length}
            aria-label="Rewind board"
            onClick={reset}
          >
            <RotateCcw />
          </button>
        </div>
      </div>
      <div
        className={'board' + (fast ? ' fast' : '')}
        role="img"
        aria-label={`Dungeon. You are at column ${b.x + 1}, row ${b.y + 1}, facing ${b.facing}. ${description}`}
      >
        {b.tiles.flatMap((row, y) =>
          [...row].map((ch, x) => {
            const tile = terrain(room, x, y)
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
            const pos = x + ',' + y
            return (
              <div key={pos} className={'stone ' + cls} style={texture(tile)}>
                {trail.has(pos) && <i className="footprint" />}
                {ch === 'D' && (
                  <div
                    className={'stone door' + (b.opened ? ' open' : '')}
                    style={texture(b.opened ? 15 : 14)}
                  />
                )}
                {ch === 'K' && <div className="stone key" style={texture(16)} />}
                {(ch === 'M' || ch === 'W') && (
                  <MonsterSprite className="foe" size={48} sprite={ch === 'W' ? 'lord-jank' : 'async-imp'} />
                )}
              </div>
            )
          }),
        )}
        <div
          data-testid="hero"
          data-position={b.x + ',' + b.y}
          className="explorer"
          style={{ left: 0, top: 0, transform: `translate3d(${b.x * 100}%, ${b.y * 100}%, 0)` }}
        >
          <div key={index} className={frame?.action}>
            <HeroSprite size={56} level={progress.level} equippedGear={save.equippedGear} />
            <ChevronDown className={'direction ' + b.facing} />
          </div>
        </div>
      </div>
      {room.order >= 3 && (
        <div className="watch">
          <strong>Variables</strong>
          {frame?.variables?.length ? (
            frame.variables.map((s) => <code key={s}>{s}</code>)
          ) : (
            <small>Step through to see values</small>
          )}
        </div>
      )}
      <div
        className={'readout ' + (frame?.action === 'error' ? 'bad' : b.opened ? 'good' : '')}
        role="status"
        data-testid="feedback"
      >
        <span>{frame ? 'Line ' + frame.line : 'Ready'}</span>
        {frame?.message ?? 'Run your code or step through one tile at a time.'}
      </div>
    </div>
  )
}
