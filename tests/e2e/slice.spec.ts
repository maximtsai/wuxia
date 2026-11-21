import { test, expect, type Page } from '@playwright/test';
import { newSession, type Player } from '../../src/core/session';
import {
  selectClass,
  skillRank,
  addExperience,
} from '../../src/core/progression';
import {
  interactables,
  newWorld,
  rooms,
  type RoomId,
  type WorldState,
  FULL_RECOVERY_PRICE,
} from '../../src/content/world';
import { activeSkills } from '../../src/content/phase2';
import { potions } from '../../src/content/catalog';
test.use({ hasTouch: true });
async function seed(
  page: Page,
  player: Player,
  world: WorldState = newWorld(),
) {
  await page.goto('./');
  await page.evaluate(
    (data) => localStorage.setItem('rpg.phase1.save', JSON.stringify(data)),
    { version: 4, player, world },
  );
  await page
    .getByRole('button', { name: 'Continue saved game ↗', exact: true })
    .click();
}
// Room objects only show their card up close: click one to walk over to it.
async function approach(page: Page, name: string) {
  const title = await page.locator('.room-title').textContent();
  const id = (Object.keys(rooms) as RoomId[]).find(
    (r) => rooms[r].name === title,
  )!;
  const o = interactables[id].find((i) => i.name === name)!;
  const box = (await page.locator('canvas').boundingBox())!;
  await page.mouse.click(
    box.x + (box.width * o.x) / 1600,
    box.y + (box.height * o.y) / 900,
  );
  // Up close only a prompt shows; E opens the object's card.
  await expect(page.locator('.interact-hint')).toHaveText(
    'Press E to interact with ' + name,
    { timeout: 10_000 },
  );
  // Single-action objects act on E; others open their card.
  await page.keyboard.press('e');
}
async function walkTo(page: Page, x: number, y: number) {
  const box = (await page.locator('canvas').boundingBox())!;
  await page.mouse.click(
    box.x + (box.width * x) / 1600,
    box.y + (box.height * y) / 900,
  );
}
async function use(page: Page, name: string) {
  await expect(
    page.getByRole('heading', { name: 'Your turn', exact: true }),
  ).toBeVisible();
  // Clicking an action uses it immediately; there is no confirm step.
  await page.getByRole('button', { name, exact: true }).click();
}
function profile() {
  const p = newSession().player;
  selectClass(p, 'warrior');
  return p;
}
async function portal(page: Page, name: string) {
  const title = await page.locator('.room-title').textContent();
  const id = (Object.keys(rooms) as RoomId[]).find(
    (r) => rooms[r].name === title,
  )!;
  await approach(
    page,
    interactables[id].find((i) => i.actions.includes('encounters'))!.name,
  );
  await page
    .getByRole('button', { name: 'Enter ' + name, exact: true })
    .click();
}

