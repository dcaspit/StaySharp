import { lazy, Suspense, useEffect, useMemo, useState, type CSSProperties, type FormEvent } from 'react'
import {
  AlertCircle,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  HardDrive,
  KeyRound,
  Lock,
  LockKeyhole,
  Menu,
  Shield,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from 'lucide-react'
import { DEFAULT_TRACK } from '../data/tracks'
import { EQUIPMENT_CATALOG } from '../data/equipment'
import type { EquipmentStats } from '../types/rpg'
import {
  ACCOUNT_EVENT,
  createAccount,
  currentAccount,
  signIn,
  signOut,
  updatePlan,
  validateConfirm,
  validateHandle,
  validatePassword,
  type PlanId,
} from '../engine/account'
import { useGame } from '../game'
import {
  scrollToId,
  scrollToTop,
  useActiveSection,
  useReveal,
  useScrollProgress,
} from '../landing/motion'
import { HeroDiorama } from './HeroDiorama'
import { ItemSprite } from './ItemSprites'
import { HeroSprite } from './Sprites'

const LandingDemo = lazy(() => import('./LandingDemo'))
const sections = ['demo', 'dungeon', 'pricing', 'auth']
const rooms = DEFAULT_TRACK.nodes
const showcase = EQUIPMENT_CATALOG.filter((item) =>
  [
    'eq-weapon-stylus',
    'eq-armor-brigandine',
    'eq-acc-ward',
    'eq-art-scroll',
    'eq-head-hood',
    'eq-weapon-hermes',
    'eq-head-crown',
  ].includes(item.id),
)

const plans: {
  id: PlanId
  name: string
  monthly: string
  yearly: string
  note: string
  cta: string
  features: string[]
}[] = [
  {
    id: 'adventurer',
    name: 'Adventurer',
    monthly: 'Free',
    yearly: 'Free',
    note: 'Play the full TypeScript dungeon right in this browser.',
    cta: 'Start free',
    features: [
      'All 7 TypeScript Dungeon rooms',
      'Local progress, drafts, gear, and streaks',
      'RPG Character paperdoll and inventory',
    ],
  },
  {
    id: 'guild',
    name: 'Guild Pro',
    monthly: '$9',
    yearly: '$7',
    note: 'Early access waitlist. No payment is collected.',
    cta: 'Join waitlist',
    features: [
      'Upcoming language tracks (Mobile, Backend, Security)',
      'Cloud sync across devices',
      'Custom dungeon drafts & AI boss reviews',
    ],
  },
  {
    id: 'team',
    name: 'Team / Classroom',
    monthly: 'Custom',
    yearly: 'Custom',
    note: 'For a class or studio. Waitlist only.',
    cta: 'Ask about a class',
    features: [
      'Shared room lists for a group',
      'Local preview of classroom flow',
      'Direct notes on what a class would need',
    ],
  },
]

function formatStatsLine(stats: EquipmentStats) {
  return Object.entries(stats)
    .filter((entry): entry is [string, number] => typeof entry[1] === 'number' && entry[1] > 0)
    .map(([k, v]) => `+${v} ${k.toUpperCase()}`)
    .join(' · ')
}

function Brand({ onClick }: { onClick: () => void }) {
  return (
    <a
      className="landing-brand"
      href="/"
      aria-label="DevRealm · Back to top"
      onClick={(event) => {
        event.preventDefault()
        onClick()
      }}
    >
      <img alt="" width="28" height="28" src="/favicon.svg" />
      <span>
        Dev<span>Realm</span>
      </span>
    </a>
  )
}

export default function LandingPage() {
  const { save, progress, go } = useGame()
  const page = useReveal<HTMLDivElement>()
  const scroll = useScrollProgress()
  const active = useActiveSection(sections)
  const [menu, setMenu] = useState(false)
  const [yearly, setYearly] = useState(false)
  const [plan, setPlan] = useState<PlanId>('guild')
  const [tab, setTab] = useState<'in' | 'up'>('up')
  const [account, setAccount] = useState(() => currentAccount())
  const started =
    save.completedNodeIds.length > 0 || save.xp > 0 || Object.keys(save.codeDrafts).length > 0
  const currentRoom = rooms.find((room) => room.id === progress.currentNodeId) ?? rooms[0]
  const playLabel = started ? `Continue Room ${currentRoom.order}` : 'Enter the dungeon'
  const playHref = started ? `/room/${currentRoom.id}` : '/room/first-gate'

  useEffect(() => {
    const sync = () => setAccount(currentAccount())
    window.addEventListener(ACCOUNT_EVENT, sync)
    return () => window.removeEventListener(ACCOUNT_EVENT, sync)
  }, [])

  useEffect(() => {
    if (!menu) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenu(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menu])

  function play() {
    go(started ? (`room/${currentRoom.id}` as const) : 'room/first-gate')
  }

  function pickPlan(next: PlanId) {
    if (next === 'adventurer') {
      play()
      return
    }
    setPlan(next)
    if (account) updatePlan(next)
    setTab(account ? 'in' : 'up')
    scrollToId('auth')
  }

  const activeIndex = sections.indexOf(active)

  return (
    <div className="landing" ref={page}>
      <div className="scroll-rail" aria-hidden="true">
        <span style={{ transform: `scaleX(${scroll})` }} />
      </div>
      <header className="landing-bar">
        <Brand
          onClick={() => {
            setMenu(false)
            scrollToTop()
          }}
        />
        <nav className="landing-links" aria-label="Landing">
          {sections.map((id) => (
            <a
              key={id}
              href={'#' + id}
              className={active === id ? 'is-active' : ''}
              aria-current={active === id ? 'location' : undefined}
              onClick={(event) => {
                event.preventDefault()
                setMenu(false)
                scrollToId(id)
              }}
            >
              {id === 'auth' ? 'Sign in' : id[0].toUpperCase() + id.slice(1)}
            </a>
          ))}
          <i
            className="landing-pill"
            aria-hidden="true"
            style={{
              transform: `translate3d(${Math.max(0, activeIndex) * 100}%, 0, 0)`,
              opacity: activeIndex >= 0 ? 1 : 0,
            }}
          />
        </nav>
        <div className="landing-bar-actions">
          {account ? (
            <button
              type="button"
              className="landing-handle"
              data-testid="landing-handle"
              onClick={() => scrollToId('auth')}
            >
              {account.handle}
            </button>
          ) : (
            <button
              className="flat landing-signin"
              type="button"
              onClick={() => {
                setTab('in')
                scrollToId('auth')
              }}
            >
              Sign in
            </button>
          )}
          <button
            className="primary landing-play"
            type="button"
            data-testid="landing-play-now"
            onClick={play}
          >
            Play now
          </button>
          <button
            className="icon landing-menu"
            type="button"
            aria-expanded={menu}
            aria-controls="landing-drawer"
            aria-label={menu ? 'Close menu' : 'Open menu'}
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      {menu && (
        <div id="landing-drawer" className="landing-drawer">
          {sections.map((id) => (
            <a
              key={id}
              href={'#' + id}
              onClick={(event) => {
                event.preventDefault()
                setMenu(false)
                requestAnimationFrame(() => scrollToId(id))
              }}
            >
              {id === 'auth' ? 'Sign in' : id[0].toUpperCase() + id.slice(1)}
            </a>
          ))}
        </div>
      )}

      <main id="main" tabIndex={-1}>
        <section className="landing-hero" data-testid="landing-hero">
          <div className="hero-copy">
            <p className="eyebrow">TypeScript Dungeon</p>
            <h1>
              <span className="hero-line">Write the route.</span>
              <span className="hero-line">Watch the hero walk it.</span>
            </h1>
            <p className="hero-lead">
              Seven rooms, from The First Gate to The Last Warden. You edit <code>escape.ts</code>, a
              Web Worker parses the TypeScript subset, and the board plays back every move, jump, and
              strike until the gate opens.
            </p>
            <div className="hero-actions">
              <a
                className="primary"
                href={playHref}
                data-testid="landing-enter"
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
                  event.preventDefault()
                  play()
                }}
              >
                {playLabel} <ArrowRight />
              </a>
              <a
                className="secondary"
                href="/rooms"
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
                  event.preventDefault()
                  go('path')
                }}
              >
                View rooms
              </a>
            </div>
            <ul className="hero-facts">
              <li>7 playable rooms</li>
              <li>Sandboxed TypeScript interpreter</li>
              <li>No account required</li>
            </ul>
          </div>
          <HeroDiorama />
        </section>

        <section id="demo" className="landing-section" data-reveal>
          <div className="section-head">
            <p className="eyebrow">Live demo</p>
            <h2>Run a room without leaving this page</h2>
            <p>
              This is the same board, sprites, and interpreter as the dungeon. Pick a preset, edit the
              snippet, and hit Run. Demo clears stay on this page and do not change saved progress.
            </p>
          </div>
          <Suspense fallback={<p role="status">Loading the demo board…</p>}>
            <LandingDemo />
          </Suspense>
        </section>

        <section id="dungeon" className="landing-section" data-reveal>
          <div className="section-head">
            <p className="eyebrow">Seven rooms</p>
            <h2>Each gate asks for one TypeScript idea</h2>
            <p>
              Rooms unlock in order. A first clear awards XP, gems, a chest, and the gear tied to that
              room. Replays keep a daily streak without duplicating loot.
            </p>
          </div>
          <ol className="room-strip">
            {rooms.map((room, i) => {
              const cleared = save.completedNodeIds.includes(room.id)
              const unlocked = progress.unlockedNodeIds.has(room.id)
              return (
                <li
                  key={room.id}
                  className={cleared ? 'is-cleared' : unlocked ? 'is-unlocked' : 'is-locked'}
                  style={{ '--stagger': `${i * 45}ms` } as CSSProperties}
                >
                  <button
                    type="button"
                    className="room-card-btn"
                    disabled={!unlocked}
                    onClick={() => unlocked && go(`room/${room.id}`)}
                  >
                    <span className="room-card-top">
                      <span className="room-index">0{room.order}</span>
                      {cleared ? (
                        <Check className="good" aria-label="Cleared" />
                      ) : !unlocked ? (
                        <LockKeyhole className="muted" aria-label="Locked" />
                      ) : null}
                    </span>
                    <strong>{room.title}</strong>
                    <small>{room.concept}</small>
                    <em>+{room.xpReward} XP</em>
                  </button>
                </li>
              )
            })}
          </ol>

          <div className="gear-showcase">
            <div className="gear-copy">
              <p className="eyebrow">Gear loop</p>
              <h3>Clear a room, then wear what it drops</h3>
              <p>
                The character sheet is a visual paperdoll. Hover any item to inspect its HP, MP, and
                attribute bonuses—every clear raises your rank from Dungeon Apprentice to TypeScript
                Dungeon Master.
              </p>
              <button type="button" className="secondary gear-cta" onClick={() => go('character')}>
                <Shield /> Inspect Character Sheet
              </button>
            </div>
            <div className="gear-row">
              <button
                type="button"
                className="gear-hero"
                onClick={() => go('character')}
                aria-label={`Inspect hero Lv.${progress.level}`}
              >
                <HeroSprite size={84} level={progress.level} equippedGear={save.equippedGear} />
                <small>
                  LV.{progress.level} · {save.xp} XP
                </small>
              </button>
              {showcase.map((item) => (
                <div className="landing-gear-wrap" key={item.id}>
                  <button
                    type="button"
                    className={'gear-tile rarity-' + item.rarity}
                    aria-label={`${item.name}: ${formatStatsLine(item.stats)}`}
                    onClick={() => go('character')}
                  >
                    <ItemSprite itemId={item.id} size={42} />
                  </button>
                  <div className={'landing-gear-tip rarity-' + item.rarity} role="tooltip">
                    <strong className={item.rarity}>{item.name}</strong>
                    <small className="good">{formatStatsLine(item.stats)}</small>
                    <span>{item.description}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="pricing" className="landing-section" data-reveal>
          <div className="section-head">
            <p className="eyebrow">Pricing</p>
            <h2>The dungeon is free. Paid tiers are a waitlist.</h2>
            <p>
              Adventurer covers the current game. Guild Pro and Team / Classroom are labeled as
              upcoming. Choosing them stores the plan on a local account. Nothing is charged.
            </p>
          </div>
          <div className="billing" role="group" aria-label="Billing period">
            <button type="button" aria-pressed={!yearly} onClick={() => setYearly(false)}>
              Monthly
            </button>
            <button
              type="button"
              aria-pressed={yearly}
              data-testid="pricing-annual"
              onClick={() => setYearly(true)}
            >
              Annual <b className="save-tag">-22%</b>
            </button>
            <i
              className="billing-thumb"
              aria-hidden="true"
              style={{ transform: `translate3d(${yearly ? 100 : 0}%, 0, 0)` }}
            />
          </div>
          <div className="price-grid">
            {plans.map((item, i) => {
              const price = yearly ? item.yearly : item.monthly
              const paid = item.id === 'guild'
              return (
                <article
                  key={item.id}
                  className={'price-card panel' + (item.id === 'adventurer' ? ' is-featured' : '')}
                  style={{ '--stagger': `${i * 70}ms` } as CSSProperties}
                >
                  <p className="eyebrow">{item.name}</p>
                  <p className="price" data-testid={'price-' + item.id}>
                    <span key={price + String(yearly)} className="price-value">
                      {price}
                    </span>
                    {paid && <small>{yearly ? '/mo billed yearly' : '/mo'}</small>}
                  </p>
                  <p className="muted">{item.note}</p>
                  <ul>
                    {item.features.map((feature, fi) => (
                      <li key={feature} style={{ transitionDelay: `${80 + fi * 50}ms` }}>
                        <Check /> {feature}
                      </li>
                    ))}
                  </ul>
                  <button
                    className={item.id === 'adventurer' ? 'primary' : 'secondary'}
                    type="button"
                    onClick={() => pickPlan(item.id)}
                  >
                    {item.cta}
                  </button>
                </article>
              )
            })}
          </div>
        </section>

        <AuthSection
          tab={tab}
          setTab={setTab}
          plan={plan}
          setPlan={setPlan}
          account={account}
          level={progress.level}
          xp={save.xp}
          clearedCount={save.completedNodeIds.length}
          equippedGear={save.equippedGear}
          onPlay={play}
          onCharacter={() => go('character')}
          playLabel={playLabel}
        />
      </main>
      <footer className="landing-foot">
        <p>DevRealm · TypeScript Dungeon. Progress stays in this browser.</p>
        <a
          href="/rooms"
          onClick={(event) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
            event.preventDefault()
            go('path')
          }}
        >
          Open the room map →
        </a>
      </footer>
    </div>
  )
}

