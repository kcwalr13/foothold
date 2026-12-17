import { expect, test } from '@playwright/test';

test('installs for offline play: a reload with no connection still starts a realm', async ({ page: p, context }) => {
  await p.goto('./');
  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.waitForFunction(async () => (await caches.keys()).length > 0);
  await p.waitForTimeout(500);
  await context.setOffline(true);
  await p.reload();
  await expect(p.getByRole('heading', { name: 'FOOTHOLD' })).toBeVisible();
  await p.getByRole('button', { name: 'A new realm' }).tap();
  await p.getByRole('button', { name: 'Begin the realm' }).tap();
  await p.waitForFunction(() => !!(window as unknown as { __realm?: unknown }).__realm);
  await expect(p.getByRole('button', { name: 'Begin the day' })).toBeVisible();
});
