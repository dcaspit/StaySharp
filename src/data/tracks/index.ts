import { DUNGEON_01_ROOMS } from '../dungeons/dungeon-01'
import type { Track } from '../../types/rpg'

export const DEFAULT_TRACK: Track = {
  id: 'typescript',
  nodes: DUNGEON_01_ROOMS,
}

export function getAllBadges() {
  return DEFAULT_TRACK.nodes.map((room) => room.badgeReward)
}
