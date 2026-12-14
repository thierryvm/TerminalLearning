/// <reference types="node" />
/**
 * Public pages are served as real HTML (scripts/prerender.mjs): each one with
 * its own title, description and a single canonical pointing to itself.
 */
import { readFileSync, readdirSync, statSync } from 'fs';
import { join, resolve } from 'path';
import { describe, it, expect } from 'vitest';
// @ts-expect-error — plain ESM build script, no type declarations
import { withHead, withBody, withSitemapUrls } from '../../scripts/prerender-html.mjs';
import { PAGE_SEO, commandPageSeo } from '../app/data/pageSeo';
import { allCommands, commandSlug, findCommandBySlug } from '../app/components/reference/CommandDetails';

const ROOT = resolve(__dirname, '../../');
const shell = readFileSync(join(ROOT, 'index.html'), 'utf-8');
const vercel = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf-8')) as {
  rewrites: Array<{ source: string; destination: string }>;
};
const entry = readFileSync(join(ROOT, 'scripts/prerender-entry.tsx'), 'utf-8');

function collect(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const full = join(dir, f);
    return statSync(full).isDirectory() ? collect(full) : /\.tsx?$/.test(f) ? [full] : [];
  });
}

describe('prerendered head', () => {
  const html = withHead(shell, PAGE_SEO.story) as string;

  it('carries the page title, description and one canonical to itself', () => {
    expect(html).toContain(`<title>${PAGE_SEO.story.title}</title>`);
    expect(html.match(/rel="canonical"/g)).toHaveLength(1);
    expect(html).toContain('<link rel="canonical" href="https://terminallearning.dev/story"');
    expect(html).toContain('<meta property="og:url" content="https://terminallearning.dev/story"');
    expect(html).not.toContain('content="Apprends les commandes du terminal gratuitement.');
  });

  it('escapes quotes in values', () => {
    const out = withHead(shell, { title: 'a "b"', description: 'c "d"', path: '/x' }) as string;
    expect(out).toContain('content="c &quot;d&quot;"');
  });

  it('fills #root and drops inline styles the CSP would block', () => {
    const out = withBody(shell, '<main style="color:red">Texte</main>') as string;
    expect(out).toContain('<div id="root"><main>Texte</main></div>');
  });
});

describe('every prerendered page is routed to its file', () => {
  const catchAll = vercel.rewrites.findIndex((r) => r.destination === '/index.html');
  const keys = [...entry.matchAll(/^\s+(\w+): \{ seo: PAGE_SEO\.(\w+)/gm)].map((m) => m[2]);

  it('lists the pages', () => expect(keys.length).toBeGreaterThanOrEqual(3));

  it.each(keys)('%s has a rewrite before the SPA catch-all', (key) => {
    const { path } = PAGE_SEO[key as keyof typeof PAGE_SEO];
    const i = vercel.rewrites.findIndex((r) => r.source === path && r.destination === `${path}/index.html`);
    expect(i).toBeGreaterThanOrEqual(0);
    expect(i).toBeLessThan(catchAll);
  });
});

describe('the head has a single source', () => {
  it('no component adds a second canonical (pages update the one in index.html)', () => {
    const offenders = collect(join(ROOT, 'src/app')).filter((f) =>
      /<link\s+rel="canonical"/.test(readFileSync(f, 'utf-8')),
    );
    expect(offenders).toEqual([]);
  });
});

describe('command pages', () => {
  it('each command has a unique page path matching its slug', () => {
    const paths = allCommands.map((c) => commandPageSeo(c).path);
    expect(new Set(paths).size).toBe(allCommands.length);
    for (const c of allCommands) {
      expect(commandPageSeo(c).path).toBe(`/app/reference/${commandSlug(c)}`);
      expect(commandSlug(c)).toMatch(/^[a-z0-9-]+$/);
      expect(findCommandBySlug(commandSlug(c))?.id).toBe(c.id);
    }
  });

  it('the reference list is routed to its prerendered file', () => {
    const catchAll = vercel.rewrites.findIndex((r) => r.destination === '/index.html');
    const i = vercel.rewrites.findIndex((r) => r.source === '/app/reference' && r.destination === '/app/reference/index.html');
    expect(i).toBeGreaterThanOrEqual(0);
    expect(i).toBeLessThan(catchAll);
  });

  it('adds command URLs to the sitemap with its date', () => {
    const xml = '<urlset>\n  <url>\n    <loc>x</loc>\n    <lastmod>2026-12-13</lastmod>\n  </url>\n</urlset>';
    const out = withSitemapUrls(xml, ['/app/reference/ls']) as string;
    expect(out).toContain('<loc>https://terminallearning.dev/app/reference/ls</loc>');
    expect(out.match(/<lastmod>2026-12-13<\/lastmod>/g)).toHaveLength(2);
    expect(out.trim().endsWith('</urlset>')).toBe(true);
  });
});

describe('career path pages', () => {
  it('the path index is routed to its prerendered file, before the SPA catch-all', () => {
    const catchAll = vercel.rewrites.findIndex((r) => r.destination === '/index.html');
    const i = vercel.rewrites.findIndex((r) => r.source === PAGE_SEO.paths.path && r.destination === `${PAGE_SEO.paths.path}/index.html`);
    expect(i).toBeGreaterThanOrEqual(0);
    expect(i).toBeLessThan(catchAll);
  });
});
