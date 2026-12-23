import { test, expect } from '@playwright/test';

/**
 * A page opened by its address in a tab that already showed the site must not
 * take the scroll position of the page before it, and must follow its #anchor.
 */
test('a page opened by address ignores the position of the previous page', async ({ page }) => {
  await page.goto('/changelog');
  await expect(page.locator('h1').first()).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 900));
  await page.goto('/privacy#analytics');
  await expect(page.locator('#analytics')).toBeInViewport();

  await page.goto('/privacy');
  await expect(page.locator('h1').first()).toBeInViewport();
});
