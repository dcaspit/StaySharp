import { getEquipmentUnlockedByNode } from '../data/equipment.ts'
import type {
  BossGrade,
  ChestRarity,
  ChestReward,
  EquipmentItem,
  PendingChest,
  PlayerProgressSummary,
  PlayerSaveState,
  RankDefinition,
} from '../types/rpg.ts'
import { autoEquipNewLoot, computeCharacterStats } from './characterStats.ts'

export const RANKS: RankDefinition[] = [
  {
    level: 1,
    title: 'Dungeon Apprentice',
    shortTitle: 'Apprentice',
    minXp: 0,
    gearLabel: 'Wooden Stylus',
    badgeColor: '#94a3b8',
  },
  {
    level: 2,
    title: 'Gatekeeper',
    shortTitle: 'Gatekeeper',
    minXp: 100,
    gearLabel: 'Metro Buckler',
    badgeColor: '#38bdf8',
  },
  {
    level: 3,
    title: 'Rune Ranger',
    shortTitle: 'Rune Ranger',
    minXp: 240,
    gearLabel: 'Runic Longbow',
    badgeColor: '#22c55e',
  },
  {
    level: 4,
    title: 'State Knight',
    shortTitle: 'State Knight',
    minXp: 500,
    gearLabel: 'Memoized Blade',
    badgeColor: '#a855f7',
  },
  {
    level: 5,
    title: 'Navigation Mage',
    shortTitle: 'Nav Mage',
    minXp: 660,
    gearLabel: 'Deep-Link Staff',
    badgeColor: '#f97316',
  },
  {
    level: 6,
    title: 'Vault Champion',
    shortTitle: 'Champion',
    minXp: 840,
    gearLabel: 'Hermes Aegis',
    badgeColor: '#ec4899',
  },
  {
    level: 7,
    title: 'TypeScript Dungeon Master',
    shortTitle: 'Dungeon Master',
    minXp: 1200,
    gearLabel: 'Crown of 60 FPS',
    badgeColor: '#f5b700',
  },
  {
    level: 8,
    title: 'Schema Adept',
    shortTitle: 'Schema Adept',
    minXp: 1900,
    gearLabel: 'Interface Circlet',
    badgeColor: '#38bdf8',
  },
  {
    level: 9,
    title: 'Union Seer',
    shortTitle: 'Union Seer',
    minXp: 2800,
    gearLabel: 'Forked Lens',
    badgeColor: '#22c55e',
  },
  {
    level: 10,
    title: 'Pipeline Knight',
    shortTitle: 'Pipe Knight',
    minXp: 3800,
    gearLabel: 'Hydra Chainblade',
    badgeColor: '#a855f7',
  },
  {
    level: 11,
    title: 'Closure Sage',
    shortTitle: 'Closure Sage',
    minXp: 4900,
    gearLabel: 'Echo Staff',
    badgeColor: '#f97316',
  },
  {
    level: 12,
    title: 'Generic Warden',
    shortTitle: 'Generic Warden',
    minXp: 6100,
    gearLabel: 'Polymorph Aegis',
    badgeColor: '#ec4899',
  },
  {
    level: 13,
    title: 'Automaton Binder',
    shortTitle: 'Binder',
    minXp: 7400,
    gearLabel: 'Iron Core',
    badgeColor: '#94a3b8',
  },
  {
    level: 14,
    title: 'Archive Keeper',
    shortTitle: 'Archivist',
    minXp: 8800,
    gearLabel: 'Record Codex',
    badgeColor: '#38bdf8',
  },
  {
    level: 15,
    title: 'Nullbreaker',
    shortTitle: 'Nullbreaker',
    minXp: 10300,
    gearLabel: 'Guard Lantern',
    badgeColor: '#22c55e',
  },
  {
    level: 16,
    title: 'TypeScript Grandmaster',
    shortTitle: 'Grandmaster',
    minXp: 12000,
    gearLabel: 'Crown of Inference',
    badgeColor: '#f5b700',
  },
]

export function getRankForXp(xp: number): {
  rank: RankDefinition
  nextRank: RankDefinition | null
} {
  let current = RANKS[0]
  let next: RankDefinition | null = RANKS[1] ?? null

  for (let i = 0; i < RANKS.length; i++) {
    const candidate = RANKS[i]
    if (xp >= candidate.minXp) {
      current = candidate
      next = RANKS[i + 1] ?? null
    } else {
      break
    }
  }

  return { rank: current, nextRank: next }
}

