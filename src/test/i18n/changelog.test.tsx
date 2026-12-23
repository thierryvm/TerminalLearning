/// <reference types="node" />
/**
 * The changelog in French (CHANGELOG.md, the original) and in English
 * (CHANGELOG.en.md). The two files advance line for line: an entry added to
 * one is added at the same lines of the other, in the same pull request. Same
 * headings, lists and rules, and on each line the same commands, figures,
 * links and emphasis. An entry left in French, a figure mistyped or a sentence
 * dropped fails here before it goes online.
 */
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router';
import { Changelog } from '../../app/components/Changelog';
import { ChangelogEn } from '../../app/components/ChangelogEn';
import { EnglishRoutes } from '../../app/i18n/EnglishRoutes';
import { CHANGELOG_COPY } from '../../app/i18n/story';
import { PAGE_SEO } from '../../app/data/pageSeo';
import { hasEnglish, localizePath, otherLanguage } from '../../app/i18n/paths';
import { kind, codeSpans, links, count, sorted, figures } from './markdownParity';
import { auditPairs, frenchLeftovers, pairsOf, skeleton, wordsOf } from './toolkit';

const ROOT = resolve(__dirname, '../../../');
const read = (file: string) => readFileSync(resolve(ROOT, file), 'utf-8');
const FR = read('CHANGELOG.md').split(/\r?\n/);
const EN = read('CHANGELOG.en.md').split(/\r?\n/);

afterEach(cleanup);

/** How to repair a drift: said once, in front of every list of lines. */
const HOW = 'CHANGELOG.en.md must follow CHANGELOG.md line for line: add or change the same lines in both files.';

/** The lines of code blocks: copied, never translated. */
const FENCED = (() => {
  const inside = new Set<number>();
  let open = false;
  FR.forEach((line, i) => {
    if (kind(line) === 'fence') open = !open;
    else if (open) inside.add(i);
  });
  return inside;
})();

/** French kept on purpose in the English text: strings quoted as the code or the page writes them. */
const KEPT_FRENCH: readonly string[] = [
  'être', 'révoqué', 'à', // “peut être révoqué à tout moment”, the sentence a fix corrected
  'leçons', // "64 leçons", the string a test looks for
  'tu', // “the informal French ‘tu’”: the word itself is the subject
];

/** Lines whose figures cannot be compared by rule; each is named by words of its English text. */
const FIGURE_EXCEPTIONS: readonly string[] = [
  // « iPhone 14 393×852 »: the French rule reads « 14 393 » as fourteen thousand.
  'iPhone 14 393×852',
];

/** Each line of the two files, with a list of what differs. */
function drift(check: (fr: string, en: string, i: number) => string | false | null | undefined): string[] {
  // One file longer than the other: every line after the gap would be reported. Name the gap instead.
  if (FR.length !== EN.length) {
    const first = FR.findIndex((line, i) => kind(line) !== kind(EN[i] ?? ''));
    return [HOW, `the files have ${FR.length} and ${EN.length} lines; they part at line ${first + 1}: « ${FR[first]?.slice(0, 80)} »`];
  }
  const found = FR.flatMap((line, i) => {
    const said = check(line, EN[i] ?? '', i);
    return said ? [`line ${i + 1}: ${said}`] : [];
  });
  return found.length ? [HOW, ...found] : [];
}

