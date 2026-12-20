import { DUNGEON_01_ROOMS } from '../src/data/dungeons/dungeon-01.ts'
import { DUNGEON_02_ROOMS } from '../src/data/dungeons/dungeon-02.ts'
import { DUNGEON_03_ROOMS } from '../src/data/dungeons/dungeon-03.ts'
import { DUNGEONS } from '../src/data/dungeons/manifest.ts'
import { runProgram } from '../src/engine/codeRunner.ts'
import { spawn, type Board, type Frame } from '../src/engine/dungeon.ts'
import { FREE_DUNGEON_COUNT } from '../src/engine/entitlement.ts'
import type { QuestNode } from '../src/types/rpg.ts'

export const STAYSHARP_WEB_URL = 'https://stay-sharp-one.vercel.app/'

export interface MinigameRoomSummary {
  id: string
  order: number
  title: string
  kind: 'room' | 'boss'
  concept: string
  dungeonIndex: number
  dungeonName: string
  xpReward: number
}

export interface MinigameRoomPayload extends MinigameRoomSummary {
  subtitle: string
  tip: string
  hint: string
  starter: string
  tiles: string[]
  totalKeys: number
  totalGuards: number
}

export interface RoomEvaluationResult {
  passed: boolean
  roomId: string
  roomTitle: string
  concept: string
  frames: Frame[]
  finalBoard: Board
  steps: number
  keysCollected: number
  totalKeys: number
  guardsDefeated: number
  totalGuards: number
  xpReward: number
  error: string | null
  errorLine: number | null
  nextRoomId: string | null
  summary: string
}

const FREE_ROOMS: readonly QuestNode[] = [
  ...DUNGEON_01_ROOMS,
  ...DUNGEON_02_ROOMS,
  ...DUNGEON_03_ROOMS,
].filter((room) => (room.dungeonIndex ?? 1) <= FREE_DUNGEON_COUNT)

const ROOMS_BY_ID = new Map<string, QuestNode>(FREE_ROOMS.map((room) => [room.id, room]))

const DUNGEON_NAMES = new Map<number, string>(DUNGEONS.map((d) => [d.index, d.name]))

export function getFreeRooms(dungeon?: number): QuestNode[] {
  if (dungeon === undefined) return [...FREE_ROOMS]
  return FREE_ROOMS.filter((room) => (room.dungeonIndex ?? 1) === dungeon)
}

export function getFreeRoomById(id: string): QuestNode | undefined {
  return ROOMS_BY_ID.get(id)
}

export function getDefaultFreeRoom(): QuestNode {
  return FREE_ROOMS[0]
}

export function getNextFreeRoom(currentId: string): QuestNode {
  const index = FREE_ROOMS.findIndex((room) => room.id === currentId)
  if (index === -1 || index + 1 >= FREE_ROOMS.length) return FREE_ROOMS[0]
  return FREE_ROOMS[index + 1]
}

export function getRandomFreeRoom(excludeId?: string, dungeon?: number): QuestNode {
  const pool = getFreeRooms(dungeon)
  const candidates = pool.length > 1 && excludeId ? pool.filter((room) => room.id !== excludeId) : pool
  const list = candidates.length > 0 ? candidates : FREE_ROOMS
  const idx = Math.floor(Math.random() * list.length)
  return list[idx]
}

export function countRoomEntities(tiles: string[]) {
  const joined = tiles.join('')
  return {
    totalKeys: joined.split('K').length - 1,
    totalGuards: joined.split(/[MW]/).length - 1,
  }
}

export function serializeRoomSummary(room: QuestNode): MinigameRoomSummary {
  const dungeonIndex = room.dungeonIndex ?? 1
  return {
    id: room.id,
    order: room.order,
    title: room.title,
    kind: room.kind,
    concept: room.concept,
    dungeonIndex,
    dungeonName: DUNGEON_NAMES.get(dungeonIndex) ?? `Dungeon ${dungeonIndex}`,
    xpReward: room.xpReward,
  }
}

