import { expect, test, type Page } from '@playwright/test';
import { SLOTS_PATH, SLOTS_PIN } from '../lib/data';
import {
  fixtureReels,
  fixtureTitle,
  STUBBED_RANDOM,
  stubbedSpinResult,
} from '../lib/reels';

const slotsAccessTokenKey = 'slotsAccessToken';

test('slots page stays locked until the correct PIN is entered', async ({
  page,
}) => {
  await page.goto(SLOTS_PATH);

  const pinInput = page.getByLabel('Enter PIN');
  const unlockButton = page.getByRole('button', { name: 'Continue' });
  const spinButton = page.getByRole('button', { name: 'Spin', exact: true });
  const icons = page.locator('head link[rel="icon"]');

  await expect(pinInput).toBeVisible();
  await expect(page).toHaveTitle('forrest wilkins');
  await expect(icons).toHaveCount(1);
  await expect(icons).toHaveAttribute('href', '/lookit.ico');
  const favicon = await page.request.get('/lookit.ico');
  await expect(favicon).toBeOK();
  expect(favicon.headers()['content-type']).toMatch(/^image\//);
  await expect(pinInput).toHaveAttribute('type', 'text');
  await expect(pinInput).toHaveAttribute('inputmode', 'text');
  await expect(pinInput).toHaveAttribute('autocomplete', 'off');
  await expect(pinInput).toHaveAttribute('autocapitalize', 'none');
  await expect(pinInput).toHaveAttribute('autocorrect', 'off');
  await expect(pinInput).toHaveAttribute('spellcheck', 'false');
  await expect(unlockButton).toBeDisabled();
  await expect(spinButton).toBeHidden();
  await expect(page.getByRole('group')).toHaveCount(0);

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

  await pinInput.pressSequentially(SLOTS_PIN);
  await pinInput.press('Enter');

  await expect(spinButton).toBeVisible();
  await expect(pinInput).toBeHidden();
  await expect(page.getByRole('heading', { name: fixtureTitle })).toBeVisible();
  await expect(page).toHaveTitle(fixtureTitle);
  await expect(icons).toHaveAttribute('href', '/lookit.ico');

  await page.evaluate(() => {
    const state = history.state;
    history.replaceState(state, '', '/');
    window.dispatchEvent(new PopStateEvent('popstate', { state }));
  });
  await expect(page).toHaveTitle('forrest wilkins');
  await expect(icons).toHaveCount(2);
  await expect(icons.nth(0)).toHaveAttribute('href', '/favicon.svg');
  await expect(icons.nth(1)).toHaveAttribute('href', '/favicon.ico');
});

test('the slots API returns YAML reels only with a valid slots token', async ({
  request,
}) => {
  const unlockPath = '/api/slots/unlock';
  const reelsPath = '/api/slots/reels';
  const rejectedUnlock = await request.post(unlockPath, {
    data: { pin: '000000' },
  });
  expect(rejectedUnlock.status()).toBe(401);
  expect(await rejectedUnlock.json()).toEqual({ unlocked: false });

  const unlock = await request.post(unlockPath, { data: { pin: SLOTS_PIN } });
  expect(unlock.status()).toBe(200);
  const credentials = await unlock.json();
  expect(credentials).toEqual({ unlocked: true, token: expect.any(String) });

  const withoutToken = await request.get(reelsPath);
  expect(withoutToken.status()).toBe(401);
  expect(await withoutToken.json()).toEqual({ unlocked: false });

  const anonymous = await request.post('/api/auth');
  const { token: anonymousToken } = await anonymous.json();
  const withAnonymousToken = await request.get(reelsPath, {
    headers: { Authorization: `Bearer ${anonymousToken}` },
  });
  expect(withAnonymousToken.status()).toBe(401);
  expect(await withAnonymousToken.json()).toEqual({ unlocked: false });

  const authorizedReels = await request.get(reelsPath, {
    headers: { Authorization: `Bearer ${credentials.token}` },
  });
  expect(authorizedReels.status()).toBe(200);
  expect(authorizedReels.headers()['cache-control']).toBe('no-store');
  expect(await authorizedReels.json()).toEqual({
    unlocked: true,
    title: fixtureTitle,
    reels: fixtureReels,
  });
});

test('slots stay locked when the reels request is unauthorized after PIN verification', async ({
  page,
}) => {
  await page.route('**/api/slots/reels', (route) => {
    const headers = route.request().headers();
    delete headers.authorization;
    return route.continue({ headers });
  });
  await page.goto(SLOTS_PATH);

  const pinInput = page.getByLabel('Enter PIN');
  await pinInput.fill(SLOTS_PIN);
  const [rejectedReels] = await Promise.all([
    page.waitForResponse((response) =>
      response.url().endsWith('/api/slots/reels'),
    ),
    page.getByRole('button', { name: 'Continue' }).click(),
  ]);
  expect(rejectedReels.status()).toBe(401);

  await expect(pinInput).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Spin', exact: true }),
  ).toBeHidden();
  await expect(page.getByRole('group')).toHaveCount(0);
});

