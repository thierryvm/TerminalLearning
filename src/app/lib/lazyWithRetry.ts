import { createElement, lazy, useState, type ComponentType, type LazyExoticComponent } from 'react';
import { reloadWithFreshAssets } from './assetRepair';

/**
 * Stale chunk auto-recovery — shared between the router (routes.ts), lazily
 * mounted sub-components (e.g. Landing's UserMenu/LoginModal/PWAInstallModal)
 * and the global guards in main.tsx.
 *
 * After a new deployment, old chunk hashes no longer exist on the CDN. A user
 * who kept a tab open before the deploy triggers a failed dynamic import when a
 * lazy chunk is finally requested (e.g. `UserMenu-D4jfd8IN.js`). Vercel's SPA
 * rewrite returns index.html (text/html) instead of the JS chunk, which strict
 * browsers reject as an invalid MIME type.
 *
 * Single source of truth for: the detection heuristic, the once-per-session
 * sessionStorage flag (prevents infinite reload loops if the failure is real —
 * CDN outage, not just a deploy-cache mismatch), and the `lazyWithRetry`
 * wrapper. Previously `lazyWithRetry` lived only in routes.ts, so sub-components
 * lazy-loaded with a plain `lazy()` (Landing's UserMenu) escaped the retry and
 * surfaced React Router's default error screen.
 */

export const STALE_CHUNK_RELOAD_KEY = 'chunk-reload';

/**
 * Minimum delay between two automatic reloads. The guard used to be strictly
 * once per session: after a second deploy in the same session (several prod
 * deploys in one morning), the stale chunk was no longer recovered and React
 * Router's raw error screen showed. A time window keeps the anti-loop property
 * (a real CDN outage reloads at most once a minute here; public/asset-repair.js
 * has its own limit) without that blind spot.
 */
export const STALE_CHUNK_RELOAD_COOLDOWN_MS = 60_000;

/** Set once a reload has been triggered, so later failures wait for it. */
let reloadPending = false;

/**
 * True when an error looks like a stale-chunk / failed dynamic import.
 * 'text/html' covers the Vercel SPA-rewrite case (index.html served for a
 * missing chunk). Broad on purpose — a false positive only costs one reload.
 */
export function isStaleChunkError(err: unknown): boolean {
  const msg = String(err instanceof Error ? err.message : err ?? '');
  return (
    msg.includes('Failed to fetch dynamically imported module') ||
    msg.includes('error loading dynamically imported module') ||
    msg.includes('Importing a module script failed') ||
    msg.includes('is not a valid JavaScript MIME type') ||
    msg.includes('Unable to preload CSS') ||
    msg.includes('text/html')
  );
}

/**
 * Force a hard reload to fetch the new build, at most once per
 * STALE_CHUNK_RELOAD_COOLDOWN_MS (stored in sessionStorage). Returns true if a
 * reload is under way (triggered now or earlier in this page's life), so the
 * caller should stay pending instead of surfacing an error.
 */
export function reloadOnceForStaleChunk(): boolean {
  if (reloadPending) return true;
  try {
    const last = Number(sessionStorage.getItem(STALE_CHUNK_RELOAD_KEY));
    if (Number.isFinite(last) && last > 0 && Date.now() - last < STALE_CHUNK_RELOAD_COOLDOWN_MS) {
      return false;
    }
    sessionStorage.setItem(STALE_CHUNK_RELOAD_KEY, String(Date.now()));
  } catch {
    // Storage blocked: nothing would remember the reload, so it could loop
    // forever. Let the caller show its error, with its own reload button.
    return false;
  }
  reloadPending = true;
  reloadWithFreshAssets();
  return true;
}

/** Test-only: forget a pending reload between test cases. */
export function resetStaleChunkReloadForTests(): void {
  reloadPending = false;
}

/**
 * `React.lazy` wrapper that auto-recovers from a stale-chunk failure. On a
 * stale-chunk error it reloads and returns a never-resolving promise so
 * React stays in its Suspense fallback while the page reloads, instead of
 * throwing to the nearest error boundary.
 *
 * The `ComponentType<any>` bound mirrors React's own `lazy` signature — it is
 * required to preserve the wrapped component's prop types through inference
 * (a `<unknown>` bound collapses props to `IntrinsicAttributes`, breaking
 * callers that pass props, e.g. Landing's UserMenu/LoginModal).
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- mirrors React.lazy's signature to preserve prop types
export function lazyWithRetry<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>,
): LazyExoticComponent<T> {
  return lazy(async () => {
    try {
      return await factory();
    } catch (err) {
      // `reloadPending` also covers an unrelated error thrown while the page
      // is already reloading: no point showing an error screen for 100 ms.
      if ((isStaleChunkError(err) || reloadPending) && reloadOnceForStaleChunk()) {
        return new Promise<{ default: T }>(() => {});
      }
      throw err;
    }
  });
}

let optionalLoads = 0;
/** True while an optional part is on its way: its failure is no reason to reload the page (main.tsx). */
export const loadingOptional = (): boolean => optionalLoads > 0;

/**
 * A part the page can do without. If its code does not arrive, nothing shows in
 * its place: no reload under the learner's hands, no error screen over a lesson.
 */
export function lazyOptional<P extends object>(
  factory: () => Promise<{ default: ComponentType<P> }>,
): LazyExoticComponent<ComponentType<P>> {
  return lazy(async (): Promise<{ default: ComponentType<P> }> => {
    optionalLoads += 1;
    try {
      return await factory();
    } catch {
      return { default: () => null };
    } finally {
      optionalLoads -= 1;
    }
  });
}

export type LazyPage = ComponentType & {
  /** Loads the page's code ahead of its first render, and says whether it arrived. Never rejects. */
  preload: () => Promise<boolean>;
};

/**
 * A page of the router, loaded on demand. A React.lazy component shows its
 * fallback on its first render even when its code is already there: a page
 * opened from its served HTML would give way to a loader. Once preloaded
 * (main.tsx), this one renders at once. The choice is made when it mounts, so a
 * preload that ends later never swaps the component of a page on screen.
 */
export function lazyPage(factory: () => Promise<{ default: ComponentType }>): LazyPage {
  let loaded: ComponentType | undefined;
  const Lazy = lazyWithRetry(factory);
  function Page() {
    const [Component] = useState<ComponentType>(() => loaded ?? Lazy);
    return createElement(Component);
  }
  return Object.assign(Page, {
    preload: () => factory().then((module) => { loaded = module.default; return true; }, () => false),
  });
}
