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
  buttonText: string;
  buttonDisabled: boolean;
  reelValues: string[];
};

const recordSpin = (page: Page) =>
  page.evaluate(() => {
    const snapshots: SpinSnapshot[] = [];
    const takeSnapshot = () => {
      const button = [...document.querySelectorAll('button')].find((element) =>
        element.textContent?.startsWith('Spin'),
      );
      snapshots.push({
        buttonText: button?.textContent ?? '',
        buttonDisabled: button?.disabled ?? false,
        reelValues: [...document.querySelectorAll('[role="group"]')].map(
          (reel) => reel.lastElementChild?.textContent ?? '',
        ),
      });
    };
    new MutationObserver(takeSnapshot).observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
    });
    (window as unknown as { spinSnapshots: SpinSnapshot[] }).spinSnapshots =
      snapshots;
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
    await expect(reel.getByText('—', { exact: true })).toBeVisible();
  }
  await recordSpin(page);
  await spinButton.click();
  await expect(spinButton).toBeEnabled();

  const expectedResult = stubbedSpinResult;
  for (const [index, value] of expectedResult.entries()) {
    await expect(
      reels.nth(index).getByText(value, { exact: true }),
    ).toBeVisible();
  }
  await expect(page.getByRole('status')).toHaveText(expectedResult.join(', '));

  const snapshots = await getSpinSnapshots(page);
  const spinningSnapshots = snapshots.filter(
    ({ buttonText }) => buttonText === 'Spinning…',
  );
  expect(spinningSnapshots.length).toBeGreaterThan(0);
  expect(spinningSnapshots.every(({ buttonDisabled }) => buttonDisabled)).toBe(
    true,
  );

  for (const index of expectedResult.keys()) {
    const valuesWhileSpinning = new Set(
      spinningSnapshots.map(({ reelValues }) => reelValues[index]),
    );
    expect(
      valuesWhileSpinning.size,
      `reel ${index + 1} changes value while spinning`,
    ).toBeGreaterThan(1);
  }

  const finalSnapshot = snapshots.at(-1);
  expect(finalSnapshot).toEqual({
    buttonText: 'Spin',
    buttonDisabled: false,
    reelValues: expectedResult,
  });
});
