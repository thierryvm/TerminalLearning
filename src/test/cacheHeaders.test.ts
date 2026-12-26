import { describe, expect, it } from 'vitest';
import vercel from '~/vercel.json';

/**
 * Vercel applies every rule that matches, in order: the last one wins for a header.
 * A cache rule written before `/(.*)` is silently lost.
 */
function served(path: string, key: string): string | undefined {
  let value: string | undefined;
  for (const rule of vercel.headers) {
    if (!new RegExp(`^${rule.source}$`).test(path)) continue;
    for (const header of rule.headers) if (header.key === key) value = header.value;
  }
  return value;
}

describe('cache headers of vercel.json', () => {
  it('keeps the hashed files in the browser, so a class does not ask for them on every page', () => {
    expect(served('/assets/index-abc123.js', 'Cache-Control')).toBe('public, max-age=604800, immutable');
  });

  it('asks again for the pages and the Python worker, whose names never change', () => {
    for (const path of ['/', '/app/learn/navigation/pwd', '/python/314.0.8/worker.mjs']) {
      expect(served(path, 'Cache-Control')).toBe('public, max-age=0, must-revalidate');
    }
  });

  it('keeps the image of the virtual machine a week, and asks again for its player', () => {
    expect(served('/vm/2026-12-25/state.bin.zst', 'Cache-Control')).toBe('public, max-age=604800');
    for (const file of ['index.html', 'player.mjs', 'player.css', 'engine.js']) {
      expect(served(`/vm/2026-12-25/${file}`, 'Cache-Control')).toBe('public, max-age=0, must-revalidate');
    }
  });

  it('leaves the security policy of the assets to the general rule', () => {
    expect(served('/assets/index-abc123.js', 'Content-Security-Policy')).toBe(served('/', 'Content-Security-Policy'));
  });
});
