/**
 * prerender.mjs — runs after `vite build`.
 *
 * Writes one HTML file per public page (dist/<path>/index.html) with that
 * page's own title, description and canonical, and with the page's content
 * already inside #root. A crawler that does not run JavaScript reads the real
 * page instead of an empty shell carrying the home page's metadata. In the
 * browser, React replaces #root on its first render, so visitors and crawlers
 * see the same content.
 *
 * The pages (listed in scripts/prerender-entry.tsx) are rendered with the
 * app's own components through Vite's SSR loader, so there is no second copy of the content to keep in sync.
 * vercel.json routes each path to its file before the SPA catch-all.
 *
 * The home page takes dist/index.html, so the catch-all serves a copy of the empty shell (dist/app-shell.html):
 * a page without a file of its own must not show the home page while it loads.
 *
 * Each page also gets its share image (dist/og/<path>.png), drawn from the same
 * data: nothing to regenerate by hand when a lesson or a counter changes.
 */

import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { createServer } from 'vite';
import { cardPng } from './og-hero.mjs';
import { withHead, withBody, withLoader, withSitemapUrls, withAlternates } from './prerender-html.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist');

async function main() {
  const shell = readFileSync(resolve(dist, 'index.html'), 'utf-8');
  const vite = await createServer({
    root,
    logLevel: 'error',
    appType: 'custom',
    server: { middlewareMode: true, hmr: false },
  });
  // MemoryRouter's useLayoutEffect warns on the server; the warning is expected.
  const consoleError = console.error;
  console.error = (...args) => {
    if (String(args[0]).includes('useLayoutEffect does nothing on the server')) return;
    consoleError(...args);
  };
  try {
    const { renderPages, renderHome, looseImages, shareOf, loadingLabel } = await vite.ssrLoadModule('/scripts/prerender-entry.tsx');
    writeFileSync(resolve(dist, 'app-shell.html'), withLoader(shell, loadingLabel('fr')));
    const extraSitemap = [];
    const home = renderHome('fr');
    writeFileSync(resolve(dist, 'index.html'), withBody(shell, home.body));
    console.log('prerender: / (home page)');
    const images = [{ path: shareOf(home).image, card: home.card }, ...looseImages()];
    let lessons = 0;
    for (const page of renderPages()) {
      const { seo, body, sitemap, listed, alternates, personal } = page;
      const share = shareOf(page);
      images.push({ path: share.image, card: page.card });
      const head = withHead(shell, seo, { share, personal });
      const linked = alternates ? withAlternates(head, alternates === true ? '/' : alternates) : head;
      const html = body ? withBody(linked, body) : withLoader(linked, loadingLabel(seo.lang ?? 'fr'));
      const out = resolve(dist, `.${seo.path}`, 'index.html');
      mkdirSync(dirname(out), { recursive: true });
      writeFileSync(out, html);
      if (sitemap) extraSitemap.push(seo.path);
      else if (listed) lessons += 1;
      else console.log(`prerender: ${seo.path} (${Math.round(html.length / 1024)} kB)`);
    }
    console.log(`prerender: ${extraSitemap.length} generated pages (commands, career paths, English lessons)`);
    console.log(`prerender: ${lessons} lesson pages and the application`);
    const started = Date.now();
    let bytes = 0;
    for (const { path, card } of images) {
      const file = resolve(dist, `.${path}`);
      const png = cardPng(card);
      bytes += png.length;
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, png);
    }
    console.log(`prerender: ${images.length} share images (${Math.round(bytes / 1024 / images.length)} kB each, ${Math.round((Date.now() - started) / 1000)} s)`);
    // Command, career path and English lesson pages come from data files: add them to the built sitemap.
    const sitemapPath = resolve(dist, 'sitemap.xml');
    writeFileSync(sitemapPath, withSitemapUrls(readFileSync(sitemapPath, 'utf-8'), extraSitemap));
  } finally {
    console.error = consoleError;
    await vite.close();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
