import { test, expect } from '@playwright/test';

/**
 * The real Linux of /app/machine: it starts and answers, and nothing leaves its
 * frame. The policy of vercel.json is checked in src/test/seo.test.ts: the
 * development server used here does not send it.
 */
test('the machine starts, sees that the outage is still there, and has no way out', async ({ page }) => {
  test.setTimeout(150_000);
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
});
