import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError, api, apiMode } from './api/index.ts'
import { msUntilNextDay } from './api/daily.ts'
import { browserTimeZone, calendarDay } from './api/stats.ts'
import type { RecordedAnswer, SessionStateResponse, StatsResponse } from './api/types.ts'
import { Banner } from './components/Banner.tsx'
import { PRODUCT_NAME } from './components/Brand.tsx'
import { ProOffer } from './components/ProOffer.tsx'
import { SunHero } from './components/SunHero.tsx'
import { TopNav } from './components/TopNav.tsx'
import { WeekStrip } from './components/WeekStrip.tsx'
import { formatApiError } from './lib/format.ts'
import { isLocked } from './lib/offer.ts'
import { loadFilters, saveFilters, type PracticeFilters } from './lib/prefs.ts'
import { isComplete, reviewOf } from './lib/review.ts'
import { navigate, useRoute, type Route } from './lib/router.ts'
import { track } from './lib/track.ts'
import { useNow } from './lib/useNow.ts'
import { Landing } from './screens/Landing.tsx'
import { Launcher } from './screens/Launcher.tsx'
import { Recap } from './screens/Recap.tsx'
import { SessionScreen } from './screens/session/SessionScreen.tsx'
import { ProgressScreen } from './screens/Progress.tsx'

let visitTracked = false

const TITLES: Record<Route['name'], string> = {
  today: PRODUCT_NAME,
  practice: `${PRODUCT_NAME} · Practice`,
  progress: `${PRODUCT_NAME} · Progress`,
  session: `${PRODUCT_NAME} · Session`,
  recap: `${PRODUCT_NAME} · Recap`,
}

