import { useEffect, useMemo, useRef, useState } from 'react'
import { Award, Check, Pause, Play, RotateCcw, Shield, Swords } from 'lucide-react'
import { DEFAULT_TRACK } from '../data/tracks'
import {
  EQUIPMENT_SLOTS,
  getEquipmentById,
  getEquipmentUnlockedByNode,
  STARTER_EQUIPPED_GEAR,
} from '../data/equipment'
import { computeCharacterStats } from '../engine/characterStats'
import { RANKS } from '../engine/progression'
import { createInitialSaveState } from '../engine/storage'
import type { EquippedGearMap } from '../types/rpg'
import { EmptySlotSprite, ItemSprite } from './ItemSprites'
import { HeroSprite } from './Sprites'

const ROOMS = DEFAULT_TRACK.nodes

const STAGE_SKILL: Record<string, string> = {
  'first-gate': 'Calls',
  embers: 'Jumps',
  twins: 'Types',
  stairs: 'Loops',
  watch: 'If / Else',
  echo: 'Functions',
  warden: 'Boss',
}

interface StageSnapshot {
  stage: number // 0 = start (Lv.1), 1..7 = room 1..7 cleared
  level: number
  rank: string
  equipped: EquippedGearMap
  newItems: string[]
  power: number
  maxHp: number
  maxMp: number
  xp: number
}

function buildStages(): StageSnapshot[] {
  const base = createInitialSaveState()
  const stages: StageSnapshot[] = []
  let equipped: EquippedGearMap = { ...STARTER_EQUIPPED_GEAR }
  let xp = 0

  for (let s = 0; s <= ROOMS.length; s++) {
    const newItems: string[] = []
    if (s > 0) {
      const room = ROOMS[s - 1]
      xp += room.xpReward
      const drops = getEquipmentUnlockedByNode(room.id)
      const next = { ...equipped }
      for (const item of drops) {
        next[item.slot] = item.id
        newItems.push(item.id)
      }
      equipped = next
    }
    const level = Math.min(RANKS.length, s + 1)
    const rank = RANKS[level - 1]?.title ?? 'Apprentice'
    const stats = computeCharacterStats({ ...base, equippedGear: equipped, xp }, level)
    stages.push({
      stage: s,
      level,
      rank,
      equipped: { ...equipped },
      newItems,
      power: stats.combatPower,
      maxHp: stats.maxHp,
      maxMp: stats.maxMp,
      xp,
    })
  }
  return stages
}

