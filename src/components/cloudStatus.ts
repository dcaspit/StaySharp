import type { CloudKind, CloudUiState, SyncStatus } from '../engine/cloudTypes'

export function kindLabel(kind: CloudKind) {
  if (kind === 'guest') return 'Guest'
  if (kind === 'google') return 'Google'
  if (kind === 'github') return 'GitHub'
  if (kind === 'account') return 'Signed in'
  return 'Local only'
}

export function syncLabel(sync: SyncStatus, configured: boolean) {
  if (!configured || sync === 'local') return 'Local save'
  if (sync === 'connecting' || sync === 'syncing') return 'Syncing'
  if (sync === 'synced' || sync === 'ready') return 'Synced'
  if (sync === 'offline' || sync === 'error') return 'Offline'
  return 'Local save'
}

export function syncTone(sync: SyncStatus, configured: boolean) {
  if (!configured || sync === 'local') return 'local'
  if (sync === 'connecting' || sync === 'syncing') return 'syncing'
  if (sync === 'synced' || sync === 'ready') return 'synced'
  if (sync === 'offline' || sync === 'error') return 'offline'
  return 'local'
}

export function accountLead(state: CloudUiState) {
  if (!state.configured) return 'This browser keeps your dungeon save. No cloud account is connected.'
  if (state.kind === 'github') return 'GitHub is linked. Rooms, XP, and gear stay synced across devices.'
  if (state.kind === 'google') return 'Google is linked. Rooms, XP, and gear stay synced across devices.'
  if (state.kind === 'account') return 'Your account is linked. Rooms, XP, and gear stay synced across devices.'
  if (state.kind === 'guest') return 'Playing as a guest on this device.'
  if (state.sync === 'connecting') return 'Connecting a cloud session…'
  return state.message || 'Cloud sign-in is unavailable. Progress stays in this browser.'
}
