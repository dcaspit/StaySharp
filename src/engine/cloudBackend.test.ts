import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ACCOUNT_STORAGE_KEY } from './account.ts'
import {
  continueWithProvider,
  ensureGuestSession,
  getCloudUiState,
  isIdentityAlreadyLinked,
  loadProfileHandle,
  resetCloudAuthForTests,
  signOutToGuest,
  updateProfileHandle,
} from './cloudAuth.ts'
import { fetchCloudSave, reconcileAndSyncSave, upsertCloudSave } from './cloudSave.ts'
import { resetCloudSessionForTests, startCloudSession } from './cloudSession.ts'
import { mergePlayerSaves, reconcileSaves } from './saveMerge.ts'
import { createInitialSaveState, persistSaveState, SAVE_STORAGE_KEY } from './storage.ts'
import { resetCloudClientForTests, setCloudClientForTests } from './supabaseClient.ts'
import { isSupabaseConfigured, readSupabaseConfig } from './supabaseConfig.ts'
import type { CloudClient, CloudSession, CloudUser } from './cloudTypes.ts'
import type { PlayerSaveState } from '../types/rpg.ts'

interface FakeStore {
  session: CloudSession | null
  profiles: Map<string, { id: string; handle: string | null }>
  saves: Map<string, PlayerSaveState>
  anonymousEnabled: boolean
  takenHandles: Set<string>
  linkError: { message: string; code?: string } | null
  oauthCalls: string[]
  linkCalls: string[]
}

function guestUser(id = 'guest-1'): CloudUser {
  return { id, is_anonymous: true, identities: [], app_metadata: { provider: 'anonymous' } }
}

function oauthUser(id: string, provider: 'google' | 'github'): CloudUser {
  return {
    id,
    is_anonymous: false,
    identities: [{ provider }],
    app_metadata: { provider },
  }
}

function createFakeClient(store: FakeStore): CloudClient {
  const table = (name: 'profiles' | 'player_saves') => {
    let selectedId = ''
    const filter = {
      eq(_column: string, value: string) {
        selectedId = value
        return filter
      },
      async maybeSingle() {
        if (name === 'profiles') {
          return { data: store.profiles.get(selectedId) ?? null, error: null }
        }
        const save = store.saves.get(selectedId)
        return { data: save ? { save_data: save } : null, error: null }
      },
    }
    return {
      select() {
        return filter
      },
      async upsert(values: Record<string, unknown>) {
        if (name === 'profiles') {
          const id = String(values.id)
          const handle = typeof values.handle === 'string' ? values.handle : null
          if (handle && store.takenHandles.has(handle.toLowerCase())) {
            const owner = [...store.profiles.values()].find(
              (row) => row.handle?.toLowerCase() === handle.toLowerCase() && row.id !== id,
            )
            if (owner || store.takenHandles.has(handle.toLowerCase())) {
              return { data: null, error: { message: 'duplicate key value', code: '23505' } }
            }
          }
          store.profiles.set(id, { id, handle })
          return { data: values, error: null }
        }
        store.saves.set(String(values.user_id), values.save_data as PlayerSaveState)
        return { data: values, error: null }
      },
      async insert(values: Record<string, unknown>) {
        if (name === 'profiles') {
          store.profiles.set(String(values.id), {
            id: String(values.id),
            handle: typeof values.handle === 'string' ? values.handle : null,
          })
        }
        return { data: values, error: null }
      },
      update() {
        return filter
      },
    }
  }

  return {
    auth: {
      async getSession() {
        return { data: { session: store.session }, error: null }
      },
      async signInAnonymously() {
        if (!store.anonymousEnabled) {
          return {
            data: { session: null, user: null },
            error: { message: 'Anonymous sign-ins are disabled' },
          }
        }
        store.session = { user: guestUser() }
        return { data: { session: store.session, user: store.session.user }, error: null }
      },
      async signInWithOAuth({ provider }) {
        store.oauthCalls.push(provider)
        store.session = { user: oauthUser('oauth-1', provider) }
        return { data: { url: 'https://example.test/oauth' }, error: null }
      },
      async linkIdentity({ provider }) {
        store.linkCalls.push(provider)
        if (store.linkError) return { data: { url: null }, error: store.linkError }
        if (store.session) store.session = { user: oauthUser(store.session.user.id, provider) }
        return { data: { url: 'https://example.test/link' }, error: null }
      },
      async signOut() {
        store.session = null
        return { error: null }
      },
      onAuthStateChange() {
        return { data: { subscription: { unsubscribe() {} } } }
      },
    },
    from(name) {
      return table(name)
    },
  }
}