export function serializeRoomPayload(room: QuestNode): MinigameRoomPayload {
  const { totalKeys, totalGuards } = countRoomEntities(room.tiles)
  return {
    ...serializeRoomSummary(room),
    subtitle: room.subtitle,
    tip: room.tip,
    hint: room.hint,
    starter: room.starter,
    tiles: room.tiles,
    totalKeys,
    totalGuards,
  }
}

export function evaluateRoomSolution(roomId: string, code: string): RoomEvaluationResult {
  const room = getFreeRoomById(roomId)
  if (!room) {
    throw new Error(`Unknown free room "${roomId}". Use list_rooms to see the 21 playable rooms from Dungeons 1–3.`)
  }

  const frames = runProgram(room, code)
  const lastFrame = frames[frames.length - 1]
  const finalBoard: Board = lastFrame
    ? {
        x: lastFrame.x,
        y: lastFrame.y,
        facing: lastFrame.facing,
        tiles: lastFrame.tiles,
        keys: lastFrame.keys,
        guards: lastFrame.guards,
        opened: lastFrame.opened,
      }
    : spawn(room)

  const { totalKeys, totalGuards } = countRoomEntities(room.tiles)
  const failed = !lastFrame || lastFrame.action === 'error' || !lastFrame.opened
  const passed = !failed
  const error = failed ? (lastFrame?.message ?? 'Program produced no actions.') : null
  const errorLine = failed && lastFrame ? lastFrame.line : null
  const nextRoom = getNextFreeRoom(room.id)
  const nextRoomId = nextRoom.id !== room.id ? nextRoom.id : null

  const summary = passed
    ? `CLEARED ${room.title} (${room.concept}) in ${frames.length} step${frames.length === 1 ? '' : 's'}! +${room.xpReward} XP.`
    : `FAILED ${room.title} on line ${errorLine ?? 1}: ${error}`

  return {
    passed,
    roomId: room.id,
    roomTitle: room.title,
    concept: room.concept,
    frames,
    finalBoard,
    steps: frames.length,
    keysCollected: finalBoard.keys,
    totalKeys,
    guardsDefeated: finalBoard.guards,
    totalGuards,
    xpReward: passed ? room.xpReward : 0,
    error,
    errorLine,
    nextRoomId,
    summary,
  }
}

export function formatRoomTextFallback(room: QuestNode): string {
  const { totalKeys, totalGuards } = countRoomEntities(room.tiles)
  const dungeonIndex = room.dungeonIndex ?? 1
  const dungeonName = DUNGEON_NAMES.get(dungeonIndex) ?? `Dungeon ${dungeonIndex}`
  const board = room.tiles.join('\n')

  return [
    `# StaySharp Minigame — Room ${room.order}: ${room.title}${room.kind === 'boss' ? ' [BOSS]' : ''}`,
    `Dungeon ${dungeonIndex}: ${dungeonName} · Concept: ${room.concept} · Reward: ${room.xpReward} XP`,
    '',
    `Objective: ${room.subtitle}`,
    `Targets: ${totalKeys} key${totalKeys === 1 ? '' : 's'}${totalGuards > 0 ? `, ${totalGuards} guard${totalGuards === 1 ? '' : 's'}` : ''}`,
    '',
    'Board (# wall, . floor, S start, K key, D door, ~ lava, M guard, W warden):',
    '```',
    board,
    '```',
    '',
    'Commands: move("right" | "left" | "up" | "down", steps), jump(dir?), attack(dir?), enemyAhead(), openDoor()',
    '',
    'Starter code:',
    '```ts',
    room.starter.trimEnd(),
    '```',
    '',
    `Submit your solution with \`submit_solution\` (roomId: "${room.id}") or request a hint with \`get_hint\`.`,
    `Full campaign (70 rooms): ${STAYSHARP_WEB_URL}`,
  ].join('\n')
}
