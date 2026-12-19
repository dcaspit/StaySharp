import { useState } from 'react'
import { getEquipmentUnlockedByNode } from '../data/equipment.ts'
import type { CodeRunSummary } from '../engine/codeRunner.ts'
import type {
  BossPhase,
  BossQuestNode,
  CodingQuestNode,
  PlayerProgressSummary,
  QuestNode,
  TriviaQuestNode,
} from '../types/rpg.ts'
import { BattleStageHeader, type CombatPopup } from './BattleStageHeader.tsx'
import { CodeEditorPanel } from './CodeEditorPanel.tsx'
import { CodeSnippet } from './CodeSnippet.tsx'
import { BadgeIcon } from './Sprites.tsx'

export interface QuestArenaProps {
  node: QuestNode
  heroName: string
  progress: PlayerProgressSummary
  alreadyCompleted: boolean
  codeDrafts: Record<string, string>
  onSaveDraft: (draftKey: string, code: string) => void
  onCompleteQuest: (
    node: QuestNode,
    destination: 'track' | 'character',
    bossStats?: { mistakes: number; hintsUsed: number },
  ) => void
  onBackToMap: () => void
  onOpenCharacter: () => void
}

export function QuestArena(props: QuestArenaProps) {
  const { node } = props
  if (node.kind === 'trivia') {
    return <TriviaQuestArena {...props} node={node} />
  }
  if (node.kind === 'coding') {
    return <CodingQuestArena {...props} node={node} />
  }
  return <BossQuestArena {...props} node={node} />
}

function TriviaQuestArena({
  node,
  heroName,
  progress,
  alreadyCompleted,
  onCompleteQuest,
  onBackToMap,
  onOpenCharacter,
}: QuestArenaProps & { node: TriviaQuestNode }) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [wrongIds, setWrongIds] = useState<string[]>([])
  const [enemyHp, setEnemyHp] = useState(node.enemy.maxHp)
  const [shakeKey, setShakeKey] = useState(0)
  const [popup, setPopup] = useState<CombatPopup | null>(null)
  const [dialogue, setDialogue] = useState(node.enemy.flavorText)

  const isSolved = selectedId === node.trivia.correctChoiceId

  function handleChoose(choiceId: string) {
    if (isSolved) return
    setSelectedId(choiceId)

    if (choiceId === node.trivia.correctChoiceId) {
      setEnemyHp(0)
      setShakeKey((k) => k + 1)
      setDialogue(node.enemy.defeatQuote)
      setPopup({
        id: Date.now(),
        text: alreadyCompleted ? `CRIT! -${node.enemy.maxHp} HP` : `CRIT! +${node.xpReward} XP!`,
        tone: 'crit',
      })
    } else {
      if (!wrongIds.includes(choiceId)) {
        setWrongIds((prev) => [...prev, choiceId])
      }
      setDialogue(node.enemy.hitTaunt)
      setPopup({
        id: Date.now(),
        text: 'MISSED! TRY AGAIN',
        tone: 'miss',
      })
    }
  }

  return (
    <section className="space-y-4">
      <ArenaTopBar
        node={node}
        kindLabel="CODE READING QUEST"
        onBackToMap={onBackToMap}
        onOpenCharacter={onOpenCharacter}
      />

      <BattleStageHeader
        heroName={heroName}
        heroLevel={progress.level}
        heroRankTitle={progress.rank.title}
        enemy={node.enemy}
        enemyHp={enemyHp}
        enemyShakeKey={shakeKey}
        popup={popup}
        dialogue={dialogue}
      />

      <div className="rpg-card rounded-2xl p-4 sm:p-6 space-y-5">
        <div>
          <h2 className="font-display font-bold text-xl sm:text-2xl text-[#1f1610]">
            {node.title}
          </h2>
          <p className="text-sm sm:text-base text-[#4a321e] mt-1">{node.trivia.prompt}</p>
        </div>

        <CodeSnippet
          code={node.trivia.code}
          filename={node.trivia.filename}
          highlightLines={node.trivia.highlightLines}
        />

        {/* Choices */}
        <div className="grid grid-cols-1 gap-2.5">
          {node.trivia.choices.map((choice, idx) => {
            const letter = String.fromCharCode(65 + idx)
            const isCorrect = choice.id === node.trivia.correctChoiceId
            const isPickedCorrect = isSolved && isCorrect
            const isWrong = wrongIds.includes(choice.id)

            return (
              <button
                key={choice.id}
                type="button"
                data-testid={`trivia-choice-${choice.id}`}
                disabled={isSolved || isWrong}
                onClick={() => handleChoose(choice.id)}
                className={`text-left p-3.5 rounded-xl border-2 transition-all flex items-start gap-3 cursor-pointer disabled:cursor-default ${
                  isPickedCorrect
                    ? 'bg-emerald-100 border-emerald-700 text-emerald-950 shadow-sm'
                    : isWrong
                      ? 'bg-rose-50 border-rose-400/70 text-rose-900 opacity-65'
                      : 'bg-white hover:bg-amber-50 border-[#3c2718]/35 hover:border-[#3c2718] text-[#1f1610]'
                }`}
              >
                <span
                  className={`font-pixel text-xs w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border-2 ${
                    isPickedCorrect
                      ? 'bg-emerald-600 text-white border-emerald-900'
                      : isWrong
                        ? 'bg-rose-500 text-white border-rose-800'
                        : 'bg-amber-200 text-[#2b1a0e] border-[#3c2718]'
                  }`}
                >
                  {isPickedCorrect ? '✓' : isWrong ? '✗' : letter}
                </span>
                <div className="min-w-0">
                  <div className="font-semibold text-sm sm:text-base leading-snug">
                    {choice.label}
                  </div>
                  {choice.detail && (isPickedCorrect || isWrong) && (
                    <div className="text-xs mt-1 opacity-85">{choice.detail}</div>
                  )}
                </div>
              </button>
            )
          })}
        </div>

        {/* Victory Explanation Banner */}
        {isSolved && (
          <VictoryFooter
            node={node}
            alreadyCompleted={alreadyCompleted}
            explanation={node.trivia.explanation}
            proTip={node.trivia.proTip}
            onClaimToTrack={() => onCompleteQuest(node, 'track')}
            onClaimToCharacter={() => onCompleteQuest(node, 'character')}
          />
        )}
      </div>
    </section>
  )
}

