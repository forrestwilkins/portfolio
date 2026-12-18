import { expect, test, type Page } from '@playwright/test';
import { SLOTS_PATH, SLOTS_PIN } from '../lib/data';

async function controlled(page: Page) {
  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(
    true,
  );
}

test('standalone manifest, install action and service worker headers', async ({
  page,
  request,
}) => {
  await controlled(page);
  await expect(page.locator('link[rel=manifest]')).toHaveAttribute(
    'href',
    '/manifest.webmanifest',
  );
  const manifest = await (await request.get('/manifest.webmanifest')).json();
  expect(manifest).toMatchObject({
    id: '/',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    name: 'Forrest Wilkins',
  });
  expect(manifest.icons).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ sizes: '192x192', purpose: 'any' }),
      expect.objectContaining({ sizes: '512x512', purpose: 'any' }),
      expect.objectContaining({ sizes: '512x512', purpose: 'maskable' }),
    ]),
  );
  for (const icon of manifest.icons) {
    expect(
      await page.evaluate(async (src) => {
        const image = new Image();
        image.src = src;
        await image.decode();
        return image.naturalWidth + 'x' + image.naturalHeight;
      }, icon.src),
    ).toBe(icon.sizes);
  }
  expect((await request.get('/sw.js')).headers()['cache-control']).toBe(
    'no-cache',
  );
  await page.evaluate(() => {
    window.dispatchEvent(
      Object.assign(new Event('beforeinstallprompt'), {
        prompt: async () => {
          document.body.dataset.prompted = 'yes';
        },
      }),
    );
  });
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('menuitem', { name: 'Install app' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-prompted', 'yes');
});

test('offline deep links and WASM work without a session, Live Canvas recovers online', async ({
  page,
  context,
}) => {
  await controlled(page);
  await context.setOffline(true);
  await page.evaluate(() => localStorage.clear());
  await page.goto('/color-grid');
  await expect(page.locator('canvas')).toBeVisible();
  await expect(page.getByRole('status')).toHaveText('Offline');
  const wasm = page.waitForResponse(/stars_bg-.*\.wasm/);
  await page.goto('/');
  expect((await wasm).fromServiceWorker()).toBe(true);
  await page.getByRole('link', { name: 'Live Canvas' }).click();
  await expect(page.getByRole('status')).toContainText(
    'reconnect automatically',
  );
  await expect(page.locator('canvas')).toHaveCount(0);
  const history = page.waitForResponse('**/api/interactions/draw');
  await context.setOffline(false);
  expect((await history).ok()).toBe(true);
  await expect(page.locator('canvas')).toBeVisible();
});

test('a controlled page never caches private content or serves the shell for API navigation', async ({
  page,
  context,
}) => {
  await controlled(page);
  await page.goto(SLOTS_PATH);
  await page.getByLabel('Enter PIN').fill(SLOTS_PIN);
  await page.getByRole('button', { name: 'Continue' }).click();
  const spin = page.getByRole('button', { name: 'Spin', exact: true });
  await expect(spin).toBeVisible();
  const paths = await page.evaluate(async () => {
    const stores = await Promise.all(
      (await caches.keys()).map((key) => caches.open(key)),
    );
    return (await Promise.all(stores.map((store) => store.keys())))
      .flat()
      .map((req) => new URL(req.url).pathname);
  });
  expect(
    paths.some((path) => path.startsWith('/api/') || path === SLOTS_PATH),
  ).toBe(false);
  await context.setOffline(true);
  await expect.poll(() => page.evaluate(() => navigator.onLine)).toBe(false);
  await expect(spin).toBeVisible();
  await page.reload();
  await expect(spin).toBeHidden();
  await expect(page.getByRole('status')).toContainText('offline');
  await context.setOffline(false);
  await expect(spin).toBeVisible();
  expect((await page.goto('/api/slots/reels'))?.status()).toBe(401);
});

test('a waiting worker only takes over after choosing Reload to update', async ({
  page,
}) => {
  await controlled(page);
  await page.evaluate(async () => {
    await navigator.serviceWorker.register('/sw.js?version=next');
  });
  await page.getByRole('button', { name: 'Menu' }).click();
  const action = page.getByRole('menuitem', { name: 'Reload to update' });
  await expect(action).toBeVisible();
  expect(
    await page.evaluate(() => navigator.serviceWorker.controller?.scriptURL),
  ).toMatch(/\/sw\.js$/);
  await Promise.all([page.waitForEvent('load'), action.click()]);
  expect(
    await page.evaluate(() => navigator.serviceWorker.controller?.scriptURL),
  ).toMatch(/version=next$/);
});

test('registration failure leaves online navigation usable', async ({
  page,
}) => {
  await page.addInitScript(() => {
    navigator.serviceWorker.register = async () => {
      throw new Error('Registration unavailable');
    };
  });
  await page.goto('/');
  await page.getByRole('link', { name: 'Color Grid' }).click();
  await expect(page.locator('canvas')).toBeVisible();
});

const iphoneAgent =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)';

for (const [browser, suffix, instruction] of [
  [
    'Chrome',
    'CriOS/131.0.0.0 Mobile/15E148 Safari/604.1',
    'In Chrome, tap Share on the right of the address bar',
  ],
  ['Safari', 'Version/18.0 Mobile/15E148 Safari/604.1', 'In Safari, tap Share'],
  [
    'an unidentified browser',
    'Mobile/15E148 Safari/604.1',
    'Tap Share, choose',
  ],
]) {
  test(`Install app shows iPhone instructions for ${browser}`, async ({
    page,
  }) => {
    await page.addInitScript((userAgent) => {
      Object.defineProperty(navigator, 'userAgent', { value: userAgent });
      window.addEventListener('beforeinstallprompt', (event) => {
        event.preventDefault();
        event.stopImmediatePropagation();
      });
    }, `${iphoneAgent} ${suffix}`);
    await page.goto('/');
    await page.getByRole('button', { name: 'Menu' }).click();
    await page.getByRole('menuitem', { name: 'Install app' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText(instruction);
    await expect(dialog).toContainText('Add to Home Screen');
    await page.getByRole('button', { name: 'Close' }).click();
    await expect(dialog).toBeHidden();
  });
}

test('standalone launches hide Install app', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'standalone', { value: true }),
  );
  await page.goto('/');
  await page.getByRole('button', { name: 'Menu' }).click();
  await expect(page.getByRole('menu')).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Install app' })).toHaveCount(
    0,
  );
});
