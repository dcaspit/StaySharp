import { lazy, Suspense, useEffect, useState } from 'react'
import type { FocusEvent, MouseEvent } from 'react'
import { FlaskConical, Gem, Lock, PackageOpen, Trophy } from 'lucide-react'
import { CAMPAIGN_TRACK as track, DUNGEONS, ROOM_META } from '../data/dungeons'
import { EQUIPMENT_CATALOG, EQUIPMENT_SLOTS, getEquipmentById } from '../data/equipment'
import { ACCOUNT_EVENT } from '../engine/account'
import { CLOUD_EVENT } from '../engine/cloudAuth'
import { currentDisplayHandle } from '../engine/displayHandle'
import { isSupabaseConfigured } from '../engine/supabaseConfig'
import { computeCharacterStats, equipItemInSlot } from '../engine/characterStats'
import { activateXpPotion, RANKS, openNextChest, questGems } from '../engine/progression'
import { createInitialSaveState } from '../engine/storage'
import type { CharacterSheetStats, EquipmentItem, EquipmentSlot, PlayerSaveState } from '../types/rpg'
import { useGame } from '../game'
import { GuestProgressBanner } from './GuestProgressBanner'
import { Dialog, Meter } from './UI'
import { EmptySlotSprite, ItemSprite, PowerSprite } from './ItemSprites'
import { BadgeIcon, HeroSprite } from './Sprites'

const CloudAccountPanel = lazy(() =>
  import('./CloudAccountPanel').then((mod) => ({ default: mod.CloudAccountPanel })),
)

const LEFT_SLOTS: EquipmentSlot[] = ['head', 'armor', 'cape']
const RIGHT_SLOTS: EquipmentSlot[] = ['weapon', 'accessory', 'artifact']

const STAT_LABELS: Record<string, string> = {
  hp: 'Health',
  mp: 'Mana',
  str: 'STR · Strength',
  int: 'INT · Spellcraft',
  dex: 'DEX · Agility',
  luk: 'LUK · Sense',
}

const ATTRIBUTES = [
  { key: 'str', short: 'STR', label: 'Strength' },
  { key: 'int', short: 'INT', label: 'Spellcraft' },
  { key: 'dex', short: 'DEX', label: 'Agility' },
  { key: 'luk', short: 'LUK', label: 'Bug sense' },
] as const

const TABS = ['Gear', 'Attributes', 'Badges', 'Ranks'] as const

const TOOLTIP_GAP = 10
const VIEWPORT_MARGIN = 8

function measure(tip: HTMLElement) {
  tip.style.display = 'block'
  const size = { width: tip.offsetWidth, height: tip.offsetHeight }
  tip.style.display = ''
  return size
}

/**
 * Keep a gear tooltip inside the viewport: shift it sideways, prefer above, then below,
 * then a compact card, and as a last resort clamp it over the tile (it ignores the pointer).
 */
function placeTooltip(wrap: HTMLElement) {
  const tip = wrap.querySelector<HTMLElement>('.item-tooltip')
  if (!tip) return
  delete tip.dataset.dismissed
  delete tip.dataset.compact
  let { width, height } = measure(tip)
  if (!width) return

  const tile = wrap.getBoundingClientRect()
  const left = Math.min(
    Math.max(tile.left + tile.width / 2 - width / 2, VIEWPORT_MARGIN),
    window.innerWidth - VIEWPORT_MARGIN - width,
  )
  tip.style.setProperty('--tip-left', `${Math.round(left - tile.left)}px`)

  const nav = document.querySelector('.shell nav')?.getBoundingClientRect()
  const topEdge = VIEWPORT_MARGIN
  const bottomEdge =
    (nav && nav.top > window.innerHeight / 2 ? nav.top : window.innerHeight) - VIEWPORT_MARGIN
  const fitsAbove = () => tile.top - TOOLTIP_GAP - height >= topEdge
  const fitsBelow = () => tile.bottom + TOOLTIP_GAP + height <= bottomEdge
  if (!fitsAbove() && !fitsBelow()) {
    tip.dataset.compact = 'true'
    height = measure(tip).height
  }
  let top: number
  if (fitsAbove()) top = tile.top - TOOLTIP_GAP - height
  else if (fitsBelow()) top = tile.bottom + TOOLTIP_GAP
  else top = Math.max(topEdge, Math.min(tile.top - TOOLTIP_GAP - height, bottomEdge - height))
  tip.style.setProperty('--tip-top', `${Math.round(top - tile.top)}px`)
  tip.dataset.placed = 'true'
}

