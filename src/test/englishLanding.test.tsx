/// <reference types="node" />
/**
 * /en: an English landing page for visitors who do not read French, with
 * hreflang links between it and the French home page.
 */
import { readFileSync } from 'fs';
import { join, resolve } from 'path';
import { describe, it, expect } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { renderHook } from '@testing-library/react';
import { useLandingAlternates } from '../app/hooks/useLandingAlternates';
import { MemoryRouter } from 'react-router';
// @ts-expect-error — plain ESM build script, no type declarations
import { withHead, withAlternates } from '../../scripts/prerender-html.mjs';
import { EnglishLandingContent } from '../app/components/EnglishLanding';
import { PAGE_SEO } from '../app/data/pageSeo';
import { TOTAL_LESSONS } from '../app/data/landingContent';

const ROOT = resolve(__dirname, '../../');
const shell = readFileSync(join(ROOT, 'index.html'), 'utf-8');

describe('English landing page', () => {
  it('is in English and says honestly that the lessons are in French', () => {
    const { container } = render(
      <MemoryRouter>
        <EnglishLandingContent />
      </MemoryRouter>,
    );
    expect(container.firstElementChild?.getAttribute('lang')).toBe('en');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/Learn the terminal/);
    expect(screen.getByText(/lessons are written in French for now/)).toBeTruthy();
    expect(container.textContent).toContain(`${TOTAL_LESSONS} interactive lessons`);
    expect(screen.getByRole('link', { name: /Français/ }).getAttribute('href')).toBe('/');
  });

  it('is prerendered with an English head and hreflang links', () => {
    const html = withAlternates(withHead(shell, PAGE_SEO.en)) as string;
    expect(html).toContain('<html lang="en">');
    expect(html).toContain('<meta property="og:locale" content="en_US" />');
    expect(html).toContain('<link rel="canonical" href="https://terminallearning.dev/en"');
    expect(html).toContain('hreflang="fr" href="https://terminallearning.dev/"');
    expect(html).toContain('hreflang="en" href="https://terminallearning.dev/en"');
    expect(html).toContain('hreflang="x-default" href="https://terminallearning.dev/"');
  });

  it('keeps the French pages in French', () => {
    const html = withHead(shell, PAGE_SEO.story) as string;
    expect(html).toContain('<html lang="fr">');
    expect(html).not.toContain('hreflang');
  });

  it('is routed to its prerendered file before the SPA catch-all', () => {
    const { rewrites } = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf-8')) as {
      rewrites: Array<{ source: string; destination: string }>;
    };
    const en = rewrites.findIndex((r) => r.source === '/en' && r.destination === '/en/index.html');
    expect(en).toBeGreaterThanOrEqual(0);
    expect(en).toBeLessThan(rewrites.findIndex((r) => r.destination === '/index.html'));
  });

  it('keeps a single set of hreflang links and removes them on leaving', () => {
    const stale = document.createElement('link');
    stale.rel = 'alternate';
    stale.hreflang = 'en';
    document.head.appendChild(stale);
    const { unmount } = renderHook(() => useLandingAlternates());
    expect(document.head.querySelectorAll('link[hreflang]').length).toBe(3);
    unmount();
    expect(document.head.querySelectorAll('link[hreflang]').length).toBe(0);
    cleanup();
  });

  it('is in the sitemap', () => {
    const gen = readFileSync(join(ROOT, 'scripts/generate-sitemap.mjs'), 'utf-8');
    expect(gen).toMatch(/path: '\/en'/);
  });
});
