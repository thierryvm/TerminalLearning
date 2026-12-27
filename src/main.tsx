// First: moves a Moodle launch ticket out of the URL before the router and Sentry load.
import './lib/lti/stashOnLoad.ts';
// Same for the token of an email link.
import './lib/auth/emailLink.ts';
import { createRoot } from 'react-dom/client';
import App from './app/App.tsx';
import { preloadPage } from './app/routes.ts';
import { stillServed, takeOver } from './app/lib/servedPage.ts';
import './styles/index.css';
import { initSentry } from './lib/sentry.ts';
import { isStaleChunkError, loadingOptional, reloadOnceForStaleChunk } from './app/lib/lazyWithRetry.ts';
import { markAppStarted } from './app/lib/assetRepair.ts';
import { purgeExpiredAgeBlock } from './lib/auth/ageGate.ts';

markAppStarted();
initSentry();

// THI-340 — erase an expired age-gate block on the first visit on or after the
// eligibility date, whatever page is opened (the promise made in /privacy).
purgeExpiredAgeBlock();

// Stale chunk guards — after a new deployment, old chunk hashes no longer exist.
// Vercel's SPA rewrite returns index.html (text/html) instead of the JS chunk,
// which strict browsers reject as an invalid MIME type. Three complementary
// layers, all sharing the same sessionStorage timestamp (so at most
// one reload per minute happens, whichever layer fires first):
//   1. lazyWithRetry()      — per-component, keeps Suspense fallback (routes + Landing sub-components)
//   2. vite:preloadError     — Vite's official hook for failed dynamic imports (catch-all, even unwrapped lazies)
//   3. unhandledrejection    — last-resort net for rejections that escape the above

// (2) Vite fires this when it fails to load a dynamic import (official API).
// We reload to fetch the fresh build but do NOT call preventDefault(): Vite's
// preload helper then resolves the import to `undefined` instead of throwing,
// so `import('./auth/UserMenu').then((m) => m.UserMenu)` crashed with
// "Cannot read properties of undefined (reading 'UserMenu')" — a TypeError
// that no stale-chunk guard recognised, shown as React Router's raw error page
// (prod, 14/12/2026). Letting the real error through lets lazyWithRetry keep
// the Suspense fallback while the reload happens.
// An optional part (lazyOptional) does without: no reload for it. Nor while the
// served text is on screen: takeOver keeps it, with a button to reload.
window.addEventListener('vite:preloadError', () => {
  if (!loadingOptional() && !stillServed()) reloadOnceForStaleChunk();
});

// (3) Last-resort: rejections not already handled by the layers above.
window.addEventListener('unhandledrejection', (event) => {
  if (isStaleChunkError(event.reason) && !stillServed()) {
    reloadOnceForStaleChunk();
  }
});

// Inject PWA manifest — skip on Vercel preview deployments (they block static assets with 401)
if (!window.location.hostname.endsWith('.vercel.app')) {
  const link = document.createElement('link');
  link.rel = 'manifest';
  link.href = '/manifest.webmanifest';
  document.head.appendChild(link);
}

const root = document.getElementById('root')!;

void takeOver(root, preloadPage(window.location.pathname), () => createRoot(root).render(<App />));
