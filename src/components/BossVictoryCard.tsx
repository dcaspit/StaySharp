import { useState } from 'react'
import { Trophy } from 'lucide-react'
import { DEFAULT_TRACK } from '../data/tracks'
import { useGame } from '../game'
import { Dialog } from './UI'
import { HeroSprite } from './Sprites'

export default function BossVictoryCard({ close }: { close: () => void }) {
  const { save, progress, go } = useGame()
  const victory = save.bossVictories[DEFAULT_TRACK.id]
  const [message, setMessage] = useState('')
  const text = `${save.heroName} escaped the TypeScript dungeon · Grade ${victory?.grade} · ${save.xp} XP · DevRealm ${location.origin}`
  async function share() {
    try {
      if (navigator.share) await navigator.share({ text })
      else {
        await navigator.clipboard.writeText(text)
        setMessage('Copied!')
      }
    } catch (e) {
      if (!(e instanceof Error && e.name === 'AbortError')) setMessage(text)
    }
  }
  return (
    <Dialog title="Victory card" close={close} testId="boss-victory-card">
      <div className="victory">
        <Trophy className="gold" />
        <h2>Dungeon escaped!</h2>
        <HeroSprite level={progress.level} equippedGear={save.equippedGear} size={120} />
        <h3>
          {save.heroName} · {progress.rank.title}
        </h3>
        <p>
          Best grade{' '}
          <strong className="gold" data-testid="boss-grade">
            {victory?.grade}
          </strong>{' '}
          · {save.xp} XP
        </p>
        <small>
          {victory?.mistakes} mistakes · {victory?.hintsUsed} unprotected hints
        </small>
        <p className="victory-demo-cue" data-testid="victory-steam-cue">
          You finished the Free Browser Demo. The Full Steam Edition is planned as a $19.99 one-time
          desktop release with seeded roguelite runs, relics and gear, new bosses, and a future
          free-roam overworld. Steam page coming soon.
        </p>
      </div>
      <p role="status">{message}</p>
      <button
        className="primary"
        onClick={() => {
          close()
          go('character')
        }}
      >
        Inspect Character &amp; Crown
      </button>
      <button className="secondary" onClick={() => void share()}>
        Share result
      </button>
    </Dialog>
  )
}
