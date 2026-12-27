import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';

const image = JSON.parse(readFileSync(new URL('../src/lib/machine/image.json', import.meta.url), 'utf8')) as { version: string };

/**
 * The real Linux of /app/machine: it starts and answers, and nothing leaves its
 * frame. The policy of vercel.json is checked in src/test/seo.test.ts: the
 * development server used here does not send it.
 */
test('the machine starts, sees that the outage is still there, and has no way out', async ({ page }) => {
  test.setTimeout(150_000);
  // Its lessons are not done here: free access opens every outage, as it opens every module.
  await page.addInitScript(() => localStorage.setItem('tl-free-access', '1'));
  await page.goto('/app/machine');
  await page.getByRole('button', { name: 'Démarrer la machine (Le site ne démarre plus)' }).click();
  const check = page.getByRole('button', { name: 'Vérifier la réparation' });
  await expect(check).toBeEnabled({ timeout: 120_000 });
  await check.click();
  // Only the machine can know: the answer of its own service manager.
  await expect(page.getByText('Le service nginx ne tourne toujours pas.')).toBeVisible({ timeout: 30_000 });

  const frame = page.frames().find((f) => f.url().includes('/vm/'))!;
  const left = () => Object.getOwnPropertyNames(globalThis).filter((name) => /RTCPeerConnection|WebTransport$/.test(name));
  expect(await frame.evaluate(left)).toEqual([]);
  expect(await frame.evaluate(() => [self.origin, typeof document.execCommand])).toEqual(['null', 'undefined']);
  // A frame inside the frame has its own WebRTC: another origin, out of reach.
  expect(await frame.evaluate(() => {
    const child = document.createElement('iframe');
    document.body.append(child);
    try {
      return typeof (child.contentWindow as typeof globalThis | null)?.RTCPeerConnection;
    } catch (error) {
      return (error as Error).name;
    } finally {
      child.remove();
    }
  })).toBe('SecurityError');

  // The emulator itself: a worker, without a page.
  expect(page.workers().length).toBeGreaterThan(0);
  for (const worker of page.workers()) {
    expect(await worker.evaluate(() => [typeof document, self.origin])).toEqual(['undefined', 'null']);
    expect(await worker.evaluate(left)).toEqual([]);
  }

  // A lesson, then back: the same machine, with what was typed in it. An accent comes as on a phone, without a key.
  await frame.locator('textarea').focus();
  await page.keyboard.type('echo ');
  await page.keyboard.insertText('é');
  await page.keyboard.type('t > note.txt\n');
  // On a phone, the menu waits behind its button.
  const menu = page.getByRole('button', { name: 'Ouvrir le menu de navigation' });
  if (await menu.isVisible()) await menu.click();
  await page.getByRole('link', { name: 'Référence', exact: true }).click();
  await expect(page).toHaveURL(/reference/);
  if (await menu.isVisible()) await menu.click();
  await expect(page.getByText('ouverte', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: /^Machine Linux/ }).click();
  await expect(page).toHaveURL(/machine/);
  await frame.locator('textarea').focus();
  await page.keyboard.type('clear; wc -m note.txt; cat note.txt\n');
  // Three characters, the end of the line included: nothing lost, nothing twice.
  await expect(frame.locator('.xterm-rows')).toContainText(/3 note\.txt\s*ét/);

  // A loop that prints for ever, with sequences that cost xterm a lot: the tab stays alive.
  await frame.evaluate(() => {
    const clock = window as unknown as { late: number };
    clock.late = 0;
    let last = performance.now();
    setInterval(() => {
      clock.late = Math.max(clock.late, performance.now() - last);
      last = performance.now();
    }, 20);
  });
  await frame.locator('textarea').focus();
  await page.keyboard.type("printf '\\033[9999L\\033[40S%.0s' $(seq 2000) > /tmp/x; while :; do cat /tmp/x; done\n");
  await page.waitForTimeout(5_000);
  expect(await frame.evaluate(() => (window as unknown as { late: number }).late)).toBeLessThan(2_000);
  await page.keyboard.press('Control+c');
  await check.click();
  await expect(page.getByText('Le service nginx ne tourne toujours pas.')).toBeVisible({ timeout: 30_000 });
});

test('the page of the machine stays empty outside its sandbox', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`/vm/${image.version}/index.html`);
  await expect.poll(() => errors).toContain('The machine only runs in its sandbox');
  expect(await page.locator('.xterm').count()).toBe(0);
});
