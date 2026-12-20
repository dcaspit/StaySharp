import { useState } from 'react'
import { ArrowLeft, Check, LockKeyhole, Map } from 'lucide-react'
import { DUNGEONS } from '../data/dungeons'
import { continueWithProvider } from '../engine/cloudAuth'
import {
  FREE_DUNGEON_COUNT,
  GUILD_PASS_PRICE,
  LOCKED_DUNGEON_TOPICS,
} from '../engine/entitlement'
import { isSupabaseConfigured } from '../engine/supabaseConfig'
import { Dialog } from './UI'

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

export function FullEditionPaywall({
  close,
  backToDungeon3,
  exploreMaps,
}: {
  close: () => void
  backToDungeon3: () => void
  exploreMaps: () => void
}) {
  const freeRooms = FREE_DUNGEON_COUNT * 7
  const lockedRooms = (10 - FREE_DUNGEON_COUNT) * 7
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const localOnly = !isSupabaseConfigured()

  async function signUp() {
    if (localOnly) {
      setNotice(
        'GitHub sign-in needs cloud configuration. Guild Pass checkout is not live yet, and this browser still keeps your free-campaign guest save.',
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
    <Dialog title="Guild Pass" close={close} testId="full-edition-paywall" className="paywall-dialog">
      <p className="paywall-kicker">
        <LockKeyhole aria-hidden="true" /> Sealed Frontier Gate
      </p>
      <p className="paywall-price">
        Guild Pass <strong>{GUILD_PASS_PRICE}</strong>
        <span>Planned, early access</span>
      </p>
      <p>
        <strong>
          Dungeons 1–{FREE_DUNGEON_COUNT} ({freeRooms} rooms)
        </strong>{' '}
        stay free in the browser.{' '}
        <strong>
          Dungeons {FREE_DUNGEON_COUNT + 1}–10 ({lockedRooms} TypeScript rooms)
        </strong>{' '}
        unlock with <strong>Guild Pass</strong> ({GUILD_PASS_PRICE}, planned), along with ongoing dungeon
        drops, roguelite runs, the Daily Dungeon archive, and future language realms. Billing is not live
        yet. You can still inspect every biome map beyond the gate.
      </p>
      <ul className="paywall-perks">
        <li>
          <Check aria-hidden="true" /> Dungeons 4–10, 49 TypeScript rooms
        </li>
        <li>
          <Check aria-hidden="true" /> Ongoing dungeon drops
        </li>
        <li>
          <Check aria-hidden="true" /> Daily Dungeon archive
        </li>
        <li>
          <Check aria-hidden="true" /> Future language realms
        </li>
      </ul>
      <div className="paywall-convert">
        <button
          className="primary"
          type="button"
          data-testid="paywall-upgrade-btn"
          onClick={() =>
            setNotice(
              'Guild Pass checkout is planned and not live yet. There is no card form or charge. Sign up with GitHub to save progress and get ready.',
            )
          }
        >
          Guild Pass {GUILD_PASS_PRICE}, planned
        </button>
        <p className="muted">
          Checkout is not live yet. There is no card form, charge, or waitlist. Save progress with GitHub
          so this guest run is ready when Guild Pass opens.
        </p>
        <button
          className="secondary cloud-github-btn"
          type="button"
          data-testid="paywall-github-btn"
          disabled={busy}
          onClick={() => void signUp()}
        >
          <GitHubMark />
          Sign up with GitHub to save progress
        </button>
        {notice && (
          <p className="muted" role="status" data-testid="paywall-github-note">
            {notice}
          </p>
        )}
      </div>
      <ol className="paywall-topics">
        {LOCKED_DUNGEON_TOPICS.map((topic) => (
          <li key={topic.dungeon}>
            <span>Dungeon {topic.dungeon}</span>
            <strong>{topic.title}</strong>
            <small>{DUNGEONS[topic.dungeon - 1]?.name}</small>
          </li>
        ))}
      </ol>
      <div className="row wrap paywall-actions">
        <button className="secondary" onClick={backToDungeon3}>
          <ArrowLeft /> Back to Dungeon 3
        </button>
        <button className="secondary" onClick={exploreMaps}>
          <Map /> Keep exploring maps
        </button>
      </div>
    </Dialog>
  )
}
