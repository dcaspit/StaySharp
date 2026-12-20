import { useEffect, useState, type FormEvent } from 'react'
import { validateHandle } from '../engine/account'
import { loadSaveState } from '../engine/storage'
import {
  CLOUD_EVENT,
  continueWithProvider,
  getCloudUiState,
  signOutToGuest,
  updateProfileHandle,
} from '../engine/cloudAuth'
import type { CloudUiState, OAuthProvider } from '../engine/cloudTypes'

function kindLabel(state: CloudUiState) {
  if (state.kind === 'guest') return 'Guest'
  if (state.kind === 'google') return 'Google account'
  if (state.kind === 'github') return 'GitHub account'
  if (state.kind === 'account') return 'Signed-in account'
  return 'Local only'
}

function syncLabel(state: CloudUiState) {
  if (state.sync === 'connecting') return 'Connecting…'
  if (state.sync === 'syncing') return 'Syncing…'
  if (state.sync === 'synced') return 'Synced'
  if (state.sync === 'offline') return 'Offline cache'
  if (state.sync === 'error') return 'Sync error'
  if (state.sync === 'ready') return 'Cloud ready'
  return 'This browser only'
}

function useCloudUiState() {
  const [state, setState] = useState(getCloudUiState)
  useEffect(() => {
    const sync = () => setState(getCloudUiState())
    window.addEventListener(CLOUD_EVENT, sync)
    sync()
    return () => window.removeEventListener(CLOUD_EVENT, sync)
  }, [])
  return state
}

export function CloudAccountPanel({ compact = false }: { compact?: boolean }) {
  const cloud = useCloudUiState()
  const [draft, setDraft] = useState<string | null>(null)
  const handle = draft ?? cloud.handle
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  async function saveHandle(event: FormEvent) {
    event.preventDefault()
    const nextError = validateHandle(handle)
    if (nextError) {
      setError(nextError)
      return
    }
    setBusy(true)
    const result = await updateProfileHandle(handle)
    setBusy(false)
    setError(result.ok ? '' : result.error)
    setNotice(result.ok ? 'Handle saved.' : '')
    if (result.ok) setDraft(null)
  }

  async function oauth(provider: OAuthProvider) {
    setBusy(true)
    setError('')
    const result = await continueWithProvider(provider)
    setBusy(false)
    if (!result.ok) setError(result.error)
  }

  async function leave() {
    setBusy(true)
    await signOutToGuest()
    const { resyncCloudSession } = await import('../engine/cloudSession')
    await resyncCloudSession(loadSaveState)
    setBusy(false)
    setNotice('')
  }

  return (
    <div className={'cloud-account stack' + (compact ? ' is-compact' : '')} data-testid="cloud-account">
      <p className="auth-status-pill" data-testid="cloud-auth-kind">
        {kindLabel(cloud)}
      </p>
      <p className="muted" data-testid="cloud-sync-status" role="status">
        {syncLabel(cloud)} · {cloud.message}
      </p>
      {(cloud.kind === 'guest' || cloud.kind === 'local') && (
        <div className="cloud-oauth-row">
          <button className="secondary" type="button" disabled={busy} onClick={() => void oauth('google')}>
            Continue with Google
          </button>
          <button className="secondary" type="button" disabled={busy} onClick={() => void oauth('github')}>
            Continue with GitHub
          </button>
        </div>
      )}
      <form className="stack" onSubmit={(event) => void saveHandle(event)}>
        <label htmlFor={compact ? 'settings-handle' : 'cloud-handle'}>Adventurer handle</label>
        <input
          id={compact ? 'settings-handle' : 'cloud-handle'}
          data-testid="cloud-handle"
          maxLength={20}
          value={handle}
          autoComplete="username"
          onChange={(event) => {
            setDraft(event.target.value)
            if (error) setError('')
          }}
        />
        <button className="primary" type="submit" disabled={busy || !handle.trim()}>
          Save handle
        </button>
      </form>
      {error && (
        <p className="auth-alert" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="muted" role="status">
          {notice}
        </p>
      )}
      {cloud.kind !== 'local' && (
        <button className="secondary" type="button" data-testid="cloud-sign-out" disabled={busy} onClick={() => void leave()}>
          Sign out
        </button>
      )}
    </div>
  )
}
