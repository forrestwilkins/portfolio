import { expect, test, type Page } from '@playwright/test';

test.describe.configure({ mode: 'default' });

test.beforeEach(async ({ request }) => {
  const clear = await request.delete('/api/interactions/draw');
  expect(clear.status()).toBe(204);
});

const openDrawing = async (page: Page) => {
  const history = page.waitForResponse('**/api/interactions/draw');
  await page.goto('/draw');
  expect((await history).ok()).toBe(true);
};

const hasInk = (page: Page, y: number) =>
  page.locator('canvas').evaluate((canvas: HTMLCanvasElement, row) => {
    const pixels = canvas
      .getContext('2d')!
      .getImageData(190, row - 10, 100, 20).data;
    return pixels.some((value) => value > 0);
  }, y);

const drawLiveStroke = async (artist: Page, viewer: Page, y: number) => {
  expect(await hasInk(viewer, y)).toBe(false);
  await artist.mouse.move(180, y);
  await artist.mouse.down();
  await artist.mouse.move(300, y, { steps: 12 });
  await expect.poll(() => hasInk(viewer, y)).toBe(true);
  await artist.mouse.up();
};

test('two independent users see each other draw before either stroke ends', async ({
  page,
  browser,
}) => {
  const peer = await browser.newPage();
  try {
    await Promise.all([openDrawing(page), openDrawing(peer)]);
    const tokens = await Promise.all(
      [page, peer].map((user) =>
        user.evaluate(() => localStorage.getItem('token')),
      ),
    );
    expect(tokens.every(Boolean)).toBe(true);
    expect(tokens[0]).not.toBe(tokens[1]);

    await drawLiveStroke(page, peer, 200);
    await drawLiveStroke(peer, page, 350);
  } finally {
    await peer.close();
  }
});

test('two tabs share live strokes, Redis history and clear events', async ({
  page,
  context,
  request,
}) => {
  await openDrawing(page);
  const peer = await context.newPage();
  await openDrawing(peer);
  await drawLiveStroke(page, peer, 200);
  const history = await (await request.get('/api/interactions/draw')).json();
  expect(history.length).toBeGreaterThan(1);
  expect(history[0].message.id).toEqual(history[1].message.id);
  expect(history[0].message.points[0].x).toBeLessThan(
    history[1].message.points[0].x,
  );
  await openDrawing(peer);
  await expect.poll(() => hasInk(peer, 200)).toBe(true);
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('menuitem', { name: 'Clear canvas' }).click();
  await expect.poll(() => hasInk(peer, 200)).toBe(false);
  expect(await (await request.get('/api/interactions/draw')).json()).toEqual(
    [],
  );
});
