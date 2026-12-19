/// <reference types="node" />
/**
 * Career path pages in French (/parcours) and in English (/en/parcours):
 * the same component, the same structure, every text translated, the
 * imposed vocabulary respected and nothing technical altered.
 */
import { readFileSync } from 'fs';
import { join, resolve } from 'path';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, cleanup, screen, fireEvent, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router';
// @ts-expect-error — plain ESM build script, no type declarations
import { withHead, withAlternates } from '../../../scripts/prerender-html.mjs';
import { curriculum } from '../../app/data/curriculum';
import { CAREER_PATHS } from '../../app/data/careerPaths';
import { PAGE_SEO, careerPathPageSeo } from '../../app/data/pageSeo';
import { CareerPathIndex, CareerPathPage } from '../../app/components/paths/CareerPathPage';
import { EnglishRoutes } from '../../app/i18n/EnglishRoutes';
import {
  CAREER_PATHS_EN, PATHS_COPY, RESOURCES_EN, careerPathSeo, careerPathsIn, localizeCareerPath, pathsIndexSeo,
} from '../../app/i18n/careerPaths';
import { CURRICULUM_EN, lessonTitle, moduleTitle } from '../../app/i18n/curriculum';
import { LANDING_CONTENT_EN, getCareerPaths } from '../../app/i18n/landing';
import { hasEnglish } from '../../app/i18n/paths';
import { auditPairs, frenchLeftovers, pairsOf, skeleton, wordsOf, type Pair } from './toolkit';

vi.mock('../../app/components/NotFound', () => ({ NotFound: () => <p>introuvable</p> }));

const ROOT = resolve(__dirname, '../../../');
/** Names of people, sites and products that appear in English pages as they are. */
const NAMES = ['française'];

afterEach(() => {
  cleanup();
  localStorage.clear();
});

