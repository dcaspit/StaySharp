import { expect, test } from '@playwright/test'
import { solutions } from './solutions'

test('escape the first TypeScript dungeon, keep rewards, visit character and replay', async ({ page }) => {
  test.setTimeout(60000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/room/first-gate')
  await expect(page).toHaveURL(/room\/first-gate$/)
  await expect(page.getByTestId('hero')).toBeVisible()
  await expect(page.getByTestId('key-hints')).toBeVisible()
  for (const [index, code] of solutions.entries()) {
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Room ' + (index + 1) + ' ·')
    await page.getByRole('button', { name: /playback speed/ }).click()
    if (index === 6) {
      await page.getByRole('button', { name: 'Hint', exact: true }).click()
      await expect(page.getByRole('dialog', { name: 'Room hint' })).toContainText('enemyAhead')
      await page.keyboard.press('Escape')
    }
    await page.keyboard.press('e')
    await page.getByTestId('code-editor').fill(code)
    await page.getByTestId('run-code-btn').click()
    await expect(page.getByTestId('quest-victory-banner')).toContainText('XP', { timeout: 8500 })
    if (index !== 6) {
      await page.getByRole('button', { name: 'Next room' }).click()
      await expect(page.getByTestId('hero')).toBeVisible()
    }
  }
  await page.getByRole('button', { name: 'Victory card' }).click()
  await expect(page.getByTestId('boss-grade')).toHaveText('S')
  await page.getByRole('button', { name: /Inspect Character/ }).click()
  await page.reload()
  await expect(page.getByTestId('hud-level')).toHaveText('LV.7')
  await expect(page.getByTestId('hud-xp')).toHaveText('XP 1200')
  await expect(page.getByTestId('equip-slot-head')).toContainText('Crown of Escape')
  await page.getByTestId('nav-inventory-btn').click()
  await expect(page.getByText('Hint scrolls · 1')).toBeVisible()
  await page.getByTestId('open-chest-btn').click()
  await expect(page.getByTestId('chest-reward-toast')).toContainText('+35 Gems')
  await page.getByTestId('nav-track-btn').click()
  await expect(page.getByTestId('hud-quests')).toContainText('ROOMS 7/70')
  await page.getByRole('button', { name: /Foundations of the Keep/ }).click()
  await page.getByRole('button', { name: /Room 1:/ }).click()
  await page.getByRole('button', { name: 'Replay' }).click()
  await expect(page.getByTestId('hero')).toBeVisible()
  await page.keyboard.press('e')
  await page.getByTestId('run-code-btn').click()
  await expect(page.getByTestId('quest-victory-banner')).toContainText('already collected')
  expect(errors).toEqual([])
})