function CodingQuestArena({
  node,
  heroName,
  progress,
  alreadyCompleted,
  codeDrafts,
  onSaveDraft,
  onCompleteQuest,
  onBackToMap,
  onOpenCharacter,
}: QuestArenaProps & { node: CodingQuestNode }) {
  const draftKey = node.id
  const initialCode = codeDrafts[draftKey] ?? node.coding.starterCode
  const [code, setCode] = useState(initialCode)
  const [enemyHp, setEnemyHp] = useState(node.enemy.maxHp)
  const [solved, setSolved] = useState(false)
  const [shakeKey, setShakeKey] = useState(0)
  const [popup, setPopup] = useState<CombatPopup | null>(null)
  const [dialogue, setDialogue] = useState(node.enemy.flavorText)

  function handleChangeCode(next: string) {
    setCode(next)
    onSaveDraft(draftKey, next)
  }

  function handleRunResult(summary: CodeRunSummary) {
    if (summary.passedAll) {
      setEnemyHp(0)
      setSolved(true)
      setShakeKey((k) => k + 1)
      setDialogue(node.enemy.defeatQuote)
      setPopup({
        id: Date.now(),
        text: alreadyCompleted
          ? `ALL ${summary.totalCount}/${summary.totalCount} HIT!`
          : `KO! +${node.xpReward} XP!`,
        tone: 'crit',
      })
      return
    }

    const ratio = summary.totalCount > 0 ? summary.passedCount / summary.totalCount : 0
    const nextHp = Math.max(10, Math.round(node.enemy.maxHp * (1 - ratio)))
    setEnemyHp(nextHp)

    if (summary.passedCount > 0) {
      setShakeKey((k) => k + 1)
      setDialogue(`${summary.passedCount}/${summary.totalCount} tests hit! Fix the remaining assertions!`)
      setPopup({
        id: Date.now(),
        text: `HIT! ${summary.passedCount}/${summary.totalCount} TESTS`,
        tone: 'xp',
      })
    } else {
      setDialogue(node.enemy.hitTaunt)
      setPopup({
        id: Date.now(),
        text: summary.compileError ? 'SYNTAX MISS!' : '0 TESTS HIT',
        tone: 'miss',
      })
    }
  }

  return (
    <section className="space-y-4">
      <ArenaTopBar
        node={node}
        kindLabel="INTERACTIVE CODE LAB"
        onBackToMap={onBackToMap}
        onOpenCharacter={onOpenCharacter}
      />

      <BattleStageHeader
        heroName={heroName}
        heroLevel={progress.level}
        heroRankTitle={progress.rank.title}
        enemy={node.enemy}
        enemyHp={enemyHp}
        enemyShakeKey={shakeKey}
        popup={popup}
        dialogue={dialogue}
      />

      <div className="rpg-card rounded-2xl p-4 sm:p-6 space-y-5">
        <div>
          <h2 className="font-display font-bold text-xl sm:text-2xl text-[#1f1610]">
            {node.title}
          </h2>
          <p className="text-sm sm:text-base text-[#3c2718] font-medium mt-1">
            {node.coding.prompt}
          </p>
          <p className="text-xs sm:text-sm text-[#6b4c32] mt-1">{node.coding.storyContext}</p>
        </div>

        <CodeEditorPanel
          coding={node.coding}
          code={code}
          onChangeCode={handleChangeCode}
          onRunResult={handleRunResult}
          solved={solved}
        />

        {solved && (
          <VictoryFooter
            node={node}
            alreadyCompleted={alreadyCompleted}
            explanation={node.coding.explanation}
            onClaimToTrack={() => onCompleteQuest(node, 'track')}
            onClaimToCharacter={() => onCompleteQuest(node, 'character')}
          />
        )}
      </div>
    </section>
  )
}

