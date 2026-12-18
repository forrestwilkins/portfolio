import { expect, test, type Page } from '@playwright/test';

test('API routes return health and distinct anonymous tokens without falling back to HTML', async ({
  request,
}) => {
  const health = await request.get('/api/health');
  expect(health.headers()['cache-control']).toBe('no-store');
  const { status, timestamp } = await health.json();
  expect(status).toBe('healthy');
  expect(new Date(timestamp).toISOString()).toBe(timestamp);
  const token = async () =>
    (await (await request.post('/api/auth')).json()).token;
  const first = await token();
  expect(first).toMatch(/^[a-f0-9-]{36}$/);
  expect(await token()).not.toEqual(first);
  expect((await request.get('/api/missing')).status()).toBe(404);
  expect((await request.get('/assets/missing.js')).status()).toBe(404);
});

const openDrawing = async (page: Page) => {
  const history = page.waitForResponse('**/api/interactions/draw');
  await page.goto('/draw');
  expect((await history).ok()).toBe(true);
};

const hasInk = (page: Page) =>
  page.locator('canvas').evaluate((canvas: HTMLCanvasElement) => {
    const pixels = canvas
      .getContext('2d')!
      .getImageData(190, 190, 100, 20).data;
    return pixels.some((value) => value > 0);
  });

test('two tabs share live strokes, Redis history and clear events', async ({
  page,
  context,
  request,
}) => {
  await openDrawing(page);
  const peer = await context.newPage();
  await openDrawing(peer);
  await page.mouse.move(180, 200);
  await page.mouse.down();
  await page.mouse.move(300, 200, { steps: 12 });
  await page.mouse.up();
  await expect.poll(() => hasInk(peer)).toBe(true);
  const history = await (await request.get('/api/interactions/draw')).json();
  expect(history.length).toBeGreaterThan(1);
  expect(history[0].message.id).toEqual(history[1].message.id);
  expect(history[0].message.points[0].x).toBeLessThan(
    history[1].message.points[0].x,
  );
  await openDrawing(peer);
  await expect.poll(() => hasInk(peer)).toBe(true);
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('menuitem', { name: 'Clear canvas' }).click();
  await expect.poll(() => hasInk(peer)).toBe(false);
  expect(await (await request.get('/api/interactions/draw')).json()).toEqual(
    [],
  );
});
