import { expect, test } from '@playwright/test';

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