export function getUnlockedNodeIds(
  track: { nodes: { id: string; order: number }[] },
  completedNodeIds: string[],
): Set<string> {
  const completed = new Set(completedNodeIds)
  const unlocked = new Set<string>()
  const sorted = [...track.nodes].sort((a, b) => a.order - b.order)

  for (let i = 0; i < sorted.length; i++) {
    const node = sorted[i]
    if (i === 0) {
      unlocked.add(node.id)
    } else {
      const prev = sorted[i - 1]
      if (completed.has(prev.id)) {
        unlocked.add(node.id)
      }
    }
  }

  return unlocked
}

export function getPlayerProgress(
  save: PlayerSaveState,
  track: { nodes: { id: string; order: number; kind: 'room' | 'boss' }[] },
): PlayerProgressSummary {
  const { rank, nextRank } = getRankForXp(save.xp)
  const xpIntoLevel = nextRank ? Math.max(0, save.xp - rank.minXp) : rank.minXp
  const xpRequiredForLevel = nextRank ? Math.max(1, nextRank.minXp - rank.minXp) : rank.minXp
  const levelProgressPct = nextRank
    ? Math.min(100, Math.round((xpIntoLevel / xpRequiredForLevel) * 100))
    : 100

  const unlockedNodeIds = getUnlockedNodeIds(track, save.completedNodeIds)
  const completedSet = new Set(save.completedNodeIds)
  const sortedNodes = [...track.nodes].sort((a, b) => a.order - b.order)

  const trackCompletedCount = sortedNodes.filter((n) => completedSet.has(n.id)).length
  const nextUnfinished = sortedNodes.find((n) => unlockedNodeIds.has(n.id) && !completedSet.has(n.id))
  const currentNodeId = nextUnfinished?.id ?? sortedNodes[sortedNodes.length - 1]?.id ?? null

  const lastNode = sortedNodes[sortedNodes.length - 1]
  const bossDefeated = Boolean(lastNode && lastNode.kind === 'boss' && completedSet.has(lastNode.id))

  return {
    level: rank.level,
    rank,
    nextRank,
    xp: save.xp,
    xpIntoLevel,
    xpRequiredForLevel,
    levelProgressPct,
    completedCount: trackCompletedCount,
    totalNodes: sortedNodes.length,
    unlockedNodeIds,
    currentNodeId,
    bossDefeated,
  }
}

export function calculateBossGrade(mistakes: number, hintsUsed: number): BossGrade {
  const penalty = mistakes + hintsUsed
  if (penalty === 0) return 'S'
  if (penalty <= 2) return 'A'
  if (penalty <= 4) return 'B'
  return 'C'
}

