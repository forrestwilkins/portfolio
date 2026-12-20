import { expect, test } from '@playwright/test';

const route = '/rust-in-the-age-of-ai';

test('ownership lab and saved navigation', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(route + '#ownership');
  const click = (name: string) =>
    page.getByRole('button', { name, exact: true }).click();
  await click('Borrow');
  await click('Borrow mutably');
  await expect(page.locator('.error')).toContainText('E0502');
  await click('End loans');
  await click('Move');
  await click('Use a');
  await expect(page.locator('.error')).toContainText('E0382');
  const scene = page.locator('.scene polygon').first();
  const before = await scene.getAttribute('points');
  await click('Rotate right');
  expect(await scene.getAttribute('points')).not.toBe(before);
  await click('Stamp chapter');
  await page.keyboard.press('ArrowRight');
  await click('Enum');
  await click('Ratified');
  await expect(
    page.getByRole('status').filter({ hasText: 'Transition denied' }),
  ).toBeVisible();
  await page.getByText('← Portfolio').click();
  await page.getByText('Rust in the Age of AI').click();
  await page.getByText('Resume reading →').click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    'invalid states',
  );
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByText('✓ Completed')).toBeVisible();
  expect(errors).toEqual([]);
});

test('mobile guide works without GPU and with reduced motion', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto(route);
  for (let i = 0; i <= 13; i++) {
    if (i)
      await expect(page.locator('article small').first()).toContainText(
        'CHAPTER ' + String(i).padStart(2, '0'),
      );
    else await expect(page.locator('.cover')).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(360);
    expect(
      await page
        .locator('#manual')
        .evaluate((el) => el.getAnimations({ subtree: true }).length),
    ).toBe(0);
    if (i < 13) await page.keyboard.press('ArrowRight');
  }
  await page
    .getByRole('button', { name: 'Build a borrowed log parser' })
    .click();
  await page.reload();
  await expect(page.getByText('✓ Build a borrowed log parser')).toBeVisible();
});

test('simulation steps and motion controls', async ({ page }) => {
  await page.goto(route + '#ownership');
  const click = (name: string) =>
    page.getByRole('button', { name, exact: true }).click();
  await click('Step');
  await expect(page.locator('.lab')).toContainText('1 shared');
  await expect(page.locator('.crab').first()).toHaveCSS(
    'animation-name',
    'manual-rise',
  );
  await click('Pause motion');
  await expect(page.locator('.crab').first()).toHaveCSS(
    'animation-name',
    'none',
  );
  await page.goto(route + '#concurrency');
  for (const action of [
    'Start',
    'Room',
    'Task B',
    'Start',
    'Log',
    'Room',
    'Task A',
    'Log',
  ])
    await click(action);
  await expect(page.locator('.lab')).toContainText('Deadlock.');
  await click('Release');
  await click('Reset');
  await click('Start');
  for (let i = 0; i < 4; i++) await click('Send');
  await expect(page.locator('.lab')).toContainText('Backpressure · full queue');
  await page.goto(route + '#production');
  await click('Pingora');
  await expect(page.locator('table')).toContainText('30');
  await page.goto(route + '#review');
  await click('Borrow &str');
  await expect(
    page.getByRole('status').filter({ hasText: 'Good call.' }),
  ).toBeVisible();
});
