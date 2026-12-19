import type { EquipmentItem, EquipmentSlot, EquippedGearMap } from '../types/rpg.ts'

export const EQUIPMENT_SLOTS: { id: EquipmentSlot; label: string; emptyIcon: string }[] = [
  { id: 'head', label: 'Headgear', emptyIcon: '👑' },
  { id: 'weapon', label: 'Weapon', emptyIcon: '⚔️' },
  { id: 'armor', label: 'Armor', emptyIcon: '🛡️' },
  { id: 'cape', label: 'Cloak', emptyIcon: '🧣' },
  { id: 'accessory', label: 'Charm', emptyIcon: '🧭' },
  { id: 'artifact', label: 'Grimoire', emptyIcon: '📖' },
]

export const EQUIPMENT_CATALOG: EquipmentItem[] = [
  // Starter Gear (Unlocked from Lv.1)
  {
    id: 'eq-head-band',
    name: 'Crimson Dev Headband',
    slot: 'head',
    rarity: 'common',
    icon: '🎀',
    description: 'Keeps hair out of your eyes during midnight Expo builds.',
    flavor: 'Worn by every Apprentice Mobile Dev on day one.',
    unlockNodeId: null,
    stats: { hp: 10, luk: 1 },
  },
  {
    id: 'eq-weapon-stylus',
    name: 'Wooden Stylus',
    slot: 'weapon',
    rarity: 'common',
    icon: '🪄',
    description: 'A humble oak wand carved for tapping simulator buttons.',
    flavor: 'Simple, sturdy, and immune to hot-reload glitches.',
    unlockNodeId: null,
    stats: { str: 2, mp: 5 },
  },
  {
    id: 'eq-armor-tunic',
    name: 'Meadow Apprentice Tunic',
    slot: 'armor',
    rarity: 'common',
    icon: '👕',
    description: 'Light emerald cloth stitched for long debugging sessions.',
    flavor: 'Smells faintly of fresh coffee and green builds.',
    unlockNodeId: null,
    stats: { hp: 15, dex: 1 },
  },

  // Quest Loot Gear (Unlocked by clearing Mobile Foundations quests!)
  {
    id: 'eq-acc-compass',
    name: 'Flexbox Compass',
    slot: 'accessory',
    rarity: 'common',
    icon: '🧭',
    description: 'Always points down the column main axis unless flipped to row.',
    flavor: 'Dropped by the Flex Slime of Henesys Layout Plains.',
    unlockNodeId: 'rn-1-flex-axis',
    stats: { str: 3, mp: 10, luk: 2 },
  },
  {
    id: 'eq-armor-brigandine',
    name: 'Dual-OS Brigandine',
    slot: 'armor',
    rarity: 'rare',
    icon: '🦺',
    description: 'Forged with iOS shadow silk on one side and Android elevation plates on the other.',
    flavor: 'Prize from defeating the Padding Shroom.',
    unlockNodeId: 'rn-2-platform-card',
    stats: { hp: 45, str: 4, dex: 2 },
  },
  {
    id: 'eq-acc-ward',
    name: 'Effect Ward Amulet',
    slot: 'accessory',
    rarity: 'rare',
    icon: '🔮',
    description: 'Stabilizes object references and breaks infinite render curses.',
    flavor: 'Crystallized from the banished Effect Wraith.',
    unlockNodeId: 'rn-3-effect-loop',
    stats: { mp: 35, int: 5, luk: 3 },
  },
  {
    id: 'eq-art-scroll',
    name: 'FlatList Grimoire',
    slot: 'artifact',
    rarity: 'rare',
    icon: '📜',
    description: 'Inscribed with pure deduplication spells and sacred string keys.',
    flavor: 'Carved from the ancient bark of the Keyless Stump.',
    unlockNodeId: 'rn-4-flatlist-feed',
    stats: { mp: 30, int: 4, dex: 4 },
  },
  {
    id: 'eq-head-hood',
    name: 'Expo Wayfinder Hood',
    slot: 'head',
    rarity: 'rare',
    icon: '🧢',
    description: 'Grants sharp sight to coerce string URL params before strict checks.',
    flavor: 'Claimed high above the Router Skybridge.',
    unlockNodeId: 'rn-5-expo-router',
    stats: { hp: 30, mp: 25, dex: 4, luk: 3 },
  },
  {
    id: 'eq-cape-zerolag',
    name: 'Zero-Lag Mantle',
    slot: 'cape',
    rarity: 'epic',
    icon: '🧥',
    description: 'Flows with optimistic UI energy — responds in 0ms on every tap.',
    flavor: 'Woven from the lightning of the Hermes Spire.',
    unlockNodeId: 'rn-6-optimistic-toggle',
    stats: { hp: 40, mp: 35, dex: 6, int: 4 },
  },
  {
    id: 'eq-weapon-hermes',
    name: 'Hermes Spellblade',
    slot: 'weapon',
    rarity: 'epic',
    icon: '⚔️',
    description: 'An arcane bytecode blade tuned for instant native startup.',
    flavor: 'Unlocked by mastering optimistic state helpers.',
    unlockNodeId: 'rn-6-optimistic-toggle',
    stats: { str: 7, int: 6, mp: 20 },
  },
  {
    id: 'eq-head-crown',
    name: 'Crown of 60 FPS',
    slot: 'head',
    rarity: 'legendary',
    icon: '👑',
    description: 'Radiates an unbreakable 16.6ms frame-budget aura across all realms.',
    flavor: 'Trophy seized from Lord Jank, The Frame-Drop Golem.',
    unlockNodeId: 'rn-7-boss-lord-jank',
    stats: { hp: 80, mp: 60, str: 8, int: 8, dex: 8, luk: 10 },
  },
  {
    id: 'eq-art-codex',
    name: 'Codex of Virtualization',
    slot: 'artifact',
    rarity: 'legendary',
    icon: '📘',
    description: 'Contains the forbidden math that tames 10,000-row lists effortlessly.',
    flavor: 'Masterwork unlocked upon conquering React Native Foundations.',
    unlockNodeId: 'rn-7-boss-lord-jank',
    stats: { mp: 65, int: 9, dex: 7 },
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
  return EQUIPMENT_CATALOG.filter(
    (item) => item.unlockNodeId === null || completed.has(item.unlockNodeId),
  )
}

export function getEquipmentUnlockedByNode(nodeId: string): EquipmentItem[] {
  return EQUIPMENT_CATALOG.filter((item) => item.unlockNodeId === nodeId)
}
