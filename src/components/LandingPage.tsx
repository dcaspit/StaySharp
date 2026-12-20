import { lazy, Suspense, useEffect, useMemo, useState, type CSSProperties, type FormEvent } from 'react'
import {
  AlertCircle,
  Check,
  Eye,
  EyeOff,
  HardDrive,
  Lock,
  Menu,
  Shield,
  ShieldCheck,
  User,
  X,
} from 'lucide-react'
import { DEFAULT_TRACK } from '../data/tracks'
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
import { CLOUD_EVENT } from '../engine/cloudAuth'
import { currentDisplayHandle } from '../engine/displayHandle'
import { isSupabaseConfigured } from '../engine/supabaseConfig'
import { kindLabel } from './cloudStatus'
import { useCloudUiState } from './useCloudUiState'
import { useGame } from '../game'
import {
  scrollToId,
  scrollToTop,
  useActiveSection,
  useReveal,
  useScrollProgress,
} from '../landing/motion'
import { DungeonTrackPreview } from './DungeonTrackPreview'
import { HeroDiorama } from './HeroDiorama'
import { HeroSprite } from './Sprites'

const LandingDemo = lazy(() => import('./LandingDemo'))
const CloudAccountPanel = lazy(() =>
  import('./CloudAccountPanel').then((mod) => ({ default: mod.CloudAccountPanel })),
)
const sections = ['demo', 'dungeon', 'pricing', 'auth']
const rooms = DEFAULT_TRACK.nodes

const plans: {
  id: PlanId
  name: string
  monthly: string
  yearly: string
  tag?: string
  cta: string
  features: string[]
}[] = [
  {
    id: 'adventurer',
    name: 'Adventurer',
    monthly: 'Free',
    yearly: 'Free',
    cta: 'Play now',
    features: ['All 7 rooms', 'Gear & paperdoll', 'Local saves'],
  },
  {
    id: 'guild',
    name: 'Guild Pro',
    monthly: '$9',
    yearly: '$7',
    tag: 'Planned',
    cta: 'Save tier locally',
    features: ['More tracks', 'Cloud sync', 'Boss run feedback'],
  },
  {
    id: 'team',
    name: 'Team',
    monthly: 'Custom',
    yearly: 'Custom',
    tag: 'Planned',
    cta: 'Save tier locally',
    features: ['Shared rooms', 'Class view', 'Group setup'],
  },
]

const guildPlan = plans.find((item) => item.id === 'guild')
const annualSavingsPct = guildPlan
  ? Math.round(
      ((Number(guildPlan.monthly.replace(/\D/g, '')) - Number(guildPlan.yearly.replace(/\D/g, ''))) /
        Number(guildPlan.monthly.replace(/\D/g, ''))) *
        100,
    )
  : 0

