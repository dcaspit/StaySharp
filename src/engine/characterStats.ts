import { getEquipmentById, getUnlockedEquipment } from '../data/equipment.ts'
import type {
  CharacterSheetStats,
  EquipmentItem,
  EquipmentSlot,
  EquippedGearMap,
  PlayerSaveState,
} from '../types/rpg.ts'

const RARITY_WEIGHT: Record<EquipmentItem['rarity'], number> = {
  common: 1,
  rare: 2,
  epic: 3,
  legendary: 4,
}

export function getItemPowerScore(item: EquipmentItem): number {
  const s = item.stats
  return (
    (s.hp ?? 0) +
    (s.mp ?? 0) +
    ((s.str ?? 0) + (s.int ?? 0) + (s.dex ?? 0) + (s.luk ?? 0)) * 5 +
    RARITY_WEIGHT[item.rarity] * 10
  )
}

export function computeCharacterStats(
  save: PlayerSaveState,
  level: number,
): CharacterSheetStats {
  const unlockedIds = new Set(getUnlockedEquipment(save.completedNodeIds).map((i) => i.id))

  const gearBonuses = {
    hp: 0,
    mp: 0,
    str: 0,
    int: 0,
    dex: 0,
    luk: 0,
  }

  for (const itemId of Object.values(save.equippedGear)) {
    if (!itemId || !unlockedIds.has(itemId)) continue
    const item = getEquipmentById(itemId)
    if (!item) continue
    gearBonuses.hp += item.stats.hp ?? 0
    gearBonuses.mp += item.stats.mp ?? 0
    gearBonuses.str += item.stats.str ?? 0
    gearBonuses.int += item.stats.int ?? 0
    gearBonuses.dex += item.stats.dex ?? 0
    gearBonuses.luk += item.stats.luk ?? 0
  }

  const maxHp = 100 + (level - 1) * 30 + gearBonuses.hp
  const maxMp = 60 + (level - 1) * 20 + gearBonuses.mp
  const str = 5 + level * 2 + gearBonuses.str
  const int = 5 + level * 2 + gearBonuses.int
  const dex = 5 + level * 2 + gearBonuses.dex
  const luk = 4 + level + save.streakDays * 2 + gearBonuses.luk

  const combatPower = maxHp + maxMp + (str + int + dex + luk) * 5

  return {
    hp: maxHp,
    maxHp,
    mp: maxMp,
    maxMp,
    str,
    int,
    dex,
    luk,
    combatPower,
    gearBonuses,
  }
}

export function autoEquipNewLoot(
  currentGear: EquippedGearMap,
  newItems: EquipmentItem[],
): EquippedGearMap {
  const next: EquippedGearMap = { ...currentGear }
  for (const item of newItems) {
    const existing = getEquipmentById(next[item.slot])
    if (!existing || getItemPowerScore(item) > getItemPowerScore(existing)) {
      next[item.slot] = item.id
    }
  }
  return next
}

export function equipItemInSlot(
  save: PlayerSaveState,
  slot: EquipmentSlot,
  itemId: string | null,
): PlayerSaveState {
  const nextGear: EquippedGearMap = { ...save.equippedGear }
  if (itemId === null) {
    delete nextGear[slot]
  } else {
    nextGear[slot] = itemId
  }
  return {
    ...save,
    equippedGear: nextGear,
  }
}
