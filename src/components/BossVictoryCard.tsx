import { useState } from 'react'
import type {
  BossQuestNode,
  BossVictoryRecord,
  PlayerProgressSummary,
  PlayerSaveState,
} from '../types/rpg.ts'
import { BadgeIcon, HeroSprite } from './Sprites.tsx'

const GRADE_STYLES: Record<string, string> = {
  S: 'from-amber-300 via-yellow-400 to-amber-500 text-[#2b1a0e] border-amber-700',
  A: 'from-emerald-300 via-emerald-400 to-teal-500 text-emerald-950 border-emerald-800',
  B: 'from-sky-300 via-sky-400 to-blue-500 text-sky-950 border-sky-800',
  C: 'from-slate-300 to-slate-400 text-slate-900 border-slate-700',
}

export function BossVictoryCard({
  save,
  progress,
  bossNode,
  victory,
  onClose,
}: {
  save: PlayerSaveState
  progress: PlayerProgressSummary
  bossNode: BossQuestNode
  victory: BossVictoryRecord
  onClose: () => void
}) {
  const [copied, setCopied] = useState(false)

  const shareText = [
    `🏆 DevRealm Boss Cleared!`,
    `Hero: ${save.heroName} (${progress.rank.title})`,
    `Boss Vanquished: ${bossNode.enemy.name} — Rank ${victory.grade}`,
    `XP: ${progress.xp} · Badges: ${save.earnedBadgeIds.length}/${progress.totalNodes}`,
    `Path: React Native & Expo Foundations -> Master of Mobile Development`,
  ].join('\n')

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(shareText)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Boss Victory Card"
    >
      <div
        data-testid="boss-victory-card"
        className="rpg-card rounded-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto overflow-x-hidden"
      >
        {/* Celebratory Banner */}
        <div className="bg-gradient-to-r from-[#2c1d12] via-[#5c3614] to-[#2c1d12] p-5 sm:p-6 text-center relative border-b-[3px] border-[#2b1a0e]">
          <div className="font-pixel text-xs text-amber-300 tracking-widest uppercase">
            ★ ZONE BOSS VANQUISHED ★
          </div>
          <h2 className="font-display font-bold text-3xl sm:text-4xl text-white mt-1">
            {bossNode.enemy.name} Defeated!
          </h2>
          <p className="text-amber-100/90 text-sm mt-1">
            {save.heroName} has conquered React Native &amp; Expo Foundations!
          </p>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {/* Shareable RPG Stat Card */}
          <div className="rounded-2xl bg-gradient-to-br from-[#1b2942] via-[#223456] to-[#19253c] text-white p-5 border-[3px] border-[#2b1a0e] shadow-inner">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-b from-amber-200 to-amber-400 border-[3px] border-[#2b1a0e] flex items-center justify-center shrink-0">
                  <HeroSprite
                    level={progress.level}
                    equippedGear={save.equippedGear}
                    size={68}
                    className="animate-sprite-bob"
                  />
                </div>
                <div>
                  <div className="font-pixel text-[10px] text-amber-300 uppercase">
                    Title Advanced
                  </div>
                  <div className="font-display font-bold text-2xl text-white leading-tight">
                    {progress.rank.title}
                  </div>
                  <div className="text-xs text-sky-200 mt-0.5">
                    Hero: <strong>{save.heroName}</strong> · Level {progress.level}
                  </div>
                </div>
              </div>

              {/* Grade Seal */}
              <div className="flex flex-col items-center shrink-0">
                <span className="font-pixel text-[9px] text-amber-200 mb-1">BOSS RANK</span>
                <div
                  data-testid="boss-grade"
                  className={`w-16 h-16 rounded-2xl bg-gradient-to-b border-[3px] flex items-center justify-center font-pixel text-3xl font-bold shadow-lg ${GRADE_STYLES[victory.grade]}`}
                >
                  {victory.grade}
                </div>
              </div>
            </div>

            {/* Loot & Metrics */}
            <div className="grid grid-cols-3 gap-2.5 mt-5 pt-4 border-t border-white/15 text-center">
              <div className="rounded-xl bg-white/10 p-2.5">
                <div className="font-pixel text-xs text-amber-300">{progress.xp} XP</div>
                <div className="text-[11px] text-slate-300">Total Earned</div>
              </div>
              <div className="rounded-xl bg-white/10 p-2.5">
                <div className="font-pixel text-xs text-emerald-300">
                  {save.earnedBadgeIds.length}/{progress.totalNodes}
                </div>
                <div className="text-[11px] text-slate-300">Relics &amp; Badges</div>
              </div>
              <div className="rounded-xl bg-white/10 p-2.5 flex flex-col items-center justify-center">
                <div className="flex items-center gap-1 font-pixel text-[11px] text-amber-200">
                  <BadgeIcon icon="crown" className="w-3.5 h-3.5 text-amber-300" />
                  <span>60 FPS</span>
                </div>
                <div className="text-[11px] text-slate-300">Crown Unlocked</div>
              </div>
            </div>
          </div>

          {/* Phase 2 Hook: Downloadable Expo Boss Repo + AI Code Review */}
          <div className="rounded-xl bg-amber-100/80 border-2 border-amber-700/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-pixel text-[10px] px-2 py-0.5 rounded bg-violet-700 text-white">
                PHASE 2 PREVIEW · AI BOSS REVIEW
              </span>
              <span className="font-code text-xs font-bold text-[#3c2718]">
                {bossNode.phase2RepoPreview.repoName}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#4a321e] mt-2">
              {bossNode.phase2RepoPreview.summary}
            </p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {bossNode.phase2RepoPreview.gradingCriteria.map((item) => (
                <span
                  key={item}
                  className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-white/90 border border-amber-700/25 text-[#3c2718]"
                >
                  ✦ {item}
                </span>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={handleCopy}
              className="rpg-btn px-4 py-2.5 rounded-xl bg-gradient-to-b from-sky-300 to-sky-500 text-sky-950 font-display font-bold text-sm cursor-pointer"
            >
              {copied ? '✓ Copied Share Card!' : '📋 Copy Share Card'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rpg-btn px-5 py-2.5 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 text-[#2b1a0e] font-display font-bold text-sm cursor-pointer"
            >
              🛡️ Inspect Character &amp; Crown →
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
