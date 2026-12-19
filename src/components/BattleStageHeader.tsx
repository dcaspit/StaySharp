import type { EnemyInfo } from '../types/rpg.ts'
import { HeroSprite, MonsterSprite } from './Sprites.tsx'

export interface CombatPopup {
  id: number
  text: string
  tone: 'crit' | 'xp' | 'miss'
}

export function BattleStageHeader({
  heroName,
  heroLevel,
  heroRankTitle,
  enemy,
  enemyHp,
  isBoss = false,
  bossPhaseIndex,
  bossPhaseCount,
  enemyShakeKey,
  popup,
  dialogue,
}: {
  heroName: string
  heroLevel: number
  heroRankTitle: string
  enemy: EnemyInfo
  enemyHp: number
  isBoss?: boolean
  bossPhaseIndex?: number
  bossPhaseCount?: number
  enemyShakeKey: number
  popup: CombatPopup | null
  dialogue: string
}) {
  const hpPct = Math.max(0, Math.min(100, Math.round((enemyHp / enemy.maxHp) * 100)))
  const isEnraged = isBoss && hpPct > 0 && hpPct <= 50
  const isDefeated = enemyHp <= 0

  return (
    <div
      className={`relative rounded-2xl border-[3px] border-[#1f130b] overflow-hidden p-4 sm:p-5 ${
        isBoss
          ? isEnraged
            ? 'bg-gradient-to-r from-[#2c1220] via-[#3c1528] to-[#23122a]'
            : 'bg-gradient-to-r from-[#1e293b] via-[#27324a] to-[#312138]'
          : 'bg-gradient-to-r from-[#2c5282] via-[#2f855a] to-[#276749]'
      }`}
    >
      {/* Subtle arena sky/horizon */}
      <div className="absolute inset-x-0 bottom-0 h-10 bg-black/25 pointer-events-none" />

      {/* Enrage Badge for Boss */}
      {isEnraged && (
        <div className="absolute top-2.5 left-1/2 -translate-x-1/2 z-10 font-pixel text-[10px] px-2.5 py-0.5 rounded-full bg-rose-600 text-amber-100 border-2 border-amber-300 shadow animate-pulse">
          🔥 BOSS ENRAGED · 50% HP!
        </div>
      )}

      <div className="relative grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-center gap-4">
        {/* Hero Side */}
        <div className="flex items-center gap-3">
          <div className="w-16 h-16 rounded-xl bg-white/15 border-2 border-white/30 flex items-center justify-center shrink-0">
            <HeroSprite level={heroLevel} size={56} className="animate-sprite-bob" />
          </div>
          <div className="min-w-0 text-white">
            <div className="flex items-center gap-1.5">
              <span className="font-pixel text-[10px] px-1.5 py-0.5 rounded bg-amber-400 text-[#2b1a0e]">
                LV.{heroLevel}
              </span>
              <span className="font-display font-bold text-base sm:text-lg truncate">
                {heroName}
              </span>
            </div>
            <div className="text-xs text-amber-200/95 font-semibold truncate">{heroRankTitle}</div>
          </div>
        </div>

        {/* Center: VS + Floating Combat Dialogue */}
        <div className="relative flex flex-col items-center justify-center text-center px-2">
          {popup && (
            <div
              key={popup.id}
              className={`animate-pop-float pointer-events-none absolute -top-2 left-1/2 z-20 whitespace-nowrap font-pixel text-xs sm:text-sm px-2.5 py-1 rounded-lg border-2 border-[#1f130b] shadow-lg ${
                popup.tone === 'crit'
                  ? 'bg-amber-300 text-[#2b1a0e]'
                  : popup.tone === 'xp'
                    ? 'bg-emerald-400 text-emerald-950'
                    : 'bg-rose-500 text-white'
              }`}
            >
              {popup.text}
            </div>
          )}

          <div className="max-w-sm rounded-xl bg-[#fff8e7] text-[#2b1a0e] border-2 border-[#2b1a0e] px-3.5 py-2 text-xs sm:text-sm font-medium shadow">
            {dialogue}
          </div>
        </div>

        {/* Monster Side */}
        <div className="flex items-center justify-end gap-3">
          <div className="min-w-0 flex-1 max-w-[240px] text-right text-white">
            <div className="flex items-center justify-end gap-1.5">
              <span className="font-display font-bold text-base sm:text-lg truncate">
                {enemy.name}
              </span>
            </div>
            <div className="font-pixel text-[9px] text-amber-200/90 uppercase truncate">
              {enemy.title}
            </div>

            {/* Monster / Boss HP Bar */}
            <div className="mt-1.5">
              <div className="flex items-center justify-between text-[10px] font-pixel mb-0.5">
                <span className={isDefeated ? 'text-emerald-300' : 'text-rose-200'}>
                  {isDefeated ? 'DEFEATED!' : `HP ${enemyHp}/${enemy.maxHp}`}
                </span>
                {isBoss && typeof bossPhaseIndex === 'number' && typeof bossPhaseCount === 'number' && (
                  <span className="text-amber-300">
                    PHASE {Math.min(bossPhaseIndex + 1, bossPhaseCount)}/{bossPhaseCount}
                  </span>
                )}
              </div>
              <div
                data-testid={isBoss ? 'boss-hp-bar' : 'enemy-hp-bar'}
                className="rpg-bar-track h-4 rounded-full overflow-hidden relative"
              >
                <div
                  className={`h-full transition-all duration-400 ease-out ${
                    isBoss
                      ? 'bg-gradient-to-r from-rose-600 via-red-500 to-amber-400'
                      : 'bg-gradient-to-r from-rose-500 to-orange-400'
                  }`}
                  style={{ width: `${hpPct}%` }}
                />
                {/* Phase tick marks for Boss */}
                {isBoss && bossPhaseCount && bossPhaseCount > 1 && (
                  <div className="absolute inset-0 flex pointer-events-none">
                    {Array.from({ length: bossPhaseCount }).map((_, idx) => (
                      <div
                        key={idx}
                        className="flex-1 border-r border-black/45 last:border-r-0"
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div
            key={enemyShakeKey}
            className={`w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-black/25 border-2 border-white/25 flex items-center justify-center shrink-0 transition-opacity ${
              enemyShakeKey > 0 ? 'animate-hit-shake' : ''
            } ${isDefeated ? 'opacity-35 grayscale' : ''}`}
          >
            <MonsterSprite
              sprite={enemy.sprite}
              size={isBoss ? 68 : 56}
              enraged={isEnraged}
              className={isDefeated ? '' : 'animate-sprite-float'}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
