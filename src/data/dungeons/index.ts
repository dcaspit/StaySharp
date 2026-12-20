import type { QuestNode } from '../../types/rpg'
import { DUNGEON_01_ROOMS } from './dungeon-01'
import { getRoomMeta, ROOM_META } from './manifest'

export {
  CAMPAIGN_TRACK,
  DUNGEONS,
  ROOM_META,
  dungeonIndexForRoom,
  getDungeonMeta,
  getRoomMeta,
  roomsForDungeon,
} from './manifest'
export type { DungeonInfo, RoomMeta } from './manifest'

const loaders: Record<number, () => Promise<QuestNode[]>> = {
  1: async () => DUNGEON_01_ROOMS,
  2: async () => (await import('./dungeon-02')).DUNGEON_02_ROOMS,
  3: async () => (await import('./dungeon-03')).DUNGEON_03_ROOMS,
  4: async () => (await import('./dungeon-04')).DUNGEON_04_ROOMS,
  5: async () => (await import('./dungeon-05')).DUNGEON_05_ROOMS,
  6: async () => (await import('./dungeon-06')).DUNGEON_06_ROOMS,
  7: async () => (await import('./dungeon-07')).DUNGEON_07_ROOMS,
  8: async () => (await import('./dungeon-08')).DUNGEON_08_ROOMS,
  9: async () => (await import('./dungeon-09')).DUNGEON_09_ROOMS,
  10: async () => (await import('./dungeon-10')).DUNGEON_10_ROOMS,
}

const cache = new Map<number, QuestNode[]>()

export async function loadDungeonRooms(index: number): Promise<QuestNode[]> {
  const hit = cache.get(index)
  if (hit) return hit
  const loader = loaders[index]
  if (!loader) throw new Error('Unknown dungeon')
  const rooms = await loader()
  cache.set(index, rooms)
  return rooms
}

export async function loadRoom(id: string): Promise<QuestNode | undefined> {
  const meta = getRoomMeta(id)
  if (!meta) return undefined
  const rooms = await loadDungeonRooms(meta.dungeonIndex)
  return rooms.find((room) => room.id === id)
}

export async function loadAllRooms(): Promise<QuestNode[]> {
  const groups = await Promise.all(ROOM_META.map((room) => room.dungeonIndex).filter((v, i, a) => a.indexOf(v) === i).map(loadDungeonRooms))
  return groups.flat()
}

export function getAllBadges() {
  return ROOM_META.map((room) => room.badgeReward)
}