describe('changelog: CHANGELOG.en.md follows CHANGELOG.md line for line', () => {
  it('has the same number of lines', () => {
    const first = FR.findIndex((line, i) => kind(line) !== kind(EN[i] ?? ''));
    expect(EN.length, `${HOW} The two files part at line ${first + 1}: « ${FR[first]?.slice(0, 80)} »`).toBe(FR.length);
  });

  it('has the same structure: headings, lists, rules, quotes, tables, code blocks', () => {
    expect(drift((fr, en) => kind(fr) !== kind(en) && `fr ${kind(fr)} / en ${kind(en)}`)).toEqual([]);
  });

  it('has as many entries, each under the same emoji', () => {
    // Older entries open on a word: only a leading emoji is compared.
    const emoji = (line: string) => /^## ([^\p{L}\p{N}\s]\S*)/u.exec(line)?.[1] ?? '';
    expect(drift((fr, en) => kind(fr) === 'h2' && emoji(fr) !== emoji(en) && `fr ${emoji(fr)} / en ${emoji(en)}`)).toEqual([]);
    expect(EN.filter((line) => kind(line) === 'h2').length).toBeGreaterThan(150);
  });

  it('keeps every command and code span of each line', () => {
    expect(drift((fr, en) => {
      const a = sorted(codeSpans(fr));
      const b = sorted(codeSpans(en));
      return JSON.stringify(a) !== JSON.stringify(b) && `fr ${a.join(' ')} / en ${b.join(' ')}`;
    })).toEqual([]);
  });

  it('keeps the lines of code blocks untouched', () => {
    expect(FENCED.size).toBeGreaterThan(20);
    expect(drift((fr, en, i) => FENCED.has(i) && fr !== en && 'a line of a code block was changed')).toEqual([]);
  });

  it('keeps every figure of each line: dates, counts, versions, percentages', () => {
    expect(drift((fr, en, i) => {
      if (FENCED.has(i) || FIGURE_EXCEPTIONS.some((words) => en.includes(words))) return false;
      const a = sorted(figures(fr, 'fr'));
      const b = sorted(figures(en, 'en'));
      return JSON.stringify(a) !== JSON.stringify(b) && `fr ${a.join(' ')} / en ${b.join(' ')}`;
    })).toEqual([]);
  });

  it('keeps every link of each line', () => {
    expect(drift((fr, en) => {
      const a = links(fr);
      const b = links(en);
      return JSON.stringify(a) !== JSON.stringify(b) && `fr ${a.join(' ')} / en ${b.join(' ')}`;
    })).toEqual([]);
  });

  it('keeps the emphasis of each line: bold and @mentions', () => {
    expect(drift((fr, en) =>
      (count(fr, /\*\*/g) !== count(en, /\*\*/g) || count(fr, /@thierry/g) !== count(en, /@thierry/g)) && 'bold or @thierry differs')).toEqual([]);
  });

  it('drops no sentence: each paragraph keeps a comparable length', () => {
    const words = (line: string) => line.split(/\s+/).filter(Boolean).length;
    expect(drift((fr, en, i) => {
      const a = words(fr);
      const b = words(en);
      if (FENCED.has(i) || a < 12) return false;
      const ratio = b / a;
      return (ratio < 0.65 || ratio > 1.45) && `${a} French words, ${b} English words`;
    })).toEqual([]);
  });

  it('keeps as many sentences in each paragraph', () => {
    // « Cf. » and « e.g. » end no sentence.
    const sentences = (line: string) => count(
      line.replace(/`[^`]+`/g, 'x').replace(/\.\.\.|…/g, '').replace(/\b(?:cf|e\.g|i\.e|etc|vs)\./gi, ''),
      /[.!?](?=\s|$|["»”)*])/g,
    );
    expect(drift((fr, en, i) => !FENCED.has(i) && sentences(fr) !== sentences(en) && `${sentences(fr)} French sentences, ${sentences(en)} English sentences`)).toEqual([]);
  });

  it('leaves no French in the English text', () => {
    const left = EN.flatMap((line, i) =>
      FENCED.has(i) ? [] : frenchLeftovers(line.replace(/`[^`]+`/g, 'x'), KEPT_FRENCH).map((hit) => `line ${i + 1}: ${hit}`));
    expect(left).toEqual([]);
  });

  it('keeps the placeholders of the public documents as they are', () => {
    // [compte A] reads [account A] in English; the others are copied.
    const placeholder = /\[(?:(?:compte|account) [AB]|mot de passe de test révoqué)\]|<user_id>|<institution_id>/g;
    const found = (line: string) => JSON.stringify((line.match(placeholder) ?? []).map((p) => p.replace('compte', 'account')));
    expect(drift((fr, en) => found(fr) !== found(en) && 'a placeholder differs')).toEqual([]);
    expect(EN.filter((_, i) => !FENCED.has(i)).join('\n')).not.toMatch(/\[compte [AB]\]/);
  });
});