const tooltipHandlers = {
  onMouseEnter: (e: MouseEvent<HTMLElement>) => placeTooltip(e.currentTarget),
  onFocus: (e: FocusEvent<HTMLElement>) => placeTooltip(e.currentTarget),
}

/** Escape hides whichever gear tooltip is showing, for hover and keyboard focus alike. */
function dismissTooltipsOnEscape(e: KeyboardEvent) {
  if (e.key !== 'Escape') return
  document
    .querySelectorAll<HTMLElement>('.gear-tile-wrap:is(:hover, :focus-within) .item-tooltip')
    .forEach((tip) => (tip.dataset.dismissed = 'true'))
}

function isItemUnlocked(item: EquipmentItem, save: PlayerSaveState): boolean {
  return item.unlockNodeId === null || save.completedNodeIds.includes(item.unlockNodeId)
}

function getSlotLabel(slot: EquipmentSlot): string {
  return EQUIPMENT_SLOTS.find((s) => s.id === slot)?.label ?? slot
}

function getUnlockQuestTitle(item: EquipmentItem): string | undefined {
  if (!item.unlockNodeId) return undefined
  return track.nodes.find((n) => n.id === item.unlockNodeId)?.title
}

function formatItemStats(item: EquipmentItem): { key: string; label: string; value: number }[] {
  return Object.entries(item.stats)
    .filter((entry): entry is [string, number] => typeof entry[1] === 'number' && entry[1] > 0)
    .map(([key, value]) => ({
      key,
      label: STAT_LABELS[key] ?? key.toUpperCase(),
      value,
    }))
}

