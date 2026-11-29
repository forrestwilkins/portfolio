import { expect, test, type Page } from '@playwright/test';
import { SLOTS_PATH, SLOTS_PIN } from '../lib/data';
import { fixtureReels, STUBBED_RANDOM, stubbedSpinResult } from '../lib/reels';

const slotsAccessTokenKey = 'slotsAccessToken';

test('slots page stays locked until the correct PIN is entered', async ({
  page,
}) => {
  await page.goto(SLOTS_PATH);

  const pinInput = page.getByLabel('Enter PIN');
  const unlockButton = page.getByRole('button', { name: 'Unlock' });
  const spinButton = page.getByRole('button', { name: 'Spin', exact: true });

  await expect(pinInput).toBeVisible();
  await expect(unlockButton).toBeDisabled();
  await expect(spinButton).toBeHidden();

  await pinInput.fill('000000');
  await unlockButton.click();

  await expect(page.getByRole('alert')).toHaveText('Wrong PIN');
  await expect(pinInput).toHaveValue('');
  await expect(spinButton).toBeHidden();
  expect(
    await page.evaluate(
      (key) => localStorage.getItem(key),
      slotsAccessTokenKey,
    ),
  ).toBeNull();

  await pinInput.fill(SLOTS_PIN);
  await unlockButton.click();

  await expect(spinButton).toBeVisible();
  await expect(pinInput).toBeHidden();
});

test('slots access survives reload and a return visit with a valid token', async ({
  context,
  page,
}) => {
  await page.goto(SLOTS_PATH);
  await page.getByLabel('Enter PIN').fill(SLOTS_PIN);
  await page.getByRole('button', { name: 'Unlock' }).click();

  const spinButton = page.getByRole('button', { name: 'Spin', exact: true });
  await expect(spinButton).toBeVisible();

  const { accessToken, anonymousToken } = await page.evaluate(
    (key) => ({
      accessToken: localStorage.getItem(key),
      anonymousToken: localStorage.getItem('token'),
    }),
    slotsAccessTokenKey,
  );
  expect(accessToken).toBeTruthy();
  expect(anonymousToken).toBeTruthy();
  expect(accessToken).not.toBe(anonymousToken);

  const withoutToken = await page.request.get('/api/slots/reels');
  expect(withoutToken.status()).toBe(401);
  expect(await withoutToken.json()).toEqual({ unlocked: false });

  await page.reload();
  await expect(spinButton).toBeVisible();
  await expect(page.getByLabel('Enter PIN')).toBeHidden();

  await page.close();
  const returningPage = await context.newPage();
  await returningPage.goto(SLOTS_PATH);
  const returnSpinButton = returningPage.getByRole('button', {
    name: 'Spin',
    exact: true,
  });
  await expect(returnSpinButton).toBeVisible();
  await expect(returningPage.getByLabel('Enter PIN')).toBeHidden();
  await expect(returningPage.getByRole('group')).toHaveCount(
    fixtureReels.length,
  );

  await returningPage.evaluate(
    ({ key, token }) => {
      localStorage.setItem(key, token);
    },
    { key: slotsAccessTokenKey, token: anonymousToken! },
  );
  await returningPage.reload();
  await expect(returningPage.getByLabel('Enter PIN')).toBeVisible();
  await expect(returnSpinButton).toBeHidden();
  expect(
    await returningPage.evaluate(
      (key) => localStorage.getItem(key),
      slotsAccessTokenKey,
    ),
  ).toBeNull();
});

type SpinSnapshot = {
  buttonDisabled: boolean;
  offsets: (string | null)[];
  landed: (string | null)[];
};

const recordSpin = (page: Page) =>
  page.evaluate(() => {
    const snapshots: SpinSnapshot[] = [];
    (window as unknown as { spinSnapshots: SpinSnapshot[] }).spinSnapshots =
      snapshots;

    const button = document.querySelector<HTMLButtonElement>('.slots-spin')!;
    const reels = [...document.querySelectorAll('[role="group"]')];
    const capture = () => {
      if (button.disabled || snapshots.length > 0) {
        snapshots.push({
          buttonDisabled: button.disabled,
          offsets: reels.map((reel) => {
            const strip = reel.querySelector(
              '.slots-reel-strip[aria-hidden="true"]',
            );
            return strip ? getComputedStyle(strip).transform : null;
          }),
          landed: reels.map(
            (reel) =>
              reel.querySelector('[data-reel-result]')?.textContent ?? null,
          ),
        });
      }

      if (button.disabled || snapshots.length === 0) {
        requestAnimationFrame(capture);
      }
    };
    requestAnimationFrame(capture);
  });

const getSpinSnapshots = (page: Page) =>
  page.evaluate(
    () =>
      (window as unknown as { spinSnapshots: SpinSnapshot[] }).spinSnapshots,
  );

test('all three reels show their configured labels and spin results', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript((value) => {
    Math.random = () => value;
  }, STUBBED_RANDOM);
  await page.goto(SLOTS_PATH);
  await page.getByLabel('Enter PIN').fill(SLOTS_PIN);
  await page.getByRole('button', { name: 'Unlock' }).click();

  const spinButton = page.getByRole('button', { name: 'Spin', exact: true });
  const reels = page.getByRole('group');
  const expectedLabels = fixtureReels.map(({ label }) => label);

  await expect(reels).toHaveCount(expectedLabels.length);
  for (const [index, label] of expectedLabels.entries()) {
    const reel = reels.nth(index);
    await expect(reel).toHaveAccessibleName(label);
    await expect(reel.getByText(label, { exact: true })).toBeVisible();
    await expect(reel.locator('[data-reel-result]')).toHaveText('—');
  }
  await recordSpin(page);
  await spinButton.click();
  await expect(spinButton).toBeEnabled();

  const expectedResult = stubbedSpinResult;
  for (const [index, value] of expectedResult.entries()) {
    await expect(reels.nth(index).locator('[data-reel-result]')).toHaveText(
      value,
    );
  }
  await expect(page.getByRole('status')).toHaveText(expectedResult.join(', '));

  await expect
    .poll(async () => (await getSpinSnapshots(page)).at(-1))
    .toEqual({
      buttonDisabled: false,
      offsets: [null, null, null],
      landed: expectedResult,
    });

  const snapshots = await getSpinSnapshots(page);
  const rolling = snapshots.filter(({ buttonDisabled }) => buttonDisabled);
  expect(rolling.length).toBeGreaterThan(0);

  for (const index of expectedResult.keys()) {
    const offsets = new Set(
      rolling.map((snapshot) => snapshot.offsets[index]).filter(Boolean),
    );
    expect(
      offsets.size,
      `reel ${index + 1} moves continuously`,
    ).toBeGreaterThan(3);
  }

  const stopFrames = expectedResult.map((_, index) =>
    snapshots.findIndex(({ landed }) => landed[index] !== null),
  );
  expect(stopFrames[0]).toBeGreaterThan(0);
  expect(stopFrames[1]).toBeGreaterThan(stopFrames[0]);
  expect(stopFrames[2]).toBeGreaterThan(stopFrames[1]);
});
