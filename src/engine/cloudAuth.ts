import { ACCOUNT_EVENT, normalizeHandle, validateHandle } from './account.ts'
import { getCloudClient } from './supabaseClient.ts'
import { isSupabaseConfigured } from './supabaseConfig.ts'
import type { CloudClient, CloudError, CloudKind, CloudSession, CloudUiState, OAuthProvider, SyncStatus } from './cloudTypes.ts'

export const CLOUD_EVENT = 'devrealm-cloud'
const PENDING_PROVIDER_KEY = 'devrealm.oauth.provider'

const localState: CloudUiState = {
  configured: false,
  kind: 'local',
  userId: null,
  handle: '',
  sync: 'local',
  message: 'Progress stays in this browser.',
}

function initialCloudState(): CloudUiState {
  if (!isSupabaseConfigured()) return { ...localState }
  return {
    configured: true,
    kind: 'guest',
    userId: null,
    handle: '',
    sync: 'connecting',
    message: 'Connecting cloud session…',
  }
}

let uiState: CloudUiState = initialCloudState()

export function getCloudUiState() {
  return uiState
}

export function publishCloudState(patch: Partial<CloudUiState>) {
  uiState = { ...uiState, ...patch }
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(CLOUD_EVENT))
  return uiState
}

export function resetCloudAuthForTests() {
  uiState = initialCloudState()
  try {
    sessionStorage.removeItem(PENDING_PROVIDER_KEY)
  } catch {
    /* ignore */
  }
}

function emitHandle() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(ACCOUNT_EVENT))
}

export function currentCloudHandle() {
  return uiState.handle
}

function errorText(error: CloudError | null | undefined) {
  return `${error?.code ?? ''} ${error?.message ?? ''}`.toLowerCase()
}

export function isIdentityAlreadyLinked(error: CloudError | null | undefined) {
  const text = errorText(error)
  return (
    text.includes('identity_already_exists') ||
    text.includes('already linked') ||
    text.includes('identity is already')
  )
}

export function readOAuthCallbackError(href = typeof location === 'undefined' ? '' : location.href) {
  if (!href) return { code: '', description: '' }
  try {
    const url = new URL(href)
    const hash = new URLSearchParams(url.hash.replace(/^#/, ''))
    return {
      code: url.searchParams.get('error_code') || hash.get('error_code') || url.searchParams.get('error') || hash.get('error') || '',
      description: url.searchParams.get('error_description') || hash.get('error_description') || '',
    }
  } catch {
    return { code: '', description: '' }
  }
}

export function kindFromSession(session: CloudSession | null): CloudKind {
  if (!session) return 'local'
  if (session.user.is_anonymous) return 'guest'
  const providers = [
    session.user.app_metadata?.provider,
    ...(session.user.identities ?? []).map((identity) => identity.provider),
  ]
    .filter((value): value is string => Boolean(value))
    .map((value) => value.toLowerCase())
  if (providers.includes('google')) return 'google'
  if (providers.includes('github')) return 'github'
  return 'account'
}

function redirectTo() {
  if (typeof window === 'undefined') return undefined
  return window.location.origin + window.location.pathname
}

function rememberProvider(provider: OAuthProvider) {
  try {
    sessionStorage.setItem(PENDING_PROVIDER_KEY, provider)
  } catch {
    /* ignore */
  }
}

export function takePendingProvider(): OAuthProvider | null {
  try {
    const value = sessionStorage.getItem(PENDING_PROVIDER_KEY)
    sessionStorage.removeItem(PENDING_PROVIDER_KEY)
    return value === 'google' || value === 'github' ? value : null
  } catch {
    return null
  }
}

function friendlyAuthError(error: CloudError | null | undefined, fallback: string) {
  const text = errorText(error)
  if (text.includes('anonymous') && (text.includes('disabled') || text.includes('not enabled')))
    return 'Guest cloud sessions are turned off. Progress stays in this browser.'
  if (text.includes('provider is not enabled')) return 'That sign-in provider is not enabled yet.'
  return error?.message || fallback
}

export async function ensureGuestSession(client?: CloudClient | null) {
  const supabase = client ?? (await getCloudClient())
  if (!supabase) {
    publishCloudState({ ...localState, configured: isSupabaseConfigured() })
    return { ok: true as const, session: null, localOnly: true as const }
  }

  publishCloudState({
    configured: true,
    sync: 'connecting',
    message: 'Connecting cloud session…',
  })

  const existing = await supabase.auth.getSession()
  if (existing.data.session) {
    const kind = kindFromSession(existing.data.session)
    publishCloudState({
      configured: true,
      kind,
      userId: existing.data.session.user.id,
      sync: 'ready',
      message:
        kind === 'guest'
          ? 'Playing as a guest. Link GitHub to keep rooms, XP, and gear synced across devices.'
          : 'Signed in.',
    })
    return { ok: true as const, session: existing.data.session, localOnly: false as const }
  }

  const anonymous = await supabase.auth.signInAnonymously()
  if (anonymous.error || !anonymous.data.session) {
    publishCloudState({
      configured: true,
      kind: 'local',
      userId: null,
      sync: 'offline',
      message: friendlyAuthError(anonymous.error, 'Cloud guest session unavailable. Progress stays in this browser.'),
    })
    return { ok: false as const, session: null, localOnly: true as const, error: anonymous.error }
  }

  publishCloudState({
    configured: true,
    kind: 'guest',
    userId: anonymous.data.session.user.id,
    sync: 'ready',
    message: 'Playing as a guest. Link GitHub to keep rooms, XP, and gear synced across devices.',
  })
  return { ok: true as const, session: anonymous.data.session, localOnly: false as const }
}

export async function continueWithProvider(provider: OAuthProvider, client?: CloudClient | null) {
  const supabase = client ?? (await getCloudClient())
  if (!supabase) return { ok: false as const, error: 'Cloud sign-in is not configured.' }

  rememberProvider(provider)
  const session = (await supabase.auth.getSession()).data.session
  const options = { redirectTo: redirectTo() }

  if (session?.user.is_anonymous) {
    const linked = await supabase.auth.linkIdentity({ provider, options })
    if (!linked.error) return { ok: true as const, redirected: true as const }
    if (!isIdentityAlreadyLinked(linked.error)) {
      return { ok: false as const, error: friendlyAuthError(linked.error, 'Could not link that account.') }
    }
  }

  const signed = await supabase.auth.signInWithOAuth({ provider, options })
  if (signed.error) return { ok: false as const, error: friendlyAuthError(signed.error, 'Could not start sign-in.') }
  return { ok: true as const, redirected: true as const }
}

export async function recoverLinkedIdentityConflict(client?: CloudClient | null) {
  const callback = readOAuthCallbackError()
  if (!isIdentityAlreadyLinked({ message: `${callback.code} ${callback.description}` })) return false
  const provider = takePendingProvider()
  if (!provider) return false
  const supabase = client ?? (await getCloudClient())
  if (!supabase) return false
  await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: redirectTo() } })
  return true
}

