import { test, expect } from '@playwright/test';

/**
 * The real Python of the terminal (src/lib/python/): the unit tests replay its
 * recorded answers, only a browser starts the worker.
 */
test('a learner runs a Python program, then stops an endless one', async ({ page }) => {
  test.setTimeout(120_000);
  await page.addInitScript(() => {
    localStorage.setItem('tl-free-access', '1');
    localStorage.setItem('tl-environment', 'linux');
  });
  await page.goto('/app/learn/donnees/python');
  // A narrow screen opens the lesson on its theory: the terminal is one tap away.
  if ((page.viewportSize()?.width ?? 1280) < 1024) await page.getByRole('button', { name: 'Afficher le terminal interactif' }).click();
  const line = page.getByRole('textbox', { name: /Commande terminal/i });
  const log = page.getByRole('log');

  await line.fill('python3 pieces.py | tail -1');
  await line.press('Enter');
  await expect(log).toContainText('Somme : 52', { timeout: 60_000 });

  await line.fill('python3 -c "while True: pass"');
  await line.press('Enter');
  await expect(log).toContainText('Python tourne');
  await page.keyboard.press('Control+c');
  await expect(log).toContainText('KeyboardInterrupt');

  await line.fill('python3 -c "print(6 * 7)"');
  await line.press('Enter');
  await expect(log).toContainText('42', { timeout: 60_000 });

  // What the worker shares with the site is out of its reach (src/lib/python/lockDown.ts).
  await line.fill(`python3 -c "from pyodide.http import open_url; open_url('/llms.txt')"`);
  await line.press('Enter');
  await expect(log).toContainText("NameError: name 'XMLHttpRequest' is not defined");
});