export function getLocalDateKey(now: Date = new Date()): string {
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

// A streak is still live if today's quest can extend it (including one shield).
export function activeStreak(save: PlayerSaveState, today = getLocalDateKey()) {
  if (!save.lastActiveDate) return 0
  const days = (Date.parse(today) - Date.parse(save.lastActiveDate)) / 86_400_000
  return days <= 1 || (days === 2 && save.streakShields > 0) ? save.streakDays : 0
}

export function computeUpdatedStreak(
  currentStreak: number,
  lastActiveDate: string | null,
  todayKey: string,
): { streakDays: number; lastActiveDate: string } {
  if (lastActiveDate === todayKey) {
    return { streakDays: Math.max(1, currentStreak), lastActiveDate: todayKey }
  }
  if (lastActiveDate) {
    const prev = new Date(`${lastActiveDate}T00:00:00`)
    const today = new Date(`${todayKey}T00:00:00`)
    const diffDays = Math.round((today.getTime() - prev.getTime()) / 86_400_000)
    if (diffDays === 1) {
      return { streakDays: currentStreak + 1, lastActiveDate: todayKey }
    }
  }
  return { streakDays: 1, lastActiveDate: todayKey }
}

export function activateXpPotion(save: PlayerSaveState): PlayerSaveState {
  if (save.activeXpBoost || save.inventory.xpPotions <= 0) return save
  return {
    ...save,
    activeXpBoost: true,
    inventory: {
      ...save.inventory,
      xpPotions: save.inventory.xpPotions - 1,
    },
  }
}

export function openNextChest(save: PlayerSaveState): {
  nextSave: PlayerSaveState
  reward: ChestReward | null
} {
  if (save.pendingChests.length === 0) {
    return { nextSave: save, reward: null }
  }
  const [chest, ...rest] = save.pendingChests
  const table: Record<ChestRarity, { gems: number; xpPotions: number; hintScrolls: number }> = {
    common: { gems: 35, xpPotions: 1, hintScrolls: 1 },
    epic: { gems: 75, xpPotions: 1, hintScrolls: 2 },
    legendary: { gems: 200, xpPotions: 2, hintScrolls: 3 },
  }
  const drop = table[chest.rarity]
  const reward: ChestReward = {
    chest,
    gems: drop.gems,
    xpPotions: drop.xpPotions,
    hintScrolls: drop.hintScrolls,
  }

  return {
    nextSave: {
      ...save,
      gems: save.gems + drop.gems,
      inventory: {
        xpPotions: save.inventory.xpPotions + drop.xpPotions,
        hintScrolls: save.inventory.hintScrolls + drop.hintScrolls,
      },
      pendingChests: rest,
    },
    reward,
  }
}

export function questGems(save: PlayerSaveState) {
  const stats = computeCharacterStats(save, getRankForXp(save.xp).rank.level)
  return 15 + Math.floor(stats.combatPower / 400)
}

export function applyNodeCompletion(
  save: PlayerSaveState,
  nodeId: string,
  xpReward: number,
  badgeId?: string,
  options?: {
    sourceTitle?: string
    chestRarity?: ChestRarity
    todayKey?: string
  },
): {
  nextSave: PlayerSaveState
  gemsGained: number
  xpGained: number
  boostUsed: boolean
  leveledUp: boolean
  previousRank: RankDefinition
  newRank: RankDefinition
  newlyEarnedBadgeId: string | null
  spawnedChest: PendingChest | null
  unlockedEquipment: EquipmentItem[]
} {
  const previousRank = getRankForXp(save.xp).rank
  const alreadyCompleted = save.completedNodeIds.includes(nodeId)
  const boostUsed = !alreadyCompleted && save.activeXpBoost
  const xpGained = alreadyCompleted ? 0 : boostUsed ? xpReward * 2 : xpReward
  const nextXp = save.xp + xpGained

  const completedNodeIds = alreadyCompleted ? save.completedNodeIds : [...save.completedNodeIds, nodeId]

  const hasBadge = badgeId ? save.earnedBadgeIds.includes(badgeId) : true
  const newlyEarnedBadgeId = badgeId && !hasBadge ? badgeId : null
  const earnedBadgeIds = newlyEarnedBadgeId
    ? [...save.earnedBadgeIds, newlyEarnedBadgeId]
    : save.earnedBadgeIds

  const todayKey = options?.todayKey ?? getLocalDateKey()
  const shield =
    save.streakDays > 0 &&
    save.streakShields > 0 &&
    save.lastActiveDate !== null &&
    Date.parse(todayKey) - Date.parse(save.lastActiveDate) === 2 * 86_400_000
  const streak = shield
    ? { streakDays: save.streakDays + 1, lastActiveDate: todayKey }
    : computeUpdatedStreak(save.streakDays, save.lastActiveDate, todayKey)
  const gems = alreadyCompleted ? 0 : questGems(save)

  const spawnedChest: PendingChest | null = !alreadyCompleted
    ? {
        id: `chest-${nodeId}-${completedNodeIds.length}`,
        rarity: options?.chestRarity ?? 'common',
        sourceTitle: options?.sourceTitle ?? nodeId,
      }
    : null

  const pendingChests = spawnedChest ? [...save.pendingChests, spawnedChest] : save.pendingChests

  const unlockedEquipment = alreadyCompleted ? [] : getEquipmentUnlockedByNode(nodeId)
  const equippedGear =
    unlockedEquipment.length > 0 ? autoEquipNewLoot(save.equippedGear, unlockedEquipment) : save.equippedGear

  const newRank = getRankForXp(nextXp).rank
  const leveledUp = newRank.level > previousRank.level

  return {
    nextSave: {
      ...save,
      xp: nextXp,
      gems: save.gems + gems,
      streakShields: save.streakShields - Number(shield),
      streakDays: streak.streakDays,
      lastActiveDate: streak.lastActiveDate,
      activeXpBoost: boostUsed ? false : save.activeXpBoost,
      pendingChests,
      equippedGear,
      completedNodeIds,
      earnedBadgeIds,
    },
    gemsGained: gems,
    xpGained,
    boostUsed,
    leveledUp,
    previousRank,
    newRank,
    newlyEarnedBadgeId,
    spawnedChest,
    unlockedEquipment,
  }
}
