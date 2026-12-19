import { useState } from 'react'
import type {
  CharacterSheetStats,
  PlayerProgressSummary,
  PlayerSaveState,
} from '../types/rpg.ts'
import { HeroSprite } from './Sprites.tsx'

export function PlayerHud({
  save,
  progress,
  stats,
  activePage,
  onNavigate,
  onUseXpPotion,
  onRenameHero,
  onResetSave,
}: {
  save: PlayerSaveState
  progress: PlayerProgressSummary
  stats: CharacterSheetStats
  activePage: 'track' | 'character' | 'quest'
  onNavigate: (page: 'track' | 'character') => void
  onUseXpPotion: () => void
  onRenameHero: (name: string) => void
  onResetSave: () => void
}) {
  const [editingName, setEditingName] = useState(false)
  const [nameDraft, setNameDraft] = useState(save.heroName)
  const [confirmReset, setConfirmReset] = useState(false)

  function commitName() {
    const trimmed = nameDraft.trim()
    if (trimmed) onRenameHero(trimmed)
    else setNameDraft(save.heroName)
    setEditingName(false)
  }

  return (
    <header className="rpg-grimoire rounded-2xl p-3 sm:p-4 text-slate-100">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Brand Crest + Primary Navigation Tabs + Hero Identity */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-4 min-w-0">
          {/* Portrait Frame (clicks to Character Page) */}
          <button
            type="button"
            onClick={() => onNavigate('character')}
            title="Open Character Sheet & Equipment"
            className="relative shrink-0 w-16 h-16 rounded-xl bg-gradient-to-b from-indigo-900 via-slate-800 to-slate-950 border-2 border-amber-400/80 shadow-[0_0_16px_rgba(245,183,0,0.28)] flex items-center justify-center cursor-pointer group"
          >
            <HeroSprite
              level={progress.level}
              equippedGear={save.equippedGear}
              size={54}
              className="animate-sprite-bob group-hover:scale-105 transition-transform"
            />
            <span
              data-testid="hud-level"
              className="font-pixel absolute -bottom-2 -right-2 px-1.5 py-0.5 text-[10px] leading-none rounded-md bg-amber-400 text-[#2b1a0e] border-2 border-[#1f130b] shadow-sm"
            >
              LV.{progress.level}
            </span>
          </button>

          {/* Identity + Compact HP / MP / EXP Strip */}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-pixel text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-gradient-to-r from-amber-400 to-yellow-300 text-[#2b1a0e] font-bold">
                ✦ DevRealm
              </span>

              {editingName ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    commitName()
                  }}
                  className="inline-flex items-center"
                >
                  <input
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    onBlur={commitName}
                    maxLength={20}
                    autoFocus
                    aria-label="Hero name"
                    className="font-display font-bold text-base bg-slate-900 border-2 border-amber-400 rounded px-1.5 py-0.5 w-32 text-white"
                  />
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setNameDraft(save.heroName)
                    setEditingName(true)
                  }}
                  className="font-display font-bold text-lg text-white hover:text-amber-300 transition-colors cursor-pointer"
                  title="Click to rename your hero"
                >
                  {save.heroName}
                </button>
              )}

              <span className="text-slate-500 hidden sm:inline">•</span>
              <span
                data-testid="hud-rank"
                className="font-display font-semibold text-xs sm:text-sm text-amber-200 bg-amber-400/15 border border-amber-400/40 px-2.5 py-0.5 rounded-full"
              >
                {progress.rank.title}
              </span>
            </div>

            {/* Compact Vital Bars: HP, MP, EXP */}
            <div className="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-2 max-w-xl">
              {/* HP Bar */}
              <div>
                <div className="flex items-center justify-between text-[10px] font-pixel text-rose-200 mb-0.5">
                  <span>HP</span>
                  <span data-testid="hud-hp">
                    {stats.hp}/{stats.maxHp}
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-950 border border-rose-500/40 overflow-hidden">
                  <div className="h-full w-full bg-gradient-to-r from-rose-600 via-red-500 to-rose-400" />
                </div>
              </div>

              {/* MP Bar */}
              <div>
                <div className="flex items-center justify-between text-[10px] font-pixel text-sky-200 mb-0.5">
                  <span>MP</span>
                  <span data-testid="hud-mp">
                    {stats.mp}/{stats.maxMp}
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-950 border border-sky-500/40 overflow-hidden">
                  <div className="h-full w-full bg-gradient-to-r from-blue-600 via-sky-500 to-cyan-300" />
                </div>
              </div>

              {/* EXP Bar */}
              <div>
                <div className="flex items-center justify-between text-[10px] font-pixel text-amber-200 mb-0.5">
                  <span data-testid="hud-xp">XP {progress.xp}</span>
                  <span>{progress.levelProgressPct}%</span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-950 border border-amber-400/50 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 via-yellow-300 to-emerald-400 transition-all duration-500"
                    style={{ width: `${progress.levelProgressPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Primary Navigation + RPG Resources */}
        <div className="flex flex-wrap items-center gap-2 lg:justify-end">
          {/* Primary Nav Tabs: Path | Character */}
          <nav
            aria-label="Primary navigation"
            className="inline-flex rounded-xl bg-slate-950/75 p-1 border border-slate-700/80"
          >
            <button
              type="button"
              data-testid="nav-track-btn"
              onClick={() => onNavigate('track')}
              className={`px-3 py-1.5 rounded-lg font-display font-bold text-xs sm:text-sm transition-all cursor-pointer ${
                activePage === 'track' || activePage === 'quest'
                  ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-[#2b1a0e] shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              🗺️ Path
            </button>
            <button
              type="button"
              data-testid="nav-character-btn"
              onClick={() => onNavigate('character')}
              className={`relative px-3 py-1.5 rounded-lg font-display font-bold text-xs sm:text-sm transition-all flex items-center gap-1.5 cursor-pointer ${
                activePage === 'character'
                  ? 'bg-gradient-to-b from-violet-400 to-indigo-600 text-white shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <span>🛡️ Character</span>
              {save.pendingChests.length > 0 && (
                <span className="font-pixel text-[9px] px-1.5 py-0.5 rounded-full bg-amber-400 text-[#2b1a0e]">
                  {save.pendingChests.length}
                </span>
              )}
            </button>
          </nav>

          {/* Streak Pill */}
          <div
            data-testid="hud-streak"
            title={`Daily streak: ${save.streakDays}d · Frost Shields: ${save.streakShields}`}
            className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1 ${
              save.streakDays > 0
                ? 'bg-orange-500/20 border-orange-400 text-orange-200'
                : 'bg-slate-900/70 border-slate-700 text-slate-300'
            }`}
          >
            <span>🔥</span>
            <span className="font-pixel text-[10px]">{save.streakDays}d</span>
          </div>

          {/* Gems Pill */}
          <div
            data-testid="hud-gems"
            title="Gems earned from quests and loot chests"
            className="px-2.5 py-1.5 rounded-xl bg-sky-500/15 border border-sky-400/50 text-sky-200 text-xs font-bold flex items-center gap-1"
          >
            <span>💎</span>
            <span className="font-pixel text-[10px]">{save.gems}</span>
          </div>

          {/* XP Potion Pill */}
          <button
            type="button"
            data-testid="hud-potion-btn"
            disabled={save.activeXpBoost || save.inventory.xpPotions <= 0}
            onClick={onUseXpPotion}
            title={
              save.activeXpBoost
                ? '2× XP Boost active for your next quest!'
                : 'Drink an XP Potion for 2× XP on your next quest'
            }
            className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer disabled:cursor-default ${
              save.activeXpBoost
                ? 'bg-emerald-500/30 border-emerald-400 text-emerald-200 animate-pulse'
                : save.inventory.xpPotions > 0
                  ? 'bg-violet-500/20 border-violet-400/60 text-violet-200 hover:bg-violet-500/35'
                  : 'bg-slate-900/60 border-slate-700 text-slate-500'
            }`}
          >
            <span>🧪</span>
            <span className="font-pixel text-[10px]">
              {save.activeXpBoost ? '2x XP!' : `x${save.inventory.xpPotions}`}
            </span>
          </button>

          {/* Quest Count Pill */}
          <span
            data-testid="hud-quests"
            className="font-pixel text-[10px] px-2.5 py-1.5 rounded-xl bg-slate-900/75 border border-slate-700 text-emerald-300"
          >
            QUESTS {progress.completedCount}/{progress.totalNodes}
          </span>

          {/* Reset Save */}
          {confirmReset ? (
            <div className="inline-flex items-center gap-1.5 bg-rose-950/90 border border-rose-500 rounded-xl px-2.5 py-1">
              <span className="text-xs font-bold text-rose-200">Reset?</span>
              <button
                type="button"
                onClick={() => {
                  onResetSave()
                  setConfirmReset(false)
                }}
                className="text-xs font-bold px-2 py-0.5 rounded bg-rose-600 text-white hover:bg-rose-500 cursor-pointer"
              >
                Yes
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="text-xs font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-200 hover:bg-slate-700 cursor-pointer"
              >
                No
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="text-xs font-semibold px-2 py-1 rounded-lg text-slate-400 hover:text-amber-200 hover:bg-white/5 transition-colors cursor-pointer"
              title="Reset saved RPG progress"
            >
              Reset
            </button>
          )}
        </div>
      </div>
    </header>
  )
}