export default function CharacterPage() {
  const { route, save, update, progress: p, stats, go, showVictory, play } = useGame()
  const [tab, setTab] = useState<(typeof TABS)[number]>('Gear')
  const [filterSlot, setFilterSlot] = useState<EquipmentSlot | 'all'>('all')
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null)
  const [hoveredItemId, setHoveredItemId] = useState<string | null>(null)
  const [handle, setHandle] = useState(() => currentDisplayHandle())

  useEffect(() => {
    const sync = () => setHandle(currentDisplayHandle())
    window.addEventListener(ACCOUNT_EVENT, sync)
    window.addEventListener(CLOUD_EVENT, sync)
    return () => {
      window.removeEventListener(ACCOUNT_EVENT, sync)
      window.removeEventListener(CLOUD_EVENT, sync)
    }
  }, [])

  useEffect(() => {
    window.addEventListener('keydown', dismissTooltipsOnEscape)
    return () => window.removeEventListener('keydown', dismissTooltipsOnEscape)
  }, [])

  if (route === 'settings') return <Settings />
  if (route === 'inventory') return <Inventory />

  const hoveredItem = hoveredItemId ? getEquipmentById(hoveredItemId) : undefined
  const selectedItem = selectedItemId ? getEquipmentById(selectedItemId) : undefined

  // Live avatar & stat preview when hovering an unequipped item!
  // Only unlocked gear can be equipped, so only unlocked gear previews a stat change.
  const previewItem =
    hoveredItem &&
    isItemUnlocked(hoveredItem, save) &&
    save.equippedGear[hoveredItem.slot] !== hoveredItem.id
      ? hoveredItem
      : undefined
  const previewSave = previewItem
    ? equipItemInSlot(save, previewItem.slot, previewItem.id)
    : save
  const previewStats = previewItem ? computeCharacterStats(previewSave, p.level) : stats
  const powerDelta = previewStats.combatPower - stats.combatPower

  const unlockedCount = EQUIPMENT_CATALOG.filter((i) => isItemUnlocked(i, save)).length
  const visibleBagItems =
    filterSlot === 'all'
      ? EQUIPMENT_CATALOG
      : EQUIPMENT_CATALOG.filter((item) => item.slot === filterSlot)

  function handleSlotClick(slot: EquipmentSlot) {
    setTab('Gear')
    setFilterSlot((prev) => (prev === slot && selectedItem?.slot === slot ? 'all' : slot))
    const equipped = getEquipmentById(save.equippedGear[slot])
    if (equipped) {
      setSelectedItemId(equipped.id)
      return
    }
    const firstUnlocked = EQUIPMENT_CATALOG.find(
      (item) => item.slot === slot && isItemUnlocked(item, save),
    )
    const fallback = EQUIPMENT_CATALOG.find((item) => item.slot === slot)
    setSelectedItemId((firstUnlocked ?? fallback)?.id ?? null)
  }

  function handleBagTileClick(item: EquipmentItem, tile: HTMLElement) {
    // Selecting can grow the details panel above the grid; keep the picked tile on screen.
    requestAnimationFrame(() => tile.scrollIntoView({ block: 'nearest' }))
    const unlocked = isItemUnlocked(item, save)
    const equipped = save.equippedGear[item.slot] === item.id
    setSelectedItemId(item.id)
    if (unlocked && !equipped) {
      update(equipItemInSlot(save, item.slot, item.id))
      play('loot')
    }
  }

  function handleEquipOrUnequip(item: EquipmentItem) {
    if (!isItemUnlocked(item, save)) return
    const equipped = save.equippedGear[item.slot] === item.id
    update(equipItemInSlot(save, item.slot, equipped ? null : item.id))
    play('loot')
  }

  function renderPaperdollSlot(slot: EquipmentSlot) {
    const item = getEquipmentById(save.equippedGear[slot])
    const label = getSlotLabel(slot)
    const isActive = filterSlot === slot || (selectedItem?.slot === slot && Boolean(selectedItem))

    return (
      <div className="gear-tile-wrap" key={slot} {...tooltipHandlers}>
        <button
          type="button"
          className={`gear-tile paperdoll-tile ${item ? `rarity-${item.rarity}` : 'is-empty'} ${
            isActive ? 'is-selected' : ''
          }`}
          data-testid={'equip-slot-' + slot}
          onClick={() => handleSlotClick(slot)}
          onMouseEnter={() => setHoveredItemId(item?.id ?? null)}
          onMouseLeave={() => setHoveredItemId((curr) => (curr === item?.id ? null : curr))}
          onFocus={() => setHoveredItemId(item?.id ?? null)}
          onBlur={() => setHoveredItemId((curr) => (curr === item?.id ? null : curr))}
        >
          {item ? (
            <ItemSprite itemId={item.id} size={46} />
          ) : (
            <EmptySlotSprite slot={slot} size={34} />
          )}
          <span className="sr-only">
            {label}: {item ? item.name : 'Empty'}
          </span>
        </button>

        {/* Floating RPG Hover / Focus Tooltip */}
        <div
          role="tooltip"
          className="item-tooltip"
          data-testid={'slot-tooltip-' + slot}
        >
          {item ? (
            <ItemTooltipCard
              item={item}
              save={save}
              level={p.level}
              currentStats={stats}
              context="equipped"
            />
          ) : (
            <div className="tooltip-empty">
              <strong className="tooltip-name">{label}</strong>
              <p className="muted">Empty slot · Click to browse {label.toLowerCase()} gear.</p>
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="stack" data-testid="character-page">
      <div className="between wrap">
        <div>
          <p className="eyebrow">Character · Level {p.level}</p>
          <h1>{handle || save.heroName}</h1>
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

      {/* Hero Paperdoll Showcase + Vitals + Live Attributes */}
      <div className="hero hero-sheet panel">
        {/* Left: Visual RPG Paperdoll (3 slots + Hero Sprite + 3 slots) */}
        <div className="paperdoll-stage">
          <div className="paperdoll-col">{LEFT_SLOTS.map(renderPaperdollSlot)}</div>

          <div className="avatar">
            <HeroSprite size={156} level={p.level} equippedGear={previewSave.equippedGear} />
            <div className="power-pill">
              <PowerSprite size={16} />
              <span>{previewStats.combatPower} power</span>
              {previewItem && powerDelta !== 0 && (
                <em className={powerDelta > 0 ? 'good' : 'bad'}>
                  ({powerDelta > 0 ? '+' : ''}
                  {powerDelta})
                </em>
              )}
            </div>
          </div>

          <div className="paperdoll-col">{RIGHT_SLOTS.map(renderPaperdollSlot)}</div>
        </div>

        {/* Right: HP / MP / XP Vitals + Live 4-Stat Strip */}
        <div className="stack vitals-large">
          <div className="hp">
            Health{' '}
            <span data-testid="char-hp">
              {stats.hp} / {stats.maxHp}
              {previewItem && previewStats.maxHp !== stats.maxHp && (
                <em className={previewStats.maxHp > stats.maxHp ? 'good delta' : 'bad delta'}>
                  {' '}
                  ({previewStats.maxHp > stats.maxHp ? '+' : ''}
                  {previewStats.maxHp - stats.maxHp})
                </em>
              )}
            </span>
            <Meter label="Health" value={previewStats.hp} max={previewStats.maxHp} />
          </div>

          <div className="mp">
            Mana{' '}
            <span data-testid="char-mp">
              {stats.mp} / {stats.maxMp}
              {previewItem && previewStats.maxMp !== stats.maxMp && (
                <em className={previewStats.maxMp > stats.maxMp ? 'good delta' : 'bad delta'}>
                  {' '}
                  ({previewStats.maxMp > stats.maxMp ? '+' : ''}
                  {previewStats.maxMp - stats.maxMp})
                </em>
              )}
            </span>
            <Meter label="Mana" value={previewStats.mp} max={previewStats.maxMp} />
          </div>

          <div className="xp">
            XP{' '}
            <span>
              {save.xp} {p.nextRank ? `/ ${p.nextRank.minXp}` : '· Max'}
            </span>
            <Meter label="XP" value={p.levelProgressPct} max={100} />
          </div>

          <div className="attr-strip" aria-label="Core attributes">
            {ATTRIBUTES.map(({ key, short, label }) => {
              const baseVal = stats[key]
              const prevVal = previewStats[key]
              const diff = prevVal - baseVal
              return (
                <div className="attr-chip" key={key} title={`${short} · ${label}`}>
                  <small>{short}</small>
                  <strong>
                    {baseVal}
                    {previewItem && diff !== 0 && (
                      <em className={diff > 0 ? 'good' : 'bad'}>
                        {diff > 0 ? '+' : ''}
                        {diff}
                      </em>
                    )}
                  </strong>
                </div>
              )
            })}
          </div>

          <p className="muted">
            {p.nextRank
              ? `${p.nextRank.minXp - save.xp} XP to ${p.nextRank.title}`
              : 'Highest rank reached'}
          </p>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="toggle char-tabs" role="group" aria-label="Character details">
        {TABS.map((t) => (
          <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>

      {/* TAB 1: Visual Gear Bag (Items first, hover for stats, click to equip) */}
      {tab === 'Gear' && (
        <div className="panel pad stack gear-bag-panel">
          <div className="between wrap">
            <div>
              <h2>
                Armory · {unlockedCount}/{EQUIPMENT_CATALOG.length}
              </h2>
            </div>
            <div className="slot-filters" role="group" aria-label="Filter by equipment slot">
              <button
                type="button"
                className="filter-pill"
                aria-pressed={filterSlot === 'all'}
                onClick={() => setFilterSlot('all')}
              >
                All
              </button>
              {EQUIPMENT_SLOTS.map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  className="filter-pill"
                  aria-pressed={filterSlot === id}
                  onClick={() => setFilterSlot(id)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Selected Item Quick-Action Bar (Mobile-friendly & supports Equip / Unequip) */}
          {selectedItem ? (
            <SelectedItemBar
              item={selectedItem}
              save={save}
              level={p.level}
              stats={stats}
              onAction={() => handleEquipOrUnequip(selectedItem)}
            />
          ) : (
            <div className="selected-bar is-empty">
              <p className="muted">Pick an item to see its stats. Unlocked gear equips when picked.</p>
            </div>
          )}

          {/* Visual Item Tile Grid */}
          <div className="gear-grid" data-testid="gear-bag-grid">
            {visibleBagItems.map((item) => {
              const unlocked = isItemUnlocked(item, save)
              const equipped = save.equippedGear[item.slot] === item.id
              const selected = selectedItemId === item.id

              return (
                <div className="gear-tile-wrap" key={item.id} {...tooltipHandlers}>
                  <button
                    type="button"
                    data-testid={'bag-item-' + item.id}
                    className={`gear-tile bag-tile rarity-${item.rarity} ${
                      unlocked ? 'is-unlocked' : 'is-locked'
                    } ${equipped ? 'is-equipped' : ''} ${selected ? 'is-selected' : ''}`}
                    onClick={(e) => handleBagTileClick(item, e.currentTarget)}
                    onMouseEnter={() => setHoveredItemId(item.id)}
                    onMouseLeave={() => setHoveredItemId((curr) => (curr === item.id ? null : curr))}
                    onFocus={() => setHoveredItemId(item.id)}
                    onBlur={() => setHoveredItemId((curr) => (curr === item.id ? null : curr))}
                  >
                    <ItemSprite itemId={item.id} size={48} />
                    {equipped && (
                      <span className="tile-pip equipped-pip" aria-hidden="true">
                        E
                      </span>
                    )}
                    {!unlocked && (
                      <span className="tile-pip lock-pip" aria-hidden="true">
                        <Lock />
                      </span>
                    )}
                    <span className="sr-only">
                      {item.name} ({item.rarity} {getSlotLabel(item.slot)}
                      {equipped ? ', equipped' : unlocked ? ', unlocked' : ', locked'})
                    </span>
                  </button>

                  {/* Floating RPG Item Stat Tooltip */}
                  <div
                    role="tooltip"
                    className="item-tooltip"
                    data-testid={'item-tooltip-' + item.id}
                  >
                    <ItemTooltipCard
                      item={item}
                      save={save}
                      level={p.level}
                      currentStats={stats}
                      context="bag"
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {tab === 'Attributes' && (
        <div className="panel pad stack">
          <h2>Combat power · {stats.combatPower}</h2>
          {ATTRIBUTES.map(({ key, short, label }) => (
            <div className="between" key={key}>
              <span>
                {short} · {label}
              </span>
              <strong>
                {stats[key]}
                {stats.gearBonuses[key] > 0 && (
                  <small className="good inline-bonus"> (+{stats.gearBonuses[key]} gear)</small>
                )}
              </strong>
            </div>
          ))}
          <p className="muted">
            Each attribute adds 5 power. Each health and mana point adds 1. Your streak adds 2 luck per
            day. Every 400 power adds a gem to your first-clear rewards.
          </p>
          <p className="cyan">Current reward: {questGems(save)} gems per new room</p>
        </div>
      )}

      {tab === 'Badges' && (
        <div className="badge-book">
          <p className="muted">
            {save.earnedBadgeIds.length} of {ROOM_META.length} badges earned. Clear a room to earn its
            badge.
          </p>
          {DUNGEONS.map((dungeon) => {
            const rooms = ROOM_META.filter((room) => room.dungeonIndex === dungeon.index)
            const earnedCount = rooms.filter((room) =>
              save.earnedBadgeIds.includes(room.badgeReward.id),
            ).length
            return (
              <section className="badge-group" key={dungeon.id} aria-labelledby={'badges-' + dungeon.id}>
                <h2 id={'badges-' + dungeon.id}>
                  {dungeon.index}. {dungeon.name}
                  <small>
                    {earnedCount}/{rooms.length}
                  </small>
                </h2>
                <ul className="badge-list">
                  {rooms.map((room) => {
                    const badge = room.badgeReward
                    const earned = save.earnedBadgeIds.includes(badge.id)
                    return (
                      <li className={'badge-row ' + (earned ? 'is-earned' : 'is-locked')} key={badge.id}>
                        <BadgeIcon icon={badge.icon} className={earned ? badge.rarity : ''} />
                        <div>
                          <strong>{badge.name}</strong>
                          <small>{earned ? `Earned in ${room.title}` : `Clear ${room.title}`}</small>
                        </div>
                        {!earned && (
                          <>
                            <Lock className="badge-lock" aria-hidden="true" />
                            <span className="sr-only">Not earned yet</span>
                          </>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </section>
            )
          })}
        </div>
      )}

      {tab === 'Ranks' && (
        <div className="panel pad stack">
          {RANKS.map((r) => (
            <div
              className={'between ' + (p.level === r.level ? 'gold rank-current' : '')}
              key={r.level}
              aria-current={p.level === r.level ? 'step' : undefined}
            >
              <span>
                {r.level}. {r.title}
                {p.level === r.level && <b className="rank-badge">Current</b>}
              </span>
              <strong>{r.minXp} XP</strong>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function ItemTooltipCard({
  item,
  save,
  level,
  currentStats,
  context,
}: {
  item: EquipmentItem
  save: PlayerSaveState
  level: number
  currentStats: CharacterSheetStats
  context: 'equipped' | 'bag'
}) {
  const unlocked = isItemUnlocked(item, save)
  const equipped = save.equippedGear[item.slot] === item.id
  const statRows = formatItemStats(item)
  const unlockQuest = getUnlockQuestTitle(item)

  const previewStats =
    !equipped ? computeCharacterStats(equipItemInSlot(save, item.slot, item.id), level) : currentStats
  const powerDiff = previewStats.combatPower - currentStats.combatPower

  return (
    <div className={`tooltip-card rarity-${item.rarity}`}>
      <div className="tooltip-head">
        <div className={`tooltip-icon rarity-${item.rarity}`}>
          <ItemSprite itemId={item.id} size={36} />
        </div>
        <div>
          <strong className={`tooltip-name ${item.rarity}`}>{item.name}</strong>
          <small className="tooltip-meta">
            {item.rarity} · {getSlotLabel(item.slot)}
            {equipped ? ' · Equipped' : unlocked ? '' : ' · Locked'}
          </small>
        </div>
      </div>

      <ul className="tooltip-stats">
        {statRows.map((row) => (
          <li key={row.key}>
            <span className="good">+{row.value}</span> {row.label}
          </li>
        ))}
      </ul>

      {!equipped &&
        (unlocked ? (
          <div className={`tooltip-diff ${powerDiff >= 0 ? 'good' : 'bad'}`}>
            {powerDiff >= 0 ? '+' : ''}
            {powerDiff} combat power if equipped
          </div>
        ) : (
          <div className="tooltip-diff muted">Unlock to compare power</div>
        ))}

      <p className="tooltip-desc">{item.description}</p>

      {!unlocked && unlockQuest ? (
        <p className="tooltip-foot gold">Unlock: {unlockQuest}</p>
      ) : (
        <p className="tooltip-foot muted">
          {context === 'equipped'
            ? 'Click slot to inspect or unequip'
            : equipped
              ? 'Currently equipped'
              : 'Click to equip'}
        </p>
      )}
    </div>
  )
}

function SelectedItemBar({
  item,
  save,
  level,
  stats,
  onAction,
}: {
  item: EquipmentItem
  save: PlayerSaveState
  level: number
  stats: CharacterSheetStats
  onAction: () => void
}) {
  const unlocked = isItemUnlocked(item, save)
  const equipped = save.equippedGear[item.slot] === item.id
  const statRows = formatItemStats(item)
  const unlockQuest = getUnlockQuestTitle(item)
  const diff = !equipped
    ? computeCharacterStats(equipItemInSlot(save, item.slot, item.id), level).combatPower -
      stats.combatPower
    : 0

  return (
    <div className={`selected-bar rarity-${item.rarity}`} data-testid="selected-item-bar">
      <div className="row selected-info">
        <div className={`tooltip-icon rarity-${item.rarity}`}>
          <ItemSprite itemId={item.id} size={42} />
        </div>
        <div>
          <div className="row wrap selected-title-row">
            <strong className={item.rarity}>{item.name}</strong>
            <small>
              {item.rarity} · {getSlotLabel(item.slot)}
            </small>
          </div>
          <div className="selected-stats">
            {statRows.map((row) => (
              <span key={row.key} className="stat-pill">
                +{row.value} {row.key.toUpperCase()}
              </span>
            ))}
            {!equipped && unlocked && diff !== 0 && (
              <span className={`stat-pill ${diff > 0 ? 'good' : 'bad'}`}>
                {diff > 0 ? '+' : ''}
                {diff} power
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="selected-action">
        {!unlocked ? (
          <small className="gold">Unlock: {unlockQuest}</small>
        ) : (
          <button
            type="button"
            className={equipped ? 'secondary' : 'primary'}
            onClick={onAction}
          >
            {equipped ? 'Unequip' : 'Equip item'}
          </button>
        )}
      </div>
    </div>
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
    setNotice(
      `+${reward.gems} Gems · +${reward.xpPotions} XP potion · +${reward.hintScrolls} hint scroll(s)`,
    )
  }
  return (
    <div className="stack">
      <div>
        <p className="eyebrow">Bag &amp; supplies</p>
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
          <p>Clear a new room to earn a chest.</p>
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
          Opening a Warden hint automatically spends one scroll to protect your grade. Regular hints are free.
        </p>
      </div>
      <div className="panel pad stack">
        <h2>Frost shields · {save.streakShields}</h2>
        <p>
          Finish a room or replay daily. A shield automatically protects a single missed day when you return.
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
  const { save, update, sound, toggleSound, go, saved, requestLanding } = useGame()
  const [name, setName] = useState(save.heroName)
  const [confirm, setConfirm] = useState(false)
  return (
    <div className="stack">
      <h1>Settings</h1>
      <GuestProgressBanner />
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
      <div className="panel pad stack">
        <h2>{isSupabaseConfigured() ? 'Cloud account' : 'Local account'}</h2>
        <Suspense fallback={<p role="status">Loading account…</p>}>
          <CloudAccountPanel compact />
        </Suspense>
      </div>
      <button className="secondary" aria-pressed={sound} onClick={toggleSound}>
        Sound effects: {sound ? 'on' : 'off'}
      </button>
      <button
        type="button"
        className="secondary"
        data-testid="settings-exit-landing-btn"
        onClick={requestLanding}
      >
        Exit to landing page
      </button>
      <p className="muted">
        {saved
          ? isSupabaseConfigured()
            ? 'Progress is cached in this browser and synced when a cloud session is active.'
            : 'Progress, equipment and drafts are stored in this browser only.'
          : 'Browser storage is unavailable.'}{' '}
        Motion follows your device settings.
      </p>
      <button className="flat bad" onClick={() => setConfirm(true)}>
        Reset saved progress
      </button>
      {confirm && (
        <Dialog title="Reset all progress?" close={() => setConfirm(false)}>
          <p>
            This permanently deletes your hero, completed rooms, code drafts and rewards from this browser
            {isSupabaseConfigured() ? ' and from the signed-in cloud save' : ''}.
          </p>
          <button className="secondary" onClick={() => setConfirm(false)}>
            Keep playing
          </button>
          <button
            className="flat bad"
            onClick={() => {
              const next = createInitialSaveState()
              update(next)
              void import('../engine/cloudSession.ts').then((mod) => mod.flushCloudSave(next))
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
