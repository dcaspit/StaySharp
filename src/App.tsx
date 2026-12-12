import { useCallback, useEffect, useState } from 'react'
import { api, apiMode } from './api/index.ts'
import type { CreateSessionRequest, CreateSessionResponse, StatsResponse } from './api/types.ts'
import { formatApiError } from './lib/format.ts'
import type { SessionReview } from './lib/review.ts'
import { PRODUCT_NAME } from './components/Brand.tsx'
import { Launcher } from './screens/Launcher.tsx'
import { Recap } from './screens/Recap.tsx'
import { SessionScreen } from './screens/Session.tsx'

type View =
  | { name: 'home' }
  | { name: 'session'; session: CreateSessionResponse; request: CreateSessionRequest; startedAt: number }
  | { name: 'recap'; review: SessionReview }

export default function App() {
  const [view, setView] = useState<View>({ name: 'home' })
  const [stats, setStats] = useState<StatsResponse | null>(null)
  const [statsError, setStatsError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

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
          : PRODUCT_NAME
    document.title = title
    window.scrollTo(0, 0)
  }, [view])

  async function start(request: CreateSessionRequest) {
    setBusy(true)
    setError(null)
    try {
      const session = await api.createSession(request)
      setView({ name: 'session', session, request, startedAt: Date.now() })
    } catch (cause) {
      setError(formatApiError(cause))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main>
      {view.name === 'home' ? (
        <Launcher
          stats={stats}
          statsError={statsError}
          mode={apiMode}
          busy={busy}
          error={error}
          onStart={(request) => void start(request)}
          onEdit={() => setError(null)}
        />
      ) : null}
      {view.name === 'session' ? (
        <SessionScreen
          session={view.session}
          request={view.request}
          startedAt={view.startedAt}
          onAbandon={() => {
            setError(null)
            setView({ name: 'home' })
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
          onHome={() => {
            setError(null)
            setView({ name: 'home' })
            void refreshStats()
          }}
          onAgain={() => void start(view.review.request)}
        />
      ) : null}
    </main>
  )
}
