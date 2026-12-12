import { useCallback, useEffect, useState } from 'react'
import { api, apiMode } from './api/index.ts'
import type {
  Category,
  CreateSessionRequest,
  CreateSessionResponse,
  Language,
  QuestionKind,
  SessionLength,
  StatsResponse,
} from './api/types.ts'
import { PRODUCT_NAME } from './components/Brand.tsx'
import { SunHero } from './components/SunHero.tsx'
import { TopNav, type AppTab } from './components/TopNav.tsx'
import { formatApiError } from './lib/format.ts'
import type { SessionReview } from './lib/review.ts'
import { Landing } from './screens/Landing.tsx'
import { Launcher } from './screens/Launcher.tsx'
import { Recap } from './screens/Recap.tsx'
import { SessionScreen } from './screens/Session.tsx'
import { StreakScreen } from './screens/Streak.tsx'

type View =
  | { name: 'tabs' }
  | {
      name: 'session'
      session: CreateSessionResponse
      request: CreateSessionRequest
      startedAt: number
      drill: boolean
      returnTab: AppTab
    }
  | { name: 'recap'; review: SessionReview }

export default function App() {
  const [view, setView] = useState<View>({ name: 'tabs' })
  const [tab, setTab] = useState<AppTab>('today')
  const [stats, setStats] = useState<StatsResponse | null>(null)
  const [statsError, setStatsError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [count, setCount] = useState<SessionLength>(5)
  const [languages, setLanguages] = useState<Language[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [formats, setFormats] = useState<QuestionKind[]>([])

  const refreshStats = useCallback(() => {
    return api.getStats().then(
      (next) => {
        setStats(next)
        setStatsError(null)
      },
      (cause: unknown) => {
        setStatsError(formatApiError(cause))
      },
    )
  }, [])

  useEffect(() => {
    let cancelled = false
    void api.getStats().then(
      (next) => {
        if (cancelled) return
        setStats(next)
        setStatsError(null)
      },
      (cause: unknown) => {
        if (cancelled) return
        setStatsError(formatApiError(cause))
      },
    )
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const title =
      view.name === 'session'
        ? `${PRODUCT_NAME} · Session`
        : view.name === 'recap'
          ? `${PRODUCT_NAME} · Recap`
          : tab === 'practice'
            ? `${PRODUCT_NAME} · Practice`
            : tab === 'streak'
              ? `${PRODUCT_NAME} · Streak`
              : PRODUCT_NAME
    document.title = title
    window.scrollTo(0, 0)
  }, [view, tab])

  function selectTab(next: AppTab) {
    setError(null)
    setTab(next)
    setView({ name: 'tabs' })
  }

  function openPractice(filter?: { languages?: Language[]; categories?: Category[] }) {
    if (filter) {
      setLanguages(filter.languages ?? [])
      setCategories(filter.categories ?? [])
      setFormats([])
    }
    setError(null)
    setTab('practice')
    setView({ name: 'tabs' })
  }

  async function start(request: CreateSessionRequest, drill: boolean, returnTab: AppTab) {
    setBusy(true)
    setError(null)
    try {
      const session = await api.createSession(request)
      setView({ name: 'session', session, request, startedAt: Date.now(), drill, returnTab })
    } catch (cause) {
      setError(formatApiError(cause))
    } finally {
      setBusy(false)
    }
  }

  function startToday() {
    setTab('today')
    void start({ count: 5 }, true, 'today')
  }

  function startPractice() {
    void start(
      {
        count,
        ...(languages.length > 0 ? { languages } : {}),
        ...(categories.length > 0 ? { categories } : {}),
        ...(formats.length > 0 ? { formats } : {}),
      },
      false,
      'practice',
    )
  }

  const showNav = view.name !== 'session'

  return (
    <>
      {view.name === 'tabs' && tab === 'today' ? (
        <div className="flex min-h-dvh flex-col">
          <TopNav active="today" onSelect={selectTab} />
          <SunHero busy={busy} error={error} onStart={startToday} className="min-h-0 flex-1" />
        </div>
      ) : null}
      {view.name === 'tabs' && tab === 'today' ? (
        <Landing busy={busy} onStart={startToday} onFilter={openPractice} />
      ) : null}

      {showNav && !(view.name === 'tabs' && tab === 'today') ? (
        <TopNav active={view.name === 'tabs' ? tab : undefined} onSelect={selectTab} />
      ) : null}

      {view.name === 'tabs' && tab === 'practice' ? (
        <Launcher
          count={count}
          languages={languages}
          categories={categories}
          formats={formats}
          mode={apiMode}
          busy={busy}
          error={error}
          onCount={setCount}
          onLanguages={setLanguages}
          onCategories={setCategories}
          onFormats={setFormats}
          onStart={startPractice}
          onEdit={() => setError(null)}
        />
      ) : null}

      {view.name === 'tabs' && tab === 'streak' ? (
        <StreakScreen
          stats={stats}
          statsError={statsError}
          busy={busy}
          onStart={startToday}
          onPractice={(language, category) => openPractice({ languages: [language], categories: [category] })}
          onRetry={refreshStats}
        />
      ) : null}

      {view.name === 'session' ? (
        <SessionScreen
          session={view.session}
          request={view.request}
          startedAt={view.startedAt}
          drill={view.drill}
          onAbandon={() => {
            setError(null)
            setTab(view.returnTab)
            setView({ name: 'tabs' })
            void refreshStats()
          }}
          onComplete={(review) => {
            setError(null)
            setView({ name: 'recap', review })
            void refreshStats()
          }}
        />
      ) : null}

      {view.name === 'recap' ? (
        <Recap
          review={view.review}
          busy={busy}
          error={error}
          onHome={() => selectTab('today')}
          onAgain={() => void start(view.review.request, view.review.drill, view.review.drill ? 'today' : 'practice')}
        />
      ) : null}
    </>
  )
}
