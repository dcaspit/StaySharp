import { expect, test } from '@playwright/test'

test('moving between maps updates each biome from the keep to the frontier', async ({ page }) => {
  await page.goto('/rooms')
  const map = page.getByTestId('biome-map')
  await expect(map).toHaveAttribute('data-dungeon', '1')
  await expect(map).toHaveAttribute('data-biome', 'stone-keep')
  await expect(page.getByRole('heading', { name: /Stone Keep Courtyard|Campaign map/ })).toBeVisible()

  await page.getByTestId('map-portal-east').click()
  await expect(map).toHaveAttribute('data-dungeon', '2')
  await expect(page.getByTestId('biome-map')).toHaveAttribute('data-biome', 'scribe-vaults')

  await page.getByTestId('map-portal-east').click()
  await expect(page.getByTestId('biome-map')).toHaveAttribute('data-dungeon', '3')
  await expect(page.getByTestId('biome-map')).toHaveAttribute('data-biome', 'forked-caverns')
  await expect(page.getByTestId('map-portal-east')).toContainText('Frontier Gate')

  await page.getByTestId('map-portal-east').click()
  await expect(page.getByTestId('full-edition-paywall')).toBeVisible()
  await page.getByRole('button', { name: 'Keep exploring maps' }).click()
  await expect(page.getByTestId('biome-map')).toHaveAttribute('data-dungeon', '4')
  await expect(page.getByTestId('biome-map')).toHaveAttribute('data-biome', 'foundry-aqueducts')

  await page.keyboard.press('ArrowLeft')
  await expect(page.getByTestId('biome-map')).toHaveAttribute('data-dungeon', '3')
  await page.getByTestId('journey-dungeon-1').click()
  await expect(page.getByTestId('biome-map')).toHaveAttribute('data-biome', 'stone-keep')
})

test('dungeons 1–3 stay playable while dungeon 4–10 rooms open the Full Edition paywall', async ({
  page,
}) => {
  await page.goto('/room/first-gate')
  await expect(page.getByTestId('hero')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('The First Gate')
  await page.keyboard.press('e')
  await expect(page.getByTestId('code-editor')).toBeVisible()
  await page.keyboard.press('Escape')

  await page.goto('/rooms')
  await page.getByTestId('journey-dungeon-4').click()
  const paywall = page.getByTestId('full-edition-paywall')
  await expect(paywall).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: /Room 22:/ }).click()
  await expect(paywall).toBeVisible()
  await expect(paywall).toContainText('Dungeons 1–3 (21 rooms)')
  await expect(paywall).toContainText('Dungeons 4–10 (49 TypeScript rooms)')
  await expect(paywall).toContainText('$79/yr')
  await expect(paywall).toContainText('Guild Pass')
  await expect(paywall).not.toContainText('Steam')
  await expect(paywall).not.toContainText('$19.99')
  await expect(paywall).toContainText('Array & Functional Mastery')
  await expect(paywall).toContainText('Grandmaster Trials')
  await expect(paywall.getByRole('button', { name: 'Back to Dungeon 3' })).toBeVisible()
  await expect(paywall.getByRole('button', { name: 'Keep exploring maps' })).toBeVisible()
  await expect(page.locator('input[type="password"], input[autocomplete="cc-number"]')).toHaveCount(0)
  await paywall.getByRole('button', { name: 'Keep exploring maps' }).click()
  await expect(paywall).toHaveCount(0)
  await expect(page.getByTestId('biome-map')).toHaveAttribute('data-dungeon', '4')

  await page.goto('/room/map-mill')
  await expect(page.getByTestId('full-edition-paywall')).toBeVisible()
  await expect(page.getByTestId('code-editor')).toHaveCount(0)
  await expect(page).toHaveURL(/room\/map-mill$/)

  await page.goto('/room/grandmaster')
  await expect(page.getByTestId('full-edition-paywall')).toBeVisible()
  await expect(page.getByTestId('code-editor')).toHaveCount(0)
})
