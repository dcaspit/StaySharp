import { describe, expect, it } from 'vitest'
import { solutions } from '../../e2e/solutions'
import { DEFAULT_TRACK } from '../data/tracks'
import { runProgram } from './codeRunner'
const rooms = DEFAULT_TRACK.nodes

describe('TypeScript dungeon', () => {
  for (const [i, room] of rooms.entries()) {
    it(room.title + ': requires an edit and has a working escape', () => {
      expect(room.tiles).toHaveLength(8)
      expect(room.tiles.every((row) => row.length === 11)).toBe(true)
      expect(runProgram(room, room.starter).at(-1)?.action).toBe('error')
      const trace = runProgram(room, solutions[i])
      expect(trace.at(-1), JSON.stringify(trace.at(-1))).toMatchObject({ action: 'openDoor', opened: true })
      expect(trace.at(-1)!.tiles.join('')).not.toMatch(/[KWM]/)
    })
  }
  it('explains the difference between prose and function syntax', () => {
    expect(runProgram(rooms[1], 'go 4 blocks right;').at(-1)?.message).toContain('function calls')
  })
  it('shows the live loop counter and route variable at each step', () => {
    expect(
      runProgram(rooms[3], solutions[3])
        .filter((f) => f.action === 'move')
        .map((f) => f.variables?.[0]),
    ).toEqual(['i = 0', 'i = 0', 'i = 0', 'i = 1', 'i = 1', 'i = 1', 'i = 2', 'i = 2', 'i = 2'])
    expect(runProgram(rooms[6], solutions[6])[0].variables).toContain('dir = "right"')
  })
  it('allows other routes instead of string matching', () => {
    const trace = runProgram(rooms[0], "move('right',1+2); move('right'); openDoor()")
    expect(trace.at(-1)?.opened).toBe(true)
    expect(trace[0].tiles[4]).toContain('K')
    expect(trace.at(-1)?.tiles[4]).not.toContain('K')
  })
  it('numbers each step and records the failing line', () => {
    const trace = runProgram(rooms[1], 'move("right", 4);\nmove("right", 1);')
    expect(trace.map((t) => t.line)).toEqual([1, 1, 1, 1, 2])
    expect(trace.at(-1)).toMatchObject({
      action: 'error',
      message: expect.stringMatching(/Lava/),
      x: 5,
      y: 1,
    })
  })
  it.each([
    ['move("right", 4);\nopenDoor(', 'TypeScript'],
    ['move("north")', 'Directions'],
    ['move("left",-3)', 'whole number'],
    ['const n: number = "2";', 'expects number'],
    ['move("up",3);', 'Wall'],
    ['openDoor();', 'out of reach'],
    ['attack();', 'No enemy'],
    ['jump();', 'lava'],
    ['while (true) {}', 'not part'],
    ['for(let i=0; i<10; i--){}', 'Execution limit'],
    ['function go(){go()} go()', 'nested'],
    ['move("right",4); openDoor(); openDoor();', 'already open'],
    ['go(4);', 'Unknown command'],
  ])('rejects %s with useful feedback', (source, reason) => {
    const trace = runProgram(rooms[0], source)
    expect(trace.at(-1)).toMatchObject({
      action: 'error',
      opened: false,
      message: expect.stringContaining(reason),
    })
  })
  it('requires practicing the lesson even on a physically valid route', () => {
    const trace = runProgram(rooms[2], 'move("up",3);move("right",3);openDoor();')
    expect(trace.at(-1)?.message).toContain('const')
    expect(trace.some((f) => f.opened)).toBe(false)
  })
})
