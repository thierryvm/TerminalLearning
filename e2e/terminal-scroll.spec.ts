import { test, expect } from '@playwright/test';

/** Only a browser lays the page out: a unit test cannot see an empty area below the lesson. */
test('a long terminal scrolls inside its window, and the page does not grow', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('tl-free-access', '1');
    localStorage.setItem('tl-environment', 'linux');
  });
  await page.goto('/app/learn/navigation/pwd');
  // A narrow screen opens the lesson on its theory: the terminal is one tap away.
  if ((page.viewportSize()?.width ?? 1280) < 1024) await page.getByRole('button', { name: 'Afficher le terminal interactif' }).click();
  const line = page.getByRole('textbox', { name: /Commande terminal/i });
  const log = page.getByRole('log');
  for (let i = 1; i <= 3; i += 1) {
    await line.fill('help');
    await line.press('Enter');
  }

  expect(await log.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeGreaterThan(200);
  expect(await page.locator('#contenu').evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
});
