import { beforeEach, describe, expect, it } from 'vitest'
import { createInitialSaveState, SAVE_STORAGE_KEY } from './storage.ts'
import {
  GUEST_COOKIE_MAX_AGE,
  GUEST_COOKIE_NAME,
  ensureGuestCookie,
  hasGuestCookie,
  hasGuestProgress,
  isGuestPlayer,
  isPermanentAccount,
  isReturningGuest,
  landingEnterLabel,
  readGuestId,
  shouldWarnGuestLeave,
  startGuestPlay,
} from './guestIdentity.ts'

function clearGuestCookie() {
  document.cookie = `${GUEST_COOKIE_NAME}=; Path=/; Max-Age=0`
}

describe('guest browser identity', () => {
  beforeEach(() => {
    localStorage.clear()
    clearGuestCookie()
  })

  it('writes a persistent guest cookie without touching dungeon save keys', async () => {
    localStorage.setItem(SAVE_STORAGE_KEY, '{"keep":true}')
    localStorage.setItem('devrealm.save.v1', 'old campaign')
    const id = ensureGuestCookie()
    expect(id).toMatch(/^[A-Za-z0-9_-]{8,80}$/)
    expect(readGuestId()).toBe(id)
    expect(hasGuestCookie()).toBe(true)
    expect(document.cookie).toContain(`${GUEST_COOKIE_NAME}=`)
    expect(GUEST_COOKIE_MAX_AGE).toBeGreaterThan(60 * 60 * 24 * 30)
    expect(ensureGuestCookie()).toBe(id)
    expect(localStorage.getItem(SAVE_STORAGE_KEY)).toBe('{"keep":true}')
    expect(localStorage.getItem('devrealm.save.v1')).toBe('old campaign')
    expect(localStorage.getItem('devrealm.account.v1')).toBeNull()
  })

  it('starts local guest play when cloud auth is unset', async () => {
    const started = await startGuestPlay()
    expect(started.localOnly).toBe(true)
    expect(readGuestId()).toBe(started.guestId)
  })

  it('treats GitHub and other linked accounts as permanent', () => {
    expect(isPermanentAccount('github')).toBe(true)
    expect(isPermanentAccount('google')).toBe(true)
    expect(isPermanentAccount('account')).toBe(true)
    expect(isGuestPlayer('guest')).toBe(true)
    expect(isGuestPlayer('local')).toBe(true)
    expect(isGuestPlayer('github')).toBe(false)
  })

  it('warns only guests who already have rooms, XP, or drafts', () => {
    const empty = createInitialSaveState()
    expect(hasGuestProgress(empty)).toBe(false)
    expect(shouldWarnGuestLeave('guest', empty)).toBe(false)
    expect(shouldWarnGuestLeave('guest', { ...empty, xp: 100 })).toBe(true)
    expect(shouldWarnGuestLeave('local', { ...empty, completedNodeIds: ['first-gate'] })).toBe(true)
    expect(shouldWarnGuestLeave('guest', { ...empty, codeDrafts: { 'first-gate': 'move("right");' } })).toBe(
      true,
    )
    expect(shouldWarnGuestLeave('github', { ...empty, xp: 100 })).toBe(false)
  })

  it('labels the landing CTA from identity state', () => {
    expect(landingEnterLabel({ permanent: false, returning: false })).toBe('Start as Guest')
    expect(landingEnterLabel({ permanent: false, returning: true })).toBe('Continue as Guest')
    expect(landingEnterLabel({ permanent: true, returning: true })).toBe('Continue to Dungeon')
    expect(isReturningGuest({ cookie: '' })).toBe(false)
    document.cookie = `${GUEST_COOKIE_NAME}=guestcookie1; Path=/; SameSite=Lax`
    expect(isReturningGuest({})).toBe(true)
  })
})