function renderAt(url: string) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/parcours" element={<CareerPathIndex />} />
        <Route path="/parcours/:pathSlug" element={<CareerPathPage />} />
        <Route path="/en" element={<EnglishRoutes />}>
          <Route path="parcours" element={<CareerPathIndex />} />
          <Route path="parcours/:pathSlug" element={<CareerPathPage />} />
        </Route>
        <Route path="*" element={<p>autre page</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

const pagePairs = ['/parcours', ...CAREER_PATHS.map((p) => `/parcours/${p.slug}`)];

/** The texts of every path as French and English pairs. */
function careerPairs(): Pair[] {
  return CAREER_PATHS.flatMap((path) => {
    const t = localizeCareerPath(path, 'en');
    const text = (p: typeof path) => ({
      title: p.title,
      audience: p.audience,
      intro: p.intro,
      why: p.steps.map((s) => s.why),
      upcoming: p.upcoming,
      mission: p.mission,
      next: p.next.map((r) => ({ label: r.label, note: r.note })),
    });
    return pairsOf(text(path), text(t), path.slug);
  });
}

describe('career paths: every text has its translation', () => {
  it('gives French and English the same interface keys', () => {
    expect(() => pairsOf(PATHS_COPY.fr, PATHS_COPY.en)).not.toThrow();
  });

  it('translates every path, step by step', () => {
    expect(Object.keys(CAREER_PATHS_EN).sort()).toEqual(CAREER_PATHS.map((p) => p.slug).sort());
    for (const path of CAREER_PATHS) {
      const t = CAREER_PATHS_EN[path.slug];
      expect(t.why, `${path.slug}: one reason per step`).toHaveLength(path.steps.length);
      expect(t.upcoming, `${path.slug}: upcoming modules`).toHaveLength(path.upcoming.length);
    }
  });

  it('translates the note of every external resource, and no other', () => {
    const urls = new Set(CAREER_PATHS.flatMap((p) => p.next.map((r) => r.url)));
    expect(Object.keys(RESOURCES_EN).sort()).toEqual([...urls].sort());
  });

  it('has an English title for every module and every lesson of the curriculum', () => {
    expect(Object.keys(CURRICULUM_EN)).toEqual(curriculum.map((m) => m.id));
    for (const mod of curriculum) {
      expect(Object.keys(CURRICULUM_EN[mod.id].lessons), mod.id).toEqual(mod.lessons.map((l) => l.id));
    }
  });

  it('changes only the words: slugs, modules, lessons and links are the same objects', () => {
    for (const path of CAREER_PATHS) {
      const t = localizeCareerPath(path, 'en');
      expect(t.slug).toBe(path.slug);
      expect(t.steps.map((s) => [s.moduleId, s.lessons])).toEqual(path.steps.map((s) => [s.moduleId, s.lessons]));
      expect(t.next.map((r) => r.url)).toEqual(path.next.map((r) => r.url));
    }
    expect(careerPathsIn('fr')).toBe(CAREER_PATHS);
    expect(localizeCareerPath(CAREER_PATHS[0], 'fr')).toBe(CAREER_PATHS[0]);
  });
});

describe('career paths: the translation is faithful', () => {
  it('interface: no French left, numbers kept, imposed terms used', () => {
    expect(auditPairs(pairsOf(PATHS_COPY.fr, PATHS_COPY.en, 'PATHS_COPY'))).toEqual([]);
  });

  it('paths: no French left, names and numbers kept, imposed terms used', () => {
    expect(auditPairs(careerPairs(), { sameInBoth: ['Data Science at the Command Line'] })).toEqual([]);
  });

  it('module and lesson titles: commands untouched, imposed terms used', () => {
    const pairs: Pair[] = curriculum.flatMap((mod) => [
      { key: mod.id, fr: mod.title, en: moduleTitle(mod, 'en') },
      ...mod.lessons.map((l) => ({ key: `${mod.id}/${l.id}`, fr: l.title, en: lessonTitle(mod.id, l, 'en') })),
    ]);
    expect(auditPairs(pairs, { sameInBoth: ['Pull Requests — Code Review & Collaboration'] })).toEqual([]);
    // A title of the form "command — what it does" keeps its command to the letter.
    const commandTitles = pairs.filter(({ fr }) => /^[^A-ZÀ-ÿ]+ — /.test(fr) || fr.startsWith('$'));
    expect(commandTitles.length).toBeGreaterThan(30);
    for (const { key, fr, en } of commandTitles) {
      expect(en.split(' — ')[0], key).toBe(fr.split(' — ')[0].replace(' et ', ' and '));
    }
  });

  it('says the same thing as the home page, word for word', () => {
    // The home page translates the titles, and for some paths the mission: where it does, same words.
    const home = getCareerPaths('en');
    for (const [i, path] of careerPathsIn('en').entries()) {
      expect(path.title).toBe(home[i].title);
      if (LANDING_CONTENT_EN.careers[path.slug].mission) expect(path.mission.title).toBe(home[i].mission.title);
    }
    const cyber = careerPathsIn('en').find((p) => p.slug === 'cybersecurite');
    expect(cyber?.steps.map((s) => s.why)).toEqual(LANDING_CONTENT_EN.careers.cybersecurite.why);
    for (const mod of curriculum) expect(moduleTitle(mod, 'en'), mod.id).toBe(LANDING_CONTENT_EN.modules[mod.id].title);
  });
});

describe('career path pages: same page, other words', () => {
  it.each(pagePairs)('%s has the same structure in French and in English', (frPath) => {
    const frPage = skeleton(renderAt(frPath).container);
    cleanup();
    const enPage = skeleton(renderAt(`/en${frPath}`).container);
    expect(enPage).toBe(frPage);
  });

  it.each(pagePairs)('/en%s shows no French word', (frPath) => {
    const { container } = renderAt(`/en${frPath}`);
    expect(frenchLeftovers(wordsOf(container), NAMES)).toEqual([]);
    expect(container.firstElementChild?.getAttribute('lang')).toBe('en');
  });

  it('keeps the French pages in French', () => {
    const { container } = renderAt('/parcours/developpeur');
    expect(container.firstElementChild?.getAttribute('lang')).toBe('fr');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Développeur·se web et applications');
    expect(screen.getByText('Les modules, dans l’ordre')).toBeTruthy();
  });

  it('keeps an English reader in English from link to link', () => {
    renderAt('/en/parcours');
    const hrefs = screen.getAllByRole('link').map((a) => a.getAttribute('href'));
    for (const path of CAREER_PATHS) expect(hrefs).toContain(`/en/parcours/${path.slug}`);
    expect(hrefs).toContain('/en');
    expect(hrefs.filter((h) => h?.startsWith('/parcours'))).toEqual(['/parcours']); // the language switch
  });

  it('switches language on the same page, both ways', () => {
    renderAt('/parcours/data');
    const toEnglish = screen.getByRole('link', { name: 'EN — English version' });
    expect(toEnglish.getAttribute('href')).toBe('/en/parcours/data');
    expect(toEnglish.getAttribute('hreflang')).toBe('en');
    fireEvent.click(toEnglish);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Data and science');
    const toFrench = screen.getByRole('link', { name: 'FR — version française' });
    expect(toFrench.getAttribute('href')).toBe('/parcours/data');
    fireEvent.click(toFrench);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Data et sciences');
  });

  it('sets the language of the document while an English page is shown', () => {
    const { unmount } = renderAt('/en/parcours');
    expect(document.documentElement.lang).toBe('en');
    unmount();
    expect(document.documentElement.lang).toBe('fr');
  });

  it('follows a path in English exactly as in French', () => {
    renderAt('/en/parcours/data');
    fireEvent.click(screen.getByRole('button', { name: 'Follow this path' }));
    expect(screen.getByRole('status').textContent).toContain('You are following this path');
    expect(localStorage.getItem('tl-career-path')).toBe('data');
    fireEvent.click(screen.getByRole('button', { name: 'Stop following' }));
    expect(screen.getByRole('button', { name: 'Follow this path' })).toBeTruthy();
  });

  it('lists the lessons under their English titles and says they are still in French', () => {
    renderAt('/en/parcours/developpeur');
    const steps = screen.getByRole('heading', { name: 'The modules, in order' }).closest('section') as HTMLElement;
    expect(within(steps).getByRole('link', { name: 'pwd — Where am I?' }).getAttribute('href')).toBe('/app/learn/navigation/pwd');
    // The day the lessons open in English, this sentence must go (and the link becomes /en/app/…).
    expect(hasEnglish('/app/learn/navigation/pwd')).toBe(false);
    expect(within(steps).getByText(/lessons are in French for now/)).toBeTruthy();
  });
});

describe('career path pages: head, prerender and routing', () => {
  const shell = readFileSync(join(ROOT, 'index.html'), 'utf-8');

  it('keeps the French head as it was', () => {
    expect(pathsIndexSeo('fr')).toEqual(PAGE_SEO.paths);
    for (const path of CAREER_PATHS) expect(careerPathSeo(path, 'fr')).toEqual(careerPathPageSeo(path));
  });

  it('gives each English page its own title, description and address', () => {
    const seos = [pathsIndexSeo('en'), ...CAREER_PATHS.map((p) => careerPathSeo(p, 'en'))];
    expect(new Set(seos.map((s) => s.title)).size).toBe(seos.length);
    for (const seo of seos) {
      expect(seo.lang).toBe('en');
      expect(seo.path.startsWith('/en/parcours')).toBe(true);
      expect(frenchLeftovers(`${seo.title} ${seo.description}`)).toEqual([]);
    }
  });

  it('prerenders hreflang links between the two languages of a page', () => {
    const seo = careerPathSeo(CAREER_PATHS[0], 'en');
    const html = withAlternates(withHead(shell, seo), `/parcours/${CAREER_PATHS[0].slug}`) as string;
    expect(html).toContain('<html lang="en">');
    expect(html).toContain(`<link rel="canonical" href="https://terminallearning.dev/en/parcours/${CAREER_PATHS[0].slug}"`);
    expect(html).toContain(`hreflang="fr" href="https://terminallearning.dev/parcours/${CAREER_PATHS[0].slug}"`);
    expect(html).toContain(`hreflang="en" href="https://terminallearning.dev/en/parcours/${CAREER_PATHS[0].slug}"`);
    expect(html).toContain(`hreflang="x-default" href="https://terminallearning.dev/parcours/${CAREER_PATHS[0].slug}"`);
  });

  it('routes /en/parcours to its prerendered file before the SPA catch-all, and lists it in the sitemap', () => {
    const { rewrites } = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf-8')) as {
      rewrites: Array<{ source: string; destination: string }>;
    };
    const i = rewrites.findIndex((r) => r.source === '/en/parcours' && r.destination === '/en/parcours/index.html');
    expect(i).toBeGreaterThanOrEqual(0);
    expect(i).toBeLessThan(rewrites.findIndex((r) => r.destination === '/index.html'));
    expect(readFileSync(join(ROOT, 'scripts/generate-sitemap.mjs'), 'utf-8')).toContain("path: '/en/parcours'");
  });
});
