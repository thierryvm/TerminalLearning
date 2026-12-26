// First: moves a Moodle launch ticket out of the URL before the router and Sentry load.
import './lib/lti/stashOnLoad.ts';
// Same for the token of an email link.
import './lib/auth/emailLink.ts';
import { createRoot } from 'react-dom/client';
import App from './app/App.tsx';
import { preloadPage } from './app/routes.ts';
import { keepReadingPlace } from './app/lib/readingPlace.ts';
import './styles/index.css';
import { initSentry } from './lib/sentry.ts';
import { isStaleChunkError, reloadOnceForStaleChunk } from './app/lib/lazyWithRetry.ts';
import { purgeExpiredAgeBlock } from './lib/auth/ageGate.ts';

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
window.addEventListener('vite:preloadError', () => {
  reloadOnceForStaleChunk();
});

// (3) Last-resort: rejections not already handled by the layers above.
window.addEventListener('unhandledrejection', (event) => {
  if (isStaleChunkError(event.reason)) {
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

// Most pages are served with their content (scripts/prerender.mjs). React
// replaces it on its first render, so the page's code is loaded first: the
// visitor keeps reading instead of seeing the text give way to a loader (five
// seconds without a word on a phone, measured on 26/12/2026).
const start = () => createRoot(root).render(<App />);
const pageCode = preloadPage(window.location.pathname);
if (root.hasChildNodes() && !root.querySelector('[data-loading]')) {
  // The entrance animations of that first render are skipped, then work as usual on scroll.
  root.classList.add('tl-served');
  void pageCode.then(() => {
    const giveBack = keepReadingPlace(root);
    start();
    giveBack();
  }).then(() => setTimeout(() => root.classList.remove('tl-served'), 1500));
} else {
  start();
}