function progressedSave(partial: Partial<PlayerSaveState> = {}): PlayerSaveState {
  return {
    ...createInitialSaveState('Ari'),
    xp: 200,
    gems: 40,
    completedNodeIds: ['first-gate'],
    earnedBadgeIds: ['badge-gate'],
    codeDrafts: { 'first-gate': 'move("right")' },
    ...partial,
  }
}

describe('supabase config fallback', () => {
  it('treats missing env as unconfigured local play', () => {
    expect(readSupabaseConfig({})).toBeNull()
    expect(isSupabaseConfigured({})).toBe(false)
    expect(
      readSupabaseConfig({
        VITE_SUPABASE_URL: 'https://example.supabase.co',
        VITE_SUPABASE_ANON_KEY: 'anon-key',
      }),
    ).toEqual({ url: 'https://example.supabase.co', key: 'anon-key' })
    expect(
      readSupabaseConfig({
        VITE_SUPABASE_URL: 'https://example.supabase.co',
        VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
        VITE_SUPABASE_ANON_KEY: 'anon-key',
      })?.key,
    ).toBe('sb_publishable_test')
  })

  it('starts a local-only session when no client is available', async () => {
    resetCloudAuthForTests()
    resetCloudClientForTests()
    setCloudClientForTests(null)
    const result = await ensureGuestSession()
    expect(result.localOnly).toBe(true)
    expect(getCloudUiState().kind).toBe('local')
    expect(localStorage.getItem(SAVE_STORAGE_KEY)).toBeNull()
    expect(localStorage.getItem(ACCOUNT_STORAGE_KEY)).toBeNull()
    expect(localStorage.getItem('devrealm.save.v1')).toBeNull()
  })
})

describe('guest auth and oauth upgrade', () => {
  let store: FakeStore
  let client: CloudClient

  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    resetCloudAuthForTests()
    store = {
      session: null,
      profiles: new Map(),
      saves: new Map(),
      anonymousEnabled: true,
      takenHandles: new Set(),
      linkError: null,
      oauthCalls: [],
      linkCalls: [],
    }
    client = createFakeClient(store)
    setCloudClientForTests(client)
  })

  afterEach(() => {
    resetCloudClientForTests()
    resetCloudAuthForTests()
    resetCloudSessionForTests()
  })

  it('signs in anonymously and falls back when anonymous auth is disabled', async () => {
    const guest = await ensureGuestSession(client)
    expect(guest.ok).toBe(true)
    expect(guest.session?.user.is_anonymous).toBe(true)
    expect(getCloudUiState().kind).toBe('guest')

    store.session = null
    store.anonymousEnabled = false
    resetCloudAuthForTests()
    const fallback = await ensureGuestSession(client)
    expect(fallback.localOnly).toBe(true)
    expect(getCloudUiState().sync).toBe('offline')
  })

  it('links a guest to Google and falls back to oauth when the identity is taken', async () => {
    await ensureGuestSession(client)
    const linked = await continueWithProvider('google', client)
    expect(linked.ok).toBe(true)
    expect(store.linkCalls).toEqual(['google'])
    expect(store.session?.user.is_anonymous).toBe(false)

    store.session = { user: guestUser('guest-2') }
    store.linkError = { message: 'Identity is already linked to another user', code: 'identity_already_exists' }
    expect(isIdentityAlreadyLinked(store.linkError)).toBe(true)
    const fallback = await continueWithProvider('github', client)
    expect(fallback.ok).toBe(true)
    expect(store.oauthCalls).toEqual(['github'])
    expect(store.session?.user.id).toBe('oauth-1')
  })

  it('signs in with oauth when the current user is not a guest', async () => {
    store.session = { user: oauthUser('oauth-1', 'google') }
    const signed = await continueWithProvider('github', client)
    expect(signed.ok).toBe(true)
    expect(store.linkCalls).toEqual([])
    expect(store.oauthCalls).toEqual(['github'])
  })

  it('signs out and starts a fresh guest session', async () => {
    store.session = { user: oauthUser('oauth-1', 'google') }
    await signOutToGuest(client)
    expect(store.session?.user.is_anonymous).toBe(true)
    expect(getCloudUiState().kind).toBe('guest')
  })
})

