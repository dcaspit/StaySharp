import type { BossGrade, BossVictoryRecord, PendingChest, PlayerSaveState } from '../types/rpg.ts'
import { createInitialSaveState, sanitizeSaveState } from './storage.ts'

const GRADE_RANK: Record<BossGrade, number> = { S: 4, A: 3, B: 2, C: 1 }

export function parseCloudSave(value: unknown): PlayerSaveState | null {
  if (!value || typeof value !== 'object') return null
  return sanitizeSaveState(value)
}

function uniqueIds(left: string[], right: string[]) {
  return [...new Set([...left, ...right])]
}

function laterDate(left: string | null, right: string | null) {
  if (!left) return right
  if (!right) return left
  return left >= right ? left : right
}

function progressScore(save: PlayerSaveState) {
  return save.completedNodeIds.length * 10_000 + save.xp
}

function betterVictory(left: BossVictoryRecord, right: BossVictoryRecord) {
  const gradeDelta = GRADE_RANK[left.grade] - GRADE_RANK[right.grade]
  if (gradeDelta !== 0) return gradeDelta > 0 ? left : right
  if (left.mistakes !== right.mistakes) return left.mistakes < right.mistakes ? left : right
  if (left.hintsUsed !== right.hintsUsed) return left.hintsUsed < right.hintsUsed ? left : right
  return left.defeatedAtIso <= right.defeatedAtIso ? left : right
}

function mergeVictories(
  left: Record<string, BossVictoryRecord>,
  right: Record<string, BossVictoryRecord>,
) {
  const merged: Record<string, BossVictoryRecord> = { ...left }
  for (const [id, record] of Object.entries(right)) {
    merged[id] = merged[id] ? betterVictory(merged[id], record) : record
  }
  return merged
}

function mergeDrafts(left: Record<string, string>, right: Record<string, string>) {
  const merged: Record<string, string> = { ...left }
  for (const [id, draft] of Object.entries(right)) {
    const current = merged[id]
    if (current === undefined) {
      merged[id] = draft
      continue
    }
    if (draft.length > current.length) merged[id] = draft
  }
  return merged
}

function mergeChests(left: PendingChest[], right: PendingChest[]) {
  const seen = new Set<string>()
  const merged: PendingChest[] = []
  for (const chest of [...left, ...right]) {
    if (seen.has(chest.id)) continue
    seen.add(chest.id)
    merged.push(chest)
  }
  return merged
}

export function savesEqual(left: PlayerSaveState, right: PlayerSaveState) {
  return JSON.stringify(left) === JSON.stringify(right)
}

export function hasMeaningfulProgress(save: PlayerSaveState) {
  const initial = createInitialSaveState()
  return (
    save.completedNodeIds.length > 0 ||
    save.earnedBadgeIds.length > 0 ||
    save.xp > 0 ||
    Object.keys(save.codeDrafts).length > 0 ||
    Object.keys(save.bossVictories).length > 0 ||
    save.gems !== initial.gems ||
    save.heroName !== initial.heroName
  )
}

/** Keep every completed room, badge, draft, and the higher of each resource. */
export function mergePlayerSaves(local: PlayerSaveState, cloud: PlayerSaveState): PlayerSaveState {
  const preferLocal = progressScore(local) >= progressScore(cloud)
  const primary = preferLocal ? local : cloud
  const secondary = preferLocal ? cloud : local
  return {
    version: 1,
    bossAttempt: primary.bossAttempt ?? secondary.bossAttempt,
    heroName: primary.heroName || secondary.heroName,
    xp: Math.max(local.xp, cloud.xp),
    gems: Math.max(local.gems, cloud.gems),
    streakDays: Math.max(local.streakDays, cloud.streakDays),
    streakShields: Math.max(local.streakShields, cloud.streakShields),
    lastActiveDate: laterDate(local.lastActiveDate, cloud.lastActiveDate),
    activeXpBoost: local.activeXpBoost || cloud.activeXpBoost,
    inventory: {
      xpPotions: Math.max(local.inventory.xpPotions, cloud.inventory.xpPotions),
      hintScrolls: Math.max(local.inventory.hintScrolls, cloud.inventory.hintScrolls),
    },
    pendingChests: mergeChests(local.pendingChests, cloud.pendingChests),
    equippedGear: { ...secondary.equippedGear, ...primary.equippedGear },
    completedNodeIds: uniqueIds(local.completedNodeIds, cloud.completedNodeIds),
    earnedBadgeIds: uniqueIds(local.earnedBadgeIds, cloud.earnedBadgeIds),
    codeDrafts: mergeDrafts(local.codeDrafts, cloud.codeDrafts),
    bossVictories: mergeVictories(local.bossVictories, cloud.bossVictories),
  }
}

export function reconcileSaves(local: PlayerSaveState, cloud: PlayerSaveState | null): PlayerSaveState {
  if (!cloud) return local
  if (!hasMeaningfulProgress(local) && hasMeaningfulProgress(cloud)) return cloud
  if (hasMeaningfulProgress(local) && !hasMeaningfulProgress(cloud)) return local
  return mergePlayerSaves(local, cloud)
}