function passwordStrength(value: string): { level: 0 | 1 | 2 | 3; label: string } {
  if (!value) return { level: 0, label: 'Use at least 8 characters' }
  if (value.length < 8) return { level: 1, label: `${8 - value.length} more characters needed` }
  const hasMix = /[a-zA-Z]/.test(value) && /[\d\W_]/.test(value)
  if (value.length >= 12 || (value.length >= 9 && hasMix)) {
    return { level: 3, label: 'Strong adventurer key' }
  }
  return { level: 2, label: 'Good · Ready to save' }
}

function AuthSection({
  tab,
  setTab,
  plan,
  setPlan,
  account,
  level,
  xp,
  clearedCount,
  equippedGear,
  onPlay,
  onCharacter,
  playLabel,
}: {
  tab: 'in' | 'up'
  setTab: (tab: 'in' | 'up') => void
  plan: PlanId
  setPlan: (plan: PlanId) => void
  account: ReturnType<typeof currentAccount>
  level: number
  xp: number
  clearedCount: number
  equippedGear: Partial<Record<'headgear' | 'weapon' | 'armor' | 'accessory' | 'artifact' | 'cloak', string>>
  onPlay: () => void
  onCharacter: () => void
  playLabel: string
}) {
  const [handle, setHandle] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')
  const [touched, setTouched] = useState({ handle: false, password: false, confirm: false })

  const handleError = touched.handle ? validateHandle(handle) : ''
  const passwordError = touched.password
    ? tab === 'up'
      ? validatePassword(password)
      : password
        ? ''
        : 'Enter a password.'
    : ''
  const confirmError = tab === 'up' && touched.confirm ? validateConfirm(password, confirm) : ''

  const handleValid = Boolean(handle.trim()) && !validateHandle(handle)
  const passwordValid = tab === 'up' ? Boolean(password) && !validatePassword(password) : Boolean(password)
  const confirmValid = tab === 'up' && Boolean(confirm) && !validateConfirm(password, confirm)
  const strength = useMemo(() => passwordStrength(password), [password])

  function switchTab(next: 'in' | 'up') {
    setTab(next)
    setFormError('')
    setTouched({ handle: false, password: false, confirm: false })
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setTouched({ handle: true, password: true, confirm: true })
    const nextHandle = validateHandle(handle)
    const nextPassword = tab === 'up' ? validatePassword(password) : password ? '' : 'Enter a password.'
    const nextConfirm = tab === 'up' ? validateConfirm(password, confirm) : ''
    if (nextHandle || nextPassword || nextConfirm) {
      setFormError(nextHandle || nextPassword || nextConfirm)
      return
    }
    setBusy(true)
    setFormError('')
    const result =
      tab === 'up' ? await createAccount(handle, password, plan) : await signIn(handle, password)
    setBusy(false)
    if (!result.ok) {
      setFormError(result.error)
      return
    }
    setPassword('')
    setConfirm('')
    setTouched({ handle: false, password: false, confirm: false })
  }

  return (
    <section id="auth" className="landing-section auth-section" data-reveal>
      <div className="auth-layout">
        <div className="auth-pitch">
          <div className="section-head">
            <p className="eyebrow">Guild registry</p>
            <h2>{account ? `Welcome back, ${account.handle}` : 'Claim your adventurer handle'}</h2>
            <p>
              No email or credit card required. Your handle stamps your dungeon HUD, labels your
              character sheet, and saves your waitlist preference privately in this browser.
            </p>
          </div>
          <ul className="auth-perks">
            <li>
              <span className="auth-perk-icon">
                <Sparkles />
              </span>
              <div>
                <strong>Shown across the dungeon</strong>
                <span>Replaces the default hero name in rooms, top HUD, and character profile.</span>
              </div>
            </li>
            <li>
              <span className="auth-perk-icon">
                <ShieldCheck />
              </span>
              <div>
                <strong>Private &amp; browser-local</strong>
                <span>Salted SHA-256 credentials stored only on this device. Zero tracking.</span>
              </div>
            </li>
            <li>
              <span className="auth-perk-icon">
                <HardDrive />
              </span>
              <div>
                <strong>Progress saves automatically</strong>
                <span>Your XP, unlocked gear, and room drafts are preserved whether signed in or not.</span>
              </div>
            </li>
          </ul>
          {!account && (
            <div className="auth-side-cta">
              <button type="button" className="secondary" onClick={onPlay}>
                Skip sign in · {playLabel} <ArrowRight />
              </button>
            </div>
          )}
        </div>

        <div className="auth-card panel">
          {account ? (
            <div className="auth-success" data-testid="auth-signed-in">
              <div className="auth-profile-head">
                <div className="auth-avatar-ring">
                  <HeroSprite size={62} level={level} equippedGear={equippedGear} />
                </div>
                <div>
                  <span className="auth-status-pill">Active handle</span>
                  <h3>{account.handle}</h3>
                  <p className="muted">
                    Plan:{' '}
                    <strong className="gold">
                      {plans.find((item) => item.id === account.plan)?.name ?? 'Adventurer'}
                    </strong>
                  </p>
                </div>
              </div>
              <div className="auth-stat-row">
                <div>
                  <small>Level</small>
                  <strong>LV.{level}</strong>
                </div>
                <div>
                  <small>Rooms cleared</small>
                  <strong>{clearedCount} / 7</strong>
                </div>
                <div>
                  <small>Total XP</small>
                  <strong>{xp} XP</strong>
                </div>
              </div>
              <p className="auth-local-note">
                Saved privately in this browser under your local dungeon profile.
              </p>
              <div className="auth-success-actions">
                <button className="primary" type="button" onClick={onPlay}>
                  {playLabel} <ArrowRight />
                </button>
                <div className="auth-success-secondary">
                  <button className="secondary" type="button" onClick={onCharacter}>
                    <Shield /> Character sheet
                  </button>
                  <button
                    className="secondary"
                    type="button"
                    data-testid="auth-sign-out"
                    onClick={() => signOut()}
                  >
                    Sign out
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="auth-card-head">
                <span className="auth-crest" aria-hidden="true">
                  {tab === 'up' ? <Sparkles /> : <KeyRound />}
                </span>
                <div>
                  <h3>{tab === 'up' ? 'Create your handle' : 'Sign in to DevRealm'}</h3>
                  <p className="muted">
                    {tab === 'up'
                      ? 'Pick a handle and local passphrase to join the guild.'
                      : 'Unlock a handle already saved in this browser.'}
                  </p>
                </div>
              </div>

              <div className="auth-tabs" role="tablist" aria-label="Account">
                <button
                  type="button"
                  role="tab"
                  id="tab-in"
                  data-testid="auth-tab-signin"
                  aria-selected={tab === 'in'}
                  aria-controls="auth-panel"
                  onClick={() => switchTab('in')}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  role="tab"
                  id="tab-up"
                  data-testid="auth-tab-signup"
                  aria-selected={tab === 'up'}
                  aria-controls="auth-panel"
                  onClick={() => switchTab('up')}
                >
                  Create account
                </button>
                <i
                  className="auth-thumb"
                  aria-hidden="true"
                  style={{ transform: `translate3d(${tab === 'up' ? 100 : 0}%, 0, 0)` }}
                />
              </div>

              <form id="auth-panel" className="auth-form" onSubmit={submit} noValidate>
                {tab === 'up' && (
                  <div className="auth-plan-group">
                    <span className="auth-plan-label">Selected tier</span>
                    <div className="auth-plan-pills" role="group" aria-label="Account plan">
                      {plans.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          className={'auth-plan-pill' + (plan === item.id ? ' is-selected' : '')}
                          aria-pressed={plan === item.id}
                          onClick={() => setPlan(item.id)}
                        >
                          {item.id === 'team' ? 'Team' : item.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="auth-field">
                  <div className="auth-label-row">
                    <label htmlFor="auth-handle">Adventurer handle</label>
                    {tab === 'up' && <span className="auth-hint">2–24 chars</span>}
                  </div>
                  <div
                    className={
                      'auth-input-wrap' +
                      (handleError ? ' is-invalid' : handleValid ? ' is-valid' : '')
                    }
                  >
                    <User className="auth-field-icon" aria-hidden="true" />
                    <input
                      id="auth-handle"
                      data-testid="auth-handle"
                      placeholder="e.g. RuneWalker"
                      autoComplete="username"
                      value={handle}
                      aria-invalid={Boolean(handleError)}
                      aria-describedby={handleError ? 'auth-handle-error' : undefined}
                      onBlur={() => setTouched((value) => ({ ...value, handle: true }))}
                      onChange={(event) => {
                        setHandle(event.target.value)
                        if (formError) setFormError('')
                      }}
                    />
                    {handleValid && <Check className="auth-valid-icon" aria-hidden="true" />}
                  </div>
                  {handleError && (
                    <small id="auth-handle-error" className="auth-field-error">
                      {handleError}
                    </small>
                  )}
                </div>

                <div className="auth-field">
                  <div className="auth-label-row">
                    <label htmlFor="auth-password">Password</label>
                    {tab === 'up' && <span className="auth-hint">Min. 8 characters</span>}
                  </div>
                  <div
                    className={
                      'auth-input-wrap' +
                      (passwordError ? ' is-invalid' : passwordValid ? ' is-valid' : '')
                    }
                  >
                    <Lock className="auth-field-icon" aria-hidden="true" />
                    <input
                      id="auth-password"
                      data-testid="auth-password"
                      placeholder={tab === 'up' ? 'Create a local password' : 'Enter your password'}
                      type={show ? 'text' : 'password'}
                      autoComplete={tab === 'up' ? 'new-password' : 'current-password'}
                      value={password}
                      aria-invalid={Boolean(passwordError)}
                      aria-describedby={passwordError ? 'auth-password-error' : undefined}
                      onBlur={() => setTouched((value) => ({ ...value, password: true }))}
                      onChange={(event) => {
                        setPassword(event.target.value)
                        if (formError) setFormError('')
                      }}
                    />
                    <button
                      className="auth-eye"
                      type="button"
                      aria-label={show ? 'Hide password' : 'Show password'}
                      aria-pressed={show}
                      onClick={() => setShow(!show)}
                    >
                      {show ? <EyeOff /> : <Eye />}
                    </button>
                  </div>
                  {tab === 'up' && (
                    <div className={'auth-strength level-' + strength.level}>
                      <span className="auth-strength-bars" aria-hidden="true">
                        <i className={strength.level >= 1 ? 'is-on' : ''} />
                        <i className={strength.level >= 2 ? 'is-on' : ''} />
                        <i className={strength.level >= 3 ? 'is-on' : ''} />
                      </span>
                      <small>{strength.label}</small>
                    </div>
                  )}
                  {passwordError && (
                    <small id="auth-password-error" className="auth-field-error">
                      {passwordError}
                    </small>
                  )}
                </div>

                {tab === 'up' && (
                  <div className="auth-field">
                    <div className="auth-label-row">
                      <label htmlFor="auth-confirm">Confirm password</label>
                    </div>
                    <div
                      className={
                        'auth-input-wrap' +
                        (confirmError ? ' is-invalid' : confirmValid ? ' is-valid' : '')
                      }
                    >
                      <ShieldCheck className="auth-field-icon" aria-hidden="true" />
                      <input
                        id="auth-confirm"
                        data-testid="auth-confirm"
                        placeholder="Repeat your password"
                        type={show ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={confirm}
                        aria-invalid={Boolean(confirmError)}
                        aria-describedby={confirmError ? 'auth-confirm-error' : undefined}
                        onBlur={() => setTouched((value) => ({ ...value, confirm: true }))}
                        onChange={(event) => {
                          setConfirm(event.target.value)
                          if (formError) setFormError('')
                        }}
                      />
                      {confirmValid && <Check className="auth-valid-icon" aria-hidden="true" />}
                    </div>
                    {confirmError && (
                      <small id="auth-confirm-error" className="auth-field-error">
                        {confirmError}
                      </small>
                    )}
                  </div>
                )}

                {formError && (
                  <p className="auth-alert" role="alert" data-testid="auth-error">
                    <AlertCircle aria-hidden="true" />
                    <span>{formError}</span>
                  </p>
                )}

                <button
                  className={'primary auth-submit' + (busy ? ' is-busy' : '')}
                  type="submit"
                  data-testid="auth-submit"
                  disabled={busy}
                >
                  {busy
                    ? 'Saving handle…'
                    : tab === 'up'
                      ? 'Create adventurer account'
                      : 'Sign in to DevRealm'}
                  {!busy && <ArrowRight />}
                </button>
              </form>

              <div className="auth-card-foot">
                <span>Stored locally in this browser · Never sent to a server</span>
                <button
                  type="button"
                  className="auth-switch-link"
                  onClick={() => switchTab(tab === 'up' ? 'in' : 'up')}
                >
                  {tab === 'up' ? 'Have a handle? Sign in' : 'New here? Create account'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
