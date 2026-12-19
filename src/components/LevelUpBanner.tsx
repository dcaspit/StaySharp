import type { RankDefinition } from '../types/rpg.ts'
import { HeroSprite } from './Sprites.tsx'

export function LevelUpBanner({
  newRank,
  xpGained,
  onDismiss,
}: {
  newRank: RankDefinition
  xpGained: number
  onDismiss: () => void
}) {
  return (
    <div
      data-testid="level-up-banner"
      role="status"
      className="fixed bottom-5 right-5 z-40 max-w-sm w-[calc(100vw-2.5rem)] rpg-card rounded-2xl p-4 border-amber-500 animate-sprite-bob"
    >
      <div className="flex items-center gap-3.5">
        <div className="w-14 h-14 rounded-xl bg-gradient-to-b from-amber-200 to-amber-400 border-2 border-[#3c2718] flex items-center justify-center shrink-0">
          <HeroSprite level={newRank.level} size={48} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-pixel text-xs text-amber-700">
            ★ LEVEL UP! (+{xpGained} XP)
          </div>
          <div className="font-display font-bold text-lg text-[#1f1610] leading-tight">
            LV.{newRank.level} · {newRank.title}
          </div>
          <div className="text-xs text-[#6b4c32] mt-0.5">
            Gear Upgraded: <strong>{newRank.gearLabel}</strong>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss level up notification"
          className="text-xs font-bold px-2 py-1 rounded-lg bg-amber-200/80 text-[#3c2718] hover:bg-amber-300 cursor-pointer shrink-0"
        >
          OK
        </button>
      </div>
    </div>
  )
}
