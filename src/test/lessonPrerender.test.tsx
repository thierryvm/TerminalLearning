/// <reference types="node" />
/**
 * Each lesson is served as real HTML (audit of December 2026, lot 5): its own
 * title, description and canonical, and its theory readable without JavaScript.
 */
import { readFileSync } from 'fs';
import { join, resolve } from 'path';
import { describe, it, expect } from 'vitest';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { curriculum } from '../app/data/curriculum';
import { lessonPageSeo } from '../app/data/pageSeo';
import { LessonReading } from '../app/components/lesson/LessonReading';
import { LocaleProvider } from '../app/i18n/locale';
import { lessonTitle, moduleTitle } from '../app/i18n/curriculum';
import { localizeLesson } from '../app/i18n/lessons';
import { LESSON_READING_COPY } from '../app/i18n/lessonReading';
import { allCommands, commandSlug } from '../app/components/reference/CommandDetails';
import { CommandIndexContent, CommandPageContent } from '../app/components/reference/CommandPage';
import { commandPageSeo, referenceSeo } from '../app/data/pageSeo';
import { localizeFlatCommand } from '../app/i18n/reference';
import { auditPairs, pairsOf } from './i18n/toolkit';
// @ts-expect-error — plain ESM build script, no type declarations
import { withAlternates } from '../../scripts/prerender-html.mjs';

const ROOT = resolve(__dirname, '../../');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf-8');
const lessons = curriculum.flatMap((mod) => mod.lessons.map((lesson) => ({ mod, lesson })));