export default function App() {
  const { route, known } = useRoute()
  const [stats, setStats] = useState<StatsResponse | null>(null)
  const [statsError, setStatsError] = useState<string | null>(null)
  const [daily, setDaily] = useState<SessionStateResponse | null>(null)
  const [dailyError, setDailyError] = useState<string | null>(null)
  const [sessions, setSessions] = useState<Record<string, SessionStateResponse>>({})
  const [filters, setFilterState] = useState<PracticeFilters>(loadFilters)
  const [busy, setBusy] = useState(false)
  // An error belongs to the screen it happened on, so moving on clears it.
  const [failure, setFailure] = useState<{ path: string; message: string } | null>(null)
  const error = failure && failure.path === window.location.pathname ? failure.message : null
  const setError = useCallback((message: string | null) => {
    setFailure(message ? { path: window.location.pathname, message } : null)
  }, [])

  const remember = useCallback((session: SessionStateResponse) => {
    setSessions((current) => ({ ...current, [session.sessionId]: session }))
    if (session.daily) {
      setDaily((current) =>
        !current || current.sessionId === session.sessionId || current.daily?.date !== session.daily?.date
          ? session
          : current,
      )
    }
  }, [])

  const refreshStats = useCallback(() => {
    return api.getStats().then(
      (next) => {
        setStats(next)
        setStatsError(null)
      },
      (cause: unknown) => setStatsError(formatApiError(cause)),
    )
  }, [])

  const loadDaily = useCallback(() => {
    return api.getDaily().then(
      (next) => {
        remember(next)
        setDaily(next)
        setDailyError(null)
        return next
      },
      (cause: unknown) => {
        setDailyError(formatApiError(cause))
        return null
      },
    )
  }, [remember])

  useEffect(() => {
    void refreshStats()
    void loadDaily()
  }, [loadDaily, refreshStats])

  useEffect(() => {
    if (visitTracked) return
    visitTracked = true
    track('visit', { path: window.location.pathname })
  }, [])

  // A new set at local midnight. Also catch a tab that slept through it.
  useEffect(() => {
    const zone = browserTimeZone()
    const timer = window.setTimeout(
      () => {
        void loadDaily()
        void refreshStats()
      },
      msUntilNextDay(new Date(), zone) + 500,
    )
    function onVisible() {
      if (document.visibilityState !== 'visible' || !daily?.daily) return
      if (calendarDay(new Date(), zone) !== daily.daily.date) {
        void loadDaily()
        void refreshStats()
      }
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [daily, loadDaily, refreshStats])

  useEffect(() => {
    if (!known) navigate(route, { replace: true })
  }, [known, route])

  useEffect(() => {
    document.title = TITLES[route.name]
    if (route.name !== 'session') window.scrollTo(0, 0)
  }, [route])

  function setFilters(next: PracticeFilters) {
    setError(null)
    setFilterState(next)
    saveFilters(next)
  }

  async function startDaily() {
    if (busy) return
    setBusy(true)
    setError(null)
    const current = daily ?? (await loadDaily())
    setBusy(false)
    if (!current) {
      setError(dailyError ?? "Today's set could not be loaded. Try again.")
      return
    }
    if (current.answers.length === 0 && current.daily) track('daily_started', { day: current.daily.number })
    navigate({ name: isComplete(current) ? 'recap' : 'session', id: current.sessionId })
  }

  async function startPractice() {
    setBusy(true)
    setError(null)
    try {
      const created = await api.createSession({
        count: filters.count,
        ...(filters.languages.length > 0 ? { languages: filters.languages } : {}),
        ...(filters.categories.length > 0 ? { categories: filters.categories } : {}),
        ...(filters.formats.length > 0 ? { formats: filters.formats } : {}),
      })
      remember({ ...created, createdAt: new Date().toISOString(), answers: [] })
      navigate({ name: 'session', id: created.sessionId })
    } catch (cause) {
      setError(formatApiError(cause))
    } finally {
      setBusy(false)
    }
  }

  function openPractice(filter: Partial<PracticeFilters>) {
    setFilters({ ...filters, languages: [], categories: [], formats: [], ...filter })
    navigate({ name: 'practice' })
  }

  const recordAnswer = useCallback((sessionId: string, answer: RecordedAnswer) => {
    setSessions((current) => {
      const session = current[sessionId]
      if (!session) return current
      const next = { ...session, answers: [...session.answers, answer] }
      if (next.daily) setDaily((today) => (today?.sessionId === sessionId ? next : today))
      return { ...current, [sessionId]: next }
    })
  }, [])

  const locked = isLocked()
  // Unknown until stats load, so neither the landing nor the returning panel flashes.
  const returning =
    stats === null && !statsError
      ? null
      : (stats?.totalAnswered ?? 0) > 0 || (stats?.recentSessions.length ?? 0) > 0 || (daily?.answers.length ?? 0) > 0

  if (route.name === 'session' || route.name === 'recap') {
    return (
      <SessionLoader key={`${route.name}:${route.id}`} id={route.id} cached={sessions[route.id]} onLoad={remember}>
        {(session) =>
          route.name === 'session' ? (
            <SessionScreen
              session={session}
              onAnswer={(answer) => recordAnswer(session.sessionId, answer)}
              onFinish={() => {
                const latest = sessions[session.sessionId] ?? session
                if (latest.daily && isComplete(latest)) {
                  track('daily_finished', {
                    day: latest.daily.number,
                    correct: latest.answers.filter((answer) => answer.isCorrect).length,
                  })
                }
                void refreshStats()
                navigate({ name: 'recap', id: session.sessionId }, { replace: true })
              }}
              onLeave={() => {
                void refreshStats()
                navigate({ name: session.daily ? 'today' : 'practice' })
              }}
            />
          ) : (
            <>
              <TopNav active={undefined} />
              <main id="main" tabIndex={-1}>
                <Recap
                  review={reviewOf(session)}
                  stats={stats}
                  busy={busy}
                  error={error}
                  practiceCount={filters.count}
                  practiceLocked={locked}
                  onAgain={() => void startPractice()}
                  onPractice={() => navigate({ name: 'practice' })}
                  onHome={() => navigate({ name: 'today' })}
                />
              </main>
            </>
          )
        }
      </SessionLoader>
    )
  }

  if (route.name === 'today') {
    return (
      <>
        <TopNav active="today" />
        <main id="main" tabIndex={-1}>
          <div className="flex min-h-[calc(100dvh-68px)] flex-col">
            <SunHero
              daily={daily}
              busy={busy}
              error={error ?? (daily ? null : dailyError)}
              onStart={() => void startDaily()}
              className="min-h-0 flex-1"
            >
              {returning && stats ? <ReturningPanel stats={stats} /> : null}
            </SunHero>
          </div>
          {returning === false ? (
            <Landing busy={busy} onStart={() => void startDaily()} onFilter={openPractice} />
          ) : null}
        </main>
      </>
    )
  }

  return (
    <>
      <TopNav active={route.name} />
      <main id="main" tabIndex={-1}>
        {route.name === 'practice' && locked ? (
          <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-5 py-10 sm:px-8 sm:py-14">
            <h1 className="font-serif text-4xl leading-tight font-medium tracking-tight text-balance text-ink">
              Practice is part of Pro.
            </h1>
            <p className="text-base leading-relaxed text-muted">
              Today's five stay free every day. Pro adds as many extra sessions as you want.
            </p>
            <ProOffer placement="practice" heading="MorningDiff Pro" />
          </div>
        ) : route.name === 'practice' ? (
          <Launcher
            filters={filters}
            mode={apiMode}
            busy={busy}
            error={error}
            onChange={setFilters}
            onStart={() => void startPractice()}
          />
        ) : (
          <ProgressScreen
            stats={stats}
            statsError={statsError}
            busy={busy}
            onStart={() => void startDaily()}
            onPractice={(language, category) => openPractice({ languages: [language], categories: [category] })}
            onRetry={refreshStats}
          />
        )}
      </main>
    </>
  )
}

const MISSING = 'missing'

/** Shows a session from memory, or fetches it after a reload or from a shared link. */
function SessionLoader({
  id,
  cached,
  onLoad,
  children,
}: {
  id: string
  cached: SessionStateResponse | undefined
  onLoad: (session: SessionStateResponse) => void
  children: (session: SessionStateResponse) => React.ReactNode
}) {
  const [failure, setFailure] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const hasCache = cached !== undefined
  const onLoadRef = useRef(onLoad)
  useEffect(() => {
    onLoadRef.current = onLoad
  }, [onLoad])

  useEffect(() => {
    if (hasCache) return
    let cancelled = false
    api.getSession(id).then(
      (session) => {
        if (!cancelled) onLoadRef.current(session)
      },
      (cause: unknown) => {
        if (cancelled) return
        const missing = cause instanceof ApiError && cause.code === 'SESSION_NOT_FOUND'
        setFailure(missing ? MISSING : formatApiError(cause))
      },
    )
    return () => {
      cancelled = true
    }
  }, [attempt, hasCache, id])

  // When a session is opened, a finished one goes to its recap and an unanswered one has no recap.
  // Checked once per mount, so the last answer of a live session still shows its reveal.
  const route = useRoute().route
  const checked = useRef(false)
  useEffect(() => {
    if (!cached || checked.current) return
    checked.current = true
    if (route.name === 'session' && isComplete(cached)) navigate({ name: 'recap', id }, { replace: true })
    if (route.name === 'recap' && cached.answers.length === 0) navigate({ name: 'session', id }, { replace: true })
  }, [cached, id, route.name])

  if (cached) return children(cached)
  return (
    <>
      <TopNav active={undefined} />
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-xl flex-col items-start gap-4 px-5 py-14 sm:px-8"
      >
        {failure ? (
          <>
            <Banner
              message={
                failure === MISSING
                  ? 'That session is not in this browser any more.'
                  : `That session could not be loaded. ${failure}`
              }
            />
            <div className="flex gap-3">
              {failure === MISSING ? null : (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setFailure(null)
                    setAttempt((count) => count + 1)
                  }}
                >
                  Try again
                </button>
              )}
              <button type="button" className="btn btn-primary" onClick={() => navigate({ name: 'today' })}>
                Go to Today
              </button>
            </div>
          </>
        ) : (
          <p className="text-sm text-muted">Loading your session…</p>
        )}
      </main>
    </>
  )
}

function ReturningPanel({ stats }: { stats: StatsResponse }) {
  const now = useNow(60_000)
  const title =
    stats.streak === 0
      ? 'Start a new streak today.'
      : stats.streak === 1
        ? '1-day streak'
        : `${stats.streak}-day streak`
  return (
    <>
      <p className="font-serif text-2xl font-medium tracking-tight text-ink">{title}</p>
      <WeekStrip stats={stats} now={now} />
    </>
  )
}
