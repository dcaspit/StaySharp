import { useMemo, useSyncExternalStore, type MouseEvent } from 'react'

/** The app's screens. A small hand-written router: the History API and five paths. */
export type Route =
  | { name: 'today' }
  | { name: 'practice' }
  | { name: 'progress' }
  | { name: 'session'; id: string }
  | { name: 'recap'; id: string }

const ID = '([A-Za-z0-9_-]{1,80})'
const SESSION_RE = new RegExp(`^/session/${ID}/?$`)
const RECAP_RE = new RegExp(`^/recap/${ID}/?$`)

export function parseRoute(pathname: string): Route | null {
  if (pathname === '/' || pathname === '') return { name: 'today' }
  if (pathname === '/practice' || pathname === '/practice/') return { name: 'practice' }
  if (pathname === '/progress' || pathname === '/progress/') return { name: 'progress' }
  const session = SESSION_RE.exec(pathname)
  if (session?.[1]) return { name: 'session', id: session[1] }
  const recap = RECAP_RE.exec(pathname)
  if (recap?.[1]) return { name: 'recap', id: recap[1] }
  return null
}

export function routePath(route: Route): string {
  switch (route.name) {
    case 'today':
      return '/'
    case 'practice':
      return '/practice'
    case 'progress':
      return '/progress'
    case 'session':
      return `/session/${encodeURIComponent(route.id)}`
    case 'recap':
      return `/recap/${encodeURIComponent(route.id)}`
  }
}

const CHANGE = 'md:navigate'

export function navigate(route: Route, options: { replace?: boolean } = {}): void {
  const path = routePath(route)
  if (path === window.location.pathname && !window.location.hash) return
  if (options.replace) window.history.replaceState(null, '', path)
  else window.history.pushState(null, '', path)
  window.dispatchEvent(new Event(CHANGE))
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('popstate', onChange)
  window.addEventListener(CHANGE, onChange)
  return () => {
    window.removeEventListener('popstate', onChange)
    window.removeEventListener(CHANGE, onChange)
  }
}

function currentPath(): string {
  return window.location.pathname
}

/** Old paths that still work. The caller replaces the URL with the canonical one. */
const ALIASES: Record<string, Route> = { '/streak': { name: 'progress' }, '/streak/': { name: 'progress' } }

/** The current route. An unknown path reads as Today; the caller replaces the URL when `known` is false. */
export function useRoute(): { route: Route; known: boolean } {
  const path = useSyncExternalStore(subscribe, currentPath)
  return useMemo(() => {
    const route = parseRoute(path)
    if (route) return { route, known: true }
    return { route: ALIASES[path] ?? { name: 'today' }, known: false }
  }, [path])
}

/** For `<a href>` links: plain left clicks stay in the app, modified clicks open normally. */
export function linkHandler(route: Route, before?: () => void) {
  return (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.defaultPrevented || event.button !== 0) return
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    before?.()
    navigate(route)
  }
}
