import type { QuestNode } from '../types/rpg'

export const directions = { right: [1, 0], down: [0, 1], left: [-1, 0], up: [0, -1] } as const
export type Direction = keyof typeof directions
export function isDirection(value: unknown): value is Direction {
  return typeof value === 'string' && Object.hasOwn(directions, value)
}
export interface Board {
  x: number
  y: number
  facing: Direction
  tiles: string[]
  keys: number
  guards: number
  opened: boolean
}
export interface Frame extends Board {
  variables?: string[]
  line: number
  action: 'move' | 'jump' | 'attack' | 'check' | 'openDoor' | 'error'
  message: string
}
export function spawn(room: QuestNode): Board {
  const y = room.tiles.findIndex((row) => row.includes('S'))
  return {
    x: room.tiles[y].indexOf('S'),
    y,
    facing: 'right',
    tiles: room.tiles,
    keys: 0,
    guards: 0,
    opened: false,
  }
}
function at(board: Board, dir: Direction, steps = 1) {
  const [dx, dy] = directions[dir]
  return board.tiles[board.y + dy * steps]?.[board.x + dx * steps] ?? '#'
}
const guard = (tile: string) => tile === 'M' || tile === 'W'

// Immutable snapshots let the player step every tile without rerunning the program.
export class Dungeon {
  board: Board
  frames: Frame[] = []
  variables: string[] = []
  constructor(room: QuestNode) {
    this.board = spawn(room)
  }
  emit(line: number, action: Frame['action'], message: string) {
    this.frames.push({ ...this.board, line, action, message, variables: this.variables })
    if (action !== 'error' && this.frames.length > 100)
      throw new Error('Too many steps. Shorten your route to 100 actions or fewer.')
  }
  private clear(x: number, y: number) {
    this.board.tiles = this.board.tiles.map((row, i) =>
      i !== y ? row : row.slice(0, x) + '.' + row.slice(x + 1),
    )
  }
  move(line: number, dir: Direction, count: number, jumping = false) {
    const b = this.board
    const [dx, dy] = directions[dir]
    b.facing = dir
    if (jumping && at(b, dir) !== '~') throw new Error('Jump from the tile just before lava, facing the gap.')
    for (let i = 1; i <= count; i++) {
      const stride = jumping ? 2 : 1
      const next = at(b, dir, stride)
      if (next === '#') throw new Error(`Wall to the ${dir}. Shorten this move or change direction.`)
      if (next === 'D') throw new Error('Stop one tile before the door and call openDoor().')
      if (next === '~') throw new Error('Lava ahead! Stop here, then call jump() to cross it.')
      if (guard(next))
        throw new Error('A guard blocks the way. Use attack() from the adjacent tile before moving.')
      b.x += dx * stride
      b.y += dy * stride
      if (next === 'K') {
        b.keys++
        this.clear(b.x, b.y)
      }
      this.emit(
        line,
        jumping ? 'jump' : 'move',
        next === 'K' ? 'Key collected!' : jumping ? 'Jumped over lava.' : `Moving ${dir} · ${i} of ${count}`,
      )
    }
  }
  attack(line: number, dir: Direction) {
    const b = this.board
    b.facing = dir
    const tile = at(b, dir)
    if (!guard(tile)) throw new Error(`No enemy one tile ${dir}. Check enemyAhead() before attacking.`)
    const [dx, dy] = directions[dir]
    this.clear(b.x + dx, b.y + dy)
    b.guards++
    this.emit(line, 'attack', tile === 'W' ? 'The Warden falls!' : 'Guard defeated!')
  }
  enemyAhead(line: number) {
    const found = guard(at(this.board, this.board.facing))
    this.emit(line, 'check', `enemyAhead() → ${found}`)
    return found
  }
  open(line: number) {
    const b = this.board
    if (!Object.keys(directions).some((dir) => at(b, dir as Direction) === 'D'))
      throw new Error('The door is out of reach. Stand one tile beside it, not diagonally, then call openDoor().')
    if (b.tiles.some((row) => row.includes('K')))
      throw new Error('The door stays locked. Collect every gold key before opening the door.')
    if (b.tiles.some((row) => /[MW]/.test(row)))
      throw new Error('The door is sealed. Defeat all guards first.')
    b.opened = true
    this.emit(line, 'openDoor', 'Door opened!')
  }
}