// Browser-only concerns. Game rules (deliveries, shops, respec, retries,
// potions, portal gating) are covered by the unit tests.
test('doorway plaques explain locks and both parts work on touch', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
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

test('E prioritizes nearby actions, then uses entrances without bypassing locks', async ({
  page,
}) => {
  await seed(page, profile());
  const up = page.locator('.doorway-sign[data-direction="up"]');
  // At this point the Keeper and entrance are both in range.
  await walkTo(page, 800, 305);
  await expect(up).toHaveClass(/doorway-near/);
  await expect(page.locator('.context-prompt')).toContainText(
    'FULL RECOVERY (FREE)',
  );
  await page.keyboard.press('e');
  await expect(page.locator('.interact-card')).toBeVisible();
  await expect(page.locator('.interact-card > .kbd-only')).toHaveText(
    'E FULL RECOVERY (FREE)',
  );
  await expect(page.locator('.room-title')).toHaveText('Entry');
  await page.keyboard.press('Escape');

  await walkTo(page, 800, 285);
  await expect(page.locator('.context-prompt')).toHaveCount(0);
  await expect(up).toHaveClass(/doorway-near/);
  // Menus and pause retain control of the keyboard.
  await page.keyboard.press('o');
  await page.keyboard.press('e');
  await expect(page.locator('.room-title')).toHaveText('Entry');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await page.keyboard.press('e');
  await expect(
    page.getByRole('heading', { name: 'Paused', exact: true }),
  ).toBeVisible();
  await page.keyboard.press('Escape');

  await page.keyboard.down('e');
  await expect(page.locator('.room-title')).toHaveText('Provision Hall');
  const down = page.locator('.doorway-sign[data-direction="down"]');
  await expect(down).toHaveClass(/doorway-near/);
  // Arrival is at the linking entry, and holding E cannot bounce back.
  await page.keyboard.down('e');
  await expect(page.locator('.room-title')).toHaveText('Provision Hall');
  await page.keyboard.up('e');
  await page.keyboard.press('E');
  await expect(page.locator('.room-title')).toHaveText('Entry');
  await expect(up).toHaveClass(/doorway-near/);

  await walkTo(page, 800, 700);
  await expect(down).toHaveClass(/doorway-near/);
  await expect(page.locator('.context-prompt')).toHaveCount(0);
  await page.keyboard.press('e');
  await expect(page.getByRole('status')).toHaveText(
    'Clear the Human Gateway to leave the temple.',
  );
  await expect(page.locator('.room-title')).toHaveText('Entry');

  await walkTo(page, 500, 700);
  await expect(down).not.toHaveClass(/doorway-near/);
  await page.keyboard.press('e');
  await expect(page.locator('.room-title')).toHaveText('Entry');
});

test('tonic station uses a short uppercase prompt and refills on E', async ({
  page,
}) => {
  const p = profile();
  p.bottles.forEach((b) => (b.charges = 0));
  const w = newWorld();
  w.room = 'potions';
  await seed(page, p, w);
  await walkTo(page, 470, 690);
  const prompt = page.locator('.context-prompt');
  await expect(prompt).toHaveText('E REFILL POTIONS');
  await page.keyboard.press('e');
  await expect(page.locator('.bottle-slot').first()).toHaveAttribute(
    'aria-label',
    /4 of 4 charges/,
  );
  await expect(prompt).toHaveText('E REFILL POTIONS');
  await expect(page.locator('.interact-card')).toHaveCount(0);
});

test('shop rows keep purchases and the two bottle slots usable on phone', async ({
  page,
}) => {
  const p = profile();
  p.gold = 100;
  const w = newWorld();
  w.room = 'potions';
  await seed(page, p, w);
  await approach(page, 'Potion seller');
  const buy = page.getByRole('button', {
    name: 'Buy Concentrated draught',
    exact: true,
  });
  // Keyboard focus starts with a purchase, away from the clear-slot buttons.
  await expect(buy).toBeFocused();
  await expect(
    page.locator('.shop-list [data-ui="icon-gold"]').first(),
  ).toBeVisible();
  await buy.click();
  await page.setViewportSize({ width: 390, height: 844 });
  const row = page.locator('.shop-row').filter({
    has: page.getByRole('heading', {
      name: 'Concentrated draught',
      exact: true,
    }),
  });
  await page.getByRole('button', { name: 'Clear slot 1', exact: true }).tap();
  await row.getByRole('button', { name: 'Slot 1', exact: true }).tap();
  await expect(page.locator('.equipped-bottle').first()).toContainText(
    'Concentrated draught',
  );
  await expect(page.locator('.bottle-slot').first()).toHaveAttribute(
    'aria-label',
    `Slot 1: ${potions.strong.name}, ${potions.strong.charges} of ${potions.strong.charges} charges`,
  );
  await expect(row).toContainText('Equipped in slot 1');
  await expect(page.locator('.equipped-bottle').nth(1)).toContainText(
    'Qi draught',
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test('touch combat: target, act, and fit a phone screen', async ({ page }) => {
  const p = profile();
  const w = newWorld();
  w.room = 'human';
  w.cleared.human = 3;
  await seed(page, p, w);
  await portal(page, 'Human Gateway 4');
  await expect(
    page.getByRole('heading', { name: 'Your turn', exact: true }),
  ).toBeVisible();
  // Only owned actions are offered: learned skills, no empty potion slots.
  const learned = activeSkills.filter((id) => skillRank(p, id) > 0);
  await expect(page.locator('.skill-grid .skill-button')).toHaveCount(
    learned.length,
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(
    page.getByRole('group', { name: 'Enemy intentions' }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.getByRole('button', { name: 'Alley Cutpurse', exact: true }).tap();
  await expect(
    page.getByRole('button', { name: 'Attack', exact: true }),
  ).toContainText('→ Alley Cutpurse');
  const logged = await page.locator('.combat-log li').count();
  await use(page, 'Attack');
  await expect
    .poll(() => page.locator('.combat-log li').count())
    .toBeGreaterThan(logged);
  // Through the enemy's turn too, only learned skills are offered.
  await expect(page.locator('.skill-grid .skill-button')).toHaveCount(
    learned.length,
  );
});

test('victory EXP is collected on return, and Continue never grants it twice', async ({
  page,
}) => {
  const p = profile(),
    w = newWorld();
  p.xp = 49;
  p.inventory.push('masterwork');
  p.weapon = 'masterwork';
  w.room = 'human';
  await seed(page, p, w);
  await portal(page, 'Human Gateway 1');
  for (let i = 0; i < 8; i++) {
    await use(page, 'Attack');
    if (
      await page
        .getByRole('heading', { name: 'Victory', exact: true })
        .isVisible()
    )
      break;
  }
  await expect(
    page.getByRole('heading', { name: 'Victory', exact: true }),
  ).toBeVisible();
  await expect(page.locator('.fight-summary')).toContainText('EXP to collect');
  await expect(page.locator('.level-up-dialog')).toHaveCount(0);
  await page
    .getByRole('button', { name: 'Return to room', exact: true })
    .click();
  const dialog = page.getByRole('dialog', { name: 'Level up', exact: true });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.level-up-levels')).toContainText('Lv 1');
  await expect(dialog.locator('.level-up-levels')).toContainText('Lv 2');
  await expect(
    dialog.locator('.collected-rewards [data-ui="icon-gold"]'),
  ).toBeVisible();
  await expect(dialog.locator('.collected-rewards')).toContainText(
    'Balanced blade',
  );
  await expect(dialog.locator('.collected-rewards')).toContainText(
    'Human Gateway 2 unlocked',
  );
  const proceed = dialog.getByRole('button', { name: 'Continue', exact: true });
  await expect(proceed).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(
    dialog.getByRole('button', { name: 'Skill Tree', exact: true }),
  ).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(proceed).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(
    dialog.getByRole('button', { name: 'Skill Tree', exact: true }),
  ).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(proceed).toBeFocused();
  await page.screenshot({
    path: test.info().outputPath('level-up-desktop.png'),
  });
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('rpg.phase1.autosave')!),
  );
  expect(saved.player.level).toBe(2);
  expect(saved.world.cleared.human).toBe(1);
  expect(saved.player.inventory).toContain('earned');
  // Let the autosave notice expire; it must not dismiss or rebuild the dialog.
  await page.waitForTimeout(4200);
  await expect(proceed).toBeFocused();
  await proceed.click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('.player-level')).toHaveText('Lv 2');
  await page.reload();
  await page
    .getByRole('button', { name: 'Continue saved game ↗', exact: true })
    .click();
  await expect(page.locator('.player-level')).toHaveText('Lv 2');
  await expect(page.locator('.level-up-dialog')).toHaveCount(0);
  const reloaded = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('rpg.phase1.autosave')!),
  );
  expect(reloaded.player.xp).toBe(saved.player.xp);
  expect(reloaded.player.gold).toBe(saved.player.gold);
  expect(reloaded.world.cleared.human).toBe(1);
});

test('training EXP waits for exit and the phone celebration opens the skill tree', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const p = profile(),
    w = newWorld();
  p.xp = 49;
  p.energy = 2;
  w.room = 'training';
  await seed(page, p, w);
  await portal(page, 'Basic Training');
  await use(page, 'Attack');
  await expect(
    page.getByRole('heading', { name: 'Training ended', exact: true }),
  ).toBeVisible();
  await expect(page.locator('.fight-summary')).toContainText('EXP to collect');
  await expect(page.locator('.level-up-dialog')).toHaveCount(0);
  expect(
    await page.evaluate(() => localStorage.getItem('rpg.phase1.autosave')),
  ).toBeNull();
  await page.getByRole('button', { name: 'Return', exact: true }).tap();
  const dialog = page.getByRole('dialog', { name: 'Level up', exact: true });
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate((e) => getComputedStyle(e).animationName)).toBe(
    'none',
  );
  const box = await dialog.boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(16);
  expect(box!.x + box!.width).toBeLessThanOrEqual(374);
  expect(box!.y).toBeGreaterThanOrEqual(16);
  expect(box!.y + box!.height).toBeLessThanOrEqual(828);
  await page.screenshot({ path: test.info().outputPath('level-up-phone.png') });
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('rpg.phase1.autosave')!),
  );
  expect(saved.player.level).toBe(2);
  expect(saved.player.xp).toBe(2);
  expect(saved.player.energy).toBe(saved.player.maxEnergy);
  await dialog.getByRole('button', { name: 'Skill Tree', exact: true }).tap();
  await expect(page.locator('.level-up-dialog')).toHaveCount(0);
  await expect(
    page.getByRole('heading', { name: 'Skill tree', exact: true }),
  ).toBeVisible();
  await expect(page.locator('.tree-head')).toContainText('1 Skill Point');
  await page.getByRole('button', { name: 'Close skills', exact: true }).tap();
  await expect(page.locator('.player-level')).toHaveText('Lv 2');
});

