/// <reference types="node" />
/**
 * The story in French (STORY.md, the original) and in English (STORY.en.md).
 * The two files advance line for line: same headings at the same level, same
 * lists, same rules, and in each paragraph the same commands, figures, links
 * and emphasis. A sentence dropped, a number mistyped or a chapter left in
 * French fails here before it goes online.
 */
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router';
import { Story } from '../../app/components/Story';
import { EnglishRoutes } from '../../app/i18n/EnglishRoutes';
import { STORY_COPY, MARKDOWN_PAGE_COPY } from '../../app/i18n/story';
import { PAGE_SEO } from '../../app/data/pageSeo';
import { hasEnglish } from '../../app/i18n/paths';
import { auditPairs, frenchLeftovers, termViolations, skeleton, wordsOf, pairsOf } from './toolkit';

const ROOT = resolve(__dirname, '../../../');
const lines = (file: string) => readFileSync(resolve(ROOT, file), 'utf-8').split(/\r?\n/);
const FR = lines('STORY.md');
const EN = lines('STORY.en.md');

afterEach(cleanup);

/** What a markdown line is, whatever it says. */
function kind(line: string): string {
  if (line === '') return 'blank';
  if (/^---+$/.test(line)) return 'rule';
  if (/^```/.test(line)) return 'fence';
  const heading = /^(#{1,6}) /.exec(line);
  if (heading) return `h${heading[1].length}`;
  if (/^\s*[-*] /.test(line)) return 'item';
  if (/^\s*\d+\. /.test(line)) return 'numbered';
  if (/^> ?/.test(line)) return 'quote';
  if (/^\|/.test(line)) return 'row';
  return 'text';
}

const codeSpans = (line: string) => line.match(/`[^`]+`/g) ?? [];
const links = (line: string) => [...line.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]);
const count = (line: string, re: RegExp) => (line.match(re) ?? []).length;
const sorted = (list: string[]) => [...list].sort();

/**
 * The figures of a line, written the same way in both languages: no thousands
 * separator (26 600 / 26,600), a decimal point (2,5 / 2.5), no ordinal (1er / 1st).
 */
function figures(line: string, locale: 'fr' | 'en'): string[] {
  let text = line.replace(/`[^`]+`/g, ' ').replace(/\]\([^)]+\)/g, ' ');
  text = locale === 'fr'
    ? text
      .replace(/\b(\d{1,2})h(\d{2})?\b/g, (_, h: string, m?: string) => ` ${Number(h)} ${m ?? ''} `)
      .replace(/(\d)\s(\d{3})\b/g, '$1$2')
      .replace(/(\d),(\d)/g, '$1.$2')
    : text
      // 8:40 pm is 20h40: the hour is compared on the 24-hour clock.
      .replace(/\b(\d{1,2})(?::(\d{2}))? ?(am|pm)\b/g, (_, h: string, m: string | undefined, half: string) =>
        ` ${(Number(h) % 12) + (half === 'pm' ? 12 : 0)} ${m ?? ''} `)
      .replace(/(\d),(\d{3})\b/g, '$1$2');
  return text.match(/\d+(?:\.\d+)?/g) ?? [];
}

/**
 * French kept on purpose in the English text: lesson and page titles quoted as
 * they appear on the site, words of a capture, names.
 */
const KEPT_FRENCH: readonly string[] = [
  'Répertoire', // the header of a PowerShell capture on a French Windows
  'assisté', // « Debug assisté par IA », the former title of a lesson
  'Zèbre', 'Tâches', 'Tâch', // the lines sorted and cut by `sort` and `cut -c`
  'révoqué', // [mot de passe de test révoqué], the placeholder of the public documents
];

/**
 * French words the lexicon ties to one English word, and which the story also
 * uses in another sense. Each entry lists the English that sense takes.
 */
const OTHER_SENSES: Record<string, RegExp> = {
  // « ce journal » is this journal, « journal des modifications » the changelog.
  'journal|journaux': /\b(?:journal|changelog)\b/i,
  // « le parcours » is also the course as a whole, or the route an attacker or a student takes.
  parcours: /\b(?:the|main) course\b|\b(?:a|every) route\b/i,
  // « la sortie » of a version is its release, « l'audit de sortie » the exit audit.
  sortie: /\b(?:release|exit)\b/i,
  // « avec des droits d'administrateur »: rights.
  'les droits': /\brights\b/i,
  // « on branche le reste »: the verb, to plug in.
  'branches?': /\bplug(?:ging)? in\b/i,
};

/**
 * Code spans that differ on purpose: the English names a thing by its English
 * label where the French quoted its French one. Keyed by the French line number.
 */
const CODE_EXCEPTIONS: Record<number, string> = {};

describe('story: STORY.en.md follows STORY.md line for line', () => {
  it('has the same number of lines', () => {
    expect(EN.length).toBe(FR.length);
  });

  it('has the same structure: headings, lists, rules, quotes, tables, code blocks', () => {
    const drift = FR.map((line, i) => (kind(line) === kind(EN[i] ?? '') ? '' : `line ${i + 1}: fr ${kind(line)} / en ${kind(EN[i] ?? '')}`)).filter(Boolean);
    expect(drift).toEqual([]);
  });

  it('keeps every command and code span of each line', () => {
    const drift = FR.map((line, i) => {
      if (CODE_EXCEPTIONS[i + 1]) return '';
      const a = sorted(codeSpans(line));
      const b = sorted(codeSpans(EN[i]));
      return JSON.stringify(a) === JSON.stringify(b) ? '' : `line ${i + 1}: fr ${a.join(' ')} / en ${b.join(' ')}`;
    }).filter(Boolean);
    expect(drift).toEqual([]);
  });

  it('keeps the lines of code blocks untouched', () => {
    let inside = false;
    const drift: string[] = [];
    FR.forEach((line, i) => {
      if (kind(line) === 'fence') inside = !inside;
      else if (inside && line !== EN[i]) drift.push(`line ${i + 1}`);
    });
    expect(drift).toEqual([]);
  });

  it('keeps every figure of each line: dates, counts, versions, percentages', () => {
    const drift = FR.map((line, i) => {
      const a = sorted(figures(line, 'fr'));
      const b = sorted(figures(EN[i], 'en'));
      return JSON.stringify(a) === JSON.stringify(b) ? '' : `line ${i + 1}: fr ${a.join(' ')} / en ${b.join(' ')}`;
    }).filter(Boolean);
    expect(drift).toEqual([]);
  });

  it('keeps every link of each line (in-page anchors follow the translated headings)', () => {
    const drift = FR.map((line, i) => {
      const a = links(line).map((href) => (href.startsWith('#') ? '#' : href));
      const b = links(EN[i]).map((href) => (href.startsWith('#') ? '#' : href));
      return JSON.stringify(a) === JSON.stringify(b) ? '' : `line ${i + 1}: fr ${a.join(' ')} / en ${b.join(' ')}`;
    }).filter(Boolean);
    expect(drift).toEqual([]);
  });

  it('keeps the emphasis of each line: bold and @mentions', () => {
    const drift = FR.map((line, i) =>
      count(line, /\*\*/g) === count(EN[i], /\*\*/g) && count(line, /@thierry/g) === count(EN[i], /@thierry/g) ? '' : `line ${i + 1}`,
    ).filter(Boolean);
    expect(drift).toEqual([]);
  });

  it('drops no sentence: each paragraph keeps a comparable length', () => {
    const words = (line: string) => line.split(/\s+/).filter(Boolean).length;
    const drift = FR.map((line, i) => {
      const a = words(line);
      const b = words(EN[i]);
      if (a < 12) return '';
      const ratio = b / a;
      return ratio > 0.7 && ratio < 1.45 ? '' : `line ${i + 1}: ${a} French words, ${b} English words`;
    }).filter(Boolean);
    expect(drift).toEqual([]);
  });

  it('keeps as many sentences in each paragraph', () => {
    const sentences = (line: string) => count(line.replace(/`[^`]+`/g, 'x').replace(/\.\.\.|…/g, ''), /[.!?](?=\s|$|["»”)*])/g);
    const drift = FR.map((line, i) => {
      const a = sentences(line);
      const b = sentences(EN[i]);
      return a === b ? '' : `line ${i + 1}: ${a} French sentences, ${b} English sentences`;
    }).filter(Boolean);
    expect(drift).toEqual([]);
  });

  it('leaves no French in the English text', () => {
    const left = EN.flatMap((line, i) => frenchLeftovers(line, KEPT_FRENCH).map((hit) => `line ${i + 1}: ${hit}`));
    expect(left).toEqual([]);
  });

  it('uses the imposed vocabulary of the site (directory, file, repository…)', () => {
    const drift = FR.flatMap((line, i) =>
      // "command-line tool", "completed-module indicators": a hyphen joins the term to its neighbour.
      termViolations({ key: `line ${i + 1}`, fr: line, en: EN[i].replace(/-/g, ' ') })
        .filter((v) => !Object.entries(OTHER_SENSES).some(([term, sense]) => v.includes(`/${term}/`) && sense.test(EN[i])))
        .map((v) => `line ${i + 1}: ${v}`));
    expect(drift).toEqual([]);
  });

  it('keeps the placeholders of the public documents as they are', () => {
    const placeholder = /\[(?:compte [AB]|mot de passe de test révoqué)\]|<user_id>|<institution_id>/g;
    FR.forEach((line, i) => expect(EN[i].match(placeholder) ?? [], `line ${i + 1}`).toEqual(line.match(placeholder) ?? []));
  });
});

