/// <reference types="node" />
/**
 * The legal notice and the terms of use, in French and in English: the same
 * page twice, reachable, prerendered, and saying the same thing as the code.
 */
import { readFileSync } from 'fs';
import { join, resolve } from 'path';
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router';
import type { ComponentType } from 'react';
import { LegalNotice, TermsOfUse } from '../../app/components/LegalPage';
import { PrivacyPolicy } from '../../app/components/PrivacyPolicy';
import { EnglishRoutes } from '../../app/i18n/EnglishRoutes';
import { hasEnglish } from '../../app/i18n/paths';
import { DIGITAL_CONSENT_AGE } from '../../lib/auth/ageGate';
import { auditPairs, frenchLeftovers, skeleton, wordsOf, type Pair } from './toolkit';

const ROOT = resolve(__dirname, '../../../');
const PAGES: Array<[string, ComponentType, string, string]> = [
  ['/mentions-legales', LegalNotice, 'Mentions légales', 'Legal notice'],
  ['/conditions', TermsOfUse, "Conditions d'utilisation", 'Terms of use'],
];

afterEach(cleanup);

function renderAt(url: string, path: string, Page: ComponentType) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path={path} element={<Page />} />
        <Route path="/en" element={<EnglishRoutes />}>
          <Route path={path.slice(1)} element={<Page />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

function both(path: string, Page: ComponentType) {
  const fr = renderAt(path, path, Page).container.cloneNode(true) as Element;
  cleanup();
  return { fr, en: renderAt(`/en${path}`, path, Page).container };
}

const blocks = (root: Element) => Array.from(root.querySelectorAll('h1,h2,p,li')).map((el) => el.textContent ?? '');
const outside = (root: Element) => Array.from(root.querySelectorAll('a[href^="http"],a[href^="mailto:"]')).map((a) => a.getAttribute('href'));
const inside = (root: Element) => Array.from(root.querySelectorAll('main a[href^="/"]')).map((a) => a.getAttribute('href'));

describe.each(PAGES)('%s in two languages', (path, Page, frTitle, enTitle) => {
  it('has the same structure, the same outside links and the twin inside links', () => {
    const { fr, en } = both(path, Page);
    expect(skeleton(en)).toBe(skeleton(fr));
    expect(outside(en)).toEqual(outside(fr));
    expect(inside(en)).toEqual(inside(fr).map((href) => `/en${href}`));
    expect(fr.querySelector('h1')?.textContent).toBe(frTitle);
    expect(en.querySelector('h1')?.textContent).toBe(enTitle);
  });

  it('is translated block by block, with no French left', () => {
    const { fr, en } = both(path, Page);
    const enBlocks = blocks(en);
    const pairs: Pair[] = blocks(fr).map((text, i) => ({ key: `block ${i}`, fr: text, en: enBlocks[i] }));
    expect(enBlocks).toHaveLength(pairs.length);
    expect(auditPairs(pairs).filter((p) => !p.includes('Translated from the French version'))).toEqual([]);
    // « française » is the label of the language switch.
    expect(frenchLeftovers(wordsOf(en), ['française'])).toEqual([]);
  });

  it('has its two addresses, prerendered before the SPA catch-all and in the sitemap', () => {
    expect(hasEnglish(path)).toBe(true);
    const { rewrites } = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf-8')) as { rewrites: Array<{ source: string; destination: string }> };
    const sitemap = readFileSync(join(ROOT, 'scripts/generate-sitemap.mjs'), 'utf-8');
    const catchAll = rewrites.findIndex((r) => r.destination === '/app-shell.html');
    for (const url of [path, `/en${path}`]) {
      const i = rewrites.findIndex((r) => r.source === url && r.destination === `${url}/index.html`);
      expect(i, url).toBeGreaterThanOrEqual(0);
      expect(i, url).toBeLessThan(catchAll);
      expect(sitemap).toContain(`path: '${url}'`);
    }
  });
});

describe('the three legal pages together', () => {
  const all: Array<[string, ComponentType]> = [['/privacy', PrivacyPolicy], ...PAGES.map(([path, Page]) => [path, Page] as [string, ComponentType])];

  it.each(all)('%s links to the others and names its tool without calling it a certification', (path, Page) => {
    const footer = renderAt(path, path, Page).container.querySelector('footer')!;
    expect(Array.from(footer.querySelectorAll('nav a')).map((a) => a.getAttribute('href'))).toEqual(['/privacy', '/mentions-legales', '/conditions']);
    expect(footer.querySelector('a[href="https://publiable.dev/"]')?.textContent).toBe('Publiable');
    expect(footer.textContent).toContain('ni une certification ni un avis juridique');
  });

  it('the terms give the age that the sign-up screen really applies', () => {
    const { container } = renderAt('/conditions', '/conditions', TermsOfUse);
    expect(container.textContent).toContain(`au moins ${DIGITAL_CONSENT_AGE} ans`);
  });

  it('the privacy policy names its controller, the legal bases and the time to answer', () => {
    const text = renderAt('/privacy', '/privacy', PrivacyPolicy).container.textContent ?? '';
    for (const part of ['Thierry Vanmeeteren', 'exécution du contrat', 'intérêt légitime', 'consentement', 'adresse IP', "dans un délai d'un mois"]) {
      expect(text, part).toContain(part);
    }
  });
});
