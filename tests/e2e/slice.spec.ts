import { test, expect, type Page } from '@playwright/test';
import { newSession, type Player } from '../../src/core/session';
import { selectClass } from '../../src/core/progression';
import { newWorld, type WorldState } from '../../src/content/world';
import { SAVE_KEY, SAVE_VERSION } from '../../src/platform/save';
test.use({ hasTouch: true });
async function seed(
  page: Page,
  player: Player,
  world: WorldState = newWorld(),
) {
  await page.goto('./');
  await page.evaluate(
    ({ key, data }) => localStorage.setItem(key, JSON.stringify(data)),
    { key: SAVE_KEY, data: { version: SAVE_VERSION, player, world } },
  );
  await page
    .getByRole('button', { name: 'Continue saved game ↗', exact: true })
    .click();
}
function profile() {
  const p = newSession().player;
  selectClass(p, 'warrior');
  return p;
}

// Browser-only concerns. Game rules (deliveries, shops, respec, retries,
// potions, portal gating) are covered by the unit tests.
test('doorway plaques explain locks and both parts work on touch', async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 }); // a phone, held in landscape
  await seed(page, profile());

  const exit = page.getByRole('button', { name: 'Temple Exit (locked)' });
  await expect(exit.locator('.doorway-lock')).toBeVisible();
  await exit.tap();
  await expect(page.getByRole('status')).toHaveText(
    'Clear the Human Gateway to leave the temple.',
  );
  await expect(page.locator('.room-title')).toHaveText('Entry');

  const hall = page.getByRole('button', { name: 'Provision Hall' });
  await hall.focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Tab');
  await expect(hall.locator('.doorway-hint')).toHaveCSS('opacity', '1');
  await expect(hall).toHaveAccessibleDescription('Potions, meals & refills');
  await hall.tap();
  await expect(page.locator('.room-title')).toHaveText('Provision Hall');

  await page
    .getByRole('button', { name: 'Entry', exact: true })
    .locator('.doorway-threshold')
    .tap();
  await expect(page.locator('.room-title')).toHaveText('Entry');
});
