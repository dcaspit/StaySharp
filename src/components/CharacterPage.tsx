import { useState } from 'react'
import {
  BookOpen,
  Compass,
  Crown,
  FlaskConical,
  Gem,
  PackageOpen,
  Shirt,
  Shield,
  Sword,
  Trophy,
} from 'lucide-react'
import { DEFAULT_TRACK as track, getAllBadges } from '../data/tracks'
import { EQUIPMENT_CATALOG, EQUIPMENT_SLOTS, getEquipmentById } from '../data/equipment'
import { computeCharacterStats, equipItemInSlot } from '../engine/characterStats'
import { activateXpPotion, MOBILE_RANKS, openNextChest, questGems } from '../engine/progression'
import { createInitialSaveState } from '../engine/storage'
import type { EquipmentItem, EquipmentSlot } from '../types/rpg'
import { useGame } from '../game'
import { Dialog, Meter } from './UI'
import { BadgeIcon, HeroSprite } from './Sprites'

const icons = {
  head: Crown,
  weapon: Sword,
  armor: Shield,
  cape: Shirt,
  accessory: Compass,
  artifact: BookOpen,
}
const attributes = { str: 'Layout', int: 'State craft', dex: '60 FPS', luk: 'Bug sense' }
const tabs = ['Equipment', 'Attributes', 'Badges', 'Ranks']