function renderAt(url: string) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/story" element={<Story />} />
        <Route path="/en" element={<EnglishRoutes />}>
          <Route path="story" element={<Story />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('story: /story and /en/story are the same page', () => {
  it('has an English address', () => {
    expect(hasEnglish('/story')).toBe(true);
  });

  it('keeps the French page as it was', () => {
    expect(STORY_COPY.fr.seo).toBe(PAGE_SEO.story);
    expect(STORY_COPY.fr.title).toBe('Notre histoire');
  });

  it('translates the frame of the page and its description', () => {
    const pairs = [...pairsOf({ ...STORY_COPY.fr, seo: { ...STORY_COPY.fr.seo, lang: '' } }, { ...STORY_COPY.en, seo: { ...STORY_COPY.en.seo, lang: '' } }, 'story'), ...pairsOf(MARKDOWN_PAGE_COPY.fr, MARKDOWN_PAGE_COPY.en, 'frame')]
      .filter((p) => !p.key.endsWith('seo.path'));
    // « Journal ouvert »: the journal sense again (OTHER_SENSES).
    const problems = auditPairs(pairs, { sameInBoth: ['Archives'] }).filter((p) => !(p.includes('/journal|journaux/') && /open journal/.test(p)));
    expect(problems).toEqual([]);
    expect(STORY_COPY.en.seo.path).toBe('/en/story');
  });

  it('renders the same elements with the same classes in both languages', () => {
    const fr = renderAt('/story');
    const frSkeleton = skeleton(fr.container.querySelector('nav') as Element)
      + skeleton(fr.container.querySelector('main > div') as Element)
      + skeleton(fr.container.querySelector('footer') as Element);
    const frBlocks = Array.from(fr.container.querySelectorAll('article > *')).map((el) => el.tagName);
    cleanup();
    const en = renderAt('/en/story');
    const enSkeleton = skeleton(en.container.querySelector('nav') as Element)
      + skeleton(en.container.querySelector('main > div') as Element)
      + skeleton(en.container.querySelector('footer') as Element);
    expect(enSkeleton).toBe(frSkeleton);
    // The story itself: the same sequence of headings, paragraphs, lists and rules.
    expect(Array.from(en.container.querySelectorAll('article > *')).map((el) => el.tagName)).toEqual(frBlocks);
  });

  it('shows the English page in English, frame included', () => {
    const { container } = renderAt('/en/story');
    expect(container.querySelector('h1')?.textContent).toBe('Our story');
    expect(container.querySelector('[lang]')?.getAttribute('lang')).toBe('en');
    // File names typed in commands (`cp -r dossier backup/`) are not prose.
    container.querySelectorAll('code').forEach((code) => code.remove());
    expect(frenchLeftovers(wordsOf(container), [...KEPT_FRENCH, 'française'])).toEqual([]);
  });

  it('counts one archive entry in the singular in both languages', () => {
    expect(MARKDOWN_PAGE_COPY.fr.archives(1)).toBe('Archives : 1 entrée plus ancienne');
    expect(MARKDOWN_PAGE_COPY.en.archives(1)).toBe('Archives: 1 older entry');
    expect(MARKDOWN_PAGE_COPY.en.archives(3)).toBe('Archives: 3 older entries');
  });

  it('is served, prerendered and listed in the sitemap', () => {
    const { rewrites } = JSON.parse(readFileSync(resolve(ROOT, 'vercel.json'), 'utf-8')) as { rewrites: Array<{ source: string; destination: string }> };
    const i = rewrites.findIndex((r) => r.source === '/en/story' && r.destination === '/en/story/index.html');
    expect(i).toBeGreaterThanOrEqual(0);
    // Before the catch-all, which would serve the home page instead.
    expect(i).toBeLessThan(rewrites.findIndex((r) => r.destination === '/index.html'));
    expect(readFileSync(resolve(ROOT, 'scripts/generate-sitemap.mjs'), 'utf-8')).toContain("path: '/en/story'");
    expect(readFileSync(resolve(ROOT, 'scripts/prerender-entry.tsx'), 'utf-8')).toContain("render('/en/story'");
  });

  it('links each language to the other', () => {
    const fr = renderAt('/story');
    expect(fr.container.querySelector('a[hreflang="en"]')?.getAttribute('href')).toBe('/en/story');
    cleanup();
    const en = renderAt('/en/story');
    expect(en.container.querySelector('a[hreflang="fr"]')?.getAttribute('href')).toBe('/story');
  });

  it('gives every heading of the English contents a section to land on', () => {
    const { container } = renderAt('/en/story');
    const anchors = Array.from(container.querySelectorAll('a[href^="#"]')).map((a) => decodeURIComponent((a.getAttribute('href') as string).slice(1)));
    expect(anchors.length).toBeGreaterThan(9);
    expect(anchors.filter((id) => !container.querySelector(`[id="${id}"]`))).toEqual([]);
  });
});
