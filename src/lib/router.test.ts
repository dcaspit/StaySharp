import { describe, expect, it } from 'vitest'
import { parseRoute, routePath, type Route } from './router.ts'

describe('router', () => {
  it('round-trips every route', () => {
    const routes: Route[] = [
      { name: 'today' },
      { name: 'practice' },
      { name: 'progress' },
      { name: 'session', id: 'ses_0123abcd' },
      { name: 'recap', id: 'ses_0123abcd' },
    ]
    for (const route of routes) expect(parseRoute(routePath(route))).toEqual(route)
  })

  it('accepts a trailing slash and rejects unknown paths', () => {
    expect(parseRoute('/practice/')).toEqual({ name: 'practice' })
    expect(parseRoute('/session/')).toBeNull()
    expect(parseRoute('/session/a/b')).toBeNull()
    expect(parseRoute('/nope')).toBeNull()
    expect(parseRoute('/streak')).toBeNull()
  })
})
