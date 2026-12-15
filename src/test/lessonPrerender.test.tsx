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
      // Neighbour links stay inside the curriculum.
      for (const [, href] of html.matchAll(/href="([^"]+)"/g)) {
        expect(href === '/app' || lessons.some(({ mod: m, lesson: l }) => href === `/app/learn/${m.id}/${l.id}`)).toBe(true);
      }
    },
  );
});
