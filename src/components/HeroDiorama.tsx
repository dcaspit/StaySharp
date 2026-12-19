import { useEffect, useRef } from 'react'
import { DEFAULT_TRACK } from '../data/tracks'
import { useGame } from '../game'
import { scrollToId } from '../landing/motion'
import { HeroSprite, MonsterSprite } from './Sprites'

const room = DEFAULT_TRACK.nodes[0]

function texture(index: number) {
  return { backgroundPosition: `${((index % 4) * 100) / 3}% ${Math.floor(index / 4) * 25}%` }
}

function terrain(x: number, y: number) {
  const tile = room.tiles[y][x]
  const seed = (x * 31 + y * 47 + x * y * 11 + room.order * 13) % 37
  if (tile === '~') return 12 + (seed % 2)
  if (tile !== '#') return 8 + (seed % 4)
  const below = room.tiles[y + 1]?.[x]
  if (below && below !== '#') return x % 4 === 2 ? 5 : seed % 5 === 1 ? 7 : seed % 2 ? 6 : 4
  return seed % 11 === 0 ? 2 : seed % 7 === 0 ? 1 : seed % 9 === 0 ? 3 : 0
}

export function HeroDiorama() {
  const { save, progress } = useGame()
  const stage = useRef<HTMLDivElement>(null)
  const spawnY = room.tiles.findIndex((row) => row.includes('S'))
  const spawnX = room.tiles[spawnY].indexOf('S')

  useEffect(() => {
    const node = stage.current
    if (!node) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    const finePointer = window.matchMedia('(pointer: fine)')
    function reset() {
      node!.style.setProperty('--px', '0')
      node!.style.setProperty('--py', '0')
    }
    function move(event: PointerEvent) {
      if (reduce.matches || !finePointer.matches) return
      const box = node!.getBoundingClientRect()
      const px = ((event.clientX - box.left) / box.width - 0.5) * 2
      const py = ((event.clientY - box.top) / box.height - 0.5) * 2
      node!.style.setProperty('--px', px.toFixed(3))
      node!.style.setProperty('--py', py.toFixed(3))
    }
    node.addEventListener('pointermove', move)
    node.addEventListener('pointerleave', reset)
    return () => {
      node.removeEventListener('pointermove', move)
      node.removeEventListener('pointerleave', reset)
    }
  }, [])

  return (
    <div className="diorama" ref={stage}>
      <div className="diorama-shadow" aria-hidden="true" />
      <div className="diorama-frame">
        <div className="diorama-board" aria-hidden="true">
          {room.tiles.flatMap((row, y) =>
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
              return (
                <div key={x + ',' + y} className={'stone ' + cls} style={texture(tile)}>
                  {ch === 'D' && <div className="stone door" style={texture(14)} />}
                  {ch === 'K' && <div className="stone key" style={texture(16)} />}
                  {(ch === 'M' || ch === 'W') && (
                    <MonsterSprite className="foe" size={36} sprite={ch === 'W' ? 'lord-jank' : 'async-imp'} />
                  )}
                </div>
              )
            }),
          )}
          <div
            className="diorama-hero"
            style={{
              transform: `translate3d(${spawnX * 100}%, ${spawnY * 100}%, 0)`,
            }}
          >
            <div className="diorama-hero-bob">
              <HeroSprite size={52} level={progress.level} equippedGear={save.equippedGear} />
            </div>
          </div>
          <div className="diorama-code-pill">
            <code>move("right", 4); openDoor();</code>
          </div>
        </div>
        <div className="diorama-caption">
          <span>
            <b>Room 01</b> · The First Gate
          </span>
          <button
            type="button"
            className="diorama-try"
            onClick={() => scrollToId('demo')}
          >
            Try live demo ↓
          </button>
        </div>
      </div>
    </div>
  )
}
