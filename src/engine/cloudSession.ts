import type { PlayerSaveState } from '../types/rpg.ts'
import {
  ensureGuestSession,
  getCloudUiState,
  loadProfileHandle,
  publishCloudState,
  recoverLinkedIdentityConflict,
  setSyncStatus,
} from './cloudAuth.ts'
import { reconcileAndSyncSave, upsertCloudSave } from './cloudSave.ts'
import { getCloudClient } from './supabaseClient.ts'
import { isSupabaseConfigured } from './supabaseConfig.ts'

const SAVE_DEBOUNCE_MS = 750

let started: Promise<void> | null = null
let ready = false
let latestSave: PlayerSaveState | null = null
let writeSave: ((save: PlayerSaveState) => void) | null = null
let debounceTimer: ReturnType<typeof setTimeout> | null = null
let applyingRemote = false

export function resetCloudSessionForTests() {
  started = null
  ready = false
  latestSave = null
  writeSave = null
  applyingRemote = false
  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = null
}

export function isApplyingRemoteSave() {
  return applyingRemote
}

async function applyReconciledSave(next: PlayerSaveState) {
  latestSave = next
  if (!writeSave) return
  applyingRemote = true
  writeSave(next)
  queueMicrotask(() => {
    applyingRemote = false
  })
}

export async function startCloudSession(options: {
  readSave: () => PlayerSaveState
  writeSave: (save: PlayerSaveState) => void
}) {
  writeSave = options.writeSave
  latestSave = options.readSave()
  if (!isSupabaseConfigured() && !(await getCloudClient())) {
    publishCloudState({
      configured: false,
      kind: 'local',
      userId: null,
      sync: 'local',
      message: 'Progress stays in this browser.',
    })
    ready = false
    return
  }

  started ??= (async () => {
    const recovered = await recoverLinkedIdentityConflict()
    if (recovered) return
    const guest = await ensureGuestSession()
    const userId = guest.session?.user.id
    if (!userId) {
      ready = false
      return
    }
    await loadProfileHandle(userId)
    const merged = await reconcileAndSyncSave(userId, options.readSave())
    await applyReconciledSave(merged)
    ready = true

    const client = await getCloudClient()
    client?.auth.onAuthStateChange((_event, session) => {
      if (!session) return
      void import('./cloudAuth.ts').then(({ kindFromSession }) => {
        publishCloudState({
          userId: session.user.id,
          kind: kindFromSession(session),
        })
      })
    })
  })()

  await started
}

export function queueCloudSave(save: PlayerSaveState) {
  latestSave = save
  if (!ready || applyingRemote) return
  const { userId, configured } = getCloudUiState()
  if (!configured || !userId) return
  if (debounceTimer) clearTimeout(debounceTimer)
  setSyncStatus('syncing', 'Saving to the cloud…')
  debounceTimer = setTimeout(() => {
    debounceTimer = null
    const current = latestSave
    const id = getCloudUiState().userId
    if (!current || !id) return
    void upsertCloudSave(id, current)
      .then(() => setSyncStatus('synced', 'Dungeon progress is synced.'))
      .catch(() => setSyncStatus('error', 'Cloud save failed. Progress is still stored in this browser.'))
  }, SAVE_DEBOUNCE_MS)
}

export async function resyncCloudSession(readSave: () => PlayerSaveState) {
  const userId = getCloudUiState().userId
  if (!userId) return
  await loadProfileHandle(userId)
  const merged = await reconcileAndSyncSave(userId, readSave())
  await applyReconciledSave(merged)
  ready = true
}

export async function flushCloudSave(save: PlayerSaveState) {
  latestSave = save
  const { userId, configured } = getCloudUiState()
  if (!configured || !userId) return
  if (debounceTimer) {
    clearTimeout(debounceTimer)
    debounceTimer = null
  }
  try {
    await upsertCloudSave(userId, save)
    setSyncStatus('synced', 'Dungeon progress is synced.')
  } catch {
    setSyncStatus('error', 'Cloud save failed. Progress is still stored in this browser.')
  }
}