function BossQuestArena({
  node,
  heroName,
  progress,
  alreadyCompleted,
  codeDrafts,
  onSaveDraft,
  onCompleteQuest,
  onBackToMap,
  onOpenCharacter,
}: QuestArenaProps & { node: BossQuestNode }) {
  const [phaseIndex, setPhaseIndex] = useState(0)
  const [bossHp, setBossHp] = useState(node.enemy.maxHp)
  const [mistakes, setMistakes] = useState(0)
  const [hintsUsed, setHintsUsed] = useState(0)
  const [phaseCleared, setPhaseCleared] = useState(false)
  const [wrongIds, setWrongIds] = useState<string[]>([])
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null)
  const [shakeKey, setShakeKey] = useState(0)
  const [popup, setPopup] = useState<CombatPopup | null>(null)

  const phase: BossPhase = node.phases[phaseIndex]
  const [dialogue, setDialogue] = useState(phase.bossDialogue)

  const draftKey = `${node.id}:${phase.id}`
  const [code, setCode] = useState(() =>
    phase.kind === 'coding' ? (codeDrafts[draftKey] ?? phase.coding.starterCode) : '',
  )

  function handleAdvancePhase() {
    const nextIdx = phaseIndex + 1
    const nextPhase = node.phases[nextIdx]
    if (!nextPhase) return
    setPhaseIndex(nextIdx)
    setDialogue(nextPhase.bossDialogue)
    setPhaseCleared(false)
    setWrongIds([])
    setSelectedChoice(null)
    if (nextPhase.kind === 'coding') {
      const nextKey = `${node.id}:${nextPhase.id}`
      setCode(codeDrafts[nextKey] ?? nextPhase.coding.starterCode)
    } else {
      setCode('')
    }
  }

  const isFinalPhase = phaseIndex === node.phases.length - 1
  const bossDefeated = bossHp <= 0

  function landPhaseStrike() {
    const nextHp = Math.max(0, bossHp - phase.damage)
    setBossHp(nextHp)
    setPhaseCleared(true)
    setShakeKey((k) => k + 1)
    setDialogue(
      nextHp <= 0
        ? node.enemy.defeatQuote
        : nextHp <= 50
          ? 'URGH! You cracked my armor! Entering ENRAGE mode!'
          : 'A direct hit?! You’ll never survive my next phase!',
    )
    setPopup({
      id: Date.now(),
      text: nextHp <= 0 ? 'BOSS KO!!' : `STRIKE! -${phase.damage} HP`,
      tone: 'crit',
    })
  }

  function handleBossTrivia(choiceId: string) {
    if (phase.kind !== 'trivia' || phaseCleared) return
    setSelectedChoice(choiceId)

    if (choiceId === phase.trivia.correctChoiceId) {
      landPhaseStrike()
    } else {
      setMistakes((m) => m + 1)
      if (!wrongIds.includes(choiceId)) setWrongIds((prev) => [...prev, choiceId])
      setDialogue(node.enemy.hitTaunt)
      setPopup({ id: Date.now(), text: 'BLOCKED! TRY AGAIN', tone: 'miss' })
    }
  }

  function handleBossCodingResult(summary: CodeRunSummary) {
    if (phase.kind !== 'coding' || phaseCleared) return
    if (summary.passedAll) {
      landPhaseStrike()
    } else {
      setMistakes((m) => m + 1)
      setDialogue(
        summary.passedCount > 0
          ? `${summary.passedCount}/${summary.totalCount} hits — my armor still holds!`
          : node.enemy.hitTaunt,
      )
      setPopup({
        id: Date.now(),
        text: `${summary.passedCount}/${summary.totalCount} TESTS HIT`,
        tone: 'miss',
      })
    }
  }

  return (
    <section className="space-y-4">
      <ArenaTopBar
        node={node}
        kindLabel="ZONE BOSS ENCOUNTER"
        onBackToMap={onBackToMap}
        onOpenCharacter={onOpenCharacter}
      />

      <BattleStageHeader
        heroName={heroName}
        heroLevel={progress.level}
        heroRankTitle={progress.rank.title}
        enemy={node.enemy}
        enemyHp={bossHp}
        isBoss
        bossPhaseIndex={phaseIndex}
        bossPhaseCount={node.phases.length}
        enemyShakeKey={shakeKey}
        popup={popup}
        dialogue={dialogue}
      />

      {/* Boss Phase Indicator Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {node.phases.map((p, idx) => {
          const done = idx < phaseIndex || (idx === phaseIndex && phaseCleared)
          const active = idx === phaseIndex && !phaseCleared
          return (
            <div
              key={p.id}
              className={`px-3 py-2 rounded-xl border-2 text-xs font-bold flex items-center justify-between ${
                done
                  ? 'bg-emerald-100 border-emerald-700 text-emerald-950'
                  : active
                    ? 'bg-amber-200 border-amber-700 text-[#2b1a0e]'
                    : 'bg-slate-900/60 border-slate-700 text-slate-300'
              }`}
            >
              <span className="font-pixel text-[9px]">PHASE {idx + 1}</span>
              <span>{done ? '✓' : p.kind === 'trivia' ? 'READ' : 'CODE'}</span>
            </div>
          )
        })}
      </div>

      {/* Active Boss Phase Body */}
      <div className="rpg-card rounded-2xl p-4 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-pixel text-[10px] px-2 py-0.5 rounded bg-rose-600 text-white">
              {phase.kind === 'trivia' ? 'BOSS CODE READ' : 'BOSS CODE LAB'} · -{phase.damage} HP
            </span>
            <h2 className="font-display font-bold text-xl sm:text-2xl text-[#1f1610] mt-1">
              {phase.title}
            </h2>
          </div>
          <div className="text-xs font-semibold text-[#6b4c32]">
            Mistakes: <strong>{mistakes}</strong> · Hints: <strong>{hintsUsed}</strong>
          </div>
        </div>

        {phase.kind === 'trivia' ? (
          <>
            <p className="text-sm sm:text-base text-[#4a321e]">{phase.trivia.prompt}</p>
            <CodeSnippet
              code={phase.trivia.code}
              filename={phase.trivia.filename}
              highlightLines={phase.trivia.highlightLines}
            />
            <div className="grid grid-cols-1 gap-2.5">
              {phase.trivia.choices.map((choice, idx) => {
                const letter = String.fromCharCode(65 + idx)
                const isCorrect = choice.id === phase.trivia.correctChoiceId
                const isPickedCorrect = phaseCleared && selectedChoice === choice.id && isCorrect
                const isWrong = wrongIds.includes(choice.id)
                return (
                  <button
                    key={choice.id}
                    type="button"
                    data-testid={`boss-choice-${choice.id}`}
                    disabled={phaseCleared || isWrong}
                    onClick={() => handleBossTrivia(choice.id)}
                    className={`text-left p-3.5 rounded-xl border-2 transition-all flex items-start gap-3 cursor-pointer disabled:cursor-default ${
                      isPickedCorrect
                        ? 'bg-emerald-100 border-emerald-700 text-emerald-950'
                        : isWrong
                          ? 'bg-rose-50 border-rose-400/70 text-rose-900 opacity-65'
                          : 'bg-white hover:bg-amber-50 border-[#3c2718]/35 hover:border-[#3c2718] text-[#1f1610]'
                    }`}
                  >
                    <span
                      className={`font-pixel text-xs w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border-2 ${
                        isPickedCorrect
                          ? 'bg-emerald-600 text-white border-emerald-900'
                          : isWrong
                            ? 'bg-rose-500 text-white border-rose-800'
                            : 'bg-amber-200 text-[#2b1a0e] border-[#3c2718]'
                      }`}
                    >
                      {isPickedCorrect ? '✓' : isWrong ? '✗' : letter}
                    </span>
                    <div className="font-semibold text-sm sm:text-base leading-snug">
                      {choice.label}
                    </div>
                  </button>
                )
              })}
            </div>
          </>
        ) : (
          <>
            <p className="text-sm sm:text-base text-[#3c2718] font-medium">
              {phase.coding.prompt}
            </p>
            <p className="text-xs sm:text-sm text-[#6b4c32] -mt-2">{phase.coding.storyContext}</p>
            <CodeEditorPanel
              key={phase.id}
              coding={phase.coding}
              code={code}
              onChangeCode={(next) => {
                setCode(next)
                onSaveDraft(draftKey, next)
              }}
              onRunResult={handleBossCodingResult}
              onUseHint={() => setHintsUsed((h) => h + 1)}
              solved={phaseCleared}
              runButtonLabel={`Cast Strike (-${phase.damage} HP)`}
            />
          </>
        )}

        {/* Phase Cleared -> Next Phase OR Boss Defeated! */}
        {phaseCleared && (
          <div className="rounded-xl bg-emerald-100 border-2 border-emerald-700 p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-pixel text-xs text-emerald-900">
                  {bossDefeated ? '🏆 LORD JANK VANQUISHED!' : `⚔️ PHASE ${phaseIndex + 1} CLEARED! (-${phase.damage} HP)`}
                </div>
                <p className="text-sm text-emerald-950 mt-1">
                  {phase.kind === 'trivia' ? phase.trivia.explanation : phase.coding.explanation}
                </p>
              </div>
            </div>

            <div className="flex justify-end">
              {isFinalPhase || bossDefeated ? (
                <button
                  type="button"
                  data-testid="claim-boss-victory-btn"
                  onClick={() => onCompleteQuest(node, 'character', { mistakes, hintsUsed })}
                  className="rpg-btn px-5 py-2.5 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 text-[#2b1a0e] font-display font-bold text-base cursor-pointer"
                >
                  {alreadyCompleted
                    ? '🏆 Open Boss Victory Card →'
                    : `🏆 Claim +${node.xpReward} XP & Victory Card →`}
                </button>
              ) : (
                <button
                  type="button"
                  data-testid="next-boss-phase-btn"
                  onClick={handleAdvancePhase}
                  className="rpg-btn px-5 py-2.5 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 text-white font-display font-bold text-sm sm:text-base cursor-pointer"
                >
                  Advance to Phase {phaseIndex + 2} →
                </button>
              )}
            </div>
          </div>
        )}

        {/* Phase 2 Preview Hook inside Boss Arena */}
        <div className="rounded-xl bg-slate-900 text-slate-100 border-2 border-[#0f172a] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs sm:text-sm">
            <span className="font-pixel text-[9px] px-2 py-0.5 rounded bg-violet-600 text-white mr-2">
              PHASE 2 HOOK
            </span>
            <strong className="text-amber-300">Expo Boss Repo + AI Reviewer (S/A/B/C):</strong>{' '}
            <span className="text-slate-300">{node.phase2RepoPreview.summary}</span>
          </div>
        </div>
      </div>
    </section>
  )
}

