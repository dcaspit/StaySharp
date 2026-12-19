import { lazy, Suspense, useState, useEffect, useRef } from 'react'
import { ArrowRight, Check, CircleX, Gem, Sparkles, Trophy } from 'lucide-react'
import { DEFAULT_TRACK as track } from '../data/tracks'
import { useGame } from '../game'
import { applyNodeCompletion, calculateBossGrade } from '../engine/progression'
import type { Encounter, QuestNode, TriviaPayload } from '../types/rpg'
import { BattleStageHeader } from './BattleStageHeader'
import { CodeSnippet } from './CodeSnippet'
import { Text } from './UI'
import { HeroSprite } from './Sprites'

const Editor = lazy(() => import('./CodeEditorPanel'))
const fresh: Encounter = { phase: 0, mistakes: 0, hintsUsed: 0, revealed: false, cleared: false }

type Reward = ReturnType<typeof applyNodeCompletion>

export default function QuestArena({ node }: { node: QuestNode }) {
  const { save, update, go, play, showVictory, progress } = useGame()
  const boss = node.kind === 'boss'
  const [reward, setReward] = useState<Reward>()
  const [local, setLocal] = useState(fresh)
  const [damage, setDamage] = useState(0)
  const [miss, setMiss] = useState(0)
  const attempt =
    boss && save.bossAttempt && node.phases[save.bossAttempt.phase] && !reward ? save.bossAttempt : local
  const phase = boss ? node.phases[attempt.phase] : node
  const key = boss ? node.id + ':' + phase.id : node.id
  const solved = attempt.cleared || !!reward
  const remaining = boss
    ? node.enemy.maxHp - node.phases.slice(0, attempt.phase).reduce((s, p) => s + p.damage, 0)
    : node.enemy.maxHp
  const hit = boss ? node.phases[attempt.phase].damage : remaining
  const result = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (solved) {
      result.current?.focus({ preventScroll: true })
      result.current?.scrollIntoView({
        block: result.current.offsetHeight > window.innerHeight ? 'start' : 'nearest',
      })
    } else {
      window.scrollTo(0, 0)
      heading.current?.focus({ preventScroll: true })
    }
  }, [solved, key])

  function record(next: Encounter, spend = false) {
    if (boss)
      update((s) => ({
        ...s,
        bossAttempt: next,
        inventory: { ...s.inventory, hintScrolls: s.inventory.hintScrolls - Number(spend) },
      }))
    else setLocal(next)
  }
  function hint() {
    if (attempt.revealed || solved) return
    const spend = boss && save.inventory.hintScrolls > 0
    record({ ...attempt, revealed: true, hintsUsed: attempt.hintsUsed + Number(!spend) }, spend)
  }
  function answer(correct: boolean, fraction = 0) {
    if (solved) return
    if (!correct) {
      setMiss((n) => n + 1)
      setDamage(Math.round(hit * fraction))
      play(fraction ? 'hit' : 'miss')
      record({ ...attempt, mistakes: attempt.mistakes + 1 })
      return
    }
    const cleared = { ...attempt, cleared: true }
    if (boss && attempt.phase < node.phases.length - 1) {
      play('hit')
      record(cleared)
      return
    }
    play('win')
    const outcome = applyNodeCompletion(save, node.id, node.xpReward, node.badgeReward?.id, {
      sourceTitle: node.title,
      chestRarity: boss ? 'legendary' : node.order >= 5 ? 'epic' : 'common',
    })
    const next = outcome.nextSave
    if (boss) {
      const { mistakes, hintsUsed } = attempt
      const grade = calculateBossGrade(mistakes, hintsUsed)
      const best = save.bossVictories[track.id]
      if (!best || 'SABC'.indexOf(grade) <= 'SABC'.indexOf(best.grade)) {
        next.bossVictories = {
          ...next.bossVictories,
          [track.id]: {
            trackId: track.id,
            grade,
            mistakes,
            hintsUsed,
            defeatedAtIso: new Date().toISOString(),
          },
        }
      }
      next.bossAttempt = undefined
    }
    setLocal(cleared)
    setReward(outcome)
    update(next)
  }
  function nextPhase() {
    setDamage(0)
    setMiss(0)
    record({ ...attempt, phase: attempt.phase + 1, revealed: false, cleared: false })
  }
  const next = progress.bossDefeated ? null : progress.currentNodeId
  const prompt = phase.kind === 'trivia' ? phase.trivia : phase.coding
  return (
    <div className="stack">
      <BattleStageHeader node={node} attempt={attempt} hp={remaining - (solved ? hit : damage)} miss={miss} />
      <div>
        <p className="eyebrow">
          Quest {node.order} / {track.nodes.length} · {phase.kind === 'trivia' ? 'Code reading' : 'Code lab'}{' '}
          · {node.zoneLabel}
        </p>
        <h1 ref={heading} tabIndex={-1}>
          {phase.title}
        </h1>
        {boss && (
          <details className="boss-rules">
            <summary>How grades work</summary>
            <p>
              Each wrong answer, failed run or unprotected hint adds one penalty. S: none · A: 1–2 · B: 3–4 ·
              C: 5+. Your best grade is kept. Retry as often as you like.
            </p>
          </details>
        )}
      </div>
      {phase.kind === 'trivia' ? (
        <Trivia key={key} trivia={phase.trivia} solved={solved} answer={answer} boss={boss} />
      ) : (
        <Suspense fallback={<p role="status">Preparing editor…</p>}>
          <Editor
            key={key}
            draftKey={key}
            coding={phase.coding}
            solved={solved}
            answered={answer}
            onHint={hint}
            hintOpened={attempt.revealed}
            boss={boss}
          />
        </Suspense>
      )}
      {solved && (
        <div
          className="panel pad stack success"
          tabIndex={-1}
          role="status"
          ref={result}
          data-testid="quest-victory-banner"
        >
          <h2>
            <Check />{' '}
            {reward
              ? boss
                ? 'Lord Jank defeated!'
                : 'Quest complete!'
              : `Phase ${attempt.phase + 1} cleared`}
          </h2>
          <p>
            <Text>{prompt.explanation}</Text>
          </p>
          {phase.kind === 'trivia' && phase.trivia.proTip && (
            <p className="muted">
              <Text>{phase.trivia.proTip}</Text>
            </p>
          )}
          {reward ? (
            <>
              {reward.xpGained ? (
                <div className="rewards row">
                  <HeroSprite
                    size={64}
                    level={reward.newRank.level}
                    equippedGear={reward.nextSave.equippedGear}
                  />
                  <div>
                    {reward.leveledUp && (
                      <h3 data-testid="level-up">
                        <Sparkles /> Level {reward.newRank.level} · {reward.newRank.title}
                      </h3>
                    )}
                    <p className="gold">
                      +{reward.xpGained} XP · <Gem /> +{reward.gemsGained} gems ·{' '}
                      {reward.spawnedChest?.rarity} chest
                    </p>
                    <p>Unlocked: {reward.unlockedEquipment.map((i) => i.name).join(', ')}</p>
                    <small>Stronger items are equipped automatically.</small>
                  </div>
                </div>
              ) : (
                <p>Practice complete. First-clear rewards already collected.</p>
              )}
              {boss && (
                <p>
                  Attempt grade: {calculateBossGrade(attempt.mistakes, attempt.hintsUsed)} ·{' '}
                  {attempt.mistakes} mistakes · {attempt.hintsUsed} unprotected hints
                </p>
              )}
              <div className="row wrap">
                {boss ? (
                  <button
                    className="primary"
                    data-testid="claim-boss-victory-btn"
                    onClick={() => {
                      go('character', true)
                      showVictory()
                    }}
                  >
                    <Trophy /> Victory card
                  </button>
                ) : (
                  next && (
                    <button
                      className="primary"
                      data-testid="claim-xp-btn"
                      onClick={() => go(`quest/${next}`, true)}
                    >
                      Next quest <ArrowRight />
                    </button>
                  )
                )}
                <button
                  className="secondary"
                  data-testid="claim-to-character-btn"
                  onClick={() => go('character', true)}
                >
                  Inspect gear
                </button>
                <button className="flat" onClick={() => go('path', true)}>
                  Back to map
                </button>
              </div>
            </>
          ) : (
            <button data-testid="next-boss-phase-btn" className="primary" onClick={nextPhase}>
              Advance to phase {attempt.phase + 2} <ArrowRight />
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function Trivia({
  trivia,
  solved,
  answer,
  boss,
}: {
  trivia: TriviaPayload
  solved: boolean
  answer: (ok: boolean) => void
  boss: boolean
}) {
  const [missed, setMissed] = useState<string[]>([])
  return (
    <div className="reading">
      <p className="prompt">
        <Text>{trivia.prompt}</Text>
      </p>
      <CodeSnippet code={trivia.code} filename={trivia.filename} highlightLines={trivia.highlightLines} />
      <div className="choices stack" role="group" aria-label="Choose an answer">
        {trivia.choices.map((c) => {
          const wrong = missed.includes(c.id),
            right = c.id === trivia.correctChoiceId
          return (
            <button
              key={c.id}
              className={'panel choice ' + (wrong ? 'wrong' : solved && right ? 'right' : '')}
              data-testid={`${boss ? 'boss' : 'trivia'}-choice-${c.id}`}
              disabled={solved || wrong}
              onClick={() => {
                if (!right) setMissed([...missed, c.id])
                answer(right)
              }}
            >
              <b>{wrong ? <CircleX /> : solved && right ? <Check /> : c.id.toUpperCase()}</b>
              <span>
                <Text>{c.label}</Text>
                {wrong && (
                  <small role="status">
                    Try again. <Text>{c.detail ?? 'Review the highlighted lines.'}</Text>
                  </small>
                )}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
