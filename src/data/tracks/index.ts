import type { BadgeDefinition, Track } from '../../types/rpg.ts'
import { comingSoonTracks } from './comingSoonTracks.ts'
import { mobileFoundationsTrack } from './mobileFoundations.ts'

export const TRACKS: Track[] = [mobileFoundationsTrack, ...comingSoonTracks]

export const DEFAULT_TRACK: Track = mobileFoundationsTrack

export function getAllBadges(): BadgeDefinition[] {
  const badges: BadgeDefinition[] = []
  for (const track of TRACKS) {
    for (const node of track.nodes) {
      if (node.badgeReward) {
        badges.push(node.badgeReward)
      }
    }
  }
  return badges
}

export function getBadgeById(id: string): BadgeDefinition | undefined {
  return getAllBadges().find((b) => b.id === id)
}
