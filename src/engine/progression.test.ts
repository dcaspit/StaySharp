import { beforeEach, describe, expect, it } from 'vitest'
import { mobileFoundationsTrack } from '../data/tracks/mobileFoundations.ts'
import { computeCharacterStats, equipItemInSlot } from './characterStats.ts'
import {
  activateXpPotion,
  activeStreak,
  applyNodeCompletion,
  calculateBossGrade,
  computeUpdatedStreak,
  getPlayerProgress,
  openNextChest,
} from './progression.ts'
import {
  clearSaveState,
  createInitialSaveState,
  loadSaveState,
  persistSaveState,
  SAVE_STORAGE_KEY,
} from './storage.ts'

describe('RPG progression, chests, potions, streak & storage', () => {
  beforeEach(() => {
    clearSaveState()
  })

  it('starts at Level 1 Apprentice Mobile Dev with starting inventory and Quest 1 unlocked', () => {
    const save = createInitialSaveState()
    const progress = getPlayerProgress(save, mobileFoundationsTrack)

    expect(progress.level).toBe(1)
    expect(progress.rank.title).toBe('Apprentice Mobile Dev')
    expect(save.gems).toBe(25)
    expect(save.inventory.xpPotions).toBe(1)
    expect(save.inventory.hintScrolls).toBe(2)
    expect(save.streakDays).toBe(0)
    expect(progress.unlockedNodeIds.size).toBe(1)
    expect(progress.bossDefeated).toBe(false)
  })

  it('levels up through all 7 quests, ignites streak, spawns chests, and reaches Master rank', () => {
    let save = createInitialSaveState('Hero')
    let levelUps = 0

    for (const node of mobileFoundationsTrack.nodes) {
      const progressBefore = getPlayerProgress(save, mobileFoundationsTrack)
      expect(progressBefore.unlockedNodeIds.has(node.id)).toBe(true)

      const result = applyNodeCompletion(save, node.id, node.xpReward, node.badgeReward?.id, {
        sourceTitle: node.title,
        chestRarity: node.kind === 'boss' ? 'legendary' : 'common',
        todayKey: '2026-12-19',
      })
      save = result.nextSave
      if (result.leveledUp) levelUps++
    }

    const finalProgress = getPlayerProgress(save, mobileFoundationsTrack)
    expect(levelUps).toBeGreaterThanOrEqual(4)
    expect(finalProgress.level).toBe(7)
    expect(finalProgress.rank.title).toBe('Master of Mobile Development')
    expect(finalProgress.bossDefeated).toBe(true)
    expect(finalProgress.completedCount).toBe(7)
    expect(save.streakDays).toBe(1)
    expect(save.pendingChests.length).toBe(7)

    // Opening a chest grants gems & consumables and shrinks queue
    const { nextSave: afterChest, reward } = openNextChest(save)
    expect(reward).not.toBeNull()
    expect(afterChest.gems).toBeGreaterThan(save.gems)
    expect(afterChest.pendingChests.length).toBe(6)

    // Replaying a completed quest awards 0 extra XP and spawns no extra chest
    const first = mobileFoundationsTrack.nodes[0]
    const replay = applyNodeCompletion(afterChest, first.id, first.xpReward, first.badgeReward?.id)
    expect(replay.xpGained).toBe(0)
    expect(replay.spawnedChest).toBeNull()
  })

  it('applies 2x XP Potion boost on next quest and consumes the boost', () => {
    let save = createInitialSaveState('Hero')
    save = activateXpPotion(save)
    expect(save.activeXpBoost).toBe(true)
    expect(save.inventory.xpPotions).toBe(0)

    const first = mobileFoundationsTrack.nodes[0]
    const result = applyNodeCompletion(save, first.id, first.xpReward, first.badgeReward?.id)
    expect(result.boostUsed).toBe(true)
    expect(result.xpGained).toBe(first.xpReward * 2)
    expect(result.nextSave.activeXpBoost).toBe(false)
  })

  it('increments streak across consecutive days and resets after a gap', () => {
    const day1 = computeUpdatedStreak(0, null, '2026-12-19')
    expect(day1.streakDays).toBe(1)

    const sameDay = computeUpdatedStreak(day1.streakDays, day1.lastActiveDate, '2026-12-19')
    expect(sameDay.streakDays).toBe(1)

    const day2 = computeUpdatedStreak(sameDay.streakDays, sameDay.lastActiveDate, '2026-12-20')
    expect(day2.streakDays).toBe(2)

    const afterGap = computeUpdatedStreak(day2.streakDays, day2.lastActiveDate, '2026-12-23')
    expect(afterGap.streakDays).toBe(1)
  })

  it('consumes one shield to bridge exactly one missed day and gives no replay gems', () => {
    const first = applyNodeCompletion(createInitialSaveState(), 'first', 100, undefined, {
      todayKey: '2026-10-31',
    })
    expect(activeStreak(first.nextSave, '2026-11-02')).toBe(1)
    expect(activeStreak(first.nextSave, '2026-11-03')).toBe(0)
    const next = applyNodeCompletion(first.nextSave, 'second', 100, undefined, { todayKey: '2026-11-02' })
    expect(next.nextSave.streakShields).toBe(0)
    expect(next.nextSave.streakDays).toBe(2)
    expect(next.gemsGained).toBeGreaterThan(first.gemsGained)
    const replay = applyNodeCompletion(next.nextSave, 'first', 100, undefined, { todayKey: '2026-11-04' })
    expect(replay.gemsGained).toBe(0)
    expect(replay.nextSave.streakDays).toBe(1)
  })

  it('calculates Boss rank S / A / B / C accurately', () => {
    expect(calculateBossGrade(0, 0)).toBe('S')
    expect(calculateBossGrade(1, 1)).toBe('A')
    expect(calculateBossGrade(3, 1)).toBe('B')
    expect(calculateBossGrade(4, 2)).toBe('C')
  })

  it('persists and reloads save state cleanly, handling corrupted JSON', () => {
    const save = createInitialSaveState('Ari')
    save.xp = 240
    save.gems = 90
    save.streakDays = 3
    save.completedNodeIds = ['rn-1-flex-axis', 'rn-2-platform-card']
    persistSaveState(save)

    const reloaded = loadSaveState()
    expect(reloaded.heroName).toBe('Ari')
    expect(reloaded.xp).toBe(240)
    expect(reloaded.gems).toBe(90)
    expect(reloaded.streakDays).toBe(3)

    window.localStorage.setItem(SAVE_STORAGE_KEY, '{bad-json')
    expect(loadSaveState().xp).toBe(0)
  })

  it('computes HP, MP, attributes, auto-equips stronger quest loot, and allows swapping gear', () => {
    const baseSave = createInitialSaveState('Nova')
    const baseStats = computeCharacterStats(baseSave, 1)
    expect(baseStats.maxHp).toBe(125) // 100 base + 10 headband + 15 tunic
    expect(baseStats.maxMp).toBe(65) // 60 base + 5 wooden stylus

    // Completing Quest 1 auto-equips Flexbox Compass in accessory slot and raises stats
    const q1 = mobileFoundationsTrack.nodes[0]
    const afterQ1 = applyNodeCompletion(baseSave, q1.id, q1.xpReward, q1.badgeReward?.id)
    expect(afterQ1.nextSave.equippedGear.accessory).toBe('eq-acc-compass')
    const nextStats = computeCharacterStats(afterQ1.nextSave, 2)
    expect(nextStats.maxHp).toBeGreaterThan(baseStats.maxHp)
    expect(nextStats.maxMp).toBeGreaterThan(baseStats.maxMp)
    expect(nextStats.str).toBeGreaterThan(baseStats.str)

    // Unequipping accessory drops STR back down
    const unequipped = equipItemInSlot(afterQ1.nextSave, 'accessory', null)
    const unequippedStats = computeCharacterStats(unequipped, 2)
    expect(unequippedStats.str).toBe(nextStats.str - 3)
  })
})
