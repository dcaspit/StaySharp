export type DomainId = 'mobile' | 'backend' | 'frontend' | 'devops' | 'security'

export type TrackStatus = 'playable' | 'coming_soon'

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

export interface EnemyInfo {
  name: string
  title: string
  sprite: MonsterSpriteId
  maxHp: number
  flavorText: string
  hitTaunt: string
  defeatQuote: string
}

export interface TriviaChoice {
  id: string
  label: string
  detail?: string
}

export interface TriviaPayload {
  prompt: string
  filename: string
  code: string
  highlightLines?: number[]
  choices: TriviaChoice[]
  correctChoiceId: string
  explanation: string
  proTip?: string
}

export interface CodingTestResult {
  name: string
  passed: boolean
  inputDisplay: string
  expectedDisplay: string
  actualDisplay?: string
  error?: string
}

export interface CodingTestCase {
  name: string
  inputDisplay: string
  expectedDisplay: string
  run: (fn: (...args: unknown[]) => unknown) => {
    passed: boolean
    actualDisplay?: string
    error?: string
  }
}

export interface CodingPayload {
  prompt: string
  storyContext: string
  filename: string
  functionName: string
  starterCode: string
  solutionCode: string
  hint: string
  explanation: string
  testCases: CodingTestCase[]
}

export interface BossTriviaPhase {
  id: string
  kind: 'trivia'
  title: string
  bossDialogue: string
  damage: number
  trivia: TriviaPayload
}

export interface BossCodingPhase {
  id: string
  kind: 'coding'
  title: string
  bossDialogue: string
  damage: number
  coding: CodingPayload
}

export type BossPhase = BossTriviaPhase | BossCodingPhase

interface QuestNodeBase {
  id: string
  order: number
  title: string
  subtitle: string
  zoneLabel: string
  xpReward: number
  badgeReward?: BadgeDefinition
  enemy: EnemyInfo
  /** Percentage coordinates on the 2D track map (0-100). */
  mapPosition: { x: number; y: number }
}

export interface TriviaQuestNode extends QuestNodeBase {
  kind: 'trivia'
  trivia: TriviaPayload
}

export interface CodingQuestNode extends QuestNodeBase {
  kind: 'coding'
  coding: CodingPayload
}

export interface BossQuestNode extends QuestNodeBase {
  kind: 'boss'
  phases: BossPhase[]
  phase2RepoPreview: {
    repoName: string
    summary: string
    gradingCriteria: string[]
  }
}

export type QuestNode = TriviaQuestNode | CodingQuestNode | BossQuestNode

export interface Track {
  id: string
  domain: DomainId
  name: string
  realmName: string
  tagline: string
  classTitle: string
  masterTitle: string
  status: TrackStatus
  themeGradient: string
  accentHex: string
  estimatedMinutes: number
  previewTopics: string[]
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
  icon: string
  description: string
  flavor: string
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
  phase: number
  mistakes: number
  hintsUsed: number
  revealed: boolean
  cleared: boolean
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
