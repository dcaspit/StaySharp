import { getRoomMeta } from '../data/dungeons/manifest.ts'

/** Dungeons 1–3 (rooms 1–21) ship in the free browser demo. */
export const FREE_DUNGEON_COUNT = 3

export const FULL_EDITION_PRICE = '$19.99'

export const LOCKED_DUNGEON_TOPICS = [
  { dungeon: 4, title: 'Array & Functional Mastery' },
  { dungeon: 5, title: 'Functions, Closures & Recursion' },
  { dungeon: 6, title: 'Generics & Constraints' },
  { dungeon: 7, title: 'Classes & State Machines' },
  { dungeon: 8, title: 'Utility Types & Record Patterns' },
  { dungeon: 9, title: 'Type Guards, Unknown & Safe Error Handling' },
  { dungeon: 10, title: 'Grandmaster Trials' },
] as const

export type FullEditionLicenseSource = 'browser-demo' | 'steam' | 'desktop'

type LicenseCheck = () => boolean

let readLicense: LicenseCheck = () => false
let licenseSource: FullEditionLicenseSource = 'browser-demo'

/**
 * Desktop shells can plug in a Steamworks / store license check here
 * without changing UI, dungeon data, or the interpreter.
 */
export function setFullEditionLicenseCheck(
  check: LicenseCheck,
  source: FullEditionLicenseSource = 'desktop',
) {
  readLicense = check
  licenseSource = source
}

export function resetFullEditionLicenseCheck() {
  readLicense = () => false
  licenseSource = 'browser-demo'
}

export function fullEditionLicenseSource(): FullEditionLicenseSource {
  return licenseSource
}

export function hasFullEdition() {
  return readLicense()
}

/** True when the dungeon sits behind the Full Edition boundary, regardless of license. */
export function isDungeonPaywalled(dungeonNumber: number) {
  return dungeonNumber > FREE_DUNGEON_COUNT
}

export function isRoomPaywalled(roomId: string) {
  const meta = getRoomMeta(roomId)
  return Boolean(meta && isDungeonPaywalled(meta.dungeonIndex))
}

/** True when this player cannot enter the dungeon or room yet. */
export function requiresFullEdition(target: number | string) {
  if (hasFullEdition()) return false
  return typeof target === 'number' ? isDungeonPaywalled(target) : isRoomPaywalled(target)
}

export function canPlayDungeon(dungeonNumber: number) {
  return !requiresFullEdition(dungeonNumber)
}

export function canPlayRoom(roomId: string) {
  return !requiresFullEdition(roomId)
}