function Brand({ onClick }: { onClick: () => void }) {
  return (
    <a
      className="landing-brand"
      href="/"
      aria-label="DevRealm, back to top"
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
  const [plan, setPlan] = useState<PlanId>('adventurer')
  const [tab, setTab] = useState<'in' | 'up'>('up')
  const [account, setAccount] = useState(() => currentAccount())
  const [displayHandle, setDisplayHandle] = useState(() => currentDisplayHandle())
  const cloudEnabled = isSupabaseConfigured()
  const started =
    save.completedNodeIds.length > 0 || save.xp > 0 || Object.keys(save.codeDrafts).length > 0
  const currentRoom = rooms.find((room) => room.id === progress.currentNodeId) ?? rooms[0]
  const playLabel = 'Play now'
  const playHref = started ? `/room/${currentRoom.id}` : '/room/first-gate'

  useEffect(() => {
    const sync = () => {
      setAccount(currentAccount())
      setDisplayHandle(currentDisplayHandle())
    }
    window.addEventListener(ACCOUNT_EVENT, sync)
    window.addEventListener(CLOUD_EVENT, sync)
    return () => {
      window.removeEventListener(ACCOUNT_EVENT, sync)
      window.removeEventListener(CLOUD_EVENT, sync)
    }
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
                if (id === 'auth') setTab('in')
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
          {(displayHandle || account) && (
            <button
              type="button"
              className="landing-handle"
              data-testid="landing-handle"
              onClick={() => scrollToId('auth')}
            >
              {displayHandle || account?.handle}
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
                if (id === 'auth') setTab('in')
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
            <p className="landing-kicker">TypeScript Dungeon</p>
            <h1>
              <span className="hero-line">Learn to code</span>
              <span className="hero-line">Escape the Dungeon</span>
            </h1>
            <p className="hero-lead">
              Write TypeScript to move, jump, fight guards, and escape seven dungeon rooms in your
              browser. Free to play, with no account needed.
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
                {playLabel}
              </a>
            </div>
          </div>
          <HeroDiorama />
        </section>

        <section id="demo" className="landing-section" data-reveal>
          <div className="section-head demo-head">
            <h2>Try the first room</h2>
          </div>
          <Suspense fallback={<p role="status">Loading…</p>}>
            <LandingDemo />
          </Suspense>
        </section>

        <section id="dungeon" className="landing-section" data-reveal>
          <div className="section-head dungeon-head">
            <p className="landing-kicker">7 rooms to escape</p>
            <h2>Seven rooms, six gear slots</h2>
          </div>
          <DungeonTrackPreview onPlay={play} onCharacter={() => go('character')} />
        </section>

        <section id="pricing" className="landing-section" data-reveal>
          <div className="section-head pricing-head">
            <h2>Play all seven rooms free</h2>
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
              Annual {annualSavingsPct > 0 && <b className="save-tag">-{annualSavingsPct}%</b>}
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
                  <div className="price-card-top">
                    <h3 className="price-name">{item.name}</h3>
                    {item.tag && <span className="price-tag">{item.tag}</span>}
                  </div>
                  <p className="price" data-testid={'price-' + item.id}>
                    <span key={price + String(yearly)} className="price-value">
                      {price}
                    </span>
                    {paid && <small>{yearly ? '/mo yearly' : '/mo'}</small>}
                  </p>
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
          <p className="pricing-note">
            All seven rooms are free now. Guild Pro and Team are planned; choosing either tier saves
            your preference in this browser only, with no billing or server waitlist active yet.
          </p>
        </section>

        {cloudEnabled ? (
          <CloudAuthSection
            displayHandle={displayHandle}
            level={progress.level}
            xp={save.xp}
            clearedCount={save.completedNodeIds.length}
            equippedGear={save.equippedGear}
            onPlay={play}
            onCharacter={() => go('character')}
            playLabel={playLabel}
          />
        ) : (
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
        )}
      </main>
      <footer className="landing-foot">
        <p>
          {cloudEnabled
            ? 'DevRealm: TypeScript Dungeon. Progress is cached here and synced when a cloud session is active.'
            : 'DevRealm: TypeScript Dungeon. Progress stays in this browser.'}
        </p>
        <a
          href="/rooms"
          onClick={(event) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
            event.preventDefault()
            go('path')
          }}
        >
          Open the room map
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
  return { level: 2, label: 'Good, ready to save' }
}

function CloudAuthSection({
  displayHandle,
  level,
  xp,
  clearedCount,
  equippedGear,
  onPlay,
  onCharacter,
  playLabel,
}: {
  displayHandle: string
  level: number
  xp: number
  clearedCount: number
  equippedGear: Partial<Record<'headgear' | 'weapon' | 'armor' | 'accessory' | 'artifact' | 'cloak', string>>
  onPlay: () => void
  onCharacter: () => void
  playLabel: string
}) {
  const cloud = useCloudUiState()
  const linked = cloud.kind === 'github' || cloud.kind === 'google' || cloud.kind === 'account'
  return (
    <section id="auth" className="landing-section auth-section" data-reveal>
      <div className="auth-layout">
        <div className="auth-pitch">
          <div className="section-head">
            <h2>{displayHandle ? `Playing as ${displayHandle}` : 'Play as a guest'}</h2>
            <p>
              Start immediately as a guest. Link GitHub later to keep rooms, XP, and gear synced across
              devices. No password is stored on a DevRealm server.
            </p>
          </div>
          <ul className="auth-perks">
            <li>
              <User aria-hidden="true" />
              <span>Guest play first, account optional</span>
            </li>
            <li>
              <Lock aria-hidden="true" />
              <span>GitHub upgrade when you want this save to travel</span>
            </li>
            <li>
              <HardDrive aria-hidden="true" />
              <span>Local cache keeps the dungeon playable offline</span>
            </li>
          </ul>
          <div className="auth-side-cta">
            <button type="button" className="secondary" onClick={onPlay}>
              Skip account and play
            </button>
          </div>
        </div>
        <div className="auth-card panel" data-testid="auth-signed-in">
          <div className="auth-profile-head">
            <div className="auth-avatar-ring">
              <HeroSprite size={62} level={level} equippedGear={equippedGear} />
            </div>
            <div>
              <span className="auth-status-pill" data-kind={cloud.kind}>
                {kindLabel(cloud.kind)}
              </span>
              <h3>{displayHandle || (linked ? 'Linked adventurer' : 'Guest adventurer')}</h3>
              <p className="muted">
                {linked
                  ? 'Rooms, XP, and gear stay synced across devices.'
                  : 'Guest progress is cached in this browser until you link GitHub.'}
              </p>
            </div>
          </div>
          <div className="auth-stat-row">
            <div>
              <small>Level</small>
              <strong>LV.{level}</strong>
            </div>
            <div>
              <small>Rooms</small>
              <strong>{clearedCount} / 7</strong>
            </div>
            <div>
              <small>XP</small>
              <strong>{xp}</strong>
            </div>
          </div>
          <Suspense fallback={<p role="status">Loading account…</p>}>
            <CloudAccountPanel />
          </Suspense>
          <div className="auth-success-actions">
            <button className="primary" type="button" onClick={onPlay}>
              {playLabel}
            </button>
            <button className="secondary" type="button" onClick={onCharacter}>
              <Shield /> Character
            </button>
          </div>
        </div>
      </div>
    </section>
  )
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
            <h2>{account ? `Signed in as ${account.handle}` : 'Save a local handle'}</h2>
            <p>
              Optional browser profile that labels your HUD and remembers your tier interest on this
              device. Nothing is sent to a server.
            </p>
          </div>
          <ul className="auth-perks">
            <li>
              <User aria-hidden="true" />
              <span>Shown in your HUD</span>
            </li>
            <li>
              <Lock aria-hidden="true" />
              <span>Stored locally in this browser</span>
            </li>
            <li>
              <HardDrive aria-hidden="true" />
              <span>Optional to play all seven rooms</span>
            </li>
          </ul>
          {!account && (
            <div className="auth-side-cta">
              <button type="button" className="secondary" onClick={onPlay}>
                Skip account and play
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
                  <span className="auth-status-pill">Saved locally</span>
                  <h3>{account.handle}</h3>
                  <p className="muted">
                    <strong className="gold">
                      {plans.find((item) => item.id === account.plan)?.name ?? 'Adventurer'}
                    </strong>
                    {account.plan === 'adventurer' ? ' (Free)' : ' (Planned, saved locally)'}
                  </p>
                </div>
              </div>
              <div className="auth-stat-row">
                <div>
                  <small>Level</small>
                  <strong>LV.{level}</strong>
                </div>
                <div>
                  <small>Rooms</small>
                  <strong>{clearedCount} / 7</strong>
                </div>
                <div>
                  <small>XP</small>
                  <strong>{xp}</strong>
                </div>
              </div>
              <div className="auth-success-actions">
                <button className="primary" type="button" onClick={onPlay}>
                  {playLabel}
                </button>
                <div className="auth-success-secondary">
                  <button className="secondary" type="button" onClick={onCharacter}>
                    <Shield /> Character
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
                <h3>{tab === 'up' ? 'Create local handle' : 'Sign in'}</h3>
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
                    <span className="auth-plan-label">Saved tier preference</span>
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
                    {tab === 'up' && <span className="auth-hint">3–20 chars</span>}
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
                </button>
              </form>

              <div className="auth-card-foot">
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
