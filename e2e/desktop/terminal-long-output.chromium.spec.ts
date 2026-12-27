import { expect, test } from '@playwright/test';

/**
 * After a long answer (`help`), the terminal scrolls, not the page around it: a
 * hint hidden inside the input line used to stretch `main` below the screen.
 */
test('a long answer does not give the page a scrollbar', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/app/learn/navigation/orientation');
  const input = page.getByLabel(/Commande terminal/).first();
  await input.waitFor();
  const hidden = () => page.locator('main').evaluate((main) => main.scrollHeight - main.clientHeight);
  const before = await hidden();
  await input.fill('help');
  await input.press('Enter');
  // The list is long: several screens of the terminal.
  await expect(page.getByText('grep', { exact: false }).first()).toBeAttached();
  await expect.poll(async () => (await input.boundingBox())!.y).toBeLessThan(900);
  expect(await hidden()).toBeLessThanOrEqual(before);
});
