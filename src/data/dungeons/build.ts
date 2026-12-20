import type { BadgeDefinition, Lesson, QuestNode } from '../../types/rpg'

export const MAP_POSITIONS = [
  [10, 71],
  [23, 51],
  [36, 70],
  [50, 46],
  [64, 68],
  [77, 52],
  [90, 43],
] as const

const ICONS: BadgeDefinition['icon'][] = ['compass', 'flame', 'layers', 'zap', 'map', 'list', 'crown']

export interface RoomDraft {
  id: string
  title: string
  concept: string
  lesson: Lesson
  xpReward: number
  subtitle: string
  tip: string
  hint: string
  explanation: string
  starter: string
  tiles: string[]
}

export function buildDungeonRooms(
  drafts: RoomDraft[],
  dungeonIndex: number,
  dungeonId: string,
  startOrder: number,
): QuestNode[] {
  return drafts.map((room, i) => ({
    ...room,
    order: startOrder + i,
    kind: i === drafts.length - 1 ? 'boss' : 'room',
    dungeonId,
    dungeonIndex,
    mapPosition: { x: MAP_POSITIONS[i][0], y: MAP_POSITIONS[i][1] },
    badgeReward: {
      id: room.id,
      name: room.concept,
      description: room.explanation,
      icon: ICONS[i],
      rarity: i === 6 ? 'legendary' : i > 3 ? 'epic' : i > 1 ? 'rare' : 'common',
    },
  }))
}
