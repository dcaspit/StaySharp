import { useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { continueWithProvider } from '../engine/cloudAuth'
import { isSupabaseConfigured } from '../engine/supabaseConfig'
import { isGuestPlayer } from '../engine/guestIdentity'
import { useCloudUiState } from './useCloudUiState'

export function GuestProgressBanner({ compact = false }: { compact?: boolean }) {
  const cloud = useCloudUiState()
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  if (!isGuestPlayer(cloud.kind)) return null
  const localOnly = !isSupabaseConfigured()

  async function signUp() {
    if (localOnly) {
      setNotice(
        'GitHub sign-in needs cloud configuration. Until then, guest progress stays in this browser and is lost if you clear site data.',
      )
      return
    }
    setBusy(true)
    setNotice('')
    const result = await continueWithProvider('github')
    setBusy(false)
    if (!result.ok) setNotice(result.error)
  }

  return (
    <div
      className={'guest-banner' + (compact ? ' is-compact' : '')}
      data-testid="guest-progress-warning"
      role="status"
    >
      <p>
        <AlertTriangle aria-hidden="true" />
        <span>
          {compact
            ? 'Guest progress is temporary and will be lost if you leave or clear this browser.'
            : 'You are playing as a guest. Progress is temporary and will be lost if you leave or clear this browser.'}
        </span>
      </p>
      <button
        type="button"
        className="primary guest-signup-btn"
        data-testid="guest-signup-btn"
        disabled={busy}
        onClick={() => void signUp()}
      >
        Sign up to save progress
      </button>
      {notice && (
        <p className="guest-banner-note" role="status">
          {notice}
        </p>
      )}
    </div>
  )
}
