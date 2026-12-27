import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import {
  isStaleChunkError,
  reloadOnceForStaleChunk,
  resetStaleChunkReloadForTests,
  STALE_CHUNK_RELOAD_COOLDOWN_MS,
  STALE_CHUNK_RELOAD_KEY,
} from '../app/lib/lazyWithRetry';

describe('isStaleChunkError', () => {
  it.each([
    'Failed to fetch dynamically imported module: https://x/assets/UserMenu-D4jfd8IN.js',
    'Importing a module script failed.',
    'error loading dynamically imported module: https://x/assets/Landing-D1Z0-N8U.js',
    'Expected a JavaScript module script but the server responded with a MIME type of "text/html". ... is not a valid JavaScript MIME type',
    'text/html',
    'Unable to preload CSS for /assets/Showreel-CkTWU3Fx.css',
  ])('detects stale-chunk message: %s', (msg) => {
    expect(isStaleChunkError(new Error(msg))).toBe(true);
    expect(isStaleChunkError(msg)).toBe(true); // raw string reason too
  });

  it.each([
    'TypeError: cannot read properties of undefined',
    'Network request failed',
    '',
  ])('does NOT flag unrelated error: %s', (msg) => {
    expect(isStaleChunkError(new Error(msg))).toBe(false);
  });

  it('handles null/undefined reason safely', () => {
    expect(isStaleChunkError(null)).toBe(false);
    expect(isStaleChunkError(undefined)).toBe(false);
  });
});

describe('reloadOnceForStaleChunk — cooldown guard', () => {
  let reloadSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    sessionStorage.clear();
    resetStaleChunkReloadForTests();
    reloadSpy = vi.fn();
    // jsdom location.reload is non-configurable on some versions — redefine.
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...window.location, reload: reloadSpy },
    });
  });

  afterEach(() => {
    sessionStorage.clear();
    resetStaleChunkReloadForTests();
    vi.useRealTimers();
  });

  it('does not reload when storage is blocked: nothing could stop a loop', () => {
    const blocked = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    expect(reloadOnceForStaleChunk()).toBe(false);
    expect(reloadSpy).not.toHaveBeenCalled();
    blocked.mockRestore();
  });

  it('reloads and stores the time of the reload', () => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000_000);
    expect(reloadOnceForStaleChunk()).toBe(true);
    expect(reloadSpy).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem(STALE_CHUNK_RELOAD_KEY)).toBe('1000000');
  });

  it('stays pending without reloading twice while a reload is under way', () => {
    reloadOnceForStaleChunk();
    reloadSpy.mockClear();
    expect(reloadOnceForStaleChunk()).toBe(true);
    expect(reloadSpy).not.toHaveBeenCalled();
  });

  it('does NOT reload again within the cooldown after a page load (anti-loop)', () => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000_000);
    sessionStorage.setItem(STALE_CHUNK_RELOAD_KEY, String(1_000_000 - 5_000));
    expect(reloadOnceForStaleChunk()).toBe(false);
    expect(reloadSpy).not.toHaveBeenCalled();
  });

  it('reloads again once the cooldown has passed (second deploy in the same session)', () => {
    vi.useFakeTimers();
    vi.setSystemTime(10_000_000);
    sessionStorage.setItem(
      STALE_CHUNK_RELOAD_KEY,
      String(10_000_000 - STALE_CHUNK_RELOAD_COOLDOWN_MS - 1),
    );
    expect(reloadOnceForStaleChunk()).toBe(true);
    expect(reloadSpy).toHaveBeenCalledTimes(1);
  });

  it('treats the legacy "1" flag of older builds as an old reload', () => {
    sessionStorage.setItem(STALE_CHUNK_RELOAD_KEY, '1');
    expect(reloadOnceForStaleChunk()).toBe(true);
  });
});
