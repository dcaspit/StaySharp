import { expect, test } from '@playwright/test'

test('quest map, accessible list, locked quests and browser history', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('continue-quest-btn')).toBeInViewport({ ratio: 1 })
  await page.getByRole('button', { name: 'List', exact: true }).click()
  await page.getByRole('button', { name: /Quest 2:/ }).click()
  await expect(page.getByRole('dialog')).toContainText('to unlock')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByRole('button', { name: /Quest 1:/ }).click()
  await page.getByRole('button', { name: 'Enter quest' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('The Vertical Axis Trap')
  await page.goBack()
  await expect(page.getByRole('button', { name: 'List', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await page.goto('/quest/rn-7-boss-lord-jank')
  await expect(page).toHaveURL(/\/$/)
})

test('draft survives immediate reload; timeout leaves the editor usable', async ({ page, isMobile }) => {
  await page.goto('/')
  await page.getByTestId('continue-quest-btn').click()
  await page.getByTestId('trivia-choice-a').click()
  await expect(page.getByTestId('trivia-choice-a')).toContainText('Try again')
  await page.getByTestId('trivia-choice-b').click()
  await page.getByTestId('claim-xp-btn').click()
  const code = page.getByTestId('code-editor')
  const loop = 'function buildCardStyle(){ while(true){} }'
  await code.fill(loop)
  await page.reload()
  await expect(code).toHaveText(loop)
  await page.getByTestId('run-code-btn').click()
  await expect(page.getByRole('alert')).toContainText('Timed out', { timeout: 7000 })
  if (isMobile) await page.getByRole('button', { name: 'Back to code' }).click()
  await page.getByRole('button', { name: 'Reset code' }).click()
  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect(code).toHaveText(loop)
  await page.getByRole('button', { name: 'Fullscreen editor' }).click()
  await code.fill('function buildCardStyle(){return {}}')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Fullscreen editor' })).toBeVisible()
  await code.press('Control+Enter')
  await expect(page.getByText('Tests · 0/3 passed')).toBeVisible()
})

test('preview equipment, spend a potion and persist rewards before leaving the quest', async ({ page }) => {
  await page.goto('/character')
  await page.getByTestId('equip-slot-weapon').click()
  await page.getByRole('button', { name: 'Unequip' }).click()
  await expect(page.getByTestId('char-mp')).toHaveText('60 / 60')
  await page.getByTestId('equip-slot-weapon').click()
  await page.getByRole('button', { name: 'Equip item' }).click()
  await expect(page.getByTestId('char-mp')).toHaveText('65 / 65')
  await page.getByTestId('nav-inventory-btn').click()
  await page.getByRole('button', { name: 'Activate potion' }).click()
  await page.getByTestId('nav-track-btn').click()
  await page.getByTestId('continue-quest-btn').click()
  await page.getByTestId('trivia-choice-b').click()
  await expect(page.getByTestId('quest-victory-banner')).toContainText('+200 XP')
  await page.reload()
  await page.getByTestId('trivia-choice-b').click()
  await expect(page.getByTestId('quest-victory-banner')).toContainText('already collected')
  await expect(page.getByTestId('hud-xp')).toHaveText('XP 200')
})

test('character page shows visual item tiles with hover stat tooltips and live preview', async ({
  page,
  isMobile,
}) => {
  await page.goto('/character')
  await expect(page.getByTestId('gear-bag-grid')).toBeVisible()
  await expect(page.getByTestId('bag-item-eq-head-crown')).toBeVisible()

  if (!isMobile) {
    // Hovering equipped weapon slot reveals RPG tooltip with exact stats
    await page.getByTestId('equip-slot-weapon').hover()
    const weaponTip = page.getByTestId('slot-tooltip-weapon')
    await expect(weaponTip).toBeVisible()
    await expect(weaponTip).toContainText('Wooden Stylus')
    await expect(weaponTip).toContainText('+2')
    await expect(weaponTip).toContainText('+5')

    // Hovering locked legendary Crown reveals its stats, unlock quest, and live power delta
    await page.getByTestId('bag-item-eq-head-crown').hover()
    const crownTip = page.getByTestId('item-tooltip-eq-head-crown')
    await expect(crownTip).toBeVisible()
    await expect(crownTip).toContainText('Crown of 60 FPS')
    await expect(crownTip).toContainText('+80')
    await expect(crownTip).toContainText('Unlock: Boss: Lord Jank')
  } else {
    // On mobile, tapping a tile reveals the selected item inspector bar with stats
    await page.getByTestId('bag-item-eq-head-crown').click()
    await expect(page.getByTestId('selected-item-bar')).toContainText('Crown of 60 FPS')
    await expect(page.getByTestId('selected-item-bar')).toContainText('+80 HP')
  }
})
