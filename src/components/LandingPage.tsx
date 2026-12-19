import { lazy, Suspense, useEffect, useMemo, useState, type CSSProperties, type FormEvent } from 'react'
import { Check, Eye, EyeOff, Menu, X } from 'lucide-react'
import { DEFAULT_TRACK } from '../data/tracks'
import { EQUIPMENT_CATALOG } from '../data/equipment'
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
  ['eq-weapon-stylus', 'eq-armor-brigandine', 'eq-acc-ward', 'eq-art-scroll', 'eq-head-hood', 'eq-weapon-hermes', 'eq-head-crown'].includes(
    item.id,
  ),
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
    note: 'Play the TypeScript dungeon in this browser.',
    cta: 'Start free',
    features: [
      'All 7 TypeScript Dungeon rooms',
      'Local progress, drafts, gear, and streaks',
      'Character sheet and inventory',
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
      'Upcoming language tracks',
      'Cloud sync across devices',
      'Custom dungeon drafts',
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

function Brand() {
  return (
    <a className="landing-brand" href="/" onClick={(event) => event.preventDefault()}>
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
  const started = save.completedNodeIds.length > 0 || save.xp > 0 || Object.keys(save.codeDrafts).length > 0
  const currentRoom = rooms.find((room) => room.id === progress.currentNodeId) ?? rooms[0]
  const playLabel = started ? `Continue Room ${currentRoom.order}` : 'Enter the dungeon'
  const playHref = started ? `/room/${currentRoom.id}` : '/room/first-gate'

  useEffect(() => {
    const sync = () => setAccount(currentAccount())
    window.addEventListener(ACCOUNT_EVENT, sync)
    return () => window.removeEventListener(ACCOUNT_EVENT, sync)
  }, [])

  function play() {
    go(started ? (`room/${currentRoom.id}` as const) : 'room/first-gate')
  }

  function pickPlan(next: PlanId) {
    setPlan(next)
    if (account) updatePlan(next)
    setTab(account ? 'in' : 'up')
    scrollToId('auth')
  }

  return (
    <div className="landing" ref={page}>
      <div className="scroll-rail" aria-hidden="true">
        <span style={{ transform: `scaleX(${scroll})` }} />
      </div>
      <header className="landing-bar">
        <Brand />
        <nav className="landing-links" aria-label="Landing">
          {sections.map((id) => (
            <a
              key={id}
              href={'#' + id}
              className={active === id ? 'is-active' : ''}
              onClick={(event) => {
                event.preventDefault()
                setMenu(false)
                requestAnimationFrame(() => requestAnimationFrame(() => scrollToId(id)))
              }}
            >
              {id === 'auth' ? 'Sign in' : id[0].toUpperCase() + id.slice(1)}
            </a>
          ))}
          <i
            className="landing-pill"
            style={{
              transform: `translate3d(${Math.max(0, sections.indexOf(active)) * 100}%, 0, 0)`,
              opacity: sections.includes(active) ? 1 : 0,
            }}
          />
        </nav>
        <div className="landing-bar-actions">
          {account ? (
            <span className="landing-handle" data-testid="landing-handle">
              {account.handle}
            </span>
          ) : (
            <button className="flat landing-signin" type="button" onClick={() => scrollToId('auth')}>
              Sign in
            </button>
          )}
          <button className="primary landing-play" type="button" data-testid="landing-play-now" onClick={play}>
            Play now
          </button>
          <button
            className="icon landing-menu"
            type="button"
            aria-expanded={menu}
            aria-label={menu ? 'Close menu' : 'Open menu'}
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      {menu && (
        <div className="landing-drawer">
          {sections.map((id) => (
            <a
              key={id}
              href={'#' + id}
              onClick={(event) => {
                event.preventDefault()
                setMenu(false)
                requestAnimationFrame(() => requestAnimationFrame(() => scrollToId(id)))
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
                {playLabel}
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
              <li>7 rooms</li>
              <li>Runs locally</li>
              <li>No account required to play</li>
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
              snippet, and run it. Demo clears stay on this page and do not change saved progress.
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
            {rooms.map((room, i) => (
              <li key={room.id} style={{ '--stagger': `${i * 55}ms` } as CSSProperties}>
                <span className="room-index">0{room.order}</span>
                <strong>{room.title}</strong>
                <small>{room.concept}</small>
                <em>+{room.xpReward} XP</em>
              </li>
            ))}
          </ol>
          <div className="gear-showcase">
            <div>
              <p className="eyebrow">Gear loop</p>
              <h3>Clear a room, then wear what it drops</h3>
              <p>
                The character sheet is a paperdoll. Each tile is gear unlocked by clearing a room. XP
                raises the rank from Dungeon Apprentice to TypeScript Dungeon Master.
              </p>
            </div>
            <div className="gear-row">
              <div className="gear-hero">
                <HeroSprite size={88} level={progress.level} equippedGear={save.equippedGear} />
                <small>
                  LV.{progress.level} · {save.xp} XP
                </small>
              </div>
              {showcase.map((item) => (
                <figure key={item.id} className={'gear-tile rarity-' + item.rarity} title={item.name}>
                  <ItemSprite itemId={item.id} size={40} />
                  <figcaption>
                    <strong>{item.name}</strong>
                    <span>{item.description}</span>
                  </figcaption>
                </figure>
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
            <button type="button" aria-pressed={yearly} data-testid="pricing-annual" onClick={() => setYearly(true)}>
              Annual
            </button>
            <i className="billing-thumb" style={{ transform: `translate3d(${yearly ? 100 : 0}%, 0, 0)` }} />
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
                  <button className={item.id === 'adventurer' ? 'primary' : 'secondary'} type="button" onClick={() => pickPlan(item.id)}>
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
          account={account}
          onPlay={play}
          playLabel={playLabel}
        />
      </main>
      <footer className="landing-foot">
        <p>DevRealm · TypeScript Dungeon. Progress stays in this browser.</p>
        <a href="/rooms">Open the room map</a>
      </footer>
    </div>
  )
}

function AuthSection({
  tab,
  setTab,
  plan,
  account,
  onPlay,
  playLabel,
}: {
  tab: 'in' | 'up'
  setTab: (tab: 'in' | 'up') => void
  plan: PlanId
  account: ReturnType<typeof currentAccount>
  onPlay: () => void
  playLabel: string
}) {
  const [handle, setHandle] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')
  const [touched, setTouched] = useState({ handle: false, password: false, confirm: false })
  const planName = useMemo(() => plans.find((item) => item.id === plan)?.name ?? 'Adventurer', [plan])

  const handleError = touched.handle ? validateHandle(handle) : ''
  const passwordError = touched.password ? validatePassword(password) : ''
  const confirmError = tab === 'up' && touched.confirm ? validateConfirm(password, confirm) : ''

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
    const result = tab === 'up' ? await createAccount(handle, password, plan) : await signIn(handle, password)
    setBusy(false)
    if (!result.ok) {
      setFormError(result.error)
      return
    }
    setPassword('')
    setConfirm('')
  }

  return (
    <section id="auth" className="landing-section auth-section" data-reveal>
      <div className="section-head">
        <p className="eyebrow">Account</p>
        <h2>{account ? `Welcome back, ${account.handle}` : 'Keep a local adventurer handle'}</h2>
        <p>
          Sign in is optional. The dungeon already saves progress in this browser. An account stores a
          handle and chosen plan under <code>devrealm.account.v1</code>. There is no server yet.
        </p>
      </div>
      <div className="auth-card panel">
        {account ? (
          <div className="auth-success" data-testid="auth-signed-in">
            <p className="eyebrow">Signed in</p>
            <h3>{account.handle}</h3>
            <p>
              Plan: {plans.find((item) => item.id === account.plan)?.name}. Dungeon saves stay under{' '}
              <code>devrealm.dungeon.ts.v1</code>.
            </p>
            <div className="hero-actions">
              <button className="primary" type="button" onClick={onPlay}>
                {playLabel}
              </button>
              <button className="secondary" type="button" data-testid="auth-sign-out" onClick={() => signOut()}>
                Sign out
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="auth-tabs" role="tablist" aria-label="Account">
              <button
                type="button"
                role="tab"
                id="tab-in"
                data-testid="auth-tab-signin"
                aria-selected={tab === 'in'}
                aria-controls="auth-panel"
                onClick={() => setTab('in')}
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
                onClick={() => setTab('up')}
              >
                Create account
              </button>
              <i className="auth-thumb" style={{ transform: `translate3d(${tab === 'up' ? 100 : 0}%, 0, 0)` }} />
            </div>
            <form id="auth-panel" className="auth-form" onSubmit={submit} noValidate>
              <p className="muted">
                {tab === 'up' ? `Creating a local account for ${planName}.` : 'Use a handle already saved in this browser.'}
              </p>
              <label htmlFor="auth-handle">Adventurer handle</label>
              <input
                id="auth-handle"
                data-testid="auth-handle"
                autoComplete="username"
                value={handle}
                aria-invalid={Boolean(handleError)}
                aria-describedby={handleError ? 'auth-handle-error' : undefined}
                onBlur={() => setTouched((value) => ({ ...value, handle: true }))}
                onChange={(event) => setHandle(event.target.value)}
              />
              {handleError && (
                <small id="auth-handle-error" className="bad">
                  {handleError}
                </small>
              )}
              <label htmlFor="auth-password">Password</label>
              <div className="password-field">
                <input
                  id="auth-password"
                  data-testid="auth-password"
                  type={show ? 'text' : 'password'}
                  autoComplete={tab === 'up' ? 'new-password' : 'current-password'}
                  value={password}
                  aria-invalid={Boolean(passwordError)}
                  aria-describedby={passwordError ? 'auth-password-error' : undefined}
                  onBlur={() => setTouched((value) => ({ ...value, password: true }))}
                  onChange={(event) => setPassword(event.target.value)}
                />
                <button
                  className="icon"
                  type="button"
                  aria-label={show ? 'Hide password' : 'Show password'}
                  aria-pressed={show}
                  onClick={() => setShow(!show)}
                >
                  {show ? <EyeOff /> : <Eye />}
                </button>
              </div>
              {passwordError && (
                <small id="auth-password-error" className="bad">
                  {passwordError}
                </small>
              )}
              {tab === 'up' && (
                <>
                  <label htmlFor="auth-confirm">Confirm password</label>
                  <input
                    id="auth-confirm"
                    data-testid="auth-confirm"
                    type={show ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirm}
                    aria-invalid={Boolean(confirmError)}
                    aria-describedby={confirmError ? 'auth-confirm-error' : undefined}
                    onBlur={() => setTouched((value) => ({ ...value, confirm: true }))}
                    onChange={(event) => setConfirm(event.target.value)}
                  />
                  {confirmError && (
                    <small id="auth-confirm-error" className="bad">
                      {confirmError}
                    </small>
                  )}
                </>
              )}
              {formError && (
                <p className="bad" role="alert" data-testid="auth-error">
                  {formError}
                </p>
              )}
              <button className={'primary' + (busy ? ' is-busy' : '')} type="submit" data-testid="auth-submit" disabled={busy}>
                {busy ? 'Saving…' : tab === 'up' ? 'Create account' : 'Sign in'}
              </button>
            </form>
          </>
        )}
      </div>
    </section>
  )
}
