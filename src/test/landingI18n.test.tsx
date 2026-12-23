/// <reference types="node" />
/**
 * /en is the home page itself, in English: the same component, the same
 * layout, only the words change. The structure tests below fail as soon as
 * one language gets an element, a class or a section the other lacks.
 */
import { readFileSync } from 'fs';
import { join, resolve } from 'path';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, cleanup, fireEvent, renderHook, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
// @ts-expect-error — plain ESM build script, no type declarations
import { withHead, withAlternates } from '../../scripts/prerender-html.mjs';
import { Landing } from '../app/components/Landing';
import { Showreel, SCENES } from '../app/components/landing/Showreel';
import { EnvironmentProvider } from '../app/context/EnvironmentContext';
import { ProgressProvider } from '../app/context/ProgressContext';
import { LocaleProvider, type Locale } from '../app/i18n/locale';
import { LANDING_COPY, LANDING_CONTENT_EN, getLandingContent, getCareerPaths } from '../app/i18n/landing';
import { useLandingAlternates } from '../app/hooks/useLandingAlternates';
import { PAGE_SEO } from '../app/data/pageSeo';
import { MODULE_PREVIEWS, TOTAL_LESSONS } from '../app/data/landingContent';
import { CAREER_PATHS } from '../app/data/careerPaths';

vi.mock('../app/context/AuthContext', () => ({
  useAuth: () => ({ user: null, session: null, loading: false, initialized: true, signOut: vi.fn() }),
}));

const ROOT = resolve(__dirname, '../../');
const shell = readFileSync(join(ROOT, 'index.html'), 'utf-8');
const LOCALES: Locale[] = ['fr', 'en'];

/** The page without its words: every element's tag and classes, nested. */
function skeleton(el: Element): string {
  const children = Array.from(el.children).map(skeleton).join('');
  return `<${el.tagName.toLowerCase()} class="${el.getAttribute('class') ?? ''}">${children}</>`;
}

function renderLanding(locale: Locale) {
  return render(
    <MemoryRouter>
      <EnvironmentProvider>
        <ProgressProvider>
          <Landing locale={locale} />
        </ProgressProvider>
      </EnvironmentProvider>
    </MemoryRouter>,
  );
}

/** Keys of a copy object, with the number of arguments of each text function. */
function shape(value: unknown): unknown {
  if (typeof value === 'function') return `fn/${value.length}`;
  if (Array.isArray(value)) return value.map(shape);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shape(v)]));
  }
  return typeof value;
}

