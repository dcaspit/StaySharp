import type { CloudKind } from './cloudTypes.ts'
import type { PlayerSaveState } from '../types/rpg.ts'

export const GUEST_COOKIE_NAME = 'devrealm_guest_id'
export const GUEST_COOKIE_MAX_AGE = 60 * 60 * 24 * 365
export const GUEST_EVENT = 'devrealm-guest'

const GUEST_ID_PATTERN = /^[A-Za-z0-9_-]{8,80}$/

function cookieSource() {
  return typeof document === 'undefined' ? '' : document.cookie
}

export function readGuestId(cookie = cookieSource()) {
  const parts = cookie.split(';')
  for (const part of parts) {
    const [rawName, ...rest] = part.trim().split('=')
    if (rawName !== GUEST_COOKIE_NAME) continue
    const value = decodeURIComponent(rest.join('=') || '')
    return GUEST_ID_PATTERN.test(value) ? value : ''
  }
  return ''
}

export function hasGuestCookie(cookie = cookieSource()) {
  return Boolean(readGuestId(cookie))
}

function writeGuestCookie(id: string) {
  if (typeof document === 'undefined') return
  document.cookie = `${GUEST_COOKIE_NAME}=${encodeURIComponent(id)}; Path=/; SameSite=Lax; Max-Age=${GUEST_COOKIE_MAX_AGE}`
}

function createGuestId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const bytes = new Uint8Array(16)
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') crypto.getRandomValues(bytes)
  else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256)
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export function ensureGuestCookie() {
  const existing = readGuestId()
  if (existing) return existing
  const id = createGuestId()
  writeGuestCookie(id)
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(GUEST_EVENT))
  return id
}

export function isPermanentAccount(kind: CloudKind) {
  return kind === 'github' || kind === 'google' || kind === 'account'
}

export function isGuestPlayer(kind: CloudKind) {
  return !isPermanentAccount(kind)
}

export function hasGuestProgress(save: PlayerSaveState) {
  return save.completedNodeIds.length > 0 || save.xp > 0 || Object.keys(save.codeDrafts).length > 0
}

export function shouldWarnGuestLeave(kind: CloudKind, save: PlayerSaveState) {
  return isGuestPlayer(kind) && hasGuestProgress(save)
}

export function landingEnterLabel(options: { permanent: boolean; returning: boolean }) {
  if (options.permanent) return 'Continue to Dungeon'
  if (options.returning) return 'Continue as Guest'
  return 'Start as Guest'
}

export function isReturningGuest(options: {
  cookie?: string
  save?: PlayerSaveState
  kind?: CloudKind
  userId?: string | null
}) {
  if (hasGuestCookie(options.cookie)) return true
  if (options.save && hasGuestProgress(options.save)) return true
  if (options.kind === 'guest' && options.userId) return true
  return false
}

export async function startGuestPlay() {
  const guestId = ensureGuestCookie()
  const { isSupabaseConfigured } = await import('./supabaseConfig.ts')
  if (!isSupabaseConfigured()) return { guestId, localOnly: true as const }
  const { ensureGuestSession } = await import('./cloudAuth.ts')
  await ensureGuestSession()
  return { guestId, localOnly: false as const }
}
