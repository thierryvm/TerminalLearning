/// <reference types="node" />
/**
 * The privacy policy in French (/privacy) and in English (/en/privacy): one
 * layout, two texts. A legal page must say the same thing in both languages:
 * same sections, same links, same figures, same emphasis.
 */
import { readFileSync } from 'fs';
import { join, resolve } from 'path';
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router';
import { PrivacyPolicy } from '../../app/components/PrivacyPolicy';
import { EnglishRoutes } from '../../app/i18n/EnglishRoutes';
import { PRIVACY_COPY } from '../../app/i18n/privacy';
import { PAGE_SEO } from '../../app/data/pageSeo';
import { hasEnglish } from '../../app/i18n/paths';
import { auditPairs, frenchLeftovers, skeleton, wordsOf, type Pair } from './toolkit';

const ROOT = resolve(__dirname, '../../../');

afterEach(cleanup);

function renderAt(url: string) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/privacy" element={<PrivacyPolicy />} />
        <Route path="/en" element={<EnglishRoutes />}>
          <Route path="privacy" element={<PrivacyPolicy />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

/** Headings, paragraphs and list items of the page, in order. */
const blocks = (root: Element) => Array.from(root.querySelectorAll('h1,h2,h3,h4,p,li,footer')).map((el) => el.textContent ?? '');
const hrefs = (root: Element) => Array.from(root.querySelectorAll('a[href^="http"]')).map((a) => a.getAttribute('href'));
const texts = (root: Element, selector: string) => Array.from(root.querySelectorAll(selector)).map((el) => el.textContent);

function bothPages() {
  const fr = renderAt('/privacy').container.cloneNode(true) as Element;
  cleanup();
  const en = renderAt('/en/privacy').container;
  return { fr, en };
}

describe('privacy policy in two languages', () => {
  it('has the same structure in French and in English', () => {
    const { fr, en } = bothPages();
    expect(skeleton(en)).toBe(skeleton(fr));
  });

  it('keeps every link, in the same order', () => {
    const { fr, en } = bothPages();
    expect(hrefs(en)).toEqual(hrefs(fr));
    expect(hrefs(en).length).toBeGreaterThanOrEqual(11);
  });

  it('keeps code, section numbers and legal references to the letter', () => {
    const { fr, en } = bothPages();
    expect(texts(en, 'code')).toEqual(texts(fr, 'code'));
    expect(texts(en, 'h2').map((t) => t?.slice(0, 2))).toEqual(texts(fr, 'h2').map((t) => t?.slice(0, 2)));
    const page = en.textContent ?? '';
    for (const ref of ['2016/679', '2024/1689', '2021/914', '30 July 2018', 'ADR-002', 'THI-114', 'eu-west-1', '§3', 'AES-GCM 256', '210,000', '12 months', '13 years']) {
      expect(page, ref).toContain(ref);
    }
  });

  it('translates block by block: no French left, same figures, agreed terms', () => {
    const { fr, en } = bothPages();
    const frBlocks = blocks(fr);
    const enBlocks = blocks(en);
    expect(enBlocks).toHaveLength(frBlocks.length);
    const pairs: Pair[] = frBlocks.map((text, i) => ({ key: `block ${i}`, fr: text, en: enBlocks[i] }));
    const identical = ['Classes', 'Anthropic (Claude)', 'OpenAI'];
    // The English page adds one sentence beside the date: the French text is the reference.
    const problems = auditPairs(pairs, { sameInBoth: identical }).filter((p) => !p.includes('Translated from the French version'));
    expect(problems).toEqual([]);
    expect(enBlocks.filter((b, i) => b === frBlocks[i] && !identical.includes(b))).toEqual([]);
  });

  it('shows no French word in English, and says the French text prevails', () => {
    const { container } = renderAt('/en/privacy');
    expect(container.firstElementChild?.getAttribute('lang')).toBe('en');
    expect(frenchLeftovers(wordsOf(container), ['française'])).toEqual([]);
    expect(screen.getByText(/Translated from the French version, which prevails/)).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Privacy policy');
  });

  it('keeps the French page as it was', () => {
    const { container } = renderAt('/privacy');
    expect(container.firstElementChild?.getAttribute('lang')).toBe('fr');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Politique de confidentialité');
    expect(screen.getByText('Dernière mise à jour : 26 décembre 2026')).toBeTruthy();
    expect(PRIVACY_COPY.fr.seo).toEqual({ title: PAGE_SEO.privacy.title, description: PAGE_SEO.privacy.description });
  });

  it('gives the same private contact address in both languages', () => {
    const { fr, en } = bothPages();
    const mails = (root: Element) => Array.from(root.querySelectorAll('a[href^="mailto:"]')).map((a) => a.getAttribute('href'));
    // Beside the name of the controller, and where the rights are explained.
    expect(mails(fr)).toEqual(['mailto:thierryvm@hotmail.com', 'mailto:thierryvm@hotmail.com']);
    expect(mails(en)).toEqual(mails(fr));
  });

  it('carries the same update date in both languages', () => {
    expect(PRIVACY_COPY.fr.updated).toContain('26 décembre 2026');
    expect(PRIVACY_COPY.en.updated).toContain('26 December 2026');
  });

  it('has its English address, prerendered and routed before the SPA catch-all', () => {
    expect(hasEnglish('/privacy')).toBe(true);
    const { rewrites } = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf-8')) as {
      rewrites: Array<{ source: string; destination: string }>;
    };
    const i = rewrites.findIndex((r) => r.source === '/en/privacy' && r.destination === '/en/privacy/index.html');
    expect(i).toBeGreaterThanOrEqual(0);
    expect(i).toBeLessThan(rewrites.findIndex((r) => r.destination === '/app-shell.html'));
    expect(frenchLeftovers(`${PRIVACY_COPY.en.seo.title} ${PRIVACY_COPY.en.seo.description}`)).toEqual([]);
  });
});
