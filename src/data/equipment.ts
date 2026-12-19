import type { EquipmentSlot, EquipmentItem, EquippedGearMap } from '../types/rpg'
export const EQUIPMENT_SLOTS: { id: EquipmentSlot; label: string }[] = [
  { id: 'head', label: 'Headgear' },
  { id: 'weapon', label: 'Weapon' },
  { id: 'armor', label: 'Armor' },
  { id: 'accessory', label: 'Charm' },
  { id: 'artifact', label: 'Grimoire' },
  { id: 'cape', label: 'Cloak' },
]
export const EQUIPMENT_CATALOG: EquipmentItem[] = [
  {
    id: 'eq-head-band',
    slot: 'head',
    rarity: 'common',
    stats: { hp: 10, luk: 1 },
    name: 'Crimson Headband',
    description: 'Keeps the soot out of your eyes.',
    unlockNodeId: null,
  },
  {
    id: 'eq-weapon-stylus',
    slot: 'weapon',
    rarity: 'common',
    stats: { str: 2, mp: 5 },
    name: 'Wooden Stylus',
    description: 'A wand for drawing runes.',
    unlockNodeId: null,
  },
  {
    id: 'eq-armor-tunic',
    slot: 'armor',
    rarity: 'common',
    stats: { hp: 15, dex: 1 },
    name: 'Apprentice Tunic',
    description: 'Light cloth made for adventuring.',
    unlockNodeId: null,
  },
  {
    id: 'eq-acc-compass',
    slot: 'accessory',
    rarity: 'common',
    stats: { str: 3, mp: 10, luk: 2 },
    name: 'Pathfinder Compass',
    description: 'Points toward enchanted gates.',
    unlockNodeId: 'first-gate',
  },
  {
    id: 'eq-armor-brigandine',
    slot: 'armor',
    rarity: 'rare',
    stats: { hp: 45, str: 4, dex: 2 },
    name: 'Ember Brigandine',
    description: 'Forged from the stone between lava flows.',
    unlockNodeId: 'embers',
  },
  {
    id: 'eq-acc-ward',
    slot: 'accessory',
    rarity: 'rare',
    stats: { mp: 35, int: 5, luk: 3 },
    name: 'Twin Ward',
    description: 'Made from two matching keys.',
    unlockNodeId: 'twins',
  },
  {
    id: 'eq-art-scroll',
    slot: 'artifact',
    rarity: 'rare',
    stats: { mp: 30, int: 4, dex: 4 },
    name: 'Loop Grimoire',
    description: 'The last page leads to the first.',
    unlockNodeId: 'stairs',
  },
  {
    id: 'eq-head-hood',
    slot: 'head',
    rarity: 'rare',
    stats: { hp: 30, mp: 25, dex: 4, luk: 3 },
    name: 'Wayfinder Hood',
    description: 'Spots the faintest trace of an enemy.',
    unlockNodeId: 'watch',
  },
  {
    id: 'eq-cape-zerolag',
    slot: 'cape',
    rarity: 'epic',
    stats: { hp: 40, mp: 35, dex: 6, int: 4 },
    name: 'Echo Mantle',
    description: 'Woven from the echoes of the vault.',
    unlockNodeId: 'echo',
  },
  {
    id: 'eq-weapon-hermes',
    slot: 'weapon',
    rarity: 'epic',
    stats: { str: 7, int: 6, mp: 20 },
    name: 'Hermes Spellblade',
    description: 'Each swing leaves a trail of runes.',
    unlockNodeId: 'echo',
  },
  {
    id: 'eq-head-crown',
    slot: 'head',
    rarity: 'legendary',
    stats: { hp: 80, mp: 60, str: 8, int: 8, dex: 8, luk: 10 },
    name: 'Crown of Escape',
    description: 'Glows with sunlight from beyond the gate.',
    unlockNodeId: 'warden',
  },
  {
    id: 'eq-art-codex',
    slot: 'artifact',
    rarity: 'legendary',
    stats: { mp: 65, int: 9, dex: 7 },
    name: 'Codex of Paths',
    description: 'Holds every route through the dungeon.',
    unlockNodeId: 'warden',
  },
]
export const STARTER_EQUIPPED_GEAR: EquippedGearMap = {
  head: 'eq-head-band',
  weapon: 'eq-weapon-stylus',
  armor: 'eq-armor-tunic',
}

export function getEquipmentById(id: string | undefined): EquipmentItem | undefined {
  if (!id) return undefined
  return EQUIPMENT_CATALOG.find((item) => item.id === id)
}

export function getUnlockedEquipment(completedNodeIds: string[]): EquipmentItem[] {
  const completed = new Set(completedNodeIds)
  return EQUIPMENT_CATALOG.filter((item) => item.unlockNodeId === null || completed.has(item.unlockNodeId))
}

export function getEquipmentUnlockedByNode(nodeId: string): EquipmentItem[] {
  return EQUIPMENT_CATALOG.filter((item) => item.unlockNodeId === nodeId)
}
