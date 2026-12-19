import { expect, test } from '@playwright/test'

const SOLUTIONS = {
  buildCardStyle: `function buildCardStyle(os, compact) {
  const base = { borderRadius: 16, padding: compact ? 12 : 20 }
  return os === 'android'
    ? { ...base, elevation: 4 }
    : { ...base, shadowOpacity: 0.15, shadowRadius: 8 }
}`,
  prepareFeed: `function prepareFeed(posts) {
  const seen = new Set()
  const pinned = []
  const regular = []
  for (const post of posts) {
    const key = String(post.id)
    if (seen.has(key)) continue
    seen.add(key)
    const item = { ...post, key }
    if (post.pinned) pinned.push(item)
    else regular.push(item)
  }
  return [...pinned, ...regular]
}`,
  toggleSavedItem: `function toggleSavedItem(savedIds, itemId) {
  if (savedIds.includes(itemId)) {
    return { nextIds: savedIds.filter((id) => id !== itemId), added: false }
  }
  return { nextIds: [...savedIds, itemId], added: true }
}`,
  parseDeepLink: `function parseDeepLink(url) {
  const prefix = 'devrealm://'
  if (typeof url !== 'string' || !url.startsWith(prefix)) return null
  const [rawPath, rawQuery = ''] = url.slice(prefix.length).split('?')
  const route = '/' + rawPath.replace(/^\\/+/, '')
  let tab = 'overview'
  for (const pair of rawQuery.split('&')) {
    const [k, v] = pair.split('=')
    if (k === 'tab' && v) tab = v
  }
  return { route, tab }
}`,
  getVisibleSlice: `function getVisibleSlice(items, scrollY, rowHeight, viewportHeight) {
  const endIndex = Math.min(items.length, Math.ceil((scrollY + viewportHeight) / rowHeight))
  const startIndex = Math.min(Math.max(0, Math.floor(scrollY / rowHeight)), endIndex)
  return { startIndex, endIndex, visibleItems: items.slice(startIndex, endIndex) }
}`,
}

