import { STARTER_EQUIPPED_GEAR } from '../data/equipment.ts'
import type { EquippedGearMap, PendingChest, PlayerSaveState } from '../types/rpg.ts'

export const SAVE_STORAGE_KEY = 'devrealm.save.v1'

export function createInitialSaveState(heroName = 'Nova'): PlayerSaveState {
  return {
    version: 1,
    heroName,
    xp: 0,
    gems: 25,
    streakDays: 0,
    streakShields: 1,
    lastActiveDate: null,
    activeXpBoost: false,
    inventory: {
      xpPotions: 1,
      hintScrolls: 2,
    },
    pendingChests: [],
    equippedGear: { ...STARTER_EQUIPPED_GEAR },
    completedNodeIds: [],
    earnedBadgeIds: [],
    codeDrafts: {},
    bossVictories: {},
  }
}

function isValidChest(value: unknown): value is PendingChest {
  if (!value || typeof value !== 'object') return false
  const c = value as Partial<PendingChest>
  return (
    typeof c.id === 'string' &&
    typeof c.sourceTitle === 'string' &&
    (c.rarity === 'common' || c.rarity === 'epic' || c.rarity === 'legendary')
  )
}

function readAttempt(value: PlayerSaveState['bossAttempt']) {
  if (
    !value ||
    ![value.phase, value.mistakes, value.hintsUsed].every((n) => Number.isSafeInteger(n) && n >= 0)
  )
    return
  return { ...value, revealed: value.revealed === true, cleared: value.cleared === true }
}

export function loadSaveState(): PlayerSaveState {
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY)
    if (!raw) return createInitialSaveState()
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return createInitialSaveState()
    const record = parsed as Partial<PlayerSaveState>
    const defaults = createInitialSaveState()

    const inv = record.inventory
    const xpPotions =
      inv && typeof inv.xpPotions === 'number' && inv.xpPotions >= 0
        ? Math.floor(inv.xpPotions)
        : defaults.inventory.xpPotions
    const hintScrolls =
      inv && typeof inv.hintScrolls === 'number' && inv.hintScrolls >= 0
        ? Math.floor(inv.hintScrolls)
        : defaults.inventory.hintScrolls

    return {
      version: 1,
      bossAttempt: readAttempt(record.bossAttempt),
      heroName:
        typeof record.heroName === 'string' && record.heroName.trim().length > 0
          ? record.heroName.trim().slice(0, 20)
          : defaults.heroName,
      xp: typeof record.xp === 'number' && Number.isFinite(record.xp) && record.xp >= 0 ? record.xp : 0,
      gems:
        typeof record.gems === 'number' && Number.isFinite(record.gems) && record.gems >= 0
          ? Math.floor(record.gems)
          : defaults.gems,
      streakDays:
        typeof record.streakDays === 'number' && record.streakDays >= 0 ? Math.floor(record.streakDays) : 0,
      streakShields:
        typeof record.streakShields === 'number' && record.streakShields >= 0
          ? Math.floor(record.streakShields)
          : defaults.streakShields,
      lastActiveDate: typeof record.lastActiveDate === 'string' ? record.lastActiveDate : null,
      activeXpBoost: Boolean(record.activeXpBoost),
      inventory: { xpPotions, hintScrolls },
      pendingChests: Array.isArray(record.pendingChests) ? record.pendingChests.filter(isValidChest) : [],
      equippedGear:
        record.equippedGear && typeof record.equippedGear === 'object'
          ? (record.equippedGear as EquippedGearMap)
          : { ...STARTER_EQUIPPED_GEAR },
      completedNodeIds: Array.isArray(record.completedNodeIds)
        ? record.completedNodeIds.filter((id): id is string => typeof id === 'string')
        : [],
      earnedBadgeIds: Array.isArray(record.earnedBadgeIds)
        ? record.earnedBadgeIds.filter((id): id is string => typeof id === 'string')
        : [],
      codeDrafts:
        record.codeDrafts && typeof record.codeDrafts === 'object'
          ? Object.fromEntries(
              Object.entries(record.codeDrafts).filter(
                (entry): entry is [string, string] => typeof entry[1] === 'string',
              ),
            )
          : {},
      bossVictories:
        record.bossVictories && typeof record.bossVictories === 'object' ? record.bossVictories : {},
    }
  } catch {
    return createInitialSaveState()
  }
}

export function persistSaveState(state: PlayerSaveState): boolean {
  try {
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}

export function clearSaveState(): void {
  try {
    window.localStorage.removeItem(SAVE_STORAGE_KEY)
  } catch {
    // Ignore storage failures gracefully.
  }
}
