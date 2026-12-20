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
 */

import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { createServer } from 'vite';
import { withHead, withBody, withSitemapUrls, withAlternates } from './prerender-html.mjs';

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
    const { renderPages } = await vite.ssrLoadModule('/scripts/prerender-entry.tsx');
    const extraSitemap = [];
    let lessons = 0;
    for (const { seo, body, sitemap, listed, alternates } of renderPages()) {
      const head = withHead(shell, seo);
      const html = withBody(alternates ? withAlternates(head, alternates === true ? '/' : alternates) : head, body);
      const out = resolve(dist, `.${seo.path}`, 'index.html');
      mkdirSync(dirname(out), { recursive: true });
      writeFileSync(out, html);
      if (sitemap) extraSitemap.push(seo.path);
      else if (listed) lessons += 1;
      else console.log(`prerender: ${seo.path} (${Math.round(html.length / 1024)} kB)`);
    }
    console.log(`prerender: ${extraSitemap.length} generated pages (commands, career paths, English lessons)`);
    console.log(`prerender: ${lessons} lesson pages`);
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
