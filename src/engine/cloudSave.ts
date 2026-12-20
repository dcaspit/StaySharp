import type { PlayerSaveState } from '../types/rpg.ts'
import { persistSaveState } from './storage.ts'
import { parseCloudSave, reconcileSaves, savesEqual } from './saveMerge.ts'
import { getCloudClient } from './supabaseClient.ts'
import { setSyncStatus } from './cloudAuth.ts'
import type { CloudClient } from './cloudTypes.ts'

export async function fetchCloudSave(userId: string, client?: CloudClient | null) {
  const supabase = client ?? (await getCloudClient())
  if (!supabase) return null
  const result = await supabase.from('player_saves').select('save_data').eq('user_id', userId).maybeSingle()
  if (result.error) throw new Error(result.error.message)
  const row = result.data as { save_data?: unknown } | null
  if (!row) return null
  return parseCloudSave(row.save_data)
}

export async function upsertCloudSave(userId: string, save: PlayerSaveState, client?: CloudClient | null) {
  const supabase = client ?? (await getCloudClient())
  if (!supabase) return false
  const result = await supabase.from('player_saves').upsert(
    {
      user_id: userId,
      schema_version: 1,
      save_data: save,
    },
    { onConflict: 'user_id' },
  )
  if (result.error) throw new Error(result.error.message)
  return true
}

export async function reconcileAndSyncSave(
  userId: string,
  local: PlayerSaveState,
  client?: CloudClient | null,
) {
  setSyncStatus('syncing', 'Syncing dungeon progress…')
  const cloud = await fetchCloudSave(userId, client)
  const merged = reconcileSaves(local, cloud)
  persistSaveState(merged)
  if (!cloud || !savesEqual(merged, cloud)) await upsertCloudSave(userId, merged, client)
  setSyncStatus('synced', 'Dungeon progress is synced.')
  return merged
}