describe('lesson pages are prerendered', () => {
  it('every lesson has its own path, title and description', () => {
    const seos = lessons.map(({ mod, lesson }) => lessonPageSeo(mod, lesson));
    expect(new Set(seos.map((s) => s.path)).size).toBe(lessons.length);
    expect(new Set(seos.map((s) => s.title)).size).toBe(lessons.length);
    for (const seo of seos) {
      expect(seo.path).toMatch(/^\/app\/learn\/[a-z0-9-]+\/[a-z0-9-]+$/);
      expect(seo.description.length).toBeGreaterThan(20);
    }
  });

  it('the sitemap generator lists exactly the lessons of the curriculum', () => {
    const listed = [...read('scripts/generate-sitemap.mjs').matchAll(/path: '(\/app\/learn\/[^']+)'/g)].map((m) => m[1]);
    expect([...listed].sort()).toEqual(lessons.map(({ mod, lesson }) => lessonPageSeo(mod, lesson).path).sort());
  });

  it('the prerender entry renders one page per lesson with the same head as the app', () => {
    const entry = read('scripts/prerender-entry.tsx');
    expect(entry).toContain('lessonPageSeo(mod, lesson)');
    expect(entry).toContain('<LessonReading mod={mod} lesson={lesson} />');
    expect(read('src/app/hooks/useLessonSEO.ts')).toContain('lessonPageSeo(');
  });

  it.each(lessons.map(({ mod, lesson }) => [`${mod.id}/${lesson.id}`, mod, lesson] as const))(
    '%s renders without any provider, with its title and theory',
    (_id, mod, lesson) => {
      const html = renderToString(
        <MemoryRouter initialEntries={[lessonPageSeo(mod, lesson).path]}>
          <LessonReading mod={mod} lesson={lesson} />
        </MemoryRouter>,
      );
      expect(html.match(/<h1/g)).toHaveLength(1);
      expect(html).toContain('<main');
      // The first block of theory is in the page (compared as text, tags removed).
      const text = html.replace(/<[^>]+>/g, '').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
      const firstWords = lesson.blocks[0].content.replace(/[`*]/g, '').split('\n')[0].slice(0, 30);
      expect(text.replace(/\s+/g, ' ')).toContain(firstWords.replace(/\s+/g, ' ').trim());
      // Links go to a neighbour lesson, or to the page of a command of the lesson.
      for (const [, href] of html.matchAll(/href="([^"]+)"/g)) {
        expect(href === '/app' || allCommands.some((c) => href === `/app/reference/${commandSlug(c)}`) || lessons.some(({ mod: m, lesson: l }) => href === `/app/learn/${m.id}/${l.id}`)).toBe(true);
      }
    },
  );
});

/** The page a crawler receives, tags removed. */
const textOf = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ');
const shape = (html: string) => (html.match(/<[a-z0-9]+/g) ?? []).join(' ');

describe('lesson and command pages are prerendered in English too', () => {
  const entry = read('scripts/prerender-entry.tsx');

  it('translates the words of the reading page faithfully, the French ones unchanged', () => {
    expect(auditPairs(pairsOf(LESSON_READING_COPY.fr, LESSON_READING_COPY.en))).toEqual([]);
    expect(LESSON_READING_COPY.fr).toEqual({
      exerciseAria: 'Exercice',
      exerciseHeading: 'Exercice dans le terminal',
      neighbours: 'Leçons voisines',
      allModules: '← Tous les modules',
      commandPages: 'Options et exemples :',
      commandPagesAria: 'Fiches des commandes de la leçon',
    });
    expect(read('src/app/components/lesson/LessonReading.tsx')).not.toMatch(/Exercice|Leçons voisines|Tous les modules/);
  });

  it('every English lesson has its own path, an English title and a description', () => {
    const seos = lessons.map(({ mod, lesson }) =>
      lessonPageSeo({ id: mod.id, title: moduleTitle(mod, 'en') }, localizeLesson(mod.id, lesson, 'en'), 'en'));
    expect(new Set(seos.map((s) => s.path)).size).toBe(lessons.length);
    for (const [i, seo] of seos.entries()) {
      const { mod, lesson } = lessons[i];
      expect(seo.path).toBe(`/en/app/learn/${mod.id}/${lesson.id}`);
      expect(seo.lang).toBe('en');
      expect(seo.title).toBe(`${lessonTitle(mod.id, lesson, 'en')} — ${moduleTitle(mod, 'en')} | Terminal Learning`);
      expect(seo.description.length).toBeGreaterThan(20);
      // The description is the English one, not the French one left in place.
      expect(seo.description, seo.path).not.toBe(lessonPageSeo(mod, lesson).description);
    }
  });

  it('the prerender entry renders each lesson, each command and the reference in both languages, linked to each other', () => {
    expect(entry).toContain("lessonPageSeo({ id: mod.id, title: moduleTitle(mod, 'en') }, inEnglish, 'en')");
    expect(entry).toContain('english(<LessonReading mod={mod} lesson={lesson} />)), card: cards.lessonCard(mod, lesson, \'en\'), sitemap: true, alternates: seo.path');
    expect(entry).toContain('<LessonReading mod={mod} lesson={lesson} />), card: cards.lessonCard(mod, lesson, \'fr\'), listed: true, alternates: seo.path');
    expect(entry).toContain("commandPageSeo(localizeFlatCommand(cmd, 'en'), 'en')");
    expect(entry).toContain('english(<CommandPageContent cmd={cmd} selectedEnv="linux" />)), card: cards.commandCard(cmd, \'en\'), sitemap: true, alternates: fr.path');
    expect(entry).toContain('<CommandPageContent cmd={cmd} selectedEnv="linux" />), card: cards.commandCard(cmd, \'fr\'), sitemap: true, alternates: fr.path');
    expect(entry).toContain('english(<CommandIndexContent />)), card: cards.referenceCard(\'en\'), sitemap: true, alternates: PAGE_SEO.reference.path');
    const { rewrites } = JSON.parse(read('vercel.json')) as { rewrites: Array<{ source: string; destination: string }> };
    const i = rewrites.findIndex((r) => r.source === '/en/app/reference' && r.destination === '/en/app/reference/index.html');
    expect(i).toBeGreaterThanOrEqual(0);
    expect(i).toBeLessThan(rewrites.findIndex((r) => r.destination === '/app-shell.html'));
  });

  it('gives a French page and its English twin the same three hreflang links', () => {
    const html = withAlternates('<head></head>', '/app/learn/navigation/pwd') as string;
    expect(html).toContain('hreflang="fr" href="https://terminallearning.dev/app/learn/navigation/pwd"');
    expect(html).toContain('hreflang="en" href="https://terminallearning.dev/en/app/learn/navigation/pwd"');
    expect(html).toContain('hreflang="x-default" href="https://terminallearning.dev/app/learn/navigation/pwd"');
  });

  it.each(lessons.map(({ mod, lesson }) => [`${mod.id}/${lesson.id}`, mod, lesson] as const))(
    '%s reads in English as the same page, with English links',
    (_id, mod, lesson) => {
      const page = (locale: 'fr' | 'en') => renderToString(
        <MemoryRouter initialEntries={[`/app/learn/${mod.id}/${lesson.id}`]}>
          <LocaleProvider locale={locale}><LessonReading mod={mod} lesson={lesson} /></LocaleProvider>
        </MemoryRouter>,
      );
      const fr = page('fr');
      const en = page('en');
      // Without a provider the page is the French one, as before.
      expect(renderToString(<MemoryRouter><LessonReading mod={mod} lesson={lesson} /></MemoryRouter>)).toBe(fr);
      // The same page: the same tags in the same order.
      expect(shape(en)).toBe(shape(fr));
      const english = localizeLesson(mod.id, lesson, 'en');
      const text = textOf(en);
      expect(text).toContain(english.title);
      expect(text).toContain(moduleTitle(mod, 'en'));
      expect(text).toContain(english.description);
      expect(text).not.toMatch(/Leçons voisines|Tous les modules|Exercice dans le terminal/);
      if (lesson.exercise) expect(text).toContain('Exercise in the terminal');
      // Every link stays in the English site.
      const hrefs = [...en.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
      expect(hrefs.length).toBeGreaterThan(0);
      for (const href of hrefs) {
        expect(href === '/en/app' || allCommands.some((c) => href === `/en/app/reference/${commandSlug(c)}`) || lessons.some(({ mod: m, lesson: l }) => href === `/en/app/learn/${m.id}/${l.id}`), href).toBe(true);
      }
    },
  );

  it('every command page and the reference list read in English at English addresses', () => {
    const english = (node: React.ReactNode, path: string) => renderToString(
      <MemoryRouter initialEntries={[path]}><LocaleProvider locale="en">{node}</LocaleProvider></MemoryRouter>,
    );
    const paths = new Set<string>();
    for (const cmd of allCommands) {
      const seo = commandPageSeo(localizeFlatCommand(cmd, 'en'), 'en');
      paths.add(seo.path);
      expect(seo.path).toMatch(/^\/en\/app\/reference\/[a-z0-9-]+$/);
      expect(seo.lang).toBe('en');
      expect(seo.title, seo.path).not.toBe(commandPageSeo(cmd).title);
      const html = english(<CommandPageContent cmd={cmd} selectedEnv="linux" />, seo.path);
      expect(html.match(/<h1/g), seo.path).toHaveLength(1);
      expect(html, seo.path).toContain('href="/en/app/reference"');
      expect(html, seo.path).not.toMatch(/href="\/app\//);
    }
    expect(paths.size).toBe(allCommands.length);
    const index = english(<CommandIndexContent />, '/en/app/reference');
    expect(referenceSeo('en').path).toBe('/en/app/reference');
    expect([...index.matchAll(/href="(\/en\/app\/reference\/[a-z0-9-]+)"/g)].map((m) => m[1]).sort()).toEqual([...paths].sort());
    expect(index).not.toMatch(/href="\/app\//);
  });
});
