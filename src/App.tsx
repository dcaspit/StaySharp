import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { GuestExitDialog } from './components/GuestExitDialog'
import { PlayerHud } from './components/PlayerHud'
import { CAMPAIGN_TRACK, getRoomMeta, loadRoom } from './data/dungeons'
import { computeCharacterStats } from './engine/characterStats'
import { getCloudUiState } from './engine/cloudAuth'
import { requiresFullEdition } from './engine/entitlement'
import { isGuestPlayer, shouldWarnGuestLeave, startGuestPlay } from './engine/guestIdentity'
import { activeStreak, getPlayerProgress } from './engine/progression'
import { loadSaveState, persistSaveState } from './engine/storage'
import { GameContext, chime, preference, remember, type Route } from './game'
import LandingPage from './components/LandingPage'
import type { QuestNode } from './types/rpg'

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
  const progress = useMemo(() => getPlayerProgress(save, CAMPAIGN_TRACK), [save])
  const stats = useMemo(() => computeCharacterStats(save, progress.level), [save, progress.level])
  const [route, setRoute] = useState(currentRoute)
  const [guestExit, setGuestExit] = useState(false)
  const mounted = useRef(false)
  const saveRef = useRef(save)
  const roomId = route.startsWith('room/') ? route.slice(5) : ''
  const meta = roomId ? getRoomMeta(roomId) : undefined
  const paywalled = Boolean(meta && requiresFullEdition(meta.id))
  const unlocked = Boolean(meta && progress.unlockedNodeIds.has(meta.id) && !paywalled)
  const [node, setNode] = useState<QuestNode>()
  const home = route === 'home'

  useEffect(() => {
    if (!unlocked || !meta) return
    let live = true
    void loadRoom(meta.id).then((room) => {
      if (live) setNode(room)
    })
    return () => {
      live = false
    }
  }, [unlocked, meta])

  useLayoutEffect(() => {
    saveRef.current = save
    const success = persistSaveState(save)
    if (success !== saved) queueMicrotask(() => setSaved(success))
  }, [save, saved])
  useEffect(() => {
    let live = true
    void import('./engine/cloudSession.ts').then((mod) => {
      if (!live) return
      void mod.startCloudSession({
        readSave: () => saveRef.current,
        writeSave: (next) => update(next),
      })
    })
    return () => {
      live = false
    }
  }, [])
  useEffect(() => {
    if (home) return
    void startGuestPlay()
  }, [home])
  useEffect(() => {
    if (home) return
    function onLeave(event: BeforeUnloadEvent) {
      if (!shouldWarnGuestLeave(getCloudUiState().kind, saveRef.current)) return
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', onLeave)
    return () => window.removeEventListener('beforeunload', onLeave)
  }, [home])
  useEffect(() => {
    void import('./engine/cloudSession.ts').then((mod) => {
      if (!mod.isApplyingRemoteSave()) mod.queueCloudSave(save)
    })
  }, [save])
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
    if (paywalled && route.startsWith('room/')) {
      document.title = 'Guild Pass · DevRealm'
      window.scrollTo(0, 0)
      if (moveFocus) document.getElementById('main')?.focus({ preventScroll: true })
      return
    }
    if ((!meta || !unlocked) && (route.startsWith('room/') || (route === 'path' && location.pathname !== '/rooms'))) {
      queueMicrotask(() => go('path', true))
      return
    }
    document.title =
      (meta?.title ?? (route === 'path' ? 'Dungeon rooms' : route[0].toUpperCase() + route.slice(1))) +
      ' · DevRealm'
    window.scrollTo(0, 0)
    if (moveFocus) document.getElementById('main')?.focus({ preventScroll: true })
  }, [route, meta, unlocked, go, home, paywalled])
  function toggleSound() {
    remember('sound', !sound)
    setSound(!sound)
    if (!sound) chime('hit')
  }
  const requestLanding = useCallback(() => {
    if (isGuestPlayer(getCloudUiState().kind)) {
      setGuestExit(true)
      return
    }
    go('home')
  }, [go])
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
        requestLanding,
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
          <main id="main" className={meta && unlocked ? 'arena' : 'page'} tabIndex={-1}>
            {!saved && (
              <p role="alert" className="bad">
                Browser storage unavailable. Keep this tab open to retain progress.
              </p>
            )}
            <Suspense fallback={<p role="status">Loading {meta?.title ?? route}…</p>}>
              {meta && unlocked ? (
                node && node.id === meta.id ? (
                  <QuestArena key={node.id} node={node} />
                ) : (
                  <p role="status">Loading {meta.title}…</p>
                )
              ) : paywalled || route === 'path' ? (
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
          {guestExit && (
            <GuestExitDialog
              close={() => setGuestExit(false)}
              leave={() => {
                setGuestExit(false)
                go('home')
              }}
            />
          )}
        </>
      )}
    </GameContext.Provider>
  )
}
