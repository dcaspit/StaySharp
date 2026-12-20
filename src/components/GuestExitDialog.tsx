import { useState } from 'react'
import { continueWithProvider } from '../engine/cloudAuth'
import { isSupabaseConfigured } from '../engine/supabaseConfig'
import { Dialog } from './UI'

export function GuestExitDialog({
  close,
  leave,
}: {
  close: () => void
  leave: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const localOnly = !isSupabaseConfigured()

  async function signUp() {
    if (localOnly) {
      setNotice(
        'GitHub sign-in needs cloud configuration. Guest progress stays in this browser and can be lost if you clear site data.',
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
    <Dialog title="Leave as a guest?" close={close} testId="guest-exit-confirm">
      <p>
        You are playing as a guest. Progress stays in this browser and will be lost if you leave, close the
        tab, or clear site data. Sign up with GitHub to keep rooms, XP, and gear.
      </p>
      {localOnly && (
        <p className="muted">
          Cloud GitHub sign-in is not configured in this build. You can still return to the landing page;
          this browser keeps the local guest save until it is cleared.
        </p>
      )}
      {notice && (
        <p className="muted" role="status">
          {notice}
        </p>
      )}
      <div className="guest-exit-actions">
        <button className="primary" type="button" disabled={busy} onClick={() => void signUp()}>
          Sign up to save progress
        </button>
        <button className="secondary" type="button" onClick={close}>
          Keep playing
        </button>
        <button className="secondary" type="button" data-testid="guest-exit-confirm-leave" onClick={leave}>
          Exit to landing page
        </button>
      </div>
    </Dialog>
  )
}
