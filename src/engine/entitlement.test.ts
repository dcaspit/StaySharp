import { afterEach, describe, expect, it } from 'vitest'
import { ROOM_META } from '../data/dungeons/manifest'
import {
  FREE_DUNGEON_COUNT,
  canPlayDungeon,
  canPlayRoom,
  hasFullEdition,
  isDungeonPaywalled,
  isRoomPaywalled,
  requiresFullEdition,
  resetFullEditionLicenseCheck,
  setFullEditionLicenseCheck,
} from './entitlement'

afterEach(() => {
  resetFullEditionLicenseCheck()
})

describe('Guild Pass entitlement', () => {
  it('keeps Dungeons 1–3 free and Dungeons 4–10 paywalled', () => {
    expect(FREE_DUNGEON_COUNT).toBe(3)
    expect(hasFullEdition()).toBe(false)
    for (const dungeon of [1, 2, 3]) {
      expect(isDungeonPaywalled(dungeon)).toBe(false)
      expect(canPlayDungeon(dungeon)).toBe(true)
      expect(requiresFullEdition(dungeon)).toBe(false)
    }
    for (const dungeon of [4, 5, 6, 7, 8, 9, 10]) {
      expect(isDungeonPaywalled(dungeon)).toBe(true)
      expect(canPlayDungeon(dungeon)).toBe(false)
      expect(requiresFullEdition(dungeon)).toBe(true)
    }
  })

  it('maps all 70 rooms onto the free or Guild Pass side of the gate', () => {
    expect(ROOM_META).toHaveLength(70)
    const free = ROOM_META.filter((room) => room.dungeonIndex <= FREE_DUNGEON_COUNT)
    const paid = ROOM_META.filter((room) => room.dungeonIndex > FREE_DUNGEON_COUNT)
    expect(free).toHaveLength(21)
    expect(paid).toHaveLength(49)
    for (const room of free) {
      expect(isRoomPaywalled(room.id)).toBe(false)
      expect(canPlayRoom(room.id)).toBe(true)
    }
    for (const room of paid) {
      expect(isRoomPaywalled(room.id)).toBe(true)
      expect(canPlayRoom(room.id)).toBe(false)
      expect(requiresFullEdition(room.id)).toBe(true)
    }
    expect(isRoomPaywalled('missing-room')).toBe(false)
  })

  it('lets a later Guild Pass or desktop license unlock Dungeons 4–10 without changing room ids', () => {
    setFullEditionLicenseCheck(() => true, 'guild-pass')
    expect(hasFullEdition()).toBe(true)
    expect(isDungeonPaywalled(4)).toBe(true)
    expect(requiresFullEdition(4)).toBe(false)
    expect(canPlayRoom('map-mill')).toBe(true)
    expect(canPlayRoom('grandmaster')).toBe(true)
    expect(canPlayRoom('first-gate')).toBe(true)
  })
})
