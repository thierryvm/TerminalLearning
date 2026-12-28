/**
 * The page behind the link of the Instagram account (/reels): same page in both
 * languages, every tip leads to a lesson that teaches its command.
 */
import { readFileSync } from 'node:fs';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { ReelTipsContent } from '../app/components/ReelTips';
import { curriculum } from '../app/data/curriculum';
import { FIRST_COMMAND, REEL_GROUPS, opensFromReel, reelTipPath, type ReelTipId } from '../app/data/reelTips';
import { COMIC_PATH } from '../app/i18n/comic';
import { LocaleProvider, type Locale } from '../app/i18n/locale';
import { hasEnglish, localizePath } from '../app/i18n/paths';
import { REELS_COPY, REELS_PATH, reelsSeo } from '../app/i18n/reels';
import { auditPairs, frenchLeftovers, pairsOf, skeleton, wordsOf } from './i18n/toolkit';

const LOCALES: Locale[] = ['fr', 'en'];
const TIPS = REEL_GROUPS.flatMap((g) => g.tips);

/** What the lesson has to talk about for the link to keep its promise. */
const TAUGHT: Record<ReelTipId, string> = {
  sudo: 'sudo', alias: 'alias ', cd: 'cd -',
  disk: 'sort -h', grep: 'grep ', rename: 'for f in', replace: "sed 's/", backup: 'tar -czf',
  restore: 'git restore', stash: 'git stash pop',
  find: 'find . -name', mkdir: 'mkdir -p', ask: 'rm -i',
  append: '>> ', diff: 'diff ', total: 'END {',
  undo: 'reset --soft', secret: '.gitignore',
  script: 'chmod +x', background: 'jobs', errors: '2>/dev/null',
  follow: 'tail -f',
  count: 'uniq -c', kill: 'kill ',
};

function renderIn(locale: Locale) {
  return render(
    <MemoryRouter initialEntries={[localizePath(REELS_PATH, locale)]}>
      <LocaleProvider locale={locale}><ReelTipsContent /></LocaleProvider>
    </MemoryRouter>,
  );
}

describe('the reels page', () => {
  it('is the same page in French and English, fully translated', () => {
    const fr = renderIn('fr');
    const frSkeleton = skeleton(fr.container);
    fr.unmount();
    const en = renderIn('en');
    expect(skeleton(en.container)).toBe(frSkeleton);
    expect(frenchLeftovers(wordsOf(en.container), ['française'])).toEqual([]);
    expect(auditPairs(pairsOf(REELS_COPY.fr, REELS_COPY.en))).toEqual([]);
  });

  it.each(TIPS.map((tip) => [tip.id, tip] as const))('sends the "%s" tip to a lesson that teaches it', (id, tip) => {
    const lesson = curriculum.find((m) => m.id === tip.moduleId)?.lessons.find((l) => l.id === tip.lessonId);
    expect(lesson).toBeDefined();
    expect(JSON.stringify(lesson)).toContain(TAUGHT[id]);
  });

  it.each(LOCALES)('offers a first command, then every tip, in the language of the page (%s)', (locale) => {
    renderIn(locale);
    const learn = screen.getAllByRole('link').map((a) => a.getAttribute('href')).filter((h) => h?.includes('/learn/'));
    expect(learn).toEqual([
      localizePath(`/app/learn/${FIRST_COMMAND.moduleId}/${FIRST_COMMAND.lessonId}`, locale),
      ...TIPS.map((tip) => localizePath(reelTipPath(tip), locale)),
    ]);
  });

  it.each(LOCALES)('leads to the comic, before the tips (%s)', (locale) => {
    renderIn(locale);
    const hrefs = screen.getAllByRole('link').map((a) => a.getAttribute('href'));
    const comic = hrefs.indexOf(localizePath(COMIC_PATH, locale));
    expect(comic).toBeGreaterThan(-1);
    expect(comic).toBeLessThan(hrefs.indexOf(localizePath(reelTipPath(TIPS[0]), locale)));
  });

  it('opens the terminal of the lessons it links to, and of no other', () => {
    for (const { moduleId, lessonId } of TIPS) {
      expect(opensFromReel(moduleId, lessonId, '?from=reels')).toBe(true);
      expect(opensFromReel(moduleId, lessonId, '')).toBe(false);
    }
    expect(opensFromReel('permissions', 'chmod', '?from=reels')).toBe(false);
  });

  it('has its own address in each language, served prerendered and in the sitemap', () => {
    expect(hasEnglish(REELS_PATH)).toBe(true);
    const vercel = JSON.parse(readFileSync('vercel.json', 'utf-8')) as { rewrites: { source: string; destination: string }[] };
    const catchAll = vercel.rewrites.findIndex((r) => r.destination === '/app-shell.html');
    const sitemap = readFileSync('scripts/generate-sitemap.mjs', 'utf-8');
    for (const locale of LOCALES) {
      const { path } = reelsSeo(locale);
      const i = vercel.rewrites.findIndex((r) => r.source === path && r.destination === `${path}/index.html`);
      expect(i).toBeGreaterThanOrEqual(0);
      expect(i).toBeLessThan(catchAll);
      expect(sitemap).toContain(`path: '${path}',`);
    }
  });

  // Instagram adds these two parameters itself to the link of the profile. Without
  // them the home page must stay the home page.
  it('welcomes the visitors of the Instagram bio, and only them, on the page of the tips', () => {
    const { redirects } = JSON.parse(readFileSync('vercel.json', 'utf-8')) as {
      redirects: { source: string; destination: string; permanent: boolean; has?: unknown }[];
    };
    expect(redirects.filter((r) => r.source === '/')).toEqual([
      {
        source: '/',
        has: [
          { type: 'query', key: 'utm_source', value: 'ig' },
          { type: 'query', key: 'utm_content', value: 'link_in_bio' },
        ],
        destination: reelsSeo('fr').path,
        permanent: false,
      },
    ]);
  });
});
