/// <reference types="node" />
/**
 * Link previews (Open Graph). Every public page has its own title, a
 * description long enough to say something, and its own image, drawn at build
 * time by scripts/og-image.mjs from the page's own copy.
 */
import { readFileSync } from 'fs';
import { join, resolve } from 'path';
import { describe, expect, it } from 'vitest';
import { renderHook } from '@testing-library/react';
// @ts-expect-error — plain ESM build script, no type declarations
import { withHead, withAlternates } from '../../scripts/prerender-html.mjs';
// @ts-expect-error — plain ESM build script, no type declarations
import { ogSvg } from '../../scripts/og-image.mjs';
// @ts-expect-error — plain ESM build script, no type declarations
import { cardPng, heroSvg } from '../../scripts/og-hero.mjs';
import { looseImages, renderHome, renderPages, shareOf } from '../../scripts/prerender-entry';
import { heroTerminals } from '../../scripts/og-cards';
import { PAGE_SEO, shareImagePath, shareTitle } from '../app/data/pageSeo';
import { EXAM_INDEX } from '../app/data/exams/examIndex';
import { usePageSEO } from '../app/hooks/useLessonSEO';
import { curriculum, getTotalLessons } from '../app/data/curriculum';

const ROOT = resolve(__dirname, '../../');
const shell = readFileSync(join(ROOT, 'index.html'), 'utf-8');
const vercel = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf-8')) as { rewrites: Array<{ source: string; destination: string }> };
const home = renderHome('fr');
const pages = renderPages();
const at = (path: string) => pages.find((p) => p.seo.path === path)!;
const headOf = (path: string) => {
  const page = at(path);
  return withHead(shell, page.seo, { share: shareOf(page), personal: page.personal }) as string;
};
const metas = (html: string, key: string) => [...html.matchAll(new RegExp(`<meta (?:property|name)="${key}" content="([^"]*)"`, 'g'))].map((m) => m[1]);

describe('text of the previews', () => {
  it.each(pages.map((p) => [p.seo.path, p] as const))('%s', (_path, page) => {
    const { title, image } = shareOf(page);
    expect(title).not.toMatch(/Terminal Learning$/);
    expect(title.length).toBeGreaterThan(5);
    // The words that matter come first: apps cut the end of a long title.
    expect(title.length).toBeLessThanOrEqual(110);
    expect(page.seo.description.length).toBeGreaterThanOrEqual(50);
    expect(image).toBe(shareImagePath(page.seo.path));
  });

  it('no two pages share an image or a title', () => {
    const images = [shareOf(home).image, ...pages.map((p) => shareOf(p).image)];
    expect(new Set(images).size).toBe(images.length);
    const inFrench = pages.filter((p) => !p.seo.lang).map((p) => shareTitle(p.seo));
    expect(new Set(inFrench).size).toBe(inFrench.length);
  });

  it('removes the brand from the tab title, and only the brand', () => {
    expect(shareTitle({ title: 'Notre histoire — Terminal Learning | Collaboration' })).toBe('Notre histoire — Collaboration');
    expect(shareTitle({ title: 'pwd — Où suis-je ? — Navigation | Terminal Learning' })).toBe('pwd — Où suis-je ? — Navigation');
    expect(shareTitle(PAGE_SEO.home)).toBe(PAGE_SEO.home.title);
  });
});

describe('home page (index.html, served as is)', () => {
  it('says the same as PAGE_SEO.home, in the three places', () => {
    expect(shell).toContain(`<title>${PAGE_SEO.home.title}</title>`);
    for (const key of ['og:title', 'twitter:title']) expect(metas(shell, key)).toEqual([PAGE_SEO.home.title]);
    for (const key of ['description', 'og:description', 'twitter:description']) expect(metas(shell, key)).toEqual([PAGE_SEO.home.description]);
    expect(PAGE_SEO.home.description).toContain(`${curriculum.length} modules`);
  });

  it('takes its head back when the visitor comes from a personal link', () => {
    document.head.innerHTML = '<meta property="og:title" content="Attestation de réussite" />';
    renderHook(() => usePageSEO(PAGE_SEO.home));
    const content = (key: string) => document.head.querySelector(`meta[property="${key}"]`)?.getAttribute('content');
    expect([content('og:title'), content('og:url'), content('og:image')]).toEqual([
      PAGE_SEO.home.title, 'https://terminallearning.dev/', 'https://terminallearning.dev/og-image-v3.png',
    ]);
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe('https://terminallearning.dev/');
    // Landing asks for it in both languages.
    expect(readFileSync(join(ROOT, 'src/app/components/Landing.tsx'), 'utf-8')).toContain('<HomeHead locale={locale} />');
  });

  it('shows the real numbers and what the simulator answers', () => {
    expect(home.card.subtitle).toContain(`${curriculum.length} modules, ${getTotalLessons()} `);
    const shown = heroTerminals('fr').map(({ name, lines }) => [name, lines.map((spans) => spans.map((s) => s.text).join(''))]);
    expect(shown).toEqual([
      ['Linux', ['~$ pwd', '/home/user', '~$ ls projets', 'README.md  script.sh']],
      ['macOS', ['~ % pwd', '/Users/user']],
      ['Windows', ['PS> whoami', 'user', 'PS> echo Bonjour', 'Bonjour']],
    ]);
  });

  it('keeps the former address of its image, and announces the new one everywhere', () => {
    const drawn = looseImages().map(({ path }) => path);
    expect(drawn).toEqual(expect.arrayContaining(['/og-image.png', '/og/en.png', '/og-image-v2.png', '/og-image-en-v2.png']));
    expect(metas(shell, 'og:image')).toEqual([`https://terminallearning.dev${shareImagePath('/')}`]);
    expect(metas(shell, 'twitter:image')).toEqual([`https://terminallearning.dev${shareImagePath('/')}`]);
    expect(readFileSync(join(ROOT, 'public/manifest.webmanifest'), 'utf-8')).toContain(`"${shareImagePath('/')}"`);
    expect(readFileSync(join(ROOT, 'public/sitemap.xml'), 'utf-8')).toContain(`https://terminallearning.dev${shareImagePath('/')}<`);
  });
});

