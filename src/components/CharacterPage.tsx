import { useState } from 'react'
import {
  EQUIPMENT_CATALOG,
  EQUIPMENT_SLOTS,
  getEquipmentById,
  getUnlockedEquipment,
} from '../data/equipment.ts'
import { getAllBadges } from '../data/tracks/index.ts'
import { MOBILE_RANKS } from '../engine/progression.ts'
import type {
  CharacterSheetStats,
  ChestReward,
  EquipmentItem,
  EquipmentSlot,
  ItemRarity,
  PlayerProgressSummary,
  PlayerSaveState,
} from '../types/rpg.ts'
import { BadgeIcon, HeroSprite } from './Sprites.tsx'

const RARITY_CARD: Record<ItemRarity, { border: string; badge: string; text: string }> = {
  common: {
    border: 'border-emerald-400/50 bg-emerald-950/30',
    badge: 'bg-emerald-500/25 text-emerald-200 border-emerald-400/40',
    text: 'text-emerald-200',
  },
  rare: {
    border: 'border-sky-400/60 bg-sky-950/35',
    badge: 'bg-sky-500/25 text-sky-200 border-sky-400/50',
    text: 'text-sky-200',
  },
  epic: {
    border: 'border-violet-400/70 bg-violet-950/40 shadow-[0_0_18px_rgba(139,92,246,0.2)]',
    badge: 'bg-violet-500/30 text-violet-200 border-violet-400/60',
    text: 'text-violet-200',
  },
  legendary: {
    border: 'border-amber-400 bg-amber-950/35 shadow-[0_0_22px_rgba(245,183,0,0.28)]',
    badge: 'bg-amber-400/30 text-amber-200 border-amber-300',
    text: 'text-amber-300',
  },
}

function formatStatChips(item: EquipmentItem): string[] {
  const chips: string[] = []
  if (item.stats.hp) chips.push(`+${item.stats.hp} HP`)
  if (item.stats.mp) chips.push(`+${item.stats.mp} MP`)
  if (item.stats.str) chips.push(`+${item.stats.str} STR`)
  if (item.stats.int) chips.push(`+${item.stats.int} INT`)
  if (item.stats.dex) chips.push(`+${item.stats.dex} DEX`)
  if (item.stats.luk) chips.push(`+${item.stats.luk} LUK`)
  return chips
}

