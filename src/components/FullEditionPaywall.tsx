import { ArrowLeft, LockKeyhole, Map } from 'lucide-react'
import { DUNGEONS } from '../data/dungeons'
import { FULL_EDITION_PRICE, FREE_DUNGEON_COUNT, LOCKED_DUNGEON_TOPICS } from '../engine/entitlement'
import { Dialog } from './UI'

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
  return (
    <Dialog title="Full Edition" close={close} testId="full-edition-paywall" className="paywall-dialog">
      <p className="paywall-kicker">
        <LockKeyhole aria-hidden="true" /> Sealed Frontier Gate
      </p>
      <p>
        <strong>Dungeons 1–{FREE_DUNGEON_COUNT} ({freeRooms} levels)</strong> are included in the Free Browser
        Demo. <strong>Dungeons {FREE_DUNGEON_COUNT + 1}–10 ({lockedRooms} more levels, through TypeScript
        Grandmaster)</strong> unlock in <strong>DevRealm Full Edition</strong> ({FULL_EDITION_PRICE} one-time on
        Steam — coming soon). You can still inspect every biome map beyond the gate.
      </p>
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
        <button className="primary" onClick={backToDungeon3}>
          <ArrowLeft /> Back to Dungeon 3
        </button>
        <button className="secondary" onClick={exploreMaps}>
          <Map /> Keep exploring maps
        </button>
      </div>
    </Dialog>
  )
}
