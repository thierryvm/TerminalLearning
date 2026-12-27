// While a new version goes online, a file of the application can answer 404 for a
// few seconds, and the browser keeps that answer as long as the file itself: seven
// days (vercel.json, /assets/). The text shows but nothing works, reload or not.
// This asks again for such files, past the browser's cache. It lives outside
// /assets/ and outside the application, which may be the very part that is missing.
const TL_REPAIR_WAITS = [0, 3000, 10000, 30000];
// Its own limit of one reload a minute: the one of src/app/lib/lazyWithRetry.ts may
// have been spent just before, while the file was still missing.
const TL_RELOAD_KEY = 'asset-repair';
const TL_RELOAD_COOLDOWN = 60000;

async function tlFetchAsset(url, options) {
  try {
    const answer = await fetch(url, options);
    // Read to the end: the browser only keeps a complete answer.
    await answer.arrayBuffer();
    return answer.ok;
  } catch {
    return false;
  }
}

/** Asks again for the page's files that the browser holds as missing. Says how many still are. */
async function tlRepairAssets() {
  const files = [...document.querySelectorAll('script[src], link[href]')].map((tag) => tag.src || tag.href);
  const loaded = performance.getEntriesByType('resource').map((entry) => entry.name);
  const assets = [...new Set([...files, ...loaded])].filter((url) => url.startsWith(`${location.origin}/assets/`));
  // A file already there comes from the cache: no download.
  const there = await Promise.all(assets.map(async (url) =>
    await tlFetchAsset(url) || tlFetchAsset(url, { cache: 'reload' })));
  return there.filter((ok) => !ok).length;
}

function tlMayReload() {
  try {
    if (Date.now() - Number(sessionStorage.getItem(TL_RELOAD_KEY)) < TL_RELOAD_COOLDOWN) return false;
    sessionStorage.setItem(TL_RELOAD_KEY, String(Date.now()));
    return true;
  } catch {
    // Nothing would remember the reload, so it could loop: the next visit will be whole.
    return false;
  }
}

/** Reloads the page once all its files are back. Until then its text stays on screen, offline too. */
async function tlRepairPage() {
  let wasMissing = false;
  for (const wait of TL_REPAIR_WAITS) {
    await new Promise((resolve) => { setTimeout(resolve, wait); });
    if (await tlRepairAssets() > 0) {
      wasMissing = true;
      continue;
    }
    // Seen missing, then back: that reload is worth it, even right after another one.
    if (wasMissing || tlMayReload()) location.reload();
    return;
  }
}

// Scripts and styles hold back the load event: by then, they all arrived or failed.
window.addEventListener('load', () => {
  const styles = [...document.querySelectorAll('link[rel="stylesheet"]')];
  if (!window.tlAppStarted || styles.some((link) => !link.sheet)) void tlRepairPage();
});
