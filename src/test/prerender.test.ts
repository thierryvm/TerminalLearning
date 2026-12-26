/// <reference types="node" />
/**
 * Public pages are served as real HTML (scripts/prerender.mjs): each one with
 * its own title, description and a single canonical pointing to itself.
 */
import { readFileSync, readdirSync, statSync } from 'fs';
import { join, resolve } from 'path';
import { createElement } from 'react';
import { render } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { PageLoader } from '../app/components/PageLoader';
// @ts-expect-error — plain ESM build script, no type declarations
import { withHead, withBody, withLoader, withSitemapUrls } from '../../scripts/prerender-html.mjs';
import { PAGE_SEO, commandPageSeo } from '../app/data/pageSeo';
import { LANDING_COPY } from '../app/i18n/landing';
import { renderHome } from '../../scripts/prerender-entry';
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
    expect(html).not.toContain('content="Apprends le terminal gratuitement :');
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

describe('a page that depends on the learner is served with a loader', () => {
  it('the same one as the app, with its label, and no content', () => {
    const out = new DOMParser().parseFromString(withLoader(shell, 'Chargement') as string, 'text/html');
    const served = out.querySelector('#root > [data-loading]')!;
    const { container } = render(createElement(PageLoader));
    const live = container.firstElementChild!;
    expect(served.className).toBe(live.className);
    expect(served.firstElementChild!.className).toBe(live.firstElementChild!.className);
    expect(served.getAttribute('role')).toBe(live.getAttribute('role'));
    expect(served.getAttribute('aria-label')).toBe('Chargement');
    expect(served.textContent).toBe('');
  });

  it('main.tsx does not wait on it: only a page with its text is kept on screen', () => {
    expect(readFileSync(join(ROOT, 'src/main.tsx'), 'utf-8')).toContain("!root.querySelector('[data-loading]')");
  });
});

describe('every prerendered page is routed to its file', () => {
  const catchAll = vercel.rewrites.findIndex((r) => r.destination === '/app-shell.html');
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

describe('the home page is served with its text', () => {
  it.each([
    ['fr', LANDING_COPY.fr, '/app/learn/navigation/orientation'],
    ['en', LANDING_COPY.en, '/en/app/learn/navigation/orientation'],
  ] as const)('%s', (locale, copy, lesson) => {
    const out = withBody(shell, renderHome(locale).body) as string;
    const text = new DOMParser().parseFromString(out, 'text/html').getElementById('root')!;
    expect(text.querySelector('h1')?.textContent).toContain(copy.hero.titleAccent);
    expect(text.textContent!.split(/\s+/).length).toBeGreaterThan(900);
    expect([...text.querySelectorAll('a')].find((a) => a.textContent === copy.hero.cta)?.getAttribute('href')).toBe(lesson);
    // Readable without JavaScript, nothing the CSP blocks, nothing from the build machine.
    expect(out).not.toMatch(/animate-hidden|<template| style="/);
  });

  it('other pages without a file of their own get the empty shell, not the home page', () => {
    expect(vercel.rewrites[vercel.rewrites.length - 1]).toEqual({ source: '/((?!api|assets|python|vm/|manifest|favicon).*)', destination: '/app-shell.html' });
    expect(vercel.rewrites.some((r) => r.destination === '/index.html')).toBe(false);
    expect(readFileSync(join(ROOT, 'scripts/prerender.mjs'), 'utf-8')).toContain("writeFileSync(resolve(dist, 'app-shell.html'), withLoader(shell, ");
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
    const catchAll = vercel.rewrites.findIndex((r) => r.destination === '/app-shell.html');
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
    const catchAll = vercel.rewrites.findIndex((r) => r.destination === '/app-shell.html');
    const i = vercel.rewrites.findIndex((r) => r.source === PAGE_SEO.paths.path && r.destination === `${PAGE_SEO.paths.path}/index.html`);
    expect(i).toBeGreaterThanOrEqual(0);
    expect(i).toBeLessThan(catchAll);
  });
});