export function CharacterPage({
  save,
  progress,
  stats,
  onEquipItem,
  onOpenChest,
  onUseXpPotion,
  onBackToPath,
  onOpenVictoryCard,
}: {
  save: PlayerSaveState
  progress: PlayerProgressSummary
  stats: CharacterSheetStats
  onEquipItem: (slot: EquipmentSlot, itemId: string | null) => void
  onOpenChest: () => ChestReward | null
  onUseXpPotion: () => void
  onBackToPath: () => void
  onOpenVictoryCard: () => void
}) {
  const [selectedSlot, setSelectedSlot] = useState<EquipmentSlot>('head')
  const [lowerTab, setLowerTab] = useState<'ladder' | 'relics'>('ladder')
  const [lastChestReward, setLastChestReward] = useState<ChestReward | null>(null)

  const unlockedItems = getUnlockedEquipment(save.completedNodeIds)
  const unlockedIds = new Set(unlockedItems.map((i) => i.id))
  const slotItems = EQUIPMENT_CATALOG.filter((item) => item.slot === selectedSlot)
  const selectedSlotMeta = EQUIPMENT_SLOTS.find((s) => s.id === selectedSlot)!

  const allBadges = getAllBadges()
  const earnedBadgeSet = new Set(save.earnedBadgeIds)

  function handleCrackChest() {
    const reward = onOpenChest()
    if (reward) {
      setLastChestReward(reward)
    }
  }

  return (
    <section data-testid="character-page" className="space-y-5 text-slate-100">
      {/* Top Character Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-pixel text-[10px] text-amber-300 uppercase tracking-widest">
            ✦ Adventurer Grimoire · Character Sheet
          </div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-white mt-0.5">
            {save.heroName} — {progress.rank.title}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {progress.bossDefeated && (
            <button
              type="button"
              onClick={onOpenVictoryCard}
              className="rpg-btn px-3.5 py-2 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 text-[#2b1a0e] font-display font-bold text-sm cursor-pointer"
            >
              🏆 Victory Card
            </button>
          )}
          <button
            type="button"
            onClick={onBackToPath}
            className="rpg-btn px-4 py-2 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 text-white font-display font-bold text-sm cursor-pointer"
          >
            🗺️ Back to Quest Path →
          </button>
        </div>
      </div>

      {/* Main 2-Column RPG Character Sheet */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* LEFT COLUMN: Magical Hero Stage + HP / MP / EXP Vitals + RPG Attributes */}
        <div className="lg:col-span-5 rpg-grimoire rounded-2xl p-5 space-y-5 relative overflow-hidden">
          {/* Magical Hero Pedestal */}
          <div className="relative rounded-2xl bg-gradient-to-b from-[#131d3a] via-[#1c2b52] to-[#0f172a] border-2 border-amber-400/35 p-6 flex flex-col items-center justify-center overflow-hidden">
            {/* Ambient floating arcane motes */}
            <span className="animate-mote-float absolute top-6 left-8 w-2 h-2 rounded-full bg-amber-300/80 blur-[1px]" />
            <span
              className="animate-mote-float absolute top-12 right-10 w-2.5 h-2.5 rounded-full bg-sky-300/80 blur-[1px]"
              style={{ animationDelay: '1.4s' }}
            />
            <span
              className="animate-mote-float absolute bottom-10 left-14 w-2 h-2 rounded-full bg-violet-400/80 blur-[1px]"
              style={{ animationDelay: '2.6s' }}
            />

            {/* Rotating Enchanted Rune Ring behind Hero */}
            <svg
              className="animate-rune-spin absolute w-48 h-48 opacity-25 pointer-events-none"
              viewBox="0 0 200 200"
              aria-hidden="true"
            >
              <circle
                cx="100"
                cy="100"
                r="86"
                fill="none"
                stroke="#facc15"
                strokeWidth="1.5"
                strokeDasharray="8 6"
              />
              <circle
                cx="100"
                cy="100"
                r="66"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="1.5"
                strokeDasharray="4 8"
              />
              <polygon
                points="100,18 172,140 28,140"
                fill="none"
                stroke="#a855f7"
                strokeWidth="1.2"
              />
            </svg>

            {/* Combat Power Seal */}
            <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-slate-950/80 border border-amber-400/40">
              <div className="font-pixel text-[9px] text-amber-300">COMBAT POWER</div>
              <div
                data-testid="char-combat-power"
                className="font-pixel text-sm text-white leading-tight"
              >
                ✦ {stats.combatPower}
              </div>
            </div>

            {/* Level Crest */}
            <div className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-amber-400 text-[#2b1a0e] border-2 border-[#2b1a0e] font-pixel text-xs font-bold shadow">
              LV.{progress.level}
            </div>

            {/* Live Hero Sprite reflecting Equipped Gear! */}
            <div className="relative z-10 mt-4 mb-2">
              <HeroSprite
                level={progress.level}
                equippedGear={save.equippedGear}
                size={128}
                className="animate-sprite-bob drop-shadow-[0_12px_18px_rgba(0,0,0,0.65)]"
              />
            </div>

            <div className="relative z-10 text-center">
              <div className="font-display font-bold text-xl text-white">{save.heroName}</div>
              <div className="text-xs font-semibold text-amber-300 mt-0.5">
                {progress.rank.title} · Mobile Engineer Class
              </div>
            </div>
          </div>

          {/* 3 Classic RPG Vital Bars: HP, MP, EXP */}
          <div className="space-y-3">
            {/* Health (HP) */}
            <div>
              <div className="flex items-center justify-between text-xs font-bold mb-1">
                <span className="flex items-center gap-1.5 text-rose-200">
                  <span>❤️</span>
                  <span className="font-pixel text-[11px]">HEALTH (HP)</span>
                </span>
                <span data-testid="char-hp" className="font-pixel text-xs text-white">
                  {stats.hp} / {stats.maxHp}
                  {stats.gearBonuses.hp > 0 && (
                    <span className="text-emerald-300 ml-1">(+{stats.gearBonuses.hp})</span>
                  )}
                </span>
              </div>
              <div className="h-4 rounded-full bg-slate-950 border-2 border-rose-500/50 overflow-hidden relative">
                <div className="h-full w-full bg-gradient-to-r from-rose-600 via-red-500 to-rose-400" />
                <div className="absolute inset-0 bg-gradient-to-b from-white/30 to-transparent pointer-events-none" />
              </div>
            </div>

            {/* Mana (MP) */}
            <div>
              <div className="flex items-center justify-between text-xs font-bold mb-1">
                <span className="flex items-center gap-1.5 text-sky-200">
                  <span>💙</span>
                  <span className="font-pixel text-[11px]">MANA (MP)</span>
                </span>
                <span data-testid="char-mp" className="font-pixel text-xs text-white">
                  {stats.mp} / {stats.maxMp}
                  {stats.gearBonuses.mp > 0 && (
                    <span className="text-emerald-300 ml-1">(+{stats.gearBonuses.mp})</span>
                  )}
                </span>
              </div>
              <div className="h-4 rounded-full bg-slate-950 border-2 border-sky-500/50 overflow-hidden relative">
                <div className="h-full w-full bg-gradient-to-r from-blue-600 via-sky-500 to-cyan-300" />
                <div className="absolute inset-0 bg-gradient-to-b from-white/30 to-transparent pointer-events-none" />
              </div>
            </div>

            {/* Experience (EXP) */}
            <div>
              <div className="flex items-center justify-between text-xs font-bold mb-1">
                <span className="flex items-center gap-1.5 text-amber-200">
                  <span>✨</span>
                  <span className="font-pixel text-[11px]">EXP</span>
                </span>
                <span data-testid="char-exp" className="font-pixel text-xs text-white">
                  {progress.xp}
                  {progress.nextRank
                    ? ` / ${progress.nextRank.minXp} XP (${progress.levelProgressPct}%)`
                    : ' XP · MAX'}
                </span>
              </div>
              <div className="h-4 rounded-full bg-slate-950 border-2 border-amber-400/60 overflow-hidden relative">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 via-yellow-300 to-emerald-400 transition-all duration-500"
                  style={{ width: `${progress.levelProgressPct}%` }}
                />
                <div className="absolute inset-0 bg-gradient-to-b from-white/30 to-transparent pointer-events-none" />
              </div>
            </div>
          </div>

          {/* 4 Core RPG Attributes */}
          <div>
            <div className="font-pixel text-[10px] text-sky-300 uppercase mb-2.5">
              Core Engineering Attributes
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                {
                  key: 'str',
                  icon: '⚔️',
                  label: 'STR · Layout',
                  value: stats.str,
                  bonus: stats.gearBonuses.str,
                },
                {
                  key: 'int',
                  icon: '🔮',
                  label: 'INT · State Craft',
                  value: stats.int,
                  bonus: stats.gearBonuses.int,
                },
                {
                  key: 'dex',
                  icon: '⚡',
                  label: 'DEX · 60 FPS',
                  value: stats.dex,
                  bonus: stats.gearBonuses.dex,
                },
                {
                  key: 'luk',
                  icon: '🍀',
                  label: 'LUK · Bug Sense',
                  value: stats.luk,
                  bonus: stats.gearBonuses.luk,
                },
              ].map((attr) => (
                <div
                  key={attr.key}
                  className="rounded-xl bg-slate-950/65 border border-slate-700/80 px-3 py-2.5 flex items-center justify-between"
                >
                  <div>
                    <div className="text-[11px] font-semibold text-slate-300">
                      {attr.icon} {attr.label}
                    </div>
                    {attr.bonus > 0 && (
                      <div className="text-[10px] text-emerald-300 font-semibold">
                        +{attr.bonus} from gear
                      </div>
                    )}
                  </div>
                  <div
                    data-testid={`stat-${attr.key}`}
                    className="font-pixel text-lg text-amber-300"
                  >
                    {attr.value}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Equipment Paperdoll + Armory + Loot Chests & Consumables */}
        <div className="lg:col-span-7 space-y-5">
          {/* Unopened Loot Chest Banner (or recent chest drop reveal!) */}
          {(save.pendingChests.length > 0 || lastChestReward) && (
            <div className="rpg-grimoire rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-b from-amber-300 to-amber-600 border-2 border-amber-100 flex items-center justify-center text-3xl shadow-lg shrink-0 animate-sprite-bob">
                  🎁
                </div>
                <div>
                  {save.pendingChests.length > 0 ? (
                    <>
                      <div className="font-pixel text-[10px] text-amber-300 uppercase">
                        ★ {save.pendingChests.length} Enchanted Loot Chest
                        {save.pendingChests.length > 1 ? 's' : ''} Ready!
                      </div>
                      <div className="font-display font-bold text-lg text-white">
                        Earned from: {save.pendingChests[0].sourceTitle}
                      </div>
                      <div className="text-xs text-slate-300">
                        Crack it open for Gems, XP Boost Potions &amp; Hint Scrolls!
                      </div>
                    </>
                  ) : lastChestReward ? (
                    <div data-testid="chest-reward-toast">
                      <div className="font-pixel text-[10px] text-emerald-300 uppercase">
                        ✦ {lastChestReward.chest.rarity} Chest Opened!
                      </div>
                      <div className="font-display font-bold text-lg text-white">
                        +{lastChestReward.gems} Gems · +{lastChestReward.xpPotions} XP Potion · +
                        {lastChestReward.hintScrolls} Hint Scroll
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>

              {save.pendingChests.length > 0 && (
                <button
                  type="button"
                  data-testid="open-chest-btn"
                  onClick={handleCrackChest}
                  className="rpg-btn px-4 py-2.5 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 text-[#2b1a0e] font-display font-bold text-sm shrink-0 cursor-pointer"
                >
                  ✨ Open Chest ({save.pendingChests.length})
                </button>
              )}
            </div>
          )}

          {/* 6-Slot Equipment Paperdoll */}
          <div className="rpg-card-dark rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-pixel text-[10px] text-amber-300 uppercase">
                  Equipped Loadout
                </div>
                <h2 className="font-display font-bold text-xl text-white">
                  Hero Equipment ({unlockedItems.length}/{EQUIPMENT_CATALOG.length} Unlocked)
                </h2>
              </div>
              <span className="text-xs text-slate-300">
                Click any slot to inspect or swap gear
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {EQUIPMENT_SLOTS.map((slot) => {
                const equipped = getEquipmentById(save.equippedGear[slot.id])
                const isSelected = selectedSlot === slot.id
                const rarityStyle = equipped ? RARITY_CARD[equipped.rarity] : null

                return (
                  <button
                    key={slot.id}
                    type="button"
                    data-testid={`equip-slot-${slot.id}`}
                    onClick={() => setSelectedSlot(slot.id)}
                    className={`text-left rounded-xl p-3 border-2 transition-all cursor-pointer ${
                      equipped && rarityStyle
                        ? rarityStyle.border
                        : 'border-dashed border-slate-600 bg-slate-950/40'
                    } ${
                      isSelected
                        ? 'ring-2 ring-amber-300 ring-offset-2 ring-offset-[#152136]'
                        : 'hover:brightness-110'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="font-pixel text-[9px] text-slate-300 uppercase">
                        {slot.label}
                      </span>
                      {equipped && rarityStyle && (
                        <span
                          className={`font-pixel text-[8px] px-1.5 py-0.5 rounded border uppercase ${rarityStyle.badge}`}
                        >
                          {equipped.rarity}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-lg bg-slate-950/70 border border-white/15 flex items-center justify-center text-xl shrink-0">
                        {equipped ? equipped.icon : slot.emptyIcon}
                      </div>
                      <div className="min-w-0">
                        <div className="font-display font-bold text-sm text-white truncate">
                          {equipped ? equipped.name : 'Empty Slot'}
                        </div>
                        <div className="text-[11px] text-emerald-300 truncate">
                          {equipped
                            ? formatStatChips(equipped).slice(0, 2).join(' · ')
                            : 'Complete quests to unlock'}
                        </div>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Selected Slot Armory Picker */}
            <div className="rounded-xl bg-slate-950/70 border border-slate-700/80 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="font-pixel text-[10px] text-sky-300 uppercase">
                  {selectedSlotMeta.label} Armory
                </div>
                {save.equippedGear[selectedSlot] && (
                  <button
                    type="button"
                    onClick={() => onEquipItem(selectedSlot, null)}
                    className="text-xs font-semibold text-slate-400 hover:text-rose-300 cursor-pointer"
                  >
                    Unequip slot
                  </button>
                )}
              </div>

              <div className="space-y-2">
                {slotItems.map((item) => {
                  const isUnlocked = unlockedIds.has(item.id)
                  const isEquipped = save.equippedGear[selectedSlot] === item.id
                  const style = RARITY_CARD[item.rarity]

                  return (
                    <div
                      key={item.id}
                      className={`rounded-xl p-3 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isUnlocked
                          ? style.border
                          : 'border-slate-800 bg-slate-900/50 opacity-65'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg bg-slate-950/80 border border-white/15 flex items-center justify-center text-xl shrink-0">
                          {isUnlocked ? item.icon : '🔒'}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display font-bold text-sm text-white">
                              {isUnlocked ? item.name : '??? Locked Gear'}
                            </span>
                            <span
                              className={`font-pixel text-[8px] px-1.5 py-0.5 rounded border uppercase ${style.badge}`}
                            >
                              {item.rarity}
                            </span>
                          </div>
                          <p className="text-xs text-slate-300 mt-0.5">
                            {isUnlocked ? item.description : item.flavor}
                          </p>
                          <div className="flex flex-wrap gap-1.5 mt-1.5">
                            {formatStatChips(item).map((chip) => (
                              <span
                                key={chip}
                                className="font-pixel text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                              >
                                {chip}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {!isUnlocked ? (
                          <span className="font-pixel text-[9px] text-slate-400">LOCKED</span>
                        ) : isEquipped ? (
                          <span className="font-pixel text-[10px] px-3 py-1.5 rounded-lg bg-emerald-500/25 border border-emerald-400 text-emerald-200 inline-block">
                            ✓ EQUIPPED
                          </span>
                        ) : (
                          <button
                            type="button"
                            data-testid={`equip-item-${item.id}`}
                            onClick={() => onEquipItem(selectedSlot, item.id)}
                            className="rpg-btn px-3.5 py-1.5 rounded-lg bg-gradient-to-b from-amber-300 to-amber-500 text-[#2b1a0e] font-bold text-xs cursor-pointer"
                          >
                            Equip
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Consumables Pouch */}
          <div className="rpg-card-dark rounded-2xl p-5">
            <div className="font-pixel text-[10px] text-sky-300 uppercase mb-3">
              Adventurer Consumables &amp; Currencies
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl bg-slate-950/65 border border-sky-500/35 p-3 text-center">
                <div className="text-2xl">💎</div>
                <div className="font-pixel text-sm text-white mt-1">{save.gems}</div>
                <div className="text-[11px] text-sky-300">Arcane Gems</div>
              </div>

              <div className="rounded-xl bg-slate-950/65 border border-violet-500/40 p-3 text-center flex flex-col items-center">
                <div className="text-2xl">🧪</div>
                <div className="font-pixel text-sm text-white mt-1">
                  {save.activeXpBoost ? '2x ACTIVE' : `x${save.inventory.xpPotions}`}
                </div>
                <div className="text-[11px] text-violet-300">XP Potions</div>
                {!save.activeXpBoost && save.inventory.xpPotions > 0 && (
                  <button
                    type="button"
                    onClick={onUseXpPotion}
                    className="mt-1.5 text-[10px] font-bold px-2.5 py-0.5 rounded bg-violet-500 text-white hover:bg-violet-400 cursor-pointer"
                  >
                    Drink 2× XP
                  </button>
                )}
              </div>

              <div className="rounded-xl bg-slate-950/65 border border-amber-500/35 p-3 text-center">
                <div className="text-2xl">📜</div>
                <div className="font-pixel text-sm text-white mt-1">
                  x{save.inventory.hintScrolls}
                </div>
                <div className="text-[11px] text-amber-300">Hint Scrolls</div>
              </div>

              <div className="rounded-xl bg-slate-950/65 border border-orange-500/40 p-3 text-center">
                <div className="text-2xl">🔥</div>
                <div className="font-pixel text-sm text-white mt-1">
                  {save.streakDays}d · 🛡️{save.streakShields}
                </div>
                <div className="text-[11px] text-orange-300">Streak &amp; Shields</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Section: Rank Ladder & Quest Relics Showcase */}
      <div className="rpg-card-dark rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-pixel text-[10px] text-amber-300 uppercase">
              Path to Master of Mobile Development
            </div>
            <h2 className="font-display font-bold text-xl text-white">
              Rank Ladder &amp; Earned Relics
            </h2>
          </div>

          <div className="inline-flex rounded-xl bg-slate-950/80 p-1 border border-slate-700">
            <button
              type="button"
              onClick={() => setLowerTab('ladder')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                lowerTab === 'ladder' ? 'bg-amber-400 text-[#2b1a0e]' : 'text-slate-300 hover:text-white'
              }`}
            >
              Rank Ladder (7 Tiers)
            </button>
            <button
              type="button"
              onClick={() => setLowerTab('relics')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                lowerTab === 'relics' ? 'bg-violet-500 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              Relics ({save.earnedBadgeIds.length}/{allBadges.length})
            </button>
          </div>
        </div>

        {lowerTab === 'ladder' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {MOBILE_RANKS.map((rank) => {
              const unlocked = progress.xp >= rank.minXp
              const isCurrent = progress.rank.level === rank.level
              return (
                <div
                  key={rank.level}
                  className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border ${
                    isCurrent
                      ? 'bg-amber-400/15 border-amber-400'
                      : unlocked
                        ? 'bg-emerald-500/10 border-emerald-500/35'
                        : 'bg-slate-950/50 border-slate-800 opacity-65'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="font-pixel text-[10px] px-2 py-1 rounded-md text-white shrink-0"
                      style={{ backgroundColor: unlocked ? rank.badgeColor : '#475569' }}
                    >
                      LV.{rank.level}
                    </span>
                    <div className="min-w-0">
                      <div className="font-display font-bold text-sm text-white flex items-center gap-2">
                        <span className="truncate">{rank.title}</span>
                        {isCurrent && (
                          <span className="font-pixel text-[8px] px-1.5 py-0.5 rounded bg-amber-400 text-[#2b1a0e]">
                            YOU
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-400">Signature Gear: {rank.gearLabel}</div>
                    </div>
                  </div>
                  <div className="font-pixel text-xs text-amber-300 shrink-0">{rank.minXp} XP</div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {allBadges.map((badge) => {
              const owned = earnedBadgeSet.has(badge.id)
              return (
                <div
                  key={badge.id}
                  className={`flex items-center gap-3 p-3 rounded-xl border ${
                    owned
                      ? 'bg-amber-400/10 border-amber-400/50'
                      : 'bg-slate-950/50 border-dashed border-slate-700 opacity-60'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${
                      owned
                        ? 'bg-amber-400/25 border-amber-400 text-amber-300'
                        : 'bg-slate-900 border-slate-700 text-slate-500'
                    }`}
                  >
                    <BadgeIcon icon={badge.icon} className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display font-bold text-sm text-white truncate">
                      {owned ? badge.name : '??? Undiscovered Relic'}
                    </div>
                    <div className="text-xs text-slate-300">
                      {owned ? badge.description : 'Complete quests on the path to unlock.'}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
