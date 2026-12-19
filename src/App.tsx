import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { PlayerHud } from './components/PlayerHud'
import { WorldMap } from './components/WorldMap'
import { DEFAULT_TRACK as track } from './data/tracks'
import { computeCharacterStats } from './engine/characterStats'
import { activeStreak, getPlayerProgress } from './engine/progression'
import { loadSaveState, persistSaveState } from './engine/storage'
import { GameContext, chime, preference, remember, type Route } from './game'

import QuestArena from './components/QuestArena'
const CharacterPage = lazy(() => import('./components/CharacterPage'))
const BossVictoryCard = lazy(() => import('./components/BossVictoryCard'))

function currentRoute(current: string | null): Route {
  const path = location.pathname.slice(1)
  if (path === 'character' || path === 'inventory' || path === 'settings') return path
  if (!path && current) return `room/${current}`
  if (path.startsWith('room/')) return `room/${path.slice(5)}`
  return 'path'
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
  const [route, setRoute] = useState(() => currentRoute(progress.currentNodeId))
  const node = track.nodes.find((n) => route === 'room/' + n.id && progress.unlockedNodeIds.has(n.id))

  useLayoutEffect(() => {
    const success = persistSaveState(save)
    if (success !== saved) queueMicrotask(() => setSaved(success))
  }, [save, saved])
  const go = useCallback(
    (next: Route, replace = false) => {
      if (next !== route || replace) {
        if (!replace) history.replaceState({ scrollY: window.scrollY }, '')
        history[replace ? 'replaceState' : 'pushState'](null, '', next === 'path' ? '/rooms' : '/' + next)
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
      setRoute(currentRoute(progress.currentNodeId))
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
  }, [progress.currentNodeId])
  useLayoutEffect(() => {
    if (node && location.pathname === '/') history.replaceState(null, '', '/' + route)
    if (!node && (route.startsWith('room/') || (route === 'path' && location.pathname !== '/rooms'))) {
      queueMicrotask(() => go('path', true))
      return
    }
    document.title =
      (node?.title ?? (route === 'path' ? 'Dungeon rooms' : route[0].toUpperCase() + route.slice(1))) +
      ' · DevRealm'
    window.scrollTo(0, 0)
    document.getElementById('main')?.focus({ preventScroll: true })
  }, [route, node, go])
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
    </GameContext.Provider>
  )
}
