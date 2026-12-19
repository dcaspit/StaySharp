import type { Encounter, QuestNode } from '../types/rpg'
import { useGame } from '../game'
import { HeroSprite, MonsterSprite } from './Sprites'
import { Meter } from './UI'

export function BattleStageHeader({
  node,
  attempt,
  hp,
  miss,
}: {
  node: QuestNode
  attempt: Encounter
  hp: number
  miss: number
}) {
  const { save, progress } = useGame()
  const boss = node.kind === 'boss'
  return (
    <div className="battle panel">
      <div className="row">
        <HeroSprite size={68} level={progress.level} equippedGear={save.equippedGear} />
        <strong>
          {save.heroName} · Lv.{progress.level}
        </strong>
      </div>
      <div className="dialogue" key={miss}>
        {boss ? (
          <>
            <strong>
              Phase {attempt.phase + 1} of {node.phases.length}
            </strong>
            <small>
              {attempt.mistakes} mistakes · {attempt.hintsUsed} unprotected hints
            </small>
          </>
        ) : hp === 0 ? (
          node.enemy.defeatQuote
        ) : miss ? (
          node.enemy.hitTaunt
        ) : (
          node.enemy.flavorText
        )}
      </div>
      <div className="row enemy">
        <div data-testid={boss ? 'boss-hp-bar' : undefined}>
          <strong>{node.enemy.name}</strong>
          <Meter value={hp} max={node.enemy.maxHp} label="Enemy health" />
          <small>
            {hp} / {node.enemy.maxHp} HP
          </small>
        </div>
        <MonsterSprite
          key={hp}
          sprite={node.enemy.sprite}
          size={68}
          className={hp < node.enemy.maxHp ? 'impact' : ''}
        />
      </div>
    </div>
  )
}