describe('profile handles and cloud saves', () => {
  let store: FakeStore
  let client: CloudClient

  beforeEach(() => {
    localStorage.clear()
    resetCloudAuthForTests()
    store = {
      session: { user: guestUser() },
      profiles: new Map(),
      saves: new Map(),
      anonymousEnabled: true,
      takenHandles: new Set(['takenone']),
      linkError: null,
      oauthCalls: [],
      linkCalls: [],
    }
    store.profiles.set('other', { id: 'other', handle: 'TakenOne' })
    client = createFakeClient(store)
    setCloudClientForTests(client)
  })

  afterEach(() => {
    resetCloudClientForTests()
    resetCloudAuthForTests()
  })

  it('validates handles and surfaces uniqueness errors', async () => {
    await ensureGuestSession(client)
    expect((await updateProfileHandle('1bad', client)).ok).toBe(false)
    const saved = await updateProfileHandle('RuneWalker', client)
    expect(saved.ok).toBe(true)
    expect(getCloudUiState().handle).toBe('RuneWalker')
    expect(await loadProfileHandle('guest-1', client)).toBe('RuneWalker')
    const taken = await updateProfileHandle('TakenOne', client)
    expect(taken.ok).toBe(false)
    if (!taken.ok) expect(taken.error).toMatch(/already taken/)
  })

  it('uploads a local save when the cloud row is missing and merges without losing progress', async () => {
    const local = progressedSave()
    persistSaveState(local)
    const uploaded = await reconcileAndSyncSave('guest-1', local, client)
    expect(uploaded.completedNodeIds).toContain('first-gate')
    expect((await fetchCloudSave('guest-1', client))?.xp).toBe(200)

    const cloud = progressedSave({
      xp: 80,
      gems: 90,
      completedNodeIds: ['embers'],
      earnedBadgeIds: ['badge-embers'],
      codeDrafts: { embers: 'jump()' },
      bossVictories: {
        'dungeon-1': {
          trackId: 'dungeon-1',
          grade: 'A',
          mistakes: 1,
          hintsUsed: 0,
          defeatedAtIso: '2026-01-02T00:00:00.000Z',
        },
      },
    })
    await upsertCloudSave('guest-1', cloud, client)
    const merged = await reconcileAndSyncSave(
      'guest-1',
      progressedSave({
        bossVictories: {
          'dungeon-1': {
            trackId: 'dungeon-1',
            grade: 'S',
            mistakes: 0,
            hintsUsed: 0,
            defeatedAtIso: '2026-01-03T00:00:00.000Z',
          },
        },
      }),
      client,
    )
    expect(merged.completedNodeIds.sort()).toEqual(['embers', 'first-gate'])
    expect(merged.earnedBadgeIds.sort()).toEqual(['badge-embers', 'badge-gate'])
    expect(merged.xp).toBe(200)
    expect(merged.gems).toBe(90)
    expect(merged.codeDrafts['first-gate']).toBe('move("right")')
    expect(merged.codeDrafts.embers).toBe('jump()')
    expect(merged.bossVictories['dungeon-1']?.grade).toBe('S')
    expect(localStorage.getItem('devrealm.save.v1')).toBeNull()
  })
})

describe('save merge helpers', () => {
  it('prefers cloud progress when the local cache is still the starter save', () => {
    const cloud = progressedSave({ completedNodeIds: ['first-gate', 'embers'] })
    expect(reconcileSaves(createInitialSaveState(), cloud).completedNodeIds).toEqual(['first-gate', 'embers'])
  })

  it('unions ids and keeps the longer draft', () => {
    const merged = mergePlayerSaves(
      progressedSave({ codeDrafts: { twins: 'const n: number = 1' } }),
      progressedSave({
        completedNodeIds: ['twins'],
        codeDrafts: { twins: 'n' },
      }),
    )
    expect(merged.completedNodeIds.sort()).toEqual(['first-gate', 'twins'])
    expect(merged.codeDrafts.twins).toBe('const n: number = 1')
  })
})

describe('cloud session bootstrap', () => {
  afterEach(() => {
    resetCloudClientForTests()
    resetCloudAuthForTests()
    resetCloudSessionForTests()
    vi.unstubAllEnvs()
  })

  it('does not throw when supabase is unconfigured', async () => {
    resetCloudClientForTests()
    setCloudClientForTests(null)
    const writeSave = vi.fn()
    await expect(
      startCloudSession({
        readSave: () => createInitialSaveState(),
        writeSave,
      }),
    ).resolves.toBeUndefined()
    expect(writeSave).not.toHaveBeenCalled()
  })
})
