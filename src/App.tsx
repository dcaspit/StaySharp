import { useEffect, useMemo, useRef, useState } from 'react'
import { BossVictoryCard } from './components/BossVictoryCard.tsx'
import { CharacterPage } from './components/CharacterPage.tsx'
import { LevelUpBanner } from './components/LevelUpBanner.tsx'
import { PlayerHud } from './components/PlayerHud.tsx'
import { QuestArena } from './components/QuestArena.tsx'
import { WorldMap } from './components/WorldMap.tsx'
import { DEFAULT_TRACK, TRACKS } from './data/tracks/index.ts'
import { computeCharacterStats, equipItemInSlot } from './engine/characterStats.ts'
import {
  activateXpPotion,
  applyNodeCompletion,
  calculateBossGrade,
  getPlayerProgress,
  openNextChest,
} from './engine/progression.ts'
import {
  clearSaveState,
  createInitialSaveState,
  loadSaveState,
  persistSaveState,
} from './engine/storage.ts'
import type {
  BossQuestNode,
  ChestReward,
  EquipmentSlot,
  PlayerSaveState,
  QuestNode,
  RankDefinition,
} from './types/rpg.ts'

type AppView = 'track' | 'character' | 'quest'

export function App() {
  const [save, setSave] = useState<PlayerSaveState>(() => loadSaveState())
  const saveRef = useRef(save)
  const [view, setView] = useState<AppView>('track')
  const [activeNodeId, setActiveNodeId] = useState<string | null>(null)
  const [showVictoryCard, setShowVictoryCard] = useState(false)
  const [levelUpToast, setLevelUpToast] = useState<{
    rank: RankDefinition
    xpGained: number
  } | null>(null)

  const activeTrack = DEFAULT_TRACK
  const progress = useMemo(() => getPlayerProgress(save, activeTrack), [save, activeTrack])
  const stats = useMemo(
    () => computeCharacterStats(save, progress.level),
    [save, progress.level],
  )

  useEffect(() => {
    saveRef.current = save
    persistSaveState(save)
  }, [save])

  useEffect(() => {
    if (!levelUpToast) return
    const timer = window.setTimeout(() => setLevelUpToast(null), 5500)
    return () => window.clearTimeout(timer)
  }, [levelUpToast])

  const activeNode = useMemo(
    () => activeTrack.nodes.find((n) => n.id === activeNodeId) ?? null,
    [activeTrack.nodes, activeNodeId],
  )

  const bossNode = useMemo(
    () => activeTrack.nodes.find((n): n is BossQuestNode => n.kind === 'boss') ?? null,
    [activeTrack.nodes],
  )

  function handleSaveDraft(draftKey: string, code: string) {
    setSave((prev) => ({
      ...prev,
      codeDrafts: {
        ...prev.codeDrafts,
        [draftKey]: code,
      },
    }))
  }

  function handleUseXpPotion() {
    setSave((prev) => activateXpPotion(prev))
  }

  function handleEquipItem(slot: EquipmentSlot, itemId: string | null) {
    setSave((prev) => equipItemInSlot(prev, slot, itemId))
  }

  function handleOpenChest(): ChestReward | null {
    const { nextSave, reward } = openNextChest(saveRef.current)
    if (!reward) return null
    saveRef.current = nextSave
    setSave(nextSave)
    return reward
  }

  function handleCompleteQuest(
    node: QuestNode,
    destination: 'track' | 'character',
    bossStats?: { mistakes: number; hintsUsed: number },
  ) {
    const chestRarity =
      node.kind === 'boss' ? 'legendary' : node.order >= 5 ? 'epic' : 'common'

    const outcome = applyNodeCompletion(
      save,
      node.id,
      node.xpReward,
      node.badgeReward?.id,
      {
        sourceTitle: node.title,
        chestRarity,
      },
    )

    let nextSave = outcome.nextSave
    if (node.kind === 'boss') {
      const mistakes = bossStats?.mistakes ?? 0
      const hintsUsed = bossStats?.hintsUsed ?? 0
      const grade = calculateBossGrade(mistakes, hintsUsed)
      const prevVictory = nextSave.bossVictories[activeTrack.id]
      const gradeOrder = { S: 4, A: 3, B: 2, C: 1 } as const
      const bestGrade =
        prevVictory && gradeOrder[prevVictory.grade] > gradeOrder[grade]
          ? prevVictory.grade
          : grade

      nextSave = {
        ...nextSave,
        bossVictories: {
          ...nextSave.bossVictories,
          [activeTrack.id]: {
            trackId: activeTrack.id,
            grade: bestGrade,
            mistakes,
            hintsUsed,
            defeatedAtIso: new Date().toISOString(),
          },
        },
      }
    }

    setSave(nextSave)
    setActiveNodeId(null)

    if (outcome.leveledUp) {
      setLevelUpToast({ rank: outcome.newRank, xpGained: outcome.xpGained })
    }

    if (node.kind === 'boss') {
      setView('character')
      setShowVictoryCard(true)
      return
    }

    setView(destination)
  }

  function handleRenameHero(name: string) {
    setSave((prev) => ({ ...prev, heroName: name.slice(0, 20) }))
  }

  function handleResetSave() {
    clearSaveState()
    const fresh = createInitialSaveState()
    saveRef.current = fresh
    setSave(fresh)
    setActiveNodeId(null)
    setShowVictoryCard(false)
    setLevelUpToast(null)
    setView('track')
  }

  const activeBossVictory = save.bossVictories[activeTrack.id] ?? null

  return (
    <div className="min-h-screen px-3 py-4 sm:px-6 sm:py-6 relative overflow-x-hidden">
      {/* Subtle Magical Starlight Motes */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0" aria-hidden="true">
        <span className="animate-mote-float absolute top-[12%] left-[8%] w-2 h-2 rounded-full bg-amber-300/60 blur-[1px]" />
        <span
          className="animate-mote-float absolute top-[24%] right-[11%] w-2.5 h-2.5 rounded-full bg-sky-300/55 blur-[1px]"
          style={{ animationDelay: '1.2s' }}
        />
        <span
          className="animate-mote-float absolute top-[62%] left-[5%] w-2 h-2 rounded-full bg-violet-400/55 blur-[1px]"
          style={{ animationDelay: '2.4s' }}
        />
        <span
          className="animate-mote-float absolute bottom-[18%] right-[7%] w-2 h-2 rounded-full bg-emerald-300/55 blur-[1px]"
          style={{ animationDelay: '3.1s' }}
        />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto space-y-5">
        <PlayerHud
          save={save}
          progress={progress}
          stats={stats}
          activePage={view}
          onNavigate={(page) => {
            setActiveNodeId(null)
            setView(page)
          }}
          onUseXpPotion={handleUseXpPotion}
          onRenameHero={handleRenameHero}
          onResetSave={handleResetSave}
        />

        <main>
          {view === 'quest' && activeNode ? (
            <QuestArena
              key={activeNode.id}
              node={activeNode}
              heroName={save.heroName}
              progress={progress}
              alreadyCompleted={save.completedNodeIds.includes(activeNode.id)}
              codeDrafts={save.codeDrafts}
              onSaveDraft={handleSaveDraft}
              onCompleteQuest={handleCompleteQuest}
              onBackToMap={() => {
                setActiveNodeId(null)
                setView('track')
              }}
              onOpenCharacter={() => {
                setActiveNodeId(null)
                setView('character')
              }}
            />
          ) : view === 'character' ? (
            <CharacterPage
              save={save}
              progress={progress}
              stats={stats}
              onEquipItem={handleEquipItem}
              onOpenChest={handleOpenChest}
              onUseXpPotion={handleUseXpPotion}
              onBackToPath={() => setView('track')}
              onOpenVictoryCard={() => setShowVictoryCard(true)}
            />
          ) : (
            <WorldMap
              tracks={TRACKS}
              activeTrack={activeTrack}
              save={save}
              progress={progress}
              onSelectNode={(node) => {
                setActiveNodeId(node.id)
                setView('quest')
              }}
              onUseXpPotion={handleUseXpPotion}
              onOpenCharacter={() => setView('character')}
              onOpenVictoryCard={() => setShowVictoryCard(true)}
            />
          )}
        </main>

        <footer className="text-center text-xs text-sky-200/70 pb-4">
          ✦ DevRealm · Mobile Engineer RPG · Progress, gear &amp; relics save automatically in your browser
        </footer>
      </div>

      {showVictoryCard && bossNode && activeBossVictory && (
        <BossVictoryCard
          save={save}
          progress={progress}
          bossNode={bossNode}
          victory={activeBossVictory}
          onClose={() => setShowVictoryCard(false)}
        />
      )}

      {levelUpToast && (
        <LevelUpBanner
          newRank={levelUpToast.rank}
          xpGained={levelUpToast.xpGained}
          onDismiss={() => setLevelUpToast(null)}
        />
      )}
    </div>
  )
}

export default App
