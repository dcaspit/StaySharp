import { useState } from 'react'
import { getEquipmentUnlockedByNode } from '../data/equipment.ts'
import type {
  PlayerProgressSummary,
  PlayerSaveState,
  QuestNode,
  Track,
} from '../types/rpg.ts'
import { DomainIcon, MonsterSprite } from './Sprites.tsx'

function getKindBadge(kind: QuestNode['kind']) {
  if (kind === 'trivia') {
    return { label: 'CODE READ', bg: 'bg-sky-600 text-white' }
  }
  if (kind === 'coding') {
    return { label: 'CODE LAB', bg: 'bg-emerald-600 text-white' }
  }
  return { label: 'ZONE BOSS', bg: 'bg-rose-600 text-white' }
}

const PATH_FAQ = [
  {
    q: 'How does the RPG Character progression work?',
    a: 'Every quest you conquer awards EXP, Arcane Gems, an enchanted Loot Chest, and new Equipment (from the Flexbox Compass to the legendary Crown of 60 FPS). Visit your Character Page anytime to inspect your HP, MP, EXP, attributes, open chests, and swap gear.',
  },
  {
    q: 'Why does the Mobile Engineer Path start with React Native & Expo?',
    a: 'React Native + Expo lets you build real cross-platform iOS & Android apps fast while mastering core mobile engineering skills: Flexbox axes, Platform styles, FlatList virtualization, deep linking, and 60 FPS state updates.',
  },
  {
    q: 'What are Guided Boss Projects (Phase 2)?',
    a: 'Beyond in-browser boss battles like Lord Jank, Phase 2 adds downloadable Expo starter repos where you build real features locally and push for automated AI Code Review grading (Rank S / A / B / C).',
  },
  {
    q: 'When do Backend, Frontend, DevOps & Security realms unlock?',
    a: 'DevRealm is built on a pluggable multi-track engine. Mobile Foundations is playable end-to-end today, with Backend, Frontend, DevOps, and Security realms queued next.',
  },
]