test('slots access survives reload and a return visit with a valid token', async ({
  context,
  page,
}) => {
  await page.goto(SLOTS_PATH);
  await page.getByLabel('Enter PIN').fill(SLOTS_PIN);
  await page.getByRole('button', { name: 'Continue' }).click();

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

  await page.reload();
  await expect(spinButton).toBeVisible();
  await expect(page.getByLabel('Enter PIN')).toBeHidden();
  await expect(page).toHaveTitle(fixtureTitle);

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
  await page.getByRole('button', { name: 'Continue' }).click();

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
  await expect(
    page.getByRole('region', { name: fixtureTitle }).getByRole('status'),
  ).toHaveText(expectedResult.join(', '));
  await expect(
    page.getByRole('region', { name: 'Timer' }).getByRole('timer'),
  ).toHaveText('30:00');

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

test('a supported result unlocks a timer that chimes once on expiry', async ({
  page,
}) => {
  const options = [
    '15 seconds',
    '5 Seconds',
    '1 second to blink',
    '2 minutes',
    'About 5 seconds',
  ];
  await page.route('**/api/slots/reels', async (route) => {
    const response = await route.fetch();
    const game = await response.json();
    await route.fulfill({
      response,
      json: {
        ...game,
        reels: [{ label: 'Time', options }, ...fixtureReels.slice(0, 2)],
      },
    });
  });
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.goto(SLOTS_PATH);
  await page.getByLabel('Enter PIN').fill(SLOTS_PIN);
  await page.getByRole('button', { name: 'Continue' }).click();

  const spin = page.getByRole('button', { name: 'Spin', exact: true });
  const card = page.getByRole('region', { name: 'Timer' });
  const readout = card.getByRole('timer');
  const start = card.getByRole('button', { name: 'Start timer' });

  await expect(spin).toBeVisible();
  await expect(card).toHaveCount(0);
  await spin.click();
  await expect(readout).toHaveText('0:15');

  const oscillatorStarts: number[] = [];
  await page.exposeFunction('recordTimerNote', (frequency: number) => {
    oscillatorStarts.push(frequency);
  });
  await page.evaluate(() => {
    const { recordTimerNote } = window as unknown as {
      recordTimerNote(frequency: number): Promise<void>;
    };
    const createOscillator = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function () {
      const oscillator = createOscillator.call(this);
      const start = oscillator.start.bind(oscillator);
      oscillator.start = (when) => {
        start(when);
        void recordTimerNote(oscillator.frequency.value);
      };
      return oscillator;
    };
  });

  const time = new Date('2026-01-01T12:00:00Z');
  await page.clock.install({ time });
  await page.clock.pauseAt(new Date(time.getTime() + 10_000));
  await start.click();
  await expect(card.getByRole('button', { name: 'Running…' })).toBeDisabled();
  await page.context().setOffline(true);
  await page.clock.fastForward(14_000);
  await expect(readout).toHaveText('0:01');
  await page.context().setOffline(false);
  expect(oscillatorStarts).toHaveLength(0);
  await page.clock.fastForward(1000);
  await expect(readout).toHaveText('0:00');
  await expect(card.getByRole('status')).toHaveText('Time’s up');
  await expect.poll(() => oscillatorStarts.length).toBe(3);
  const burst = page.locator('.slots-timer-burst');
  await expect(burst).toBeAttached();
  await expect
    .poll(async () => {
      await page.clock.runFor(1000);
      return burst.count();
    })
    .toBe(0);
  expect(oscillatorStarts).toHaveLength(3);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await spin.click();
  await expect(readout).toHaveText('0:15');
  await expect(card.getByRole('status')).toBeEmpty();
  for (const [index, expected] of ['0:05', '0:01', '2:00'].entries()) {
    await page.evaluate(
      (value) => {
        Math.random = () => value;
      },
      (index + 1) / options.length,
    );
    await spin.click();
    await expect(readout).toHaveText(expected);
  }

  await start.click();
  await page.evaluate(() => {
    Math.random = () => 0.99;
  });
  await spin.click();
  await expect(card).toHaveCount(0);
  await page.clock.fastForward(60_000);
  expect(oscillatorStarts).toHaveLength(3);
});