describe('Home page in two languages', () => {
  it('has the same structure in French and in English', async () => {
    // Reduced motion freezes the typing demo of the hero. Without it, the
    // number of lines already typed depends on how long the lazy showreel took
    // to load, so a slow machine compared two different moments of the animation.
    const realMatchMedia = window.matchMedia;
    window.matchMedia = ((query: string) => ({
      ...realMatchMedia(query),
      matches: query.includes('prefers-reduced-motion'),
    })) as typeof window.matchMedia;
    const pages = [];
    try {
      for (const locale of LOCALES) {
        const { container } = renderLanding(locale);
        await screen.findByRole('tablist'); // the lazy showreel has loaded
        pages.push(skeleton(container));
        cleanup();
      }
    } finally {
      window.matchMedia = realMatchMedia;
    }
    expect(pages[0].length).toBeGreaterThan(5000); // the whole page, showreel included
    expect(pages[1]).toBe(pages[0]);
  });

  it('has the same structure in every scene of the showreel', async () => {
    const scenes: Record<Locale, string[]> = { fr: [], en: [] };
    for (const locale of LOCALES) {
      const { container } = render(
        <MemoryRouter>
          <LocaleProvider locale={locale}>
            <Showreel />
          </LocaleProvider>
        </MemoryRouter>,
      );
      for (let i = 0; i < SCENES.length; i++) {
        fireEvent.click(screen.getAllByRole('tab')[i]);
        scenes[locale].push(skeleton(container));
      }
      cleanup();
    }
    expect(scenes.en).toEqual(scenes.fr);
  });

  it('really translates: the English page shows English words', async () => {
    const { container } = renderLanding('en');
    await screen.findByRole('tablist');
    expect(container.firstElementChild?.getAttribute('lang')).toBe('en');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Master the terminal step by step');
    expect(container.textContent).toContain(`${TOTAL_LESSONS} interactive lessons`);
    expect(container.textContent).not.toContain('in French for now');
    for (const french of ['Commencer', 'Choisis ton environnement', 'Roadmap publique', 'Pourquoi Terminal Learning', 'Niveau 1', 'leçons disponibles']) {
      expect(container.textContent).not.toContain(french);
    }
    const nav = container.querySelector('nav')!;
    expect(within(nav as HTMLElement).getByRole('link', { name: 'FR — version française' }).getAttribute('href')).toBe('/');
    cleanup();
  });

  it('keeps the French page as it was', () => {
    const { container } = renderLanding('fr');
    expect(container.firstElementChild?.getAttribute('lang')).toBe('fr');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Maîtrise le terminal pas à pas');
    expect(screen.getByRole('link', { name: 'EN — English version' }).getAttribute('href')).toBe('/en');
    cleanup();
  });

  it('gives French and English the same text keys', () => {
    expect(shape(LANDING_COPY.en)).toEqual(shape(LANDING_COPY.fr));
  });

  it('has an English text for every item of the data arrays', () => {
    const en = getLandingContent('en');
    const fr = getLandingContent('fr');
    for (const key of Object.keys(fr) as (keyof typeof fr)[]) {
      expect(JSON.stringify(en[key])).not.toBe(JSON.stringify(fr[key]));
    }
    for (const m of MODULE_PREVIEWS) expect(LANDING_CONTENT_EN.modules[m.id], m.id).toBeDefined();
    for (const p of CAREER_PATHS) expect(LANDING_CONTENT_EN.careers[p.slug], p.slug).toBeDefined();
    const cyber = CAREER_PATHS.find((p) => p.slug === 'cybersecurite')!;
    expect(LANDING_CONTENT_EN.careers.cybersecurite.why).toHaveLength(cyber.steps.length);
    expect(getCareerPaths('fr')).toBe(CAREER_PATHS);
  });
});

describe('English home page: head and routing', () => {
  it('is prerendered with an English head and hreflang links', () => {
    const html = withAlternates(withHead(shell, PAGE_SEO.en)) as string;
    expect(html).toContain('<html lang="en">');
    expect(html).toContain('<meta property="og:locale" content="en_US" />');
    // Audit 20/12/2026 (SEO-02): no French language meta or image alt left.
    expect(html).toContain('<meta name="language" content="English" />');
    expect(html).not.toContain('content="French"');
    expect(html).not.toContain('interface de l');
    expect(html).toContain('<link rel="canonical" href="https://terminallearning.dev/en"');
    expect(html).toContain('hreflang="fr" href="https://terminallearning.dev/"');
    expect(html).toContain('hreflang="en" href="https://terminallearning.dev/en"');
    expect(html).toContain('hreflang="x-default" href="https://terminallearning.dev/"');
  });

  it('keeps the other French pages in French', () => {
    const html = withHead(shell, PAGE_SEO.story) as string;
    expect(html).toContain('<html lang="fr">');
    expect(html).not.toContain('hreflang');
    expect(html).toContain('<meta name="language" content="French" />');
  });

  it('is routed to its prerendered file before the SPA catch-all', () => {
    const { rewrites } = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf-8')) as {
      rewrites: Array<{ source: string; destination: string }>;
    };
    const en = rewrites.findIndex((r) => r.source === '/en' && r.destination === '/en/index.html');
    expect(en).toBeGreaterThanOrEqual(0);
    expect(en).toBeLessThan(rewrites.findIndex((r) => r.destination === '/app-shell.html'));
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
  });

  it('is in the sitemap', () => {
    const gen = readFileSync(join(ROOT, 'scripts/generate-sitemap.mjs'), 'utf-8');
    expect(gen).toMatch(/path: '\/en'/);
  });
});
