/** Functions of public/asset-repair.js, which works even when the application cannot start. */
declare global {
  interface Window {
    tlAppStarted?: boolean;
    /** Says how many files are still missing. */
    tlRepairAssets?: () => Promise<number>;
    tlRepairPage?: (signal?: AbortSignal) => Promise<void>;
  }
}

/** A slow connection must not hold the reload back for ever. */
const REPAIR_LIMIT_MS = 8000;

/** Tells public/asset-repair.js that the application's code arrived. */
export function markAppStarted(): void {
  window.tlAppStarted = true;
}

/**
 * Reloads the page, after asking again for the files whose 404 the browser kept:
 * without that, a reload finds the same 404 in its cache.
 */
export function reloadWithFreshAssets(): void {
  const reload = () => window.location.reload();
  if (!window.tlRepairAssets) return reload();
  const limit = new Promise((resolve) => { setTimeout(resolve, REPAIR_LIMIT_MS); });
  void Promise.race([window.tlRepairAssets(), limit]).then(reload, reload);
}