test('return without a level-up shows collected loot and sound can be muted', async ({
  page,
}) => {
  const p = profile(),
    w = newWorld();
  addExperience(p, 50);
  p.inventory.push('masterwork');
  p.weapon = 'masterwork';
  w.room = 'human';
  await seed(page, p, w);
  await portal(page, 'Human Gateway 1');
  for (let i = 0; i < 8; i++) {
    await use(page, 'Attack');
    if (
      await page
        .getByRole('heading', { name: 'Victory', exact: true })
        .isVisible()
    )
      break;
  }
  await expect(
    page.locator('.fight-summary [data-ui="icon-gold"]'),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Return to room', exact: true })
    .click();
  await expect(page.locator('.level-up-dialog')).toHaveCount(0);
  await expect(
    page.getByRole('heading', { name: 'Rewards collected' }),
  ).toBeVisible();
  await expect(page.locator('.return-summary')).toContainText('Balanced blade');
  await expect(page.locator('.return-summary')).toContainText(
    'Human Gateway 2 unlocked',
  );
  const roomBox = (await page.locator('#game').boundingBox())!;
  await expect
    .poll(async () =>
      Math.round((await page.locator('canvas').boundingBox())!.width),
    )
    .toBe(Math.round(roomBox.width));
  await page.screenshot({ path: test.info().outputPath('return-rewards.png') });
  await page
    .getByRole('button', { name: 'Close rewards', exact: true })
    .click();
  await expect(page.locator('.return-summary')).toHaveCount(0);
  await page.getByRole('button', { name: 'Options', exact: true }).click();
  await page.getByRole('button', { name: 'Sound: on', exact: true }).click();
  const preferences = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('wandering-path.preferences')!),
  );
  expect(preferences.music).toBe(0);
  expect(preferences.soundEffects).toBe(0);
  await page.getByRole('button', { name: 'Options', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Sound: off', exact: true }),
  ).toBeVisible();
});