export function DungeonTrackPreview({
  onPlay,
  onCharacter,
}: {
  onPlay: () => void
  onCharacter: () => void
}) {
  const stages = useMemo(() => buildStages(), [])
  const containerRef = useRef<HTMLDivElement>(null)
  const hasStarted = useRef(false)
  const [reducedMotion, setReducedMotion] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const [playing, setPlaying] = useState(
    () => !reducedMotion && typeof IntersectionObserver === 'undefined',
  )
  const [stageIndex, setStageIndex] = useState(() => (reducedMotion ? 7 : 0))
  const finished = stageIndex >= stages.length - 1

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => {
      setReducedMotion(mq.matches)
      if (mq.matches) setPlaying(false)
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    const el = containerRef.current
    if (!el || reducedMotion || hasStarted.current || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          hasStarted.current = true
          setPlaying(true)
          observer.disconnect()
        }
      },
      { threshold: 0.25 },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [reducedMotion])

  useEffect(() => {
    if (!playing || finished) return
    const delay = stageIndex === 0 ? 1100 : 1250
    const timer = window.setTimeout(() => {
      setStageIndex((prev) => {
        const next = Math.min(prev + 1, stages.length - 1)
        if (next >= stages.length - 1) setPlaying(false)
        return next
      })
    }, delay)
    return () => window.clearTimeout(timer)
  }, [playing, finished, stageIndex, stages.length])

  function replay() {
    setStageIndex(0)
    setPlaying(true)
  }

  const snap = stages[stageIndex]
  const maxPower = stages[stages.length - 1].power
  const maxHpCap = stages[stages.length - 1].maxHp
  const maxMpCap = stages[stages.length - 1].maxMp
  const activeNodeIndex = Math.min(ROOMS.length - 1, stageIndex === 0 ? 0 : stageIndex - 1)
  const activeRoom = ROOMS[activeNodeIndex]
  const progressRatio = stageIndex === 0 ? 0 : (stageIndex - 1) / (ROOMS.length - 1)
  const latestItem = snap.newItems.length
    ? getEquipmentById(snap.newItems[snap.newItems.length - 1])
    : undefined

  return (
    <div className="track-showcase" ref={containerRef} data-testid="dungeon-track-preview">
      {/* Animated 7-node Track Rail */}
      <div className="track-rail-panel panel">
        <div className="track-rail-top">
          <span className="track-stage-pill">
            {stageIndex === 0 ? 'Start, Lv. 1' : `Room 0${stageIndex} / 07`}
          </span>
          {latestItem ? (
            <span
              key={latestItem.id}
              className={'track-loot-toast rarity-' + latestItem.rarity}
              title={latestItem.name}
            >
              <Award aria-hidden="true" /> +{latestItem.name}
            </span>
          ) : (
            <span className="track-loot-toast is-idle">Starter gear</span>
          )}
          {finished ? (
            <button
              type="button"
              className="diorama-replay"
              aria-label="Replay progression animation"
              onClick={replay}
            >
              <RotateCcw /> Replay
            </button>
          ) : (
            <button
              type="button"
              className="diorama-toggle"
              aria-label={playing ? 'Pause progression animation' : 'Play progression animation'}
              onClick={() => setPlaying((p) => !p)}
            >
              {playing ? <Pause /> : <Play />}
            </button>
          )}
        </div>
        <p className="track-active-room">
          Room 0{activeRoom.order}: {activeRoom.title} ({STAGE_SKILL[activeRoom.id] ?? activeRoom.concept})
        </p>

        <div className="track-lane">
          {/* Connecting progress track */}
          <div className="track-line" aria-hidden="true">
            <span style={{ transform: `scaleX(${progressRatio})` }} />
          </div>

          {/* Walking Hero Sprite gliding across the 7 rooms */}
          <div
            className={'track-walker' + (stageIndex === 0 ? ' is-reset' : '')}
            data-testid="track-hero"
            data-stage={stageIndex}
            style={{
              transform: `translate3d(${activeNodeIndex * 100}%, 0, 0)`,
            }}
            aria-hidden="true"
          >
            <HeroSprite size={52} level={snap.level} equippedGear={snap.equipped} />
          </div>

          <ol className="track-nodes">
            {ROOMS.map((room, i) => {
              const cleared = stageIndex > i
              const current = stageIndex === i + 1
              const drops = getEquipmentUnlockedByNode(room.id)
              const iconItem = drops.find((d) => d.id === 'eq-weapon-hermes') ?? drops[0]
              const isBoss = room.kind === 'boss'
              return (
                <li
                  key={room.id}
                  className={
                    (cleared ? 'is-cleared' : '') +
                    (current ? ' is-current' : '') +
                    (isBoss ? ' is-boss' : '')
                  }
                >
                  <button
                    type="button"
                    className="track-node-btn"
                    onClick={() => {
                      hasStarted.current = true
                      setPlaying(false)
                      setStageIndex(i + 1)
                    }}
                    aria-label={`Preview Room ${room.order}: ${room.title}`}
                  >
                    <span className={'track-node-dot' + (iconItem ? ' rarity-' + iconItem.rarity : '')}>
                      {iconItem && <ItemSprite itemId={iconItem.id} size={30} />}
                      {cleared && (
                        <i className="track-node-check" aria-hidden="true">
                          <Check />
                        </i>
                      )}
                    </span>
                    <span className="track-node-num">0{room.order}</span>
                    <strong>{STAGE_SKILL[room.id] ?? room.concept}</strong>
                  </button>
                </li>
              )
            })}
          </ol>
        </div>
      </div>

      {/* Live Equipping Character Sheet Strip */}
      <div className="track-hero-panel panel">
        <div className="track-hero-avatar">
          <div className={'track-avatar-stage' + (stageIndex === 7 ? ' is-master' : '')}>
            <HeroSprite size={92} level={snap.level} equippedGear={snap.equipped} />
          </div>
          <div className="track-hero-meta">
            <span className="gold track-lv">LV.{snap.level}</span>
            <strong>{snap.rank}</strong>
            <span className="track-power">
              <Swords aria-hidden="true" /> {snap.power} power
            </span>
          </div>
        </div>

        <div className="track-slots" aria-label="Equipped gear">
          {EQUIPMENT_SLOTS.map((slot) => {
            const itemId = snap.equipped[slot.id]
            const item = getEquipmentById(itemId)
            const justEquipped = Boolean(itemId && snap.newItems.includes(itemId))
            return (
              <div
                key={slot.id}
                className={
                  'track-slot' +
                  (item ? ` rarity-${item.rarity}` : ' is-empty') +
                  (justEquipped ? ' is-new' : '')
                }
                title={item ? item.name : slot.label}
              >
                {item ? <ItemSprite itemId={item.id} size={34} /> : <EmptySlotSprite slot={slot.id} size={24} />}
              </div>
            )
          })}
        </div>

        <div className="track-vitals">
          <div className="track-bar">
            <span>HP</span>
            <div className="track-bar-rail">
              <i className="is-hp" style={{ transform: `scaleX(${snap.maxHp / maxHpCap})` }} />
            </div>
            <b>{snap.maxHp}</b>
          </div>
          <div className="track-bar">
            <span>MP</span>
            <div className="track-bar-rail">
              <i className="is-mp" style={{ transform: `scaleX(${snap.maxMp / maxMpCap})` }} />
            </div>
            <b>{snap.maxMp}</b>
          </div>
          <div className="track-bar">
            <span>PWR</span>
            <div className="track-bar-rail">
              <i className="is-pwr" style={{ transform: `scaleX(${snap.power / maxPower})` }} />
            </div>
            <b>{snap.power}</b>
          </div>
        </div>

        <div className="track-actions">
          <button type="button" className="secondary" onClick={onCharacter}>
            <Shield /> Gear
          </button>
          <button type="button" className="primary" onClick={onPlay}>
            Play now
          </button>
        </div>
      </div>
    </div>
  )
}
