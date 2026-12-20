import { describe, expect, it } from 'vitest'
import { runProgram } from '../../../engine/codeRunner'
import { lessonRequiresConstruct } from '../../../engine/objectives'
import { DUNGEONS, loadAllRooms } from '../index'
import { ROOM_BYPASSES, ROOM_SOLUTIONS } from '../solutions'

const rooms = await loadAllRooms()

describe('70-room TypeScript campaign', () => {
  it('has exactly 10 dungeons and 70 unique rooms', () => {
    expect(DUNGEONS).toHaveLength(10)
    expect(rooms).toHaveLength(70)
    expect(new Set(rooms.map((room) => room.id)).size).toBe(70)
    expect(new Set(rooms.map((room) => room.tiles.join('|'))).size).toBe(70)
    for (const [i, room] of rooms.entries()) {
      expect(room.order).toBe(i + 1)
      expect(room.tiles).toHaveLength(8)
      expect(room.tiles.every((row) => row.length === 11)).toBe(true)
      expect(room.tiles.join('').split('S')).toHaveLength(2)
      expect(room.tiles.join('').split('D')).toHaveLength(2)
      expect(room.lesson.length).toBeGreaterThan(0)
      expect(room.tip.length).toBeGreaterThan(0)
      expect(room.hint.length).toBeGreaterThan(0)
      expect(room.explanation.length).toBeGreaterThan(0)
      expect(room.starter.length).toBeGreaterThan(0)
      if ((i + 1) % 7 === 0) expect(room.kind).toBe('boss')
      else expect(room.kind).toBe('room')
    }
  })

  for (const room of rooms) {
    it(`clears room ${room.order}: ${room.title}`, () => {
      const code = ROOM_SOLUTIONS[room.id]
      expect(code, room.id).toBeTruthy()
      const starter = runProgram(room, room.starter)
      expect(starter.at(-1)?.action).toBe('error')
      const trace = runProgram(room, code)
      expect(trace.at(-1), JSON.stringify(trace.at(-1))).toMatchObject({ action: 'openDoor', opened: true })
      expect(trace.at(-1)!.tiles.join('')).not.toMatch(/[KWM]/)
    })
  }

  for (const room of rooms.filter((r) => r.order >= 3 && lessonRequiresConstruct(r.lesson))) {
    it(`rejects a construct-free bypass for ${room.title}`, () => {
      const bypass =
        room.order <= 7
          ? room.id === 'twins'
            ? 'move("up",3);move("right",3);openDoor();'
            : room.id === 'stairs'
              ? 'move("right",2);move("up",1);move("right",2);move("up",1);move("right",2);move("up",1);openDoor();'
              : room.id === 'watch'
                ? 'attack();move("right",3);attack();move("right",2);attack();move("right",2);openDoor();'
                : room.id === 'echo'
                  ? 'move("right",1);jump();move("right",2);jump();openDoor();'
                  : 'move("right",2);attack();move("right",2);attack();move("down",2);attack();move("left",2);move("down",2);openDoor();'
          : ROOM_BYPASSES[room.id]
      const trace = runProgram(room, bypass)
      expect(trace.at(-1)?.opened).not.toBe(true)
      expect(trace.at(-1)?.action).toBe('error')
    })
  }
})
