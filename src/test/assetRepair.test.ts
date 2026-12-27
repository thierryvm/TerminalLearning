import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { markAppStarted, reloadWithFreshAssets } from '../app/lib/assetRepair';
import { STALE_CHUNK_RELOAD_KEY } from '../app/lib/lazyWithRetry';
import { takeOver } from '../app/lib/servedPage';

const SCRIPT = readFileSync(resolve(__dirname, '../../public/asset-repair.js'), 'utf8');
const VENDOR = `${window.location.origin}/assets/react-vendor-abc.js`;
const reload = vi.fn();
let onLoad: () => void;
/** What the server answers now, and what the browser kept (the trap). */
let server: Record<string, number>;
let kept: Record<string, number>;
let downloads: string[];
/** The page as the server gives it now. */
let online: string;

beforeEach(() => {
  vi.useFakeTimers();
  sessionStorage.clear();
  vi.stubGlobal('location', { ...window.location, origin: window.location.origin, reload });
  document.head.innerHTML = '<script type="module" src="/assets/index-abc.js"></script><link rel="modulepreload" href="/assets/react-vendor-abc.js"><link rel="icon" href="/favicon.svg">';
  document.body.innerHTML = '<div id="root"><p>La leçon</p></div>';
  server = {};
  kept = { [VENDOR]: 404 };
  online = document.head.innerHTML;
  downloads = [];
  vi.stubGlobal('fetch', vi.fn(async (url: string, options?: RequestInit) => {
    if (options?.cache === 'no-store') return new Response(online);
    if (options?.cache === 'reload' || !(url in kept)) {
      downloads.push(url);
      kept[url] = server[url] ?? 200;
    }
    return new Response('', { status: kept[url] });
  }));
  const listen = vi.spyOn(window, 'addEventListener').mockImplementation((type, listener) => {
    if (type === 'load') onLoad = listener as () => void;
  });
  // The real script, run as the browser runs it: its functions are global ones.
  Object.assign(window, new Function(`${SCRIPT}; return { tlRepairAssets, tlRepairPage };`)());
  listen.mockRestore();
});
afterEach(() => {
  delete window.tlAppStarted;
  delete window.tlRepairAssets;
  delete window.tlRepairPage;
  document.head.innerHTML = '';
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  vi.useRealTimers();
});

it('index.html loads the script, and the application says it started', () => {
  expect(readFileSync(resolve(__dirname, '../../index.html'), 'utf8')).toContain('<script async src="/asset-repair.js"></script>');
  expect(readFileSync(resolve(__dirname, '../main.tsx'), 'utf8')).toContain('markAppStarted();');
});

describe('the application did not start', () => {
  it('a 404 kept by the browser is replaced, then the page reloads', async () => {
    onLoad();
    await vi.advanceTimersByTimeAsync(0);
    expect(kept[VENDOR]).toBe(200);
    expect(downloads).not.toContain(`${window.location.origin}/favicon.svg`);
    expect(reload).toHaveBeenCalledOnce();
  });

  it('the file is not back yet: it waits, and does not reload before', async () => {
    server[VENDOR] = 404;
    onLoad();
    await vi.advanceTimersByTimeAsync(2900);
    expect(reload).not.toHaveBeenCalled();
    server[VENDOR] = 200;
    await vi.advanceTimersByTimeAsync(200);
    expect(reload).toHaveBeenCalledOnce();
  });

  it('the file never comes back: it gives up without reloading', async () => {
    server[VENDOR] = 404;
    onLoad();
    await vi.advanceTimersByTimeAsync(600_000);
    expect(reload).not.toHaveBeenCalled();
    expect(downloads.filter((url) => url === VENDOR)).toHaveLength(4);
  });

  it('lazyWithRetry has just reloaded for nothing: its limit does not hold this one back', async () => {
    sessionStorage.setItem(STALE_CHUNK_RELOAD_KEY, String(Date.now()));
    onLoad();
    await vi.advanceTimersByTimeAsync(0);
    expect(reload).toHaveBeenCalledOnce();
  });

  it('seen missing, then back, just after its own reload: one more', async () => {
    onLoad();
    await vi.advanceTimersByTimeAsync(0);
    reload.mockClear();
    kept[VENDOR] = 404;
    server[VENDOR] = 404;
    onLoad();
    await vi.advanceTimersByTimeAsync(0);
    server[VENDOR] = 200;
    await vi.advanceTimersByTimeAsync(3000);
    expect(reload).toHaveBeenCalledOnce();
  });

  it('a file that keeps vanishing and coming back: three reloads, then no more', async () => {
    for (let visit = 0; visit < 6; visit += 1) {
      server[VENDOR] = kept[VENDOR] = 404;
      onLoad();
      await vi.advanceTimersByTimeAsync(0);
      server[VENDOR] = 200;
      await vi.advanceTimersByTimeAsync(3000);
    }
    expect(reload).toHaveBeenCalledTimes(3);
  });

  it('an older page, whose files will never come back: it reloads into the new version', async () => {
    server[VENDOR] = 404;
    online = '<script type="module" src="/assets/index-new.js"></script>';
    onLoad();
    await vi.advanceTimersByTimeAsync(0);
    expect(reload).toHaveBeenCalledOnce();
  });

  it('does not reload twice in a row when the trouble is elsewhere', async () => {
    kept = {};
    onLoad();
    await vi.advanceTimersByTimeAsync(0);
    onLoad();
    await vi.advanceTimersByTimeAsync(600_000);
    expect(reload).toHaveBeenCalledOnce();
  });
});

it('the visitor has left the error screen: no reload under their hands', async () => {
  const left = new AbortController();
  server[VENDOR] = 404;
  void window.tlRepairPage!(left.signal);
  await vi.advanceTimersByTimeAsync(0);
  left.abort();
  server[VENDOR] = 200;
  await vi.advanceTimersByTimeAsync(600_000);
  expect(reload).not.toHaveBeenCalled();
});

it('the application started: nothing is asked again', async () => {
  markAppStarted();
  onLoad();
  await vi.advanceTimersByTimeAsync(600_000);
  expect(fetch).not.toHaveBeenCalled();
});

it('the application started without its styles: they are repaired too', async () => {
  document.head.innerHTML = '<link rel="stylesheet" href="/assets/index-abc.css">';
  Object.defineProperty(document.querySelector('link'), 'sheet', { value: null });
  markAppStarted();
  onLoad();
  await vi.advanceTimersByTimeAsync(0);
  expect(reload).toHaveBeenCalledOnce();
});

it('the code of the page is missing: the text stays, then the page reloads by itself', async () => {
  const start = vi.fn();
  await takeOver(document.getElementById('root')!, Promise.resolve(false), start);
  expect(document.body.textContent).toContain('La leçon');
  await vi.advanceTimersByTimeAsync(0);
  expect(kept[VENDOR]).toBe(200);
  expect(start).not.toHaveBeenCalled();
  expect(reload).toHaveBeenCalledOnce();
});

describe('reloadWithFreshAssets', () => {
  it('replaces the kept 404 before reloading', async () => {
    reload.mockImplementationOnce(() => expect(kept[VENDOR]).toBe(200));
    reloadWithFreshAssets();
    await vi.advanceTimersByTimeAsync(0);
    expect(reload).toHaveBeenCalledOnce();
  });

  it('does not wait for ever', async () => {
    window.tlRepairAssets = () => new Promise(() => {});
    reloadWithFreshAssets();
    await vi.advanceTimersByTimeAsync(8000);
    expect(reload).toHaveBeenCalledOnce();
  });
});