function renderAt(url: string) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/changelog" element={<Changelog />} />
        <Route path="/en" element={<EnglishRoutes />}>
          <Route path="changelog" element={<ChangelogEn />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('changelog: /en/changelog is the same page, translated', () => {
  it('translates the frame faithfully', () => {
    const words = ({ title, subtitle, seo }: (typeof CHANGELOG_COPY)['fr']) => ({ title, subtitle, seoTitle: seo.title, seoDescription: seo.description });
    expect(auditPairs(pairsOf(words(CHANGELOG_COPY.fr), words(CHANGELOG_COPY.en)), { sameInBoth: ['Changelog'] })).toEqual([]);
    expect(CHANGELOG_COPY.fr.seo).toBe(PAGE_SEO.changelog);
    expect(CHANGELOG_COPY.fr.subtitle).toBe('Les évolutions majeures du projet — défis, décisions, impact mesurable.');
    expect(CHANGELOG_COPY.en.seo.path).toBe('/en/changelog');
    expect(CHANGELOG_COPY.en.seo.lang).toBe('en');
  });

  it('draws the same page in both languages: frame, recent entries, archives', () => {
    const shape = (container: HTMLElement) => ({
      frame: skeleton(container.querySelector('nav') as Element) + skeleton(container.querySelector('footer') as Element),
      blocks: Array.from(container.querySelectorAll('article > *')).map((el) => el.tagName),
      entries: container.querySelectorAll('article h2').length,
    });
    const fr = shape(renderAt('/changelog').container);
    cleanup();
    const en = shape(renderAt('/en/changelog').container);
    expect(en).toEqual(fr);
    expect(en.entries).toBe(20);
    expect(en.blocks).toContain('DETAILS');
  });

  it('shows the English page in English, frame and archives line included', () => {
    const { container } = renderAt('/en/changelog');
    expect(container.querySelector('h1')?.textContent).toBe('Changelog');
    expect(container.querySelector('[lang]')?.getAttribute('lang')).toBe('en');
    expect(container.querySelector('summary')?.textContent).toMatch(/^Archives: \d+ older entries$/);
    expect(wordsOf(container)).toContain('The major changes to the project');
    container.querySelectorAll('code').forEach((code) => code.remove());
    // « Version française » is the label of the language switch.
    expect(frenchLeftovers(wordsOf(container), [...KEPT_FRENCH, 'française'])).toEqual([]);
  });

  it('keeps the French page as it was', () => {
    const { container } = renderAt('/changelog');
    expect(container.querySelector('[lang]')?.getAttribute('lang')).toBe('fr');
    expect(wordsOf(container)).toContain('Les évolutions majeures du projet — défis, décisions, impact mesurable.');
    expect(container.querySelector('summary')?.textContent).toMatch(/^Archives : \d+ entrées plus anciennes$/);
    expect(container.querySelector('article h2')?.textContent).toBe(FR.find((line) => kind(line) === 'h2')?.slice(3));
  });

  it('sends the link to the story to the story of the language read', () => {
    const fr = renderAt('/changelog');
    expect(fr.container.querySelector('article a[href$="story"]')?.getAttribute('href')).toBe('/story');
    cleanup();
    const en = renderAt('/en/changelog');
    expect(en.container.querySelector('article a[href$="story"]')?.getAttribute('href')).toBe('/en/story');
  });

  it('opens outside links in a new tab on the English page too', () => {
    const outside = (container: HTMLElement) => Array.from(container.querySelectorAll('article a[href^="http"]'))
      .map((a) => `${a.getAttribute('href')} ${a.getAttribute('target')} ${a.getAttribute('rel')}`);
    const fr = outside(renderAt('/changelog').container);
    cleanup();
    const en = outside(renderAt('/en/changelog').container);
    expect(en).toEqual(fr);
    expect(en.every((link) => link.endsWith(' _blank noopener noreferrer'))).toBe(true);
  });

  it('links each language to the other', () => {
    const fr = renderAt('/changelog');
    expect(fr.container.querySelector('a[hreflang="en"]')?.getAttribute('href')).toBe('/en/changelog');
    cleanup();
    const en = renderAt('/en/changelog');
    expect(en.container.querySelector('a[hreflang="fr"]')?.getAttribute('href')).toBe('/changelog');
    expect(hasEnglish('/changelog')).toBe(true);
    expect(localizePath('/changelog', 'en')).toBe('/en/changelog');
    expect(localizePath('/changelog', 'fr')).toBe('/changelog');
    expect(otherLanguage('/en/changelog')).toEqual({ locale: 'fr', to: '/changelog' });
  });

  it('is served, prerendered and listed in the sitemap', () => {
    const { rewrites } = JSON.parse(read('vercel.json')) as { rewrites: Array<{ source: string; destination: string }> };
    const i = rewrites.findIndex((r) => r.source === '/en/changelog' && r.destination === '/en/changelog/index.html');
    expect(i).toBeGreaterThanOrEqual(0);
    // Before the catch-all, which would serve the home page instead.
    expect(i).toBeLessThan(rewrites.findIndex((r) => r.destination === '/app-shell.html'));
    expect(read('scripts/generate-sitemap.mjs')).toContain("path: '/en/changelog'");
    expect(read('scripts/prerender-entry.tsx')).toContain("render('/en/changelog'");
    // One language per visit: each page brings its own file, the frame is shared.
    expect(read('src/app/components/Changelog.tsx')).not.toContain('CHANGELOG.en.md');
    expect(read('src/app/components/ChangelogEn.tsx')).not.toContain("CHANGELOG.md");
    expect(read('src/app/routes.ts')).toMatch(/path: '\/en',[\s\S]*\{ path: 'changelog', Component: ChangelogEn \}/);
  });

  it('is reached in the language read from the home page', () => {
    const landing = read('src/app/components/Landing.tsx');
    expect(landing).not.toMatch(/["'(]\/changelog["')]\s*(?:className|\)\})/);
    expect(landing.match(/localizePath\('\/changelog', locale\)/g)?.length).toBe(2);
  });
});
