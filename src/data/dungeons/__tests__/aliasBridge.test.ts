import { describe, expect, it } from 'vitest'
import { runProgram } from '../../../engine/codeRunner'
import { loadRoom } from '../index'
import { ROOM_SOLUTIONS } from '../solutions'

const room = await loadRoom('alias-bridge')
if (!room) throw new Error('Alias Bridge is missing from the campaign.')

const USER_ROUTE = `let plan = { dir: "down", steps: 2 };
move(plan.dir, plan.steps);
plan = { dir: "right", steps: 8 };
move(plan.dir, plan.steps);
plan = { dir: "up", steps: 2 };
move(plan.dir, plan.steps);
plan = { dir: "left", steps: 5 };
move(plan.dir, plan.steps);
openDoor();`

describe('Room 10 Alias Bridge', () => {
  it('is room 10 and uses the type-alias lesson', () => {
    expect(room.order).toBe(10)
    expect(room.title).toBe('Alias Bridge')
    expect(room.lesson).toBe('typealias')
    expect(room.tiles).toEqual([
      '###########',
      '#S.D......#',
      '#.#.#####K#',
      '#.........#',
      '#.##.####.#',
      '#.........#',
      '###########',
      '###########',
    ])
  })

  it('clears with the canonical type-alias solution', () => {
    const trace = runProgram(room, ROOM_SOLUTIONS['alias-bridge'])
    expect(trace.at(-1)).toMatchObject({ action: 'openDoor', opened: true, x: 4, y: 1, keys: 1 })
  })

  it('clears the reported multi-step route once a type alias is present', () => {
    const code = `type Step = { dir: Direction; steps: number };\n` + USER_ROUTE.replace('let plan', 'let plan: Step')
    const trace = runProgram(room, code)
    expect(trace.at(-1)).toMatchObject({ action: 'openDoor', opened: true, keys: 1 })
    expect(trace.some((frame) => frame.message === 'Key collected!')).toBe(true)
  })

  it('explains a missing type alias after an otherwise valid route', () => {
    const last = runProgram(room, USER_ROUTE).at(-1)
    expect(last).toMatchObject({
      action: 'error',
      opened: false,
      x: 4,
      y: 1,
      keys: 1,
    })
    expect(last?.message).toMatch(/type alias/i)
    expect(last?.message.length).toBeGreaterThan(20)
  })

  it.each([
    ['move("up", 1);\nopenDoor();', /Wall/],
    [
      'type Step = { dir: Direction; steps: number };\nmove("right", 2);\nopenDoor();',
      /door|key/i,
    ],
    [
      'type Step = { dir: Direction; steps: number };\nmove("down", 2);\nmove("right", 8);\nmove("up", 2);\nopenDoor();',
      /out of reach/,
    ],
    [
      'type Step = { dir: Direction; steps: number };\nmove("right", 1);\nopenDoor();',
      /key/i,
    ],
    ['type Step = { dir: Direction; steps: number };\nmove(plan.dir, 2);', /plan/],
    [room.starter, /out of reach|type alias/i],
  ])('reports a plain-English failure for %s', (source, reason) => {
    const last = runProgram(room, source).at(-1)
    expect(last?.action).toBe('error')
    expect(last?.opened).not.toBe(true)
    expect(last?.message).toMatch(reason)
    expect(last?.message.trim().length).toBeGreaterThan(8)
  })
})
