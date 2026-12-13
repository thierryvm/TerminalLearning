/// <reference types="node" />
/**
 * Public pages are served as real HTML (scripts/prerender.mjs): each one with
 * its own title, description and a single canonical pointing to itself.
 */
import { readFileSync, readdirSync, statSync } from 'fs';
import { join, resolve } from 'path';
import { describe, it, expect } from 'vitest';
// @ts-expect-error — plain ESM build script, no type declarations
import { withHead, withBody } from '../../scripts/prerender-html.mjs';
import { PAGE_SEO } from '../app/data/pageSeo';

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
