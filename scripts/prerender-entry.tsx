/**
 * Loaded by scripts/prerender.mjs through Vite's SSR loader, so React,
 * react-router and the pages resolve to the same copies as in the app.
 */
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import type { ComponentType, ReactNode } from 'react';
import { Story } from '../src/app/components/Story';
import { Changelog } from '../src/app/components/Changelog';
import { ChangelogEn } from '../src/app/components/ChangelogEn';
import { PrivacyPolicy } from '../src/app/components/PrivacyPolicy';
import { PAGE_SEO, commandPageSeo, lessonPageSeo, referenceSeo, type PageSeo } from '../src/app/data/pageSeo';
import { curriculum } from '../src/app/data/curriculum';
import { LessonReading } from '../src/app/components/lesson/LessonReading';
import { LocaleProvider, type Locale } from '../src/app/i18n/locale';
import { careerPathSeo, pathsIndexSeo } from '../src/app/i18n/careerPaths';
import { PRIVACY_COPY } from '../src/app/i18n/privacy';
import { CHANGELOG_COPY, STORY_COPY } from '../src/app/i18n/story';
import { hasEnglish } from '../src/app/i18n/paths';
import { moduleTitle } from '../src/app/i18n/curriculum';
import { localizeLesson } from '../src/app/i18n/lessons';
import { localizeFlatCommand } from '../src/app/i18n/reference';
import { CAREER_PATHS } from '../src/app/data/careerPaths';
import { CareerPathContent, CareerPathIndexContent } from '../src/app/components/paths/CareerPathPage';
import { allCommands } from '../src/app/components/reference/CommandDetails';
import { CommandIndexContent, CommandPageContent } from '../src/app/components/reference/CommandPage';
import { NextStepsContent } from '../src/app/components/NextSteps';
import { nextStepsSeo } from '../src/app/i18n/nextSteps';

const PAGES: Record<string, { seo: PageSeo; Component: ComponentType }> = {
  story: { seo: PAGE_SEO.story, Component: Story },
  changelog: { seo: PAGE_SEO.changelog, Component: Changelog },
  privacy: { seo: PAGE_SEO.privacy, Component: PrivacyPolicy },
};

function render(path: string, node: ReactNode): string {
  return renderToString(<MemoryRouter initialEntries={[path]}>{node}</MemoryRouter>);
}

/**
 * `alternates`: true for the home page, or the French path of a page that also exists under /en.
 * `sitemap`: the page is added to the built sitemap. `listed`: scripts/generate-sitemap.mjs already lists it.
 */
export function renderPages(): Array<{ seo: PageSeo; body: string; sitemap?: boolean; listed?: boolean; alternates?: boolean | string }> {
  const pages: ReturnType<typeof renderPages> = Object.values(PAGES).map(({ seo, Component }) => ({
    seo,
    body: render(seo.path, <Component />),
    // A page that also exists in English links to its twin.
    ...(hasEnglish(seo.path) ? { alternates: seo.path } : {}),
  }));
  // The privacy policy in English: the same component, in an English LocaleProvider.
  pages.push({
    seo: { ...PRIVACY_COPY.en.seo, path: '/en/privacy', lang: 'en' },
    body: render('/en/privacy', <LocaleProvider locale="en"><PrivacyPolicy /></LocaleProvider>),
    alternates: '/privacy',
  });
  // The story in English: STORY.en.md through the same component.
  pages.push({
    seo: STORY_COPY.en.seo,
    body: render('/en/story', <LocaleProvider locale="en"><Story /></LocaleProvider>),
    alternates: '/story',
  });
  // The changelog in English: CHANGELOG.en.md through the same component.
  pages.push({
    seo: CHANGELOG_COPY.en.seo,
    body: render('/en/changelog', <LocaleProvider locale="en"><ChangelogEn /></LocaleProvider>),
    alternates: '/changelog',
  });
  // /en is the home page itself in English (Landing.tsx, locale "en"): like "/",
  // it reads the browser (window, storage) as it renders, so only its head is
  // prerendered and React fills the page.
  pages.push({ seo: PAGE_SEO.en, body: '', alternates: true });
  const english = (node: ReactNode) => <LocaleProvider locale="en">{node}</LocaleProvider>;
  // The command reference, then the same list in English.
  pages.push({ seo: PAGE_SEO.reference, body: render(PAGE_SEO.reference.path, <CommandIndexContent />), alternates: PAGE_SEO.reference.path });
  const referenceEn = referenceSeo('en');
  pages.push({ seo: referenceEn, body: render(referenceEn.path, english(<CommandIndexContent />)), sitemap: true, alternates: PAGE_SEO.reference.path });
  // One page per command and per language, shown for Linux (the default environment).
  const commands = allCommands.flatMap((cmd) => {
    const fr = commandPageSeo(cmd);
    const en = commandPageSeo(localizeFlatCommand(cmd, 'en'), 'en');
    return [
      { seo: fr, body: render(fr.path, <CommandPageContent cmd={cmd} selectedEnv="linux" />), sitemap: true, alternates: fr.path },
      { seo: en, body: render(en.path, english(<CommandPageContent cmd={cmd} selectedEnv="linux" />)), sitemap: true, alternates: fr.path },
    ];
  });
  // Career paths, in French and in English: the same components, one LocaleProvider apart.
  const paths = (['fr', 'en'] as Locale[]).flatMap((locale) => {
    const inLocale = (node: ReactNode) => <LocaleProvider locale={locale}>{node}</LocaleProvider>;
    const index = pathsIndexSeo(locale);
    return [
      { seo: index, body: render(index.path, inLocale(<CareerPathIndexContent />)), alternates: '/parcours' },
      // One page per career path.
      ...CAREER_PATHS.map((path) => {
        const seo = careerPathSeo(path, locale);
        return {
          seo,
          body: render(seo.path, inLocale(<CareerPathContent path={path} />)),
          sitemap: true,
          alternates: `/parcours/${path.slug}`,
        };
      }),
    ];
  });
  // "What next?" (from the simulator to the real terminal), in French and in English.
  for (const locale of ['fr', 'en'] as Locale[]) {
    const seo = nextStepsSeo(locale);
    paths.push({
      seo,
      body: render(seo.path, <LocaleProvider locale={locale}><NextStepsContent /></LocaleProvider>),
      alternates: '/et-apres',
    });
  }
  // One page per lesson, as plain reading for Linux: the theory and the exercise's goal.
  // The same lesson in English is the same component in an English LocaleProvider.
  const lessons = curriculum.flatMap((mod) =>
    mod.lessons.flatMap((lesson) => {
      const seo = lessonPageSeo(mod, lesson);
      const inEnglish = localizeLesson(mod.id, lesson, 'en');
      const seoEn = lessonPageSeo({ id: mod.id, title: moduleTitle(mod, 'en') }, inEnglish, 'en');
      return [
        { seo, body: render(seo.path, <LessonReading mod={mod} lesson={lesson} />), listed: true, alternates: seo.path },
        { seo: seoEn, body: render(seoEn.path, english(<LessonReading mod={mod} lesson={lesson} />)), sitemap: true, alternates: seo.path },
      ];
    }),
  );
  return [...pages, ...commands, ...paths, ...lessons];
}
