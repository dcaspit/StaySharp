let pendingDungeon: number | undefined

export function focusDungeonMap(index: number) {
  pendingDungeon = index
}

export function peekFocusedDungeon() {
  return pendingDungeon
}

export function clearFocusedDungeon() {
  pendingDungeon = undefined
}