function ArenaTopBar({
  node,
  kindLabel,
  onBackToMap,
  onOpenCharacter,
}: {
  node: QuestNode
  kindLabel: string
  onBackToMap: () => void
  onOpenCharacter: () => void
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onBackToMap}
          className="rpg-btn px-3.5 py-1.5 rounded-xl bg-amber-100 text-[#2b1a0e] font-bold text-xs sm:text-sm cursor-pointer"
        >
          ← Quest Path
        </button>
        <button
          type="button"
          onClick={onOpenCharacter}
          className="rpg-btn px-3 py-1.5 rounded-xl bg-violet-100 text-violet-950 font-bold text-xs sm:text-sm cursor-pointer"
        >
          🛡️ Character
        </button>
      </div>
      <div className="flex items-center gap-2 text-xs">
        <span className="font-pixel text-[10px] px-2 py-1 rounded bg-[#2b1a0e] text-amber-300">
          {kindLabel}
        </span>
        <span className="font-bold text-sky-100 hidden sm:inline">{node.zoneLabel}</span>
        <span className="font-pixel text-[10px] px-2 py-1 rounded bg-emerald-500 text-emerald-950 font-bold">
          +{node.xpReward} XP
        </span>
      </div>
    </div>
  )
}

function VictoryFooter({
  node,
  alreadyCompleted,
  explanation,
  proTip,
  onClaimToTrack,
  onClaimToCharacter,
}: {
  node: QuestNode
  alreadyCompleted: boolean
  explanation: string
  proTip?: string
  onClaimToTrack: () => void
  onClaimToCharacter: () => void
}) {
  const gearDrops = getEquipmentUnlockedByNode(node.id)

  return (
    <div
      data-testid="quest-victory-banner"
      className="rounded-xl bg-emerald-100 border-2 border-emerald-700 p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-pixel text-xs text-emerald-900">
          ★ VICTORY! {node.enemy.name.toUpperCase()} DEFEATED!
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {gearDrops.map((gear) => (
            <div
              key={gear.id}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-violet-200 border border-violet-700 text-violet-950 text-xs font-bold"
            >
              <span>{gear.icon}</span>
              <span>Gear: {gear.name}</span>
            </div>
          ))}
          {node.badgeReward && (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-200 border border-amber-700 text-amber-950 text-xs font-bold">
              <BadgeIcon icon={node.badgeReward.icon} className="w-3.5 h-3.5" />
              <span>Relic: {node.badgeReward.name}</span>
            </div>
          )}
        </div>
      </div>

      <p className="text-sm text-emerald-950 leading-relaxed">{explanation}</p>
      {proTip && (
        <p className="text-xs text-emerald-900 bg-white/70 rounded-lg px-3 py-2 border border-emerald-700/20">
          <strong>Mobile Pro Tip:</strong> {proTip}
        </p>
      )}

      <div className="flex flex-wrap justify-end gap-2.5 pt-1">
        <button
          type="button"
          data-testid="claim-to-character-btn"
          onClick={onClaimToCharacter}
          className="rpg-btn px-4 py-2.5 rounded-xl bg-violet-100 text-violet-950 font-display font-bold text-sm cursor-pointer"
        >
          🛡️ Claim &amp; Inspect Gear
        </button>
        <button
          type="button"
          data-testid="claim-xp-btn"
          onClick={onClaimToTrack}
          className="rpg-btn px-5 py-2.5 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 text-[#2b1a0e] font-display font-bold text-sm sm:text-base cursor-pointer"
        >
          {alreadyCompleted
            ? 'Back to Quest Path →'
            : `Claim +${node.xpReward} XP & Next Quest →`}
        </button>
      </div>
    </div>
  )
}
