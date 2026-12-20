import { HeroSprite, MonsterSprite } from '../../src/components/Sprites.tsx'
import { spawn, type Board, type Frame } from '../../src/engine/dungeon.ts'
import type { MinigameRoomPayload } from '../rooms.ts'

function KeySvg() {
  return (
    <svg viewBox="0 0 16 16" width="80%" height="80%" aria-hidden="true">
      <circle cx="5.5" cy="8" r="3.2" fill="none" stroke="#ffcb60" strokeWidth="1.8" />
      <rect x="8.2" y="7.1" width="6.2" height="1.8" rx="0.6" fill="#ffcb60" />
      <rect x="11.2" y="8.8" width="1.5" height="2.4" fill="#f5b43b" />
      <rect x="13.2" y="8.8" width="1.5" height="1.8" fill="#f5b43b" />
    </svg>
  )
}

function DoorSvg({ opened }: { opened: boolean }) {
  return (
    <svg viewBox="0 0 16 16" width="88%" height="88%" aria-hidden="true">
      <rect
        x="2"
        y="1.5"
        width="12"
        height="13.5"
        rx="2"
        fill={opened ? '#1c4f41' : '#5e3c23'}
        stroke={opened ? '#71e7bc' : '#c58b4e'}
        strokeWidth="1.4"
      />
      {opened ? (
        <rect x="5" y="4" width="6" height="9" rx="1" fill="#71e7bc" opacity="0.5" />
      ) : (
        <>
          <line x1="8" y1="2.2" x2="8" y2="14.2" stroke="#3c2312" strokeWidth="1" />
          <circle cx="10.8" cy="8.5" r="1.1" fill="#ffcb60" />
        </>
      )}
    </svg>
  )
}

function FacingChevron({ facing }: { facing: Board['facing'] }) {
  return (
    <svg
      viewBox="0 0 12 12"
      className={`ss-facing ${facing}`}
      aria-hidden="true"
    >
      <path d="M2 4 L6 9 L10 4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  )
}

export function MiniBoard({
  room,
  frames,
  index,
  fast,
  onToggleSpeed,
  onRewind,
}: {
  room: MinigameRoomPayload
  frames: Frame[]
  index: number
  fast: boolean
  onToggleSpeed: () => void
  onRewind: () => void
}) {
  const frame = frames[index]
  const board: Board =
    frame ??
    spawn({
      id: room.id,
      order: room.order,
      title: room.title,
      kind: room.kind,
      lesson: 'calls',
      concept: room.concept,
      subtitle: room.subtitle,
      tip: room.tip,
      hint: room.hint,
      explanation: '',
      starter: room.starter,
      tiles: room.tiles,
      xpReward: room.xpReward,
      badgeReward: { id: room.id, name: room.concept, description: room.concept, icon: 'compass', rarity: 'common' },
      mapPosition: { x: 0, y: 0 },
    })

  const trail = new Set(frames.slice(0, Math.max(0, index)).map((f) => `${f.x},${f.y}`))
  const isError = frame?.action === 'error'
  const isOpened = board.opened && !isError

  return (
    <div className="ss-card">
      <div className="ss-card-top">
        <div className="ss-stats-row">
          <span className="ss-stat-gold" data-testid="mini-keys">
            Keys {board.keys}/{room.totalKeys}
          </span>
          {room.totalGuards > 0 && (
            <span className="ss-stat-guard" data-testid="mini-guards">
              Guards {board.guards}/{room.totalGuards}
            </span>
          )}
        </div>
        <div className="ss-action-group">
          <button
            type="button"
            className="ghost"
            aria-pressed={fast}
            onClick={onToggleSpeed}
            title="Toggle playback speed"
          >
            {fast ? '2x' : '1x'}
          </button>
          <button
            type="button"
            className="ghost"
            disabled={frames.length === 0}
            onClick={onRewind}
            title="Rewind board"
          >
            Rewind
          </button>
        </div>
      </div>

      <div
        className={`ss-board${fast ? ' fast' : ''}`}
        role="img"
        aria-label={`Dungeon board for ${room.title}. Hero at column ${board.x + 1}, row ${board.y + 1}, facing ${board.facing}.`}
      >
        {board.tiles.flatMap((row, y) =>
          [...row].map((ch, x) => {
            const pos = `${x},${y}`
            const below = board.tiles[y + 1]?.[x]
            const tileClass =
              ch === '#'
                ? below && below !== '#'
                  ? 'ss-tile ss-tile-wall-top'
                  : 'ss-tile ss-tile-wall'
                : ch === '~'
                  ? 'ss-tile ss-tile-lava'
                  : (x + y) % 2 === 0
                    ? 'ss-tile ss-tile-floor'
                    : 'ss-tile ss-tile-floor-alt'

            return (
              <div key={pos} className={tileClass}>
                {trail.has(pos) && ch === '.' && <i className="ss-footprint" />}
                {ch === 'K' && (
                  <div className="ss-entity">
                    <KeySvg />
                  </div>
                )}
                {ch === 'D' && (
                  <div className="ss-entity">
                    <DoorSvg opened={isOpened} />
                  </div>
                )}
                {(ch === 'M' || ch === 'W') && (
                  <div className="ss-entity">
                    <MonsterSprite size={28} sprite={ch === 'W' ? 'lord-jank' : 'async-imp'} />
                  </div>
                )}
              </div>
            )
          }),
        )}

        <div
          className="ss-hero"
          data-testid="mini-hero"
          data-position={`${board.x},${board.y}`}
          style={{ left: `${(board.x * 100) / 11}%`, top: `${(board.y * 100) / 8}%` }}
        >
          <div className="ss-hero-inner">
            <HeroSprite size={28} level={Math.min(7, room.dungeonIndex * 2)} />
            <FacingChevron facing={board.facing} />
          </div>
        </div>
      </div>

      {frame?.variables && frame.variables.length > 0 && (
        <div className="ss-vars">
          <span>Vars:</span>
          {frame.variables.map((item) => (
            <code key={item}>{item}</code>
          ))}
        </div>
      )}

      <div
        className={`ss-readout${isError ? ' bad' : isOpened ? ' good' : ''}`}
        role="status"
        data-testid="mini-feedback"
      >
        <span className="ss-readout-tag">{frame ? `L${frame.line}` : 'Ready'}</span>
        <span>{frame?.message ?? 'Write TypeScript and press Run (Ctrl/Cmd + Enter).'}</span>
      </div>
    </div>
  )
}