test('Track View <-> RPG Character Page (HP/MP/EXP/Gear/Chests) <-> Boss Victory & persistence', async ({
  page,
}) => {
  await page.goto('/')

  // 1. Lands directly on Track View with HUD showing HP, MP, EXP, Streak & Gems
  await expect(page.getByTestId('hud-level')).toHaveText('LV.1')
  await expect(page.getByTestId('hud-rank')).toContainText('Apprentice Mobile Dev')
  await expect(page.getByTestId('hud-hp')).toHaveText('125/125')
  await expect(page.getByTestId('hud-mp')).toHaveText('65/65')
  await expect(page.getByTestId('continue-quest-btn')).toBeVisible()

  // Visit Character Page before any quests -> verify HP, MP, EXP, starter gear
  await page.getByTestId('nav-character-btn').click()
  await expect(page.getByTestId('character-page')).toBeVisible()
  await expect(page.getByTestId('char-hp')).toContainText('125 / 125')
  await expect(page.getByTestId('char-mp')).toContainText('65 / 65')
  await expect(page.getByTestId('equip-slot-weapon')).toContainText('Wooden Stylus')

  // Return to Path and preview a locked Coming Soon realm
  await page.getByTestId('nav-track-btn').click()
  await page.getByTestId('nav-realms-btn').click()
  await page.getByRole('button', { name: /Backend Engineering/i }).click()
  await expect(page.getByText(/LOCKED REALM · COMING SOON/i)).toBeVisible()
  await page.getByRole('button', { name: /Return to Mobile Realm/i }).click()

  // 2. Complete Quest 1 and jump to Character Page to inspect new gear & open Loot Chest!
  await page.getByTestId('continue-quest-btn').click()
  await page.getByTestId('trivia-choice-b').click()
  await expect(page.getByTestId('quest-victory-banner')).toBeVisible()
  await page.getByTestId('claim-to-character-btn').click()

  await expect(page.getByTestId('character-page')).toBeVisible()
  await expect(page.getByTestId('hud-level')).toHaveText('LV.2')
  await expect(page.getByTestId('hud-streak')).toContainText('1d')
  await expect(page.getByTestId('equip-slot-accessory')).toContainText('Flexbox Compass')

  // Open the spawned Loot Chest in Inventory.
  await page.getByTestId('nav-inventory-btn').click()
  await page.getByTestId('open-chest-btn').click()
  await expect(page.getByTestId('chest-reward-toast')).toContainText('+35 Gems')
  await expect(page.getByTestId('hud-gems')).toContainText('75')

  // Return to Quest Path & finish Quests 2 to 6
  await page.getByTestId('nav-track-btn').click()

  await page.getByTestId('continue-quest-btn').click()
  await page.getByTestId('code-editor').fill(SOLUTIONS.buildCardStyle)
  await page.getByTestId('run-code-btn').click()
  await page.getByTestId('claim-xp-btn').click()
  await page.getByTestId('trivia-choice-c').click()
  await page.getByTestId('claim-xp-btn').click()
  await page.getByTestId('code-editor').fill(SOLUTIONS.prepareFeed)
  await page.getByTestId('run-code-btn').click()
  await page.getByTestId('claim-xp-btn').click()
  await page.getByTestId('trivia-choice-b').click()
  await page.getByTestId('claim-xp-btn').click()
  await page.getByTestId('code-editor').fill(SOLUTIONS.toggleSavedItem)
  await page.getByTestId('run-code-btn').click()
  await expect(page.getByTestId('quest-victory-banner')).toBeVisible()
  await page.getByRole('button', { name: 'Quest path' }).click()
  await expect(page.getByTestId('hud-level')).toHaveText('LV.6')
  await expect(page.getByTestId('hud-quests')).toHaveText('QUESTS 6/7')

  // 3. Defeat Zone Boss: Lord Jank (4 phases)
  await page.getByTestId('continue-quest-btn').click()
  await expect(page.getByTestId('boss-hp-bar')).toBeVisible()

  await page.getByTestId('boss-choice-c').click()
  await page.getByTestId('next-boss-phase-btn').click()

  await page.getByRole('button', { name: 'Hint', exact: true }).click()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Hide hint' })).toBeVisible()
  await expect(page.getByTestId('boss-hp-bar')).toContainText('75 / 100')
  await page.getByTestId('code-editor').fill(SOLUTIONS.parseDeepLink)
  await page.getByTestId('run-code-btn').click()
  await page.getByTestId('next-boss-phase-btn').click()

  await page.getByTestId('boss-choice-b').click()
  await page.getByTestId('next-boss-phase-btn').click()

  await page.getByTestId('code-editor').fill(SOLUTIONS.getVisibleSlice)
  await page.getByTestId('run-code-btn').click()
  await page.getByTestId('claim-boss-victory-btn').click()

  // 4. Boss Victory Card -> Inspect Legendary Crown on Character Page!
  await expect(page.getByTestId('boss-victory-card')).toBeVisible()
  await expect(page.getByTestId('boss-grade')).toHaveText('S')
  await page.getByRole('button', { name: /Inspect Character & Crown/i }).click()

  await expect(page.getByTestId('character-page')).toBeVisible()
  await expect(page.getByTestId('equip-slot-head')).toContainText('Crown of 60 FPS')
  await expect(page.getByTestId('equip-slot-artifact')).toContainText('Codex of Virtualization')

  // 5. Reload and confirm full persistence (level, rank, gear, stats, quests)!
  await page.reload()
  await expect(page.getByTestId('hud-level')).toHaveText('LV.7')
  await expect(page.getByTestId('hud-rank')).toContainText('Master of Mobile Development')
  await expect(page.getByTestId('hud-xp')).toHaveText('XP 1200')
  await expect(page).toHaveURL(/\/character$/)
  await page.getByTestId('nav-track-btn').click()
  await expect(page.getByTestId('hud-quests')).toHaveText('QUESTS 7/7')
})
