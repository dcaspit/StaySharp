import { useEffect, useState, type FormEvent } from 'react'
import { Check, User } from 'lucide-react'
import { ACCOUNT_EVENT, currentAccount, validateHandle } from '../engine/account'
import { loadSaveState } from '../engine/storage'
import { continueWithProvider, signOutToGuest, updateProfileHandle } from '../engine/cloudAuth'
import { accountLead, kindLabel, syncLabel, syncTone } from './cloudStatus'
import { useCloudUiState } from './useCloudUiState'

function GitHubMark() {
  return (
    <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true">
      <path
        fill="currentColor"
        d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82A7.65 7.65 0 0 1 8 3.86c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"
      />
    </svg>
  )
}

export function CloudAccountPanel({ compact = false }: { compact?: boolean }) {
  const cloud = useCloudUiState()
  const [draft, setDraft] = useState<string | null>(null)
  const handle = draft ?? cloud.handle
  const [handleError, setHandleError] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [savingHandle, setSavingHandle] = useState(false)
  const [touched, setTouched] = useState(false)
  const [localHandle, setLocalHandle] = useState(() => currentAccount()?.handle ?? '')
  const fieldId = compact ? 'settings-handle' : 'cloud-handle'
  const hintId = fieldId + '-hint'
  const errorId = fieldId + '-error'
  const liveError = handleError || (touched ? validateHandle(handle) : '')
  const handleValid = Boolean(handle.trim()) && !validateHandle(handle)
  const linked = cloud.kind === 'github' || cloud.kind === 'google' || cloud.kind === 'account'
  const canUpgrade = cloud.configured && !linked
  const canEditHandle = Boolean(cloud.configured && cloud.userId)
  const localOnly = !cloud.configured
  const unchanged = handle.trim() === cloud.handle

  useEffect(() => {
    const sync = () => setLocalHandle(currentAccount()?.handle ?? '')
    window.addEventListener(ACCOUNT_EVENT, sync)
    return () => window.removeEventListener(ACCOUNT_EVENT, sync)
  }, [])

  useEffect(() => {
    if (!liveError) return
    document.getElementById(errorId)?.scrollIntoView({ block: 'center' })
  }, [liveError, errorId])

  async function saveHandle(event: FormEvent) {
    event.preventDefault()
    setTouched(true)
    const nextError = validateHandle(handle)
    if (nextError) {
      setHandleError(nextError)
      setNotice('')
      return
    }
    setBusy(true)
    setSavingHandle(true)
    const result = await updateProfileHandle(handle)
    setBusy(false)
    setSavingHandle(false)
    setHandleError(result.ok ? '' : result.error)
    setNotice(result.ok ? 'Handle saved.' : '')
    if (result.ok) {
      setDraft(null)
      setTouched(false)
    }
  }

  async function linkGitHub() {
    setBusy(true)
    setActionError('')
    setNotice('')
    const result = await continueWithProvider('github')
    setBusy(false)
    if (!result.ok) setActionError(result.error)
  }

  async function leave() {
    setBusy(true)
    setActionError('')
    await signOutToGuest()
    const { resyncCloudSession } = await import('../engine/cloudSession')
    await resyncCloudSession(loadSaveState)
    setBusy(false)
    setNotice('')
    setDraft(null)
    setTouched(false)
  }

  return (
    <div className={'cloud-account stack' + (compact ? ' is-compact' : '')} data-testid="cloud-account">
      <div className="cloud-account-status">
        <p className="auth-status-pill" data-testid="cloud-auth-kind" data-kind={cloud.kind}>
          {kindLabel(cloud.kind)}
        </p>
        <p
          className="cloud-sync-chip"
          data-testid="cloud-sync-status"
          data-sync={syncTone(cloud.sync, cloud.configured)}
          role="status"
        >
          <i aria-hidden="true" />
          {syncLabel(cloud.sync, cloud.configured)}
        </p>
      </div>
      <p className="cloud-account-lead">{accountLead(cloud)}</p>
      {cloud.configured && cloud.message && cloud.sync !== 'ready' && cloud.sync !== 'synced' && (
        <p className="muted cloud-account-detail">{cloud.message}</p>
      )}

      {canUpgrade && (
        <div className="cloud-upgrade">
          <p>Link GitHub to keep rooms, XP, and gear synced across devices.</p>
          <button
            className="primary cloud-github-btn"
            type="button"
            data-testid="cloud-github-btn"
            disabled={busy || cloud.sync === 'connecting'}
            onClick={() => void linkGitHub()}
          >
            <GitHubMark />
            Continue with GitHub
          </button>
          <p className="cloud-provider-soon">Google sign-in coming soon</p>
        </div>
      )}

      {linked && (
        <p className="cloud-linked-note">
          Signed in with {kindLabel(cloud.kind)}. Sign out to return to a guest session on this device.
        </p>
      )}

      {canEditHandle ? (
        <form className="cloud-handle-form" onSubmit={(event) => void saveHandle(event)} noValidate>
          <div className="auth-label-row">
            <label htmlFor={fieldId}>Adventurer handle</label>
            <span className="auth-hint">{handle.trim().length}/20</span>
          </div>
          <div
            className={
              'auth-input-wrap' + (liveError ? ' is-invalid' : handleValid ? ' is-valid' : '')
            }
          >
            <User className="auth-field-icon" aria-hidden="true" />
            <input
              id={fieldId}
              data-testid="cloud-handle"
              maxLength={20}
              value={handle}
              autoComplete="username"
              spellCheck={false}
              placeholder="e.g. RuneWalker"
              aria-invalid={Boolean(liveError)}
              aria-describedby={liveError ? errorId : hintId}
              onBlur={() => setTouched(true)}
              onChange={(event) => {
                setDraft(event.target.value)
                setNotice('')
                if (handleError) setHandleError('')
              }}
            />
            {handleValid && !liveError && <Check className="auth-valid-icon" aria-hidden="true" />}
          </div>
          <small id={hintId} className="cloud-handle-hint">
            3–20 characters, start with a letter, and use letters, numbers, or underscores.
          </small>
          {liveError && (
            <small id={errorId} className="auth-field-error" role="alert">
              {liveError}
            </small>
          )}
          <button
            className={compact ? 'primary' : 'secondary'}
            type="submit"
            disabled={busy || !handle.trim() || (unchanged && Boolean(cloud.handle))}
          >
            {savingHandle ? 'Saving…' : notice ? 'Saved' : 'Save handle'}
          </button>
        </form>
      ) : (
        <div className="cloud-local-card">
          <p className="cloud-local-label">Adventurer handle</p>
          <p className="cloud-local-handle">{localHandle || cloud.handle || 'No handle saved yet'}</p>
          <p className="muted">
            {localOnly
              ? 'Local handles stay in this browser. Open the landing page account section to sign in or create one.'
              : 'A cloud session is needed before this handle can sync. Progress stays in this browser.'}
          </p>
          {localOnly && (
            <a className="secondary cloud-local-link" href="/#auth">
              Open landing account
            </a>
          )}
        </div>
      )}

      {notice && canEditHandle && !liveError && (
        <p className="cloud-saved" role="status">
          <Check aria-hidden="true" />
          {notice}
        </p>
      )}
      {actionError && (
        <p className="auth-alert" role="alert">
          {actionError}
        </p>
      )}
      {linked && (
        <button
          className="secondary"
          type="button"
          data-testid="cloud-sign-out"
          disabled={busy}
          onClick={() => void leave()}
        >
          Sign out
        </button>
      )}
    </div>
  )
}