for (const [name, initialGold, remainingGold] of [
  ['paid', FULL_RECOVERY_PRICE + 2, 2],
  ['waived', FULL_RECOVERY_PRICE - 1, FULL_RECOVERY_PRICE - 1],
] as const) {
  test(`Keeper recovery is ${name}, and the monk only saves`, async ({
    page,
  }) => {
    const p = profile();
    p.life = 1;
    p.mana = p.energy = 0;
    p.gold = initialGold;
    p.bottles[0].charges = 1;
    // Exhausted legacy saves still get the new unlimited recovery service.
    const world = { ...newWorld(), restoresUsed: 10 };
    await seed(page, p, world);
    await approach(page, 'Meditating monk');
    await expect(page.locator('.context-prompt')).toContainText(
      'SAVE PROGRESS',
    );
    const before = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('rpg.phase1.save')!),
    );
    expect(before.player.life).toBe(1);
    expect(before.player.energy).toBe(0);
    expect(before.player.gold).toBe(initialGold);
    await expect(page.locator('.interact-card')).toHaveCount(0);
    await approach(page, 'Keeper');
    const label =
      name === 'paid'
        ? `Full recovery (${FULL_RECOVERY_PRICE} gold)`
        : 'Full recovery (free)';
    const recovery = page.getByRole('button', { name: label, exact: true });
    if (name === 'paid')
      await expect(recovery.locator('[data-ui="icon-gold"]')).toBeVisible();
    await recovery.click();
    await expect(page.locator('.gold-counter')).toContainText(
      String(remainingGold),
    );
    await expect(
      page.getByRole('button', { name: 'Full recovery (free)', exact: true }),
    ).toBeDisabled();
    await expect(page.locator('.interact-card')).toContainText(
      'Already fully restored',
    );
    await expect(page.locator('.bottle-slot').first()).toHaveAttribute(
      'aria-label',
      /1 of 4 charges/,
    );
    await approach(page, 'Meditating monk');
    const after = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('rpg.phase1.save')!),
    );
    expect(after.player.life).toBe(after.player.maxLife);
    expect(after.player.mana).toBe(after.player.maxMana);
    expect(after.player.energy).toBe(after.player.maxEnergy);
    expect(after.player.gold).toBe(remainingGold);
    expect(after.world.restoresUsed).toBeUndefined();
  });
}
