import { useState } from 'react'
import {
  Backpack,
  ChevronLeft,
  Flame,
  Gem,
  Map,
  PanelLeft,
  Settings,
  Shield,
  Telescope,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { preference, remember, useGame, type Page } from '../game'
import { HeroSprite } from './Sprites'
import { Meter } from './UI'

const links = [
  ['path', 'Quest path', Map],
  ['character', 'Character', Shield],
  ['inventory', 'Inventory', Backpack],
  ['realms', 'Realms', Telescope],
  ['settings', 'Settings', Settings],
] as const

export function PlayerHud() {
  const { save, progress: p, stats, route, go, sound, toggleSound } = useGame()
  const [mini, setMini] = useState(() => preference('mini'))
  const quest = route.startsWith('quest/')
  function link(page: Page) {
    const [, label, Icon] = links.find((l) => l[0] === page)!
    return (
      <a
        key={page}
        href={page === 'path' ? '/' : '/' + page}
        data-testid={'nav-' + (page === 'path' ? 'track' : page) + '-btn'}
        aria-current={route === page ? 'page' : undefined}
        title={label}
        aria-label={label}
        onClick={(e) => {
          if (!(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) {
            e.preventDefault()
            go(page)
          }
        }}
      >
        <Icon />
        <span>{label}</span>
        {page === 'inventory' && save.pendingChests.length > 0 && <b>{save.pendingChests.length}</b>}
      </a>
    )
  }
  return (
    <header className={'shell' + (mini ? ' mini' : '') + (quest ? ' playing' : '')}>
      {!quest && (
        <nav aria-label="Main">
          <div className="brand">
            <img alt="" width="32" height="32" src="/favicon.svg" />
            <span>
              Dev<span>Realm</span>
            </span>
          </div>
          {links.map(([page]) => link(page))}
          <button
            className="collapse"
            aria-label={mini ? 'Expand navigation' : 'Collapse navigation'}
            onClick={() => {
              setMini(!mini)
              remember('mini', !mini)
            }}
          >
            <PanelLeft />
            <span>Collapse</span>
          </button>
        </nav>
      )}
      <div className="hud">
        <div className="hud-inner between">
          {quest ? (
            <button className="flat" onClick={() => go('path')}>
              <ChevronLeft /> Quest path
            </button>
          ) : (
            <button className="identity" onClick={() => go('character')} title="View character">
              <HeroSprite size={44} level={p.level} equippedGear={save.equippedGear} />
              <span>
                <strong>{save.heroName}</strong>{' '}
                <small className="gold" data-testid="hud-level">
                  LV.{p.level}
                </small>
                <span className="rank" data-testid="hud-rank">
                  {p.rank.title}
                </span>
              </span>
            </button>
          )}
          <div className="vitals row">
            <div className="hp">
              HP{' '}
              <span data-testid="hud-hp">
                {stats.hp}/{stats.maxHp}
              </span>
              <Meter label="Health" value={stats.hp} max={stats.maxHp} />
            </div>
            <div className="mp">
              MP{' '}
              <span data-testid="hud-mp">
                {stats.mp}/{stats.maxMp}
              </span>
              <Meter label="Mana" value={stats.mp} max={stats.maxMp} />
            </div>
            <div className="xp">
              <span data-testid="hud-xp">XP {save.xp}</span> {p.nextRank ? '/ ' + p.nextRank.minXp : 'MAX'}
              <Meter label="Level progress" value={p.levelProgressPct} max={100} />
            </div>
          </div>
          <div className="hud-actions row">
            <span title="Daily streak" data-testid="hud-streak">
              <Flame className="fire" />
              {save.streakDays}d
            </span>
            <button
              title="Gems · Open inventory"
              aria-label={save.gems + ' gems, open inventory'}
              onClick={() => go('inventory')}
            >
              <Gem className="cyan" />
              <span data-testid="hud-gems">{save.gems}</span>
            </button>
            <button
              className="icon"
              title={sound ? 'Mute effects' : 'Enable sound effects'}
              aria-label="Sound effects"
              aria-pressed={sound}
              onClick={toggleSound}
            >
              {sound ? <Volume2 /> : <VolumeX />}
            </button>
          </div>
        </div>
      </div>
    </header>
  )
}