export function WorldMap({
  tracks,
  activeTrack,
  save,
  progress,
  onSelectNode,
  onUseXpPotion,
  onOpenCharacter,
  onOpenVictoryCard,
}: {
  tracks: Track[]
  activeTrack: Track
  save: PlayerSaveState
  progress: PlayerProgressSummary
  onSelectNode: (node: QuestNode) => void
  onUseXpPotion: () => void
  onOpenCharacter: () => void
  onOpenVictoryCard: () => void
}) {
  const [previewTrack, setPreviewTrack] = useState<Track | null>(null)
  const [openFaqIndex, setOpenFaqIndex] = useState<number>(0)

  const completedSet = new Set(save.completedNodeIds)
  const sortedNodes = [...activeTrack.nodes].sort((a, b) => a.order - b.order)
  const currentNode =
    sortedNodes.find((n) => n.id === progress.currentNodeId) ?? sortedNodes[0] ?? null

  const xpMultiplier = save.activeXpBoost ? 2 : 1

  return (
    <section className="space-y-5">
      {/* Top Realm Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {tracks.map((track) => {
            const isPlayable = track.status === 'playable'
            const isActive = previewTrack
              ? previewTrack.id === track.id
              : activeTrack.id === track.id

            return (
              <button
                key={track.id}
                type="button"
                onClick={() => {
                  if (isPlayable) setPreviewTrack(null)
                  else setPreviewTrack(track)
                }}
                className={`rpg-btn flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer ${
                  isActive && isPlayable
                    ? 'bg-gradient-to-b from-emerald-400 to-emerald-600 text-white'
                    : isActive && !isPlayable
                      ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-[#2b1a0e]'
                      : isPlayable
                        ? 'bg-emerald-100 text-emerald-950'
                        : 'bg-[#1f2e4a] text-slate-200 border-[#0f172a]'
                }`}
              >
                <DomainIcon domain={track.domain} className="w-4 h-4 shrink-0" />
                <span>{track.domain === 'mobile' ? 'Mobile · RN & Expo' : track.name}</span>
                {isPlayable ? (
                  <span className="font-pixel text-[9px] px-1.5 py-0.5 rounded bg-black/25 text-amber-200">
                    PLAY
                  </span>
                ) : (
                  <span className="font-pixel text-[9px] px-1.5 py-0.5 rounded bg-slate-900/70 text-amber-300">
                    SOON
                  </span>
                )}
              </button>
            )
          })}
        </div>

        <button
          type="button"
          onClick={onOpenCharacter}
          className="rpg-btn px-3.5 py-2 rounded-xl bg-gradient-to-b from-violet-400 to-indigo-600 text-white font-display font-bold text-xs sm:text-sm cursor-pointer"
        >
          🛡️ Character &amp; Gear
        </button>
      </div>

      {/* Locked Realm Teaser Banner */}
      {previewTrack && (
        <div className="rpg-grimoire rounded-2xl p-5 sm:p-6 text-slate-100 relative overflow-hidden">
          <div
            className={`absolute inset-0 bg-gradient-to-r ${previewTrack.themeGradient} opacity-15 pointer-events-none`}
          />
          <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-2.5 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-pixel text-[10px] px-2 py-1 rounded bg-amber-400 text-[#2b1a0e]">
                  LOCKED REALM · COMING SOON
                </span>
                <span className="font-pixel text-[10px] px-2 py-1 rounded bg-white/10 text-sky-200">
                  CLASS: {previewTrack.classTitle.toUpperCase()}
                </span>
              </div>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
                {previewTrack.realmName} — {previewTrack.name}
              </h2>
              <p className="text-slate-200/90 text-sm sm:text-base">{previewTrack.tagline}</p>
              <div className="flex flex-wrap gap-2 pt-1">
                {previewTrack.previewTopics.map((topic) => (
                  <span
                    key={topic}
                    className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-900/70 border border-white/15 text-amber-200"
                  >
                    🔒 {topic}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex flex-col items-start md:items-end gap-2 shrink-0">
              <div className="text-xs text-slate-300">
                Endgame Title: <strong className="text-amber-300">{previewTrack.masterTitle}</strong>
              </div>
              <button
                type="button"
                onClick={() => setPreviewTrack(null)}
                className="rpg-btn px-4 py-2.5 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 text-white font-display font-bold text-sm cursor-pointer"
              >
                Return to Mobile Realm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Enchanted Mentor Welcome Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-b from-blue-600 to-indigo-800 border-2 border-amber-400 flex items-center justify-center text-lg shadow-[0_0_14px_rgba(245,183,0,0.35)]">
            🧙‍♂️
          </div>
          <p className="text-sm sm:text-base text-sky-100 font-medium">
            Welcome back, <strong className="text-amber-300">{save.heroName}</strong>!{' '}
            {progress.bossDefeated
              ? 'You conquered Zone 1 — admire your legendary gear on your Character Page or replay any battle!'
              : "Your grimoire is open — let's level up!"}
          </p>
        </div>

        {save.pendingChests.length > 0 && (
          <button
            type="button"
            data-testid="track-chest-banner-btn"
            onClick={onOpenCharacter}
            className="text-xs font-bold px-3.5 py-1.5 rounded-full bg-amber-400/20 border border-amber-400 text-amber-200 hover:bg-amber-400/30 transition-colors cursor-pointer animate-pulse"
          >
            🎁 {save.pendingChests.length} Loot Chest{save.pendingChests.length > 1 ? 's' : ''} ready on Character Page →
          </button>
        )}
      </div>

      {/* Hero Path Card: Daily Streak (Left) + Active Path Stepper (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Daily Streak & Frost Shield Card */}
        <div className="lg:col-span-3 rpg-grimoire rounded-2xl p-4 sm:p-5 text-slate-100 flex flex-col justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-amber-200">
              {save.streakDays > 0 ? '✦ Arcane flame lit!' : "Do today's quest!"}
            </div>
            <div className="text-[11px] text-slate-300/80 italic mt-0.5">
              {save.streakDays > 0 ? 'Boosts your Bug Sense (LUK)' : 'Start a new streak'}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 py-1">
            <div className="flex items-center gap-3">
              <div
                className={`w-14 h-14 rounded-2xl border-2 flex items-center justify-center text-3xl shadow-inner ${
                  save.streakDays > 0
                    ? 'bg-orange-500/20 border-orange-400 shadow-[0_0_18px_rgba(249,115,22,0.35)]'
                    : 'bg-slate-800/80 border-slate-600'
                }`}
              >
                🔥
              </div>
              <div>
                <div className="text-[11px] uppercase tracking-wide text-slate-400 font-semibold">
                  Current streak
                </div>
                <div
                  data-testid="track-streak-count"
                  className="font-display font-bold text-3xl text-white leading-none mt-0.5"
                >
                  {save.streakDays}
                </div>
              </div>
            </div>

            <div
              title="Frost Shields protect your streak if you miss a day"
              className="flex flex-col items-center px-2.5 py-2 rounded-xl bg-sky-500/15 border border-sky-400/40"
            >
              <span className="text-lg">🛡️</span>
              <span className="font-pixel text-[9px] text-sky-200 mt-0.5">
                x{save.streakShields}
              </span>
            </div>
          </div>
        </div>

        {/* Active Path + Horizontal Glowing Stepper Card */}
        <div className="lg:col-span-9 rpg-grimoire rounded-2xl p-4 sm:p-6 text-slate-100 flex flex-col justify-between gap-5">
          {/* Header + Consumables + Continue Learning CTA */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-baseline gap-2">
                <h1 className="font-display font-bold text-2xl sm:text-3xl text-white">
                  Mobile Engineer Path
                </h1>
                <span className="text-xs sm:text-sm text-sky-300 font-semibold">
                  (React Native &amp; Expo)
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                {activeTrack.name} ·{' '}
                <strong className="text-amber-300">
                  {progress.completedCount}/{progress.totalNodes} Quests Cleared
                </strong>
              </p>
            </div>

            {/* Consumable Slots + Primary Gold Button */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div
                title="Hint Scrolls available for coding quests"
                className="px-2.5 py-2 rounded-xl bg-slate-900/80 border border-amber-400/35 text-xs font-bold text-amber-200 flex items-center gap-1.5"
              >
                <span>📜</span>
                <span className="font-pixel text-[10px]">x{save.inventory.hintScrolls}</span>
              </div>

              <button
                type="button"
                data-testid="track-potion-btn"
                disabled={save.activeXpBoost || save.inventory.xpPotions <= 0}
                onClick={onUseXpPotion}
                title={
                  save.activeXpBoost
                    ? '2× XP Boost Active!'
                    : 'Drink an XP Potion to double XP on your next quest'
                }
                className={`px-2.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer disabled:cursor-default ${
                  save.activeXpBoost
                    ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                    : save.inventory.xpPotions > 0
                      ? 'bg-violet-500/20 border-violet-400/60 text-violet-200 hover:bg-violet-500/35'
                      : 'bg-slate-900/60 border-slate-700 text-slate-500'
                }`}
              >
                <span>🧪</span>
                <span className="font-pixel text-[10px]">
                  {save.activeXpBoost ? '2x XP ON' : `x${save.inventory.xpPotions}`}
                </span>
              </button>

              {progress.bossDefeated && (
                <button
                  type="button"
                  onClick={onOpenVictoryCard}
                  className="rpg-btn px-3.5 py-2 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 text-[#2b1a0e] font-display font-bold text-sm cursor-pointer"
                >
                  🏆 Victory Card
                </button>
              )}

              {currentNode && (
                <button
                  type="button"
                  data-testid="continue-quest-btn"
                  onClick={() => onSelectNode(currentNode)}
                  className="rpg-btn px-4 py-2 rounded-xl bg-gradient-to-b from-amber-300 via-amber-400 to-amber-500 text-[#2b1a0e] font-display font-bold text-sm sm:text-base cursor-pointer"
                >
                  {completedSet.has(currentNode.id)
                    ? 'Replay Boss'
                    : 'Continue Learning →'}
                </button>
              )}
            </div>
          </div>

          {/* Horizontal Glowing Quest Node Stepper */}
          <div className="pt-1">
            <div className="relative flex items-center justify-between gap-1 sm:gap-2 px-2">
              <div className="absolute left-6 right-6 top-1/2 -translate-y-1/2 h-1 bg-slate-700/90 rounded-full" />
              <div
                className="absolute left-6 top-1/2 -translate-y-1/2 h-1 bg-gradient-to-r from-amber-400 to-emerald-400 rounded-full transition-all duration-500"
                style={{
                  width: `${
                    sortedNodes.length > 1
                      ? Math.min(
                          100,
                          Math.round(
                            (Math.max(0, progress.completedCount) / (sortedNodes.length - 1)) *
                              100,
                          ),
                        ) * 0.88
                      : 0
                  }%`,
                }}
              />

              {sortedNodes.map((node) => {
                const isDone = completedSet.has(node.id)
                const isUnlocked = progress.unlockedNodeIds.has(node.id)
                const isCurrent = progress.currentNodeId === node.id
                const isBoss = node.kind === 'boss'

                return (
                  <button
                    key={node.id}
                    type="button"
                    data-testid={`stepper-node-${node.id}`}
                    disabled={!isUnlocked}
                    onClick={() => isUnlocked && onSelectNode(node)}
                    title={`${node.order}. ${node.title} (+${node.xpReward * xpMultiplier} XP)`}
                    className={`relative z-10 rounded-full flex items-center justify-center font-pixel transition-all cursor-pointer disabled:cursor-not-allowed ${
                      isCurrent
                        ? 'w-11 h-11 sm:w-12 sm:h-12 text-sm bg-gradient-to-b from-sky-400 to-indigo-600 text-white border-[3px] border-amber-300 shadow-[0_0_22px_rgba(56,189,248,0.7)] scale-110'
                        : isDone
                          ? 'w-9 h-9 sm:w-10 sm:h-10 text-xs bg-gradient-to-b from-amber-300 to-amber-500 text-[#2b1a0e] border-2 border-amber-100 shadow-[0_0_12px_rgba(245,183,0,0.45)] hover:scale-105'
                          : isUnlocked
                            ? 'w-9 h-9 sm:w-10 sm:h-10 text-xs bg-slate-700 text-white border-2 border-sky-300 hover:scale-105'
                            : 'w-8 h-8 sm:w-9 sm:h-9 text-[11px] bg-slate-800 text-slate-400 border-2 border-slate-600 opacity-80'
                    }`}
                  >
                    {isBoss ? '👑' : isDone ? '✓' : node.order}
                  </button>
                )
              })}
            </div>

            {currentNode && (
              <div className="text-center mt-3.5">
                <div className="font-display font-bold text-base sm:text-lg text-white">
                  {currentNode.order}. {currentNode.title}
                </div>
                <div className="text-xs text-sky-200/85 mt-0.5">
                  {currentNode.subtitle} ·{' '}
                  <span className="text-amber-300 font-bold">
                    +{currentNode.xpReward * xpMultiplier} XP
                    {save.activeXpBoost ? ' (2× Potion!)' : ''}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Course Chapters Grid */}
      <div className="rpg-card-dark rounded-2xl p-4 sm:p-6 text-slate-100 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display font-bold text-xl sm:text-2xl text-white">
              {activeTrack.name}
            </h2>
            <p className="text-xs text-slate-400">
              Chapters &amp; Boss Encounter · Every victory drops XP, Gems, Loot Chests &amp; Hero Gear
            </p>
          </div>
          <span className="font-pixel text-[10px] px-2.5 py-1 rounded-lg bg-amber-400/15 border border-amber-400/40 text-amber-200">
            ZONE 1 · {progress.completedCount}/{progress.totalNodes} COMPLETE
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {sortedNodes.map((node) => {
            const isDone = completedSet.has(node.id)
            const isUnlocked = progress.unlockedNodeIds.has(node.id)
            const isCurrent = progress.currentNodeId === node.id
            const badge = getKindBadge(node.kind)
            const totalSteps = node.kind === 'boss' ? node.phases.length : 1
            const doneSteps = isDone ? totalSteps : 0
            const gearDrops = getEquipmentUnlockedByNode(node.id)

            return (
              <button
                key={node.id}
                type="button"
                data-testid={`chapter-card-${node.id}`}
                disabled={!isUnlocked}
                onClick={() => isUnlocked && onSelectNode(node)}
                className={`text-left rounded-xl p-3.5 border-2 transition-all flex flex-col justify-between gap-3 cursor-pointer disabled:cursor-not-allowed ${
                  isCurrent
                    ? 'bg-[#23365a] border-amber-400 shadow-[0_0_20px_rgba(245,183,0,0.22)]'
                    : isDone
                      ? 'bg-[#1a2b44] border-emerald-500/50 hover:border-emerald-400'
                      : isUnlocked
                        ? 'bg-[#1c2c47] border-slate-600 hover:border-sky-400'
                        : 'bg-[#121c2e] border-slate-800 opacity-60'
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <span className={`font-pixel text-[8px] px-1.5 py-0.5 rounded ${badge.bg}`}>
                        {badge.label}
                      </span>
                      <span className="font-pixel text-[9px] text-amber-300">
                        +{node.xpReward * xpMultiplier} XP
                      </span>
                    </div>
                    <div className="font-display font-bold text-sm sm:text-base text-white leading-snug">
                      {node.order}. {node.title}
                    </div>
                    <div className="text-xs text-slate-300/80 mt-0.5 line-clamp-2">
                      {node.subtitle}
                    </div>
                  </div>

                  <div className="w-11 h-11 rounded-xl bg-slate-900/80 border border-slate-700 flex items-center justify-center shrink-0">
                    <MonsterSprite sprite={node.enemy.sprite} size={36} />
                  </div>
                </div>

                {/* Gear Drop Teaser + Mini Chapter Progress Bar */}
                <div className="space-y-2">
                  {gearDrops.length > 0 && (
                    <div className="text-[11px] font-semibold text-amber-200/90 truncate">
                      ✦ Drops: {gearDrops.map((g) => `${g.icon} ${g.name}`).join(', ')}
                    </div>
                  )}

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-semibold">
                      <span
                        className={
                          isDone ? 'text-emerald-300' : isUnlocked ? 'text-sky-200' : 'text-slate-500'
                        }
                      >
                        {isDone
                          ? '✓ Cleared'
                          : isCurrent
                            ? '● Active Quest'
                            : isUnlocked
                              ? 'Unlocked'
                              : '🔒 Locked'}
                      </span>
                      <span className="font-code text-slate-300">
                        {doneSteps} / {totalSteps}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-900 overflow-hidden border border-slate-700">
                      <div
                        className={`h-full transition-all duration-300 ${
                          isDone ? 'bg-gradient-to-r from-amber-400 to-emerald-400' : 'bg-sky-500'
                        }`}
                        style={{ width: `${Math.round((doneSteps / totalSteps) * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* Bottom 2-Column Path Roadmap + Mentor FAQ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Mobile Engineer Path Sections */}
        <div className="lg:col-span-7 rpg-card-dark rounded-2xl p-5 text-slate-100 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="font-pixel text-[10px] text-amber-300 uppercase">
                Mobile Engineer Path · Sections
              </div>
              <h3 className="font-display font-bold text-xl text-white mt-0.5">
                Section 1: React Native &amp; Expo Core
              </h3>
            </div>
            <div className="text-right text-xs text-slate-300">
              <div>
                <strong>{progress.bossDefeated ? 1 : 0}/3</strong> courses
              </div>
              <div>
                <strong>0/2</strong> boss repos
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="rounded-xl bg-[#223557] border-2 border-emerald-400/60 p-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-pixel text-[9px] px-1.5 py-0.5 rounded bg-emerald-500 text-emerald-950 font-bold">
                    PLAYABLE
                  </span>
                  <span className="text-[11px] text-sky-200 font-semibold">Course</span>
                </div>
                <div className="font-display font-bold text-base text-white mt-0.5">
                  1. React Native &amp; Expo Foundations
                </div>
                <div className="mt-2 h-2 rounded-full bg-slate-900 overflow-hidden max-w-sm">
                  <div
                    className="h-full bg-gradient-to-r from-amber-400 to-emerald-400"
                    style={{
                      width: `${Math.round((progress.completedCount / progress.totalNodes) * 100)}%`,
                    }}
                  />
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="font-code text-xs text-amber-300 font-bold">
                  {progress.completedCount} / {progress.totalNodes}
                </div>
                <div className="text-2xl mt-1">📱</div>
              </div>
            </div>

            <div className="rounded-xl bg-[#152238] border border-slate-700/80 p-3.5 flex items-center justify-between gap-3 opacity-75">
              <div>
                <div className="text-[11px] text-slate-400 font-semibold">Course · Coming Soon</div>
                <div className="font-display font-bold text-base text-slate-200">
                  2. Expo Router, Deep Links &amp; Offline Sync
                </div>
              </div>
              <span className="font-code text-xs text-slate-400 shrink-0">🔒 0 / 12</span>
            </div>

            <div className="rounded-xl bg-[#19203a] border border-violet-500/40 p-3.5 flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-pixel text-[8px] px-1.5 py-0.5 rounded bg-violet-600 text-white">
                    PHASE 2 AI REVIEW
                  </span>
                  <span className="text-[11px] text-violet-300 font-semibold">
                    Guided Boss Project
                  </span>
                </div>
                <div className="font-display font-bold text-base text-white mt-0.5">
                  3. Build an Offline Quest Tracker (Expo Repo · Rank S/A/B/C)
                </div>
              </div>
              <span className="text-xl shrink-0">🐉</span>
            </div>

            <div className="rounded-xl bg-[#152238] border border-slate-700/80 p-3.5 flex items-center justify-between gap-3 opacity-75">
              <div>
                <div className="text-[11px] text-slate-400 font-semibold">Course · Coming Soon</div>
                <div className="font-display font-bold text-base text-slate-200">
                  4. Reanimated, Gestures &amp; 60 FPS Profiling
                </div>
              </div>
              <span className="font-code text-xs text-slate-400 shrink-0">🔒 0 / 14</span>
            </div>
          </div>
        </div>

        {/* Right: Path Guide / FAQ Accordion */}
        <div className="lg:col-span-5 rpg-card-dark rounded-2xl p-5 text-slate-100 space-y-2.5">
          <div className="font-pixel text-[10px] text-sky-300 uppercase mb-1">
            Adventurer Guide &amp; FAQ
          </div>
          {PATH_FAQ.map((item, idx) => {
            const isOpen = openFaqIndex === idx
            return (
              <div
                key={item.q}
                className="rounded-xl bg-slate-900/65 border border-slate-700/80 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                  className="w-full text-left px-4 py-3 flex items-center justify-between gap-3 font-display font-bold text-sm sm:text-base text-white hover:text-amber-200 transition-colors cursor-pointer"
                >
                  <span>{item.q}</span>
                  <span className="text-amber-300 shrink-0">{isOpen ? '−' : '+'}</span>
                </button>
                {isOpen && (
                  <div className="px-4 pb-3.5 text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {item.a}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
