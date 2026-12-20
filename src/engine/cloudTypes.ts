import type { PlayerSaveState } from '../types/rpg.ts'

export type OAuthProvider = 'google' | 'github'

export interface CloudError {
  message: string
  code?: string
  status?: number
}

export interface CloudUser {
  id: string
  is_anonymous?: boolean
  identities?: Array<{ provider?: string | null }> | null
  app_metadata?: { provider?: string | null }
}

export interface CloudSession {
  user: CloudUser
}

export interface CloudQueryResult<T> {
  data: T
  error: CloudError | null
}

export interface CloudFilter {
  eq(column: string, value: string): CloudFilter
  maybeSingle(): Promise<CloudQueryResult<unknown>>
}

export interface CloudTable {
  select(columns: string): CloudFilter
  upsert(values: Record<string, unknown>, options?: { onConflict?: string }): Promise<CloudQueryResult<unknown>>
  insert(values: Record<string, unknown>): Promise<CloudQueryResult<unknown>>
  update(values: Record<string, unknown>): CloudFilter
}

export interface CloudClient {
  auth: {
    getSession(): Promise<{ data: { session: CloudSession | null }; error: CloudError | null }>
    signInAnonymously(): Promise<{
      data: { session: CloudSession | null; user: CloudUser | null }
      error: CloudError | null
    }>
    signInWithOAuth(credentials: {
      provider: OAuthProvider
      options?: { redirectTo?: string }
    }): Promise<{ data: { url?: string | null }; error: CloudError | null }>
    linkIdentity(credentials: {
      provider: OAuthProvider
      options?: { redirectTo?: string }
    }): Promise<{ data: { url?: string | null }; error: CloudError | null }>
    signOut(): Promise<{ error: CloudError | null }>
    onAuthStateChange(
      callback: (event: string, session: CloudSession | null) => void,
    ): { data: { subscription: { unsubscribe(): void } } }
  }
  from(table: 'profiles' | 'player_saves'): CloudTable
}

export type CloudKind = 'local' | 'guest' | 'google' | 'github' | 'account'

export type SyncStatus = 'local' | 'connecting' | 'ready' | 'syncing' | 'synced' | 'offline' | 'error'

export interface CloudUiState {
  configured: boolean
  kind: CloudKind
  userId: string | null
  handle: string
  sync: SyncStatus
  message: string
}

export interface CloudSaveRow {
  save_data: unknown
  schema_version?: number
}

export type CloudSavePayload = PlayerSaveState