export async function signOutToGuest(client?: CloudClient | null) {
  const supabase = client ?? (await getCloudClient())
  if (!supabase) return { ok: true as const }
  const signedOut = await supabase.auth.signOut()
  if (signedOut.error) return { ok: false as const, error: signedOut.error.message }
  publishCloudState({ handle: '', kind: 'local', userId: null })
  emitHandle()
  return ensureGuestSession(supabase)
}

function uniqueHandleError(error: CloudError | null) {
  const text = errorText(error)
  return text.includes('23505') || text.includes('duplicate') || text.includes('unique')
}

export async function loadProfileHandle(userId: string, client?: CloudClient | null) {
  const supabase = client ?? (await getCloudClient())
  if (!supabase) return ''
  const existing = await supabase.from('profiles').select('handle').eq('id', userId).maybeSingle()
  const row = existing.data as { handle?: string | null } | null
  if (!row) {
    await supabase.from('profiles').insert({ id: userId })
    publishCloudState({ handle: '' })
    emitHandle()
    return ''
  }
  const handle = typeof row.handle === 'string' ? row.handle : ''
  publishCloudState({ handle })
  emitHandle()
  return handle
}

export async function updateProfileHandle(handleInput: string, client?: CloudClient | null) {
  const handleError = validateHandle(handleInput)
  if (handleError) return { ok: false as const, error: handleError }
  const handle = normalizeHandle(handleInput)
  const supabase = client ?? (await getCloudClient())
  const userId = uiState.userId
  if (!supabase || !userId) return { ok: false as const, error: 'Start a guest session or link GitHub before saving a handle.' }

  const saved = await supabase.from('profiles').upsert({ id: userId, handle }, { onConflict: 'id' })
  if (saved.error) {
    if (uniqueHandleError(saved.error)) return { ok: false as const, error: 'That handle is already taken.' }
    return { ok: false as const, error: saved.error.message || 'Could not save that handle.' }
  }

  publishCloudState({ handle })
  emitHandle()
  return { ok: true as const, handle }
}

export function setSyncStatus(sync: SyncStatus, message?: string) {
  publishCloudState(message ? { sync, message } : { sync })
}
