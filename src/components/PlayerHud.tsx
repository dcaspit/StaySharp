import { useEffect, useState } from 'react'
import {
  Backpack,
  CloudCheck,
  CloudOff,
  Flame,
  Gem,
  HardDrive,
  Map,
  PanelLeft,
  RefreshCw,
  Settings,
  Shield,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { ACCOUNT_EVENT } from '../engine/account'
import { CLOUD_EVENT, getCloudUiState } from '../engine/cloudAuth'
import { currentDisplayHandle } from '../engine/displayHandle'
import { requiresFullEdition } from '../engine/entitlement'
import { preference, remember, useGame, type Page } from '../game'
import { GuestProgressBanner } from './GuestProgressBanner'
import { syncLabel, syncTone } from './cloudStatus'
import { HeroSprite } from './Sprites'
import { Meter } from './UI'

const links = [
  ['path', 'Rooms', Map],
  ['character', 'Character', Shield],
  ['inventory', 'Inventory', Backpack],
  ['settings', 'Settings', Settings],
] as const

export function PlayerHud() {
  const { save, progress: p, stats, route, go, sound, toggleSound, requestLanding } = useGame()
  const [mini, setMini] = useState(() => preference('mini'))
  const [handle, setHandle] = useState(() => currentDisplayHandle())
  const [cloud, setCloud] = useState(getCloudUiState)
  const roomId = route.startsWith('room/') ? route.slice(5) : ''
  const quest = Boolean(roomId && !requiresFullEdition(roomId))
  const saveStatus = syncLabel(cloud.sync, cloud.configured)
  const saveTone = syncTone(cloud.sync, cloud.configured)
  const SyncIcon =
    saveTone === 'synced'
      ? CloudCheck
      : saveTone === 'syncing'
        ? RefreshCw
        : saveTone === 'offline'
          ? CloudOff
          : HardDrive
  useEffect(() => {
    const sync = () => {
      setHandle(currentDisplayHandle())
      setCloud(getCloudUiState())
    }
    window.addEventListener(ACCOUNT_EVENT, sync)
    window.addEventListener(CLOUD_EVENT, sync)
    return () => {
      window.removeEventListener(ACCOUNT_EVENT, sync)
      window.removeEventListener(CLOUD_EVENT, sync)
    }
  }, [])
  function link(page: Page) {
    const [, label, Icon] = links.find((l) => l[0] === page)!
    return (
      <a
        key={page}
        href={page === 'path' ? '/rooms' : '/' + page}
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
          <div className="brand" aria-label="DevRealm">
            <img alt="" width="32" height="32" src="/favicon.svg" />
            <span>
              Dev<span>Realm</span>
            </span>
          </div>
          {links.map(([page]) => link(page))}
          <button
            type="button"
            className="landing-exit"
            data-testid="exit-landing-btn"
            onClick={requestLanding}
          >
            Landing page
          </button>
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
            <div className="game-links row">
              <div className="brand" aria-label="DevRealm">
                <img width="30" height="30" src="/favicon.svg" alt="" />
                <span>
                  Dev<span>Realm</span>
                </span>
              </div>
              <a
                className="flat"
                href="/rooms"
                onClick={(e) => {
                  if (!(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) {
                    e.preventDefault()
                    go('path')
                  }
                }}
              >
                <Map /> Rooms
              </a>
            </div>
          ) : (
            <a
              className="identity"
              href="/character"
              onClick={(e) => {
                if (!(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) {
                  e.preventDefault()
                  go('character')
                }
              }}
              title="View character"
            >
              <HeroSprite size={44} level={p.level} equippedGear={save.equippedGear} />
              <span>
                <strong title={handle || save.heroName}>{handle || save.heroName}</strong>{' '}
                <small className="gold" data-testid="hud-level">
                  LV.{p.level}
                </small>
                <span
                  className="hud-sync"
                  data-testid="hud-sync"
                  data-sync={saveTone}
                  title={saveStatus}
                  aria-label={'Save status: ' + saveStatus}
                >
                  <SyncIcon className="hud-sync-icon" aria-hidden="true" />
                  <span className="hud-sync-label">{saveStatus}</span>
                </span>
                <span className="rank" data-testid="hud-rank">
                  {p.rank.title}
                </span>
              </span>
            </a>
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
            <button
              type="button"
              className="landing-exit hud-landing-exit"
              data-testid={quest ? 'exit-landing-btn' : 'hud-exit-landing-btn'}
              onClick={requestLanding}
            >
              Landing page
            </button>
            {quest && (
              <a
                className="icon"
                href="/character"
                title="Character"
                aria-label={`Character LV.${p.level}`}
                onClick={(e) => {
                  if (!(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) {
                    e.preventDefault()
                    go('character')
                  }
                }}
              >
                <HeroSprite size={34} level={p.level} equippedGear={save.equippedGear} />{' '}
                <small className="gold">LV.{p.level}</small>
              </a>
            )}
            <span title="Daily streak" data-testid="hud-streak">
              <Flame className="fire" />
              {save.streakDays}d
            </span>
            <a
              href="/inventory"
              title="Gems, open inventory"
              aria-label={save.gems + ' gems, open inventory'}
              onClick={(e) => {
                if (!(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) {
                  e.preventDefault()
                  go('inventory')
                }
              }}
            >
              <Gem className="cyan" />
              <span data-testid="hud-gems">{save.gems}</span>
            </a>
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
      <GuestProgressBanner compact />
    </header>
  )
}
