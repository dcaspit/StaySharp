import { createContext, useContext, type Dispatch, type SetStateAction } from 'react'
import type { CharacterSheetStats, PlayerProgressSummary, PlayerSaveState } from './types/rpg'

export type Page = 'home' | 'path' | 'character' | 'inventory' | 'settings'
export type Route = Page | `room/${string}`
export interface Game {
  save: PlayerSaveState
  update: Dispatch<SetStateAction<PlayerSaveState>>
  progress: PlayerProgressSummary
  stats: CharacterSheetStats
  route: Route
  go: (route: Route, replace?: boolean) => void
  sound: boolean
  toggleSound: () => void
  play: (effect: 'hit' | 'win' | 'loot' | 'miss') => void
  showVictory: () => void
  saved: boolean
  requestLanding: () => void
}
export const GameContext = createContext<Game | null>(null)
export function useGame() {
  const game = useContext(GameContext)
  if (!game) throw new Error('Missing game provider')
  return game
}

export function preference(key: string) {
  try {
    return localStorage.getItem('devrealm.' + key) === 'true'
  } catch {
    return false
  }
}
export function remember(key: string, value: boolean) {
  try {
    localStorage.setItem('devrealm.' + key, String(value))
  } catch {
    /* session only */
  }
}

let audio: AudioContext | undefined
export function chime(effect: Parameters<Game['play']>[0]) {
  if (!window.AudioContext) return
  try {
    audio ??= new AudioContext()
  } catch {
    return // A disabled audio device must not prevent earning rewards.
  }
  const ctx = audio
  if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
  const notes = { hit: [392, 523], win: [392, 494, 587, 784], loot: [660, 880], miss: [247, 196] }
  notes[effect].forEach((note, i) => {
    const at = ctx.currentTime + i * 0.09
    const osc = ctx.createOscillator()
    const volume = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.value = note
    volume.gain.setValueAtTime(0.06, at)
    volume.gain.exponentialRampToValueAtTime(0.0001, at + 0.23)
    osc.connect(volume).connect(ctx.destination)
    osc.start(at)
    osc.stop(at + 0.24)
  })
}
