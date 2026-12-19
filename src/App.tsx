import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { PlayerHud } from './components/PlayerHud'
import { DEFAULT_TRACK as track } from './data/tracks'
import { computeCharacterStats } from './engine/characterStats'
import { activeStreak, getPlayerProgress } from './engine/progression'
import { loadSaveState, persistSaveState } from './engine/storage'
import { GameContext, chime, preference, remember, type Route } from './game'
import LandingPage from './components/LandingPage'

const QuestArena = lazy(() => import('./components/QuestArena'))
const WorldMap = lazy(() => import('./components/WorldMap').then((mod) => ({ default: mod.WorldMap })))
const CharacterPage = lazy(() => import('./components/CharacterPage'))
const BossVictoryCard = lazy(() => import('./components/BossVictoryCard'))

function currentRoute(): Route {
  const path = location.pathname.slice(1)
  if (!path || path === 'home') return 'home'
  if (path === 'character' || path === 'inventory' || path === 'settings') return path
  if (path === 'rooms') return 'path'
  if (path.startsWith('room/')) return `room/${path.slice(5)}`
  return 'path'
}

function routeUrl(route: Route) {
  if (route === 'home') return '/'
  if (route === 'path') return '/rooms'
  return '/' + route
}

export function App() {
  const [save, update] = useState(() => {
    const state = loadSaveState()
    return { ...state, streakDays: activeStreak(state) }
  })
  const [saved, setSaved] = useState(true)
  const [victory, setVictory] = useState(false)
  const [sound, setSound] = useState(() => preference('sound'))
  const progress = useMemo(() => getPlayerProgress(save, track), [save])
  const stats = useMemo(() => computeCharacterStats(save, progress.level), [save, progress.level])
  const [route, setRoute] = useState(currentRoute)
  const mounted = useRef(false)
  const node = track.nodes.find((n) => route === 'room/' + n.id && progress.unlockedNodeIds.has(n.id))
  const home = route === 'home'

  useLayoutEffect(() => {
    const success = persistSaveState(save)
    if (success !== saved) queueMicrotask(() => setSaved(success))
  }, [save, saved])
  const go = useCallback(
    (next: Route, replace = false) => {
      if (next !== route || replace) {
        if (!replace) history.replaceState({ scrollY: window.scrollY }, '')
        history[replace ? 'replaceState' : 'pushState'](null, '', routeUrl(next))
      }
      setRoute(next)
      setVictory(false)
      window.scrollTo(0, 0)
    },
    [route],
  )
  useEffect(() => {
    history.scrollRestoration = 'manual'
    function back(e: PopStateEvent) {
      setRoute(currentRoute())
      setVictory(false)
      const y = e.state?.scrollY
      if (y) requestAnimationFrame(() => window.scrollTo(0, y))
    }
    function checkDay() {
      if (!document.hidden)
        update((s) => {
          const days = activeStreak(s)
          return days === s.streakDays ? s : { ...s, streakDays: days }
        })
    }
    document.addEventListener('visibilitychange', checkDay)
    window.addEventListener('popstate', back)
    return () => {
      document.removeEventListener('visibilitychange', checkDay)
      window.removeEventListener('popstate', back)
    }
  }, [])
  useLayoutEffect(() => {
    const moveFocus = mounted.current
    mounted.current = true
    if (home) {
      document.title = 'DevRealm: TypeScript Dungeon'
      window.scrollTo(0, 0)
      if (moveFocus) document.getElementById('main')?.focus({ preventScroll: true })
      return
    }
    if (!node && (route.startsWith('room/') || (route === 'path' && location.pathname !== '/rooms'))) {
      queueMicrotask(() => go('path', true))
      return
    }
    document.title =
      (node?.title ?? (route === 'path' ? 'Dungeon rooms' : route[0].toUpperCase() + route.slice(1))) +
      ' · DevRealm'
    window.scrollTo(0, 0)
    if (moveFocus) document.getElementById('main')?.focus({ preventScroll: true })
  }, [route, node, go, home])
  function toggleSound() {
    remember('sound', !sound)
    setSound(!sound)
    if (!sound) chime('hit')
  }
  return (
    <GameContext.Provider
      value={{
        save,
        update,
        progress,
        stats,
        route,
        go,
        sound,
        saved,
        toggleSound,
        play: (effect) => {
          if (sound) chime(effect)
        },
        showVictory: () => setVictory(true),
      }}
    >
      <a href="#main" className="skip">
        Skip to content
      </a>
      {home ? (
        <LandingPage />
      ) : (
        <>
          <PlayerHud />
          <main id="main" className={node ? 'arena' : 'page'} tabIndex={-1}>
            {!saved && (
              <p role="alert" className="bad">
                Browser storage unavailable. Keep this tab open to retain progress.
              </p>
            )}
            <Suspense fallback={<p role="status">Loading {node?.title ?? route}…</p>}>
              {node ? (
                <QuestArena key={node.id} node={node} />
              ) : route === 'path' ? (
                <WorldMap />
              ) : (
                <CharacterPage key={route} />
              )}
            </Suspense>
            {victory && (
              <Suspense fallback={<p role="status">Preparing victory card…</p>}>
                <BossVictoryCard close={() => setVictory(false)} />
              </Suspense>
            )}
          </main>
        </>
      )}
    </GameContext.Provider>
  )
}
