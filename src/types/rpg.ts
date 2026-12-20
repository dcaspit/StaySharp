export type BossGrade = 'S' | 'A' | 'B' | 'C'

export type MonsterSpriteId =
  | 'flex-slime'
  | 'padding-shroom'
  | 'effect-wraith'
  | 'keyless-stump'
  | 'route-drake'
  | 'async-imp'
  | 'lord-jank'

export interface BadgeDefinition {
  id: string
  name: string
  description: string
  icon: 'compass' | 'layers' | 'zap' | 'list' | 'map' | 'flame' | 'crown'
  rarity: 'common' | 'rare' | 'epic' | 'legendary'
}

export interface RankDefinition {
  level: number
  title: string
  shortTitle: string
  minXp: number
  gearLabel: string
  badgeColor: string
}

export type Lesson =
  | 'calls'
  | 'sequence'
  | 'types'
  | 'loop'
  | 'condition'
  | 'function'
  | 'array'
  | 'object'
  | 'interface'
  | 'typealias'
  | 'optional'
  | 'nested'
  | 'destructure'
  | 'plan'
  | 'union'
  | 'typeof'
  | 'discriminant'
  | 'switch'
  | 'tuple'
  | 'narrow'
  | 'fork'
  | 'map'
  | 'filter'
  | 'reduce'
  | 'find'
  | 'some'
  | 'every'
  | 'pipeline'
  | 'higher'
  | 'callback'
  | 'closure'
  | 'defaults'
  | 'rest'
  | 'recurse'
  | 'compose'
  | 'generic'
  | 'multiparam'
  | 'wrapper'
  | 'constraint'
  | 'keyof'
  | 'genericpath'
  | 'polymorph'
  | 'klass'
  | 'ctor'
  | 'fields'
  | 'methods'
  | 'implements'
  | 'fsm'
  | 'automaton'
  | 'record'
  | 'partial'
  | 'required'
  | 'pick'
  | 'omit'
  | 'readonly'
  | 'utility'
  | 'unknown'
  | 'predicate'
  | 'trycatch'
  | 'result'
  | 'validate'
  | 'defend'
  | 'stalker'
  | 'mapped'
  | 'conditional'
  | 'template'
  | 'satisfies'
  | 'asconst'
  | 'combine'
  | 'grandmaster'

export interface QuestNode {
  id: string
  order: number
  title: string
  kind: 'room' | 'boss'
  lesson: Lesson
  concept: string
  subtitle: string
  tip: string
  hint: string
  explanation: string
  starter: string
  tiles: string[]
  xpReward: number
  badgeReward: BadgeDefinition
  mapPosition: { x: number; y: number }
  dungeonId?: string
  dungeonIndex?: number
}

export interface Track {
  id: string
  nodes: QuestNode[]
}

export type EquipmentSlot = 'head' | 'weapon' | 'armor' | 'cape' | 'accessory' | 'artifact'

export type ItemRarity = 'common' | 'rare' | 'epic' | 'legendary'

export interface EquipmentStats {
  hp?: number
  mp?: number
  str?: number
  int?: number
  dex?: number
  luk?: number
}

export interface EquipmentItem {
  id: string
  name: string
  slot: EquipmentSlot
  rarity: ItemRarity
  description: string
  /** Quest node ID that unlocks this item, or null for starter gear */
  unlockNodeId: string | null
  stats: EquipmentStats
}

export type EquippedGearMap = Partial<Record<EquipmentSlot, string>>

export interface CharacterSheetStats {
  hp: number
  maxHp: number
  mp: number
  maxMp: number
  str: number
  int: number
  dex: number
  luk: number
  combatPower: number
  gearBonuses: Required<EquipmentStats>
}

export type ChestRarity = 'common' | 'epic' | 'legendary'

export interface PendingChest {
  id: string
  rarity: ChestRarity
  sourceTitle: string
}

export interface ChestReward {
  chest: PendingChest
  gems: number
  xpPotions: number
  hintScrolls: number
}

export interface PlayerInventory {
  xpPotions: number
  hintScrolls: number
}

export interface BossVictoryRecord {
  trackId: string
  grade: BossGrade
  mistakes: number
  hintsUsed: number
  defeatedAtIso: string
}

export interface Encounter {
  mistakes: number
  hintsUsed: number
  revealed: boolean
}

export interface PlayerSaveState {
  bossAttempt?: Encounter
  version: 1
  heroName: string
  xp: number
  gems: number
  streakDays: number
  streakShields: number
  lastActiveDate: string | null
  activeXpBoost: boolean
  inventory: PlayerInventory
  pendingChests: PendingChest[]
  equippedGear: EquippedGearMap
  completedNodeIds: string[]
  earnedBadgeIds: string[]
  codeDrafts: Record<string, string>
  bossVictories: Record<string, BossVictoryRecord>
}

export interface PlayerProgressSummary {
  level: number
  rank: RankDefinition
  nextRank: RankDefinition | null
  xp: number
  xpIntoLevel: number
  xpRequiredForLevel: number
  levelProgressPct: number
  completedCount: number
  totalNodes: number
  unlockedNodeIds: Set<string>
  currentNodeId: string | null
  bossDefeated: boolean
}