describe('head written for a page', () => {
  it('carries its own image, title and alternative text, once each', () => {
    const html = headOf('/app/learn/navigation/pwd');
    const image = 'https://terminallearning.dev/og/app/learn/navigation/pwd.png';
    expect(metas(html, 'og:image')).toEqual([image]);
    expect(metas(html, 'twitter:image')).toEqual([image]);
    expect(metas(html, 'og:title')).toEqual(metas(html, 'twitter:title'));
    expect(metas(html, 'og:image:alt')[0]).toContain('pwd');
  });

  it('announces its language and the other one, once each', () => {
    const locales = (path: string) => {
      const html = withAlternates(headOf(path), '/parcours') as string;
      return [metas(html, 'og:locale'), metas(html, 'og:locale:alternate')];
    };
    expect(locales('/parcours')).toEqual([['fr_BE'], ['en_US']]);
    expect(locales('/en/parcours')).toEqual([['en_US'], ['fr_BE']]);
    expect(locales('/en/app/join')).toEqual([['en_US'], ['fr_BE']]);
  });

  it('keeps a "$" of a command as it is written', () => {
    const html = withHead(shell, { title: "a $1 $& $'", description: 'b $2', path: '/x' }) as string;
    expect(html).toContain("<title>a $1 $&amp; $'</title>");
    expect(metas(html, 'og:description')).toEqual(['b $2']);
  });

  it.each(['/attestation', '/app/join', '/app/epreuve/fondations', '/en/attestation'])(
    '%s: no address that would lose the certificate number or the invitation code, and not indexed',
    (path) => {
      const html = headOf(path);
      expect(html).not.toContain('rel="canonical"');
      expect(metas(html, 'og:url')).toEqual([]);
      expect(metas(html, 'robots')).toEqual(['noindex, nofollow']);
    },
  );

  it.each([
    ['/app', '/app'], ['/en/app', '/en/app'], ['/app/join', '/app/join'], ['/en/app/join', '/en/app/join'],
    ...EXAM_INDEX.flatMap(({ id }) => ['', '/en'].map((lang) => [`${lang}/app/epreuve/${id}`, `${lang}/app/epreuve/${id}`])),
    ['/attestation/:id', '/attestation'], ['/en/attestation/:id', '/en/attestation'],
  ])('%s is routed to its file before the SPA catch-all', (source, path) => {
    expect(at(path)).toBeDefined();
    const i = vercel.rewrites.findIndex((r) => r.source === source && r.destination === `${path}/index.html`);
    expect(i).toBeGreaterThanOrEqual(0);
    expect(i).toBeLessThan(vercel.rewrites.findIndex((r) => r.destination === '/app-shell.html'));
  });
});

describe('images', () => {
  // ogSvg throws when a text does not hold on the card.
  it('every text fits on its card', () => {
    for (const { card } of [home, ...looseImages(), ...pages]) expect('terminals' in card ? heroSvg(card) : ogSvg(card)).toContain('terminallearning.dev');
  }, 60_000);

  it('uses only characters the committed fonts have', () => {
    const text = [home, ...looseImages(), ...pages].map(({ card }) => Object.values(card).filter((v) => typeof v === 'string' && !v.startsWith('<')).join('')).join('');
    expect([...new Set(text)].filter((c) => !/[\x20-\x7E\u00A0-\u017F—–·’‘“”…]/.test(c))).toEqual([]);
  });

  it.each(looseImages().map(({ path, card }) => [path, card] as const))('%s is a 1200×630 PNG under 300 kB (WhatsApp ignores a heavier one)', (_path, card) => {
    const png = cardPng(card) as Buffer;
    expect(png.subarray(1, 4).toString()).toBe('PNG');
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
    expect(png.length).toBeLessThan(300_000);
  });
});