export default function CharacterPage() {
  const { route, save, progress: p, stats, go, showVictory } = useGame()
  const [tab, setTab] = useState(tabs[0])
  const [slot, setSlot] = useState<EquipmentSlot>()
  if (route === 'settings') return <Settings />
  if (route === 'inventory') return <Inventory />
  return (
    <div className="stack" data-testid="character-page">
      <div className="between wrap">
        <div>
          <p className="eyebrow">Character · Level {p.level}</p>
          <h1>{save.heroName}</h1>
          <p className="gold">{p.rank.title}</p>
        </div>
        <div className="row wrap">
          {p.bossDefeated && (
            <button className="secondary" onClick={showVictory}>
              <Trophy /> Victory card
            </button>
          )}
          <button className="secondary" onClick={() => go('inventory')}>
            <PackageOpen /> Inventory ({save.pendingChests.length})
          </button>
        </div>
      </div>
      <div className="hero panel">
        <div className="avatar">
          <HeroSprite size={164} level={p.level} equippedGear={save.equippedGear} />
          <strong>{stats.combatPower} power</strong>
        </div>
        <div className="stack vitals-large">
          <div className="hp">
            Health{' '}
            <span data-testid="char-hp">
              {stats.hp} / {stats.maxHp}
            </span>
            <Meter label="Health" value={stats.hp} max={stats.maxHp} />
          </div>
          <div className="mp">
            Mana{' '}
            <span data-testid="char-mp">
              {stats.mp} / {stats.maxMp}
            </span>
            <Meter label="Mana" value={stats.mp} max={stats.maxMp} />
          </div>
          <div className="xp">
            XP{' '}
            <span>
              {save.xp} {p.nextRank ? `/ ${p.nextRank.minXp}` : '· Max'}
            </span>
            <Meter label="XP" value={p.levelProgressPct} max={100} />
          </div>
          <p>
            {p.nextRank ? `${p.nextRank.minXp - save.xp} XP to ${p.nextRank.title}` : 'Highest rank reached'}
          </p>
        </div>
      </div>
      <div className="toggle char-tabs" role="group" aria-label="Character details">
        {tabs.map((t) => (
          <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>
      {tab === 'Equipment' && (
        <div className="slots">
          {EQUIPMENT_SLOTS.map(({ id, label }) => {
            const item = getEquipmentById(save.equippedGear[id]),
              Icon = icons[id]
            return (
              <button
                key={id}
                className="panel pad"
                data-testid={'equip-slot-' + id}
                onClick={() => setSlot(id)}
              >
                <Icon />
                <span>
                  <small>
                    {label} · <span className={item?.rarity}>{item?.rarity ?? 'empty'}</span>
                  </small>
                  <strong>{item?.name ?? 'Choose gear'}</strong>
                </span>
              </button>
            )
          })}
        </div>
      )}
      {tab === 'Attributes' && (
        <div className="panel pad stack">
          <h2>Combat power · {stats.combatPower}</h2>
          {Object.entries(attributes).map(([key, label]) => (
            <div className="between" key={key}>
              <span>
                {key.toUpperCase()} · {label}
              </span>
              <strong>{stats[key as keyof typeof attributes]}</strong>
            </div>
          ))}
          <p className="muted">
            Each attribute adds 5 power. Each health and mana point adds 1. Your streak adds 2 luck per day.
            Every 400 power adds a gem to your first-clear rewards.
          </p>
          <p className="cyan">Current reward: {questGems(save)} gems per new quest</p>
        </div>
      )}
      {tab === 'Badges' && (
        <div className="slots">
          {getAllBadges().map((b) => (
            <div className="panel pad" key={b.id}>
              <BadgeIcon icon={b.icon} className={b.rarity} />
              <div>
                <strong>{b.name}</strong>
                <small>{save.earnedBadgeIds.includes(b.id) ? b.description : 'Not yet earned'}</small>
              </div>
            </div>
          ))}
        </div>
      )}
      {tab === 'Ranks' && (
        <div className="panel pad stack">
          {MOBILE_RANKS.map((r) => (
            <div className={'between ' + (p.level === r.level ? 'gold' : '')} key={r.level}>
              <span>
                {r.level}. {r.title}
              </span>
              <strong>{r.minXp} XP</strong>
            </div>
          ))}
        </div>
      )}
      {slot && <Armory slot={slot} close={() => setSlot(undefined)} />}
    </div>
  )
}

function Armory({ slot, close }: { slot: EquipmentSlot; close: () => void }) {
  const { save, update, progress, stats, play } = useGame()
  const items = EQUIPMENT_CATALOG.filter((i) => i.slot === slot)
  const [item, select] = useState<EquipmentItem>(() => getEquipmentById(save.equippedGear[slot]) ?? items[0])
  const locked = item.unlockNodeId && !save.completedNodeIds.includes(item.unlockNodeId)
  const equipped = save.equippedGear[slot] === item.id
  const preview = equipItemInSlot(save, slot, item.id)
  const equippedItem = getEquipmentById(save.equippedGear[slot])
  const diff = computeCharacterStats(preview, progress.level).combatPower - stats.combatPower
  return (
    <Dialog title={EQUIPMENT_SLOTS.find((s) => s.id === slot)!.label} close={close}>
      <div className="row">
        <HeroSprite level={progress.level} equippedGear={preview.equippedGear} size={108} />
        <div>
          <h3 className={item.rarity}>{item.name}</h3>
          <small>
            {item.rarity} · {equipped ? 'Equipped' : 'Preview'}
          </small>
          <p>{item.description}</p>
        </div>
      </div>
      <p>
        {Object.entries(item.stats)
          .map(([stat, value]) => '+' + value + ' ' + stat.toUpperCase())
          .join(' · ')}
      </p>
      {!equipped && equippedItem && (
        <small>
          Currently equipped: {equippedItem.name} ·{' '}
          {Object.entries(equippedItem.stats)
            .map(([stat, value]) => '+' + value + ' ' + stat.toUpperCase())
            .join(' · ')}
        </small>
      )}
      {locked ? (
        <p className="gold">Unlock: {track.nodes.find((n) => n.id === item.unlockNodeId)?.title}</p>
      ) : (
        <>
          {!equipped && (
            <p className={diff < 0 ? 'bad' : 'good'}>
              Power change: {diff >= 0 ? '+' : ''}
              {diff}
            </p>
          )}
          <button
            className="primary"
            onClick={() => {
              update(equipped ? equipItemInSlot(save, slot, null) : preview)
              play('loot')
              close()
            }}
          >
            {equipped ? 'Unequip' : 'Equip item'}
          </button>
        </>
      )}
      {items.map((i) => (
        <button key={i.id} className="secondary" aria-pressed={i === item} onClick={() => select(i)}>
          {i.name}
        </button>
      ))}
    </Dialog>
  )
}

function Inventory() {
  const { save, progress, update, play } = useGame()
  const [notice, setNotice] = useState('')
  function open() {
    const { nextSave, reward } = openNextChest(save)
    if (!reward) return
    update(nextSave)
    play('loot')
    setNotice(`+${reward.gems} Gems · +${reward.xpPotions} XP potion · +${reward.hintScrolls} hint scroll(s)`)
  }
  return (
    <div className="stack">
      <div>
        <p className="eyebrow">Bag & supplies</p>
        <h1>Inventory</h1>
      </div>
      <div className="panel pad stack">
        <h2>
          <PackageOpen className="gold" /> Loot chests · {save.pendingChests.length}
        </h2>
        {save.pendingChests.length ? (
          <>
            <p>
              {save.pendingChests[0].rarity} chest from {save.pendingChests[0].sourceTitle}
            </p>
            <button className="primary" data-testid="open-chest-btn" onClick={open}>
              Open chest
            </button>
          </>
        ) : (
          <p>Clear a new quest to earn a chest.</p>
        )}
        <p role="status" className="good" data-testid="chest-reward-toast">
          {notice}
        </p>
      </div>
      <div className="panel pad stack">
        <h2>
          <FlaskConical className="purple" /> XP potions · {save.inventory.xpPotions}
        </h2>
        <p>Double the XP for your next first clear. Replays never consume the boost.</p>
        <button
          className="secondary"
          disabled={!save.inventory.xpPotions || save.activeXpBoost || progress.bossDefeated}
          onClick={() => {
            update(activateXpPotion)
            play('loot')
          }}
        >
          {save.activeXpBoost ? 'Double XP active' : 'Activate potion'}
        </button>
      </div>
      <div className="panel pad stack">
        <h2>Hint scrolls · {save.inventory.hintScrolls}</h2>
        <p>
          Opening a boss hint automatically spends one scroll to protect your grade. Regular hints are free.
        </p>
      </div>
      <div className="panel pad stack">
        <h2>Frost shields · {save.streakShields}</h2>
        <p>
          Finish a quest or replay daily. A shield automatically protects a single missed day when you return.
        </p>
        <button
          className="secondary"
          disabled={save.gems < 60}
          onClick={() => {
            update({ ...save, gems: save.gems - 60, streakShields: save.streakShields + 1 })
            play('loot')
          }}
        >
          Buy shield · <Gem /> 60
        </button>
      </div>
    </div>
  )
}

function Settings() {
  const { save, update, sound, toggleSound, go, saved } = useGame()
  const [name, setName] = useState(save.heroName)
  const [confirm, setConfirm] = useState(false)
  return (
    <div className="stack">
      <h1>Settings</h1>
      <form
        className="panel pad stack"
        onSubmit={(e) => {
          e.preventDefault()
          if (name.trim()) {
            update({ ...save, heroName: name.trim() })
            setName(name.trim())
          }
        }}
      >
        <label htmlFor="hero-name">Hero name</label>
        <input
          id="hero-name"
          required
          maxLength={20}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button className="primary" disabled={!name.trim() || name === save.heroName}>
          Save name
        </button>
      </form>
      <button className="secondary" aria-pressed={sound} onClick={toggleSound}>
        Sound effects: {sound ? 'on' : 'off'}
      </button>
      <p className="muted">
        {saved
          ? 'Progress, equipment and drafts are stored in this browser only.'
          : 'Browser storage is unavailable.'}{' '}
        Motion follows your device settings.
      </p>
      <button className="flat bad" onClick={() => setConfirm(true)}>
        Reset saved progress
      </button>
      {confirm && (
        <Dialog title="Reset all progress?" close={() => setConfirm(false)}>
          <p>
            This permanently deletes your hero, completed quests, code drafts and rewards from this browser.
          </p>
          <button className="secondary" onClick={() => setConfirm(false)}>
            Keep playing
          </button>
          <button
            className="flat bad"
            onClick={() => {
              update(createInitialSaveState())
              go('path', true)
            }}
          >
            Delete my progress
          </button>
        </Dialog>
      )}
    </div>
  )
}
