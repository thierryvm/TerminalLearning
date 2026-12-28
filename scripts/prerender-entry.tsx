/**
 * Loaded by scripts/prerender.mjs through Vite's SSR loader, so React,
 * react-router and the pages resolve to the same copies as in the app.
 */
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import type { ComponentType, ReactNode } from 'react';
import { Landing } from '../src/app/components/Landing';
import { AuthProvider } from '../src/app/context/AuthContext';
import { EnvironmentProvider } from '../src/app/context/EnvironmentContext';
import { ProgressProvider } from '../src/app/context/ProgressContext';
import { Story } from '../src/app/components/Story';
import { ComicEn } from '../src/app/components/comic/ComicEn';
import { ComicFr } from '../src/app/components/comic/ComicFr';
import { COMIC_COPY, COMIC_PATH } from '../src/app/i18n/comic';
import { Changelog } from '../src/app/components/Changelog';
import { ChangelogEn } from '../src/app/components/ChangelogEn';
import { PrivacyPolicy } from '../src/app/components/PrivacyPolicy';
import { PAGE_SEO, appSeo, commandPageSeo, lessonPageSeo, referenceSeo, shareImageAlt, shareImagePath, shareTitle, type PageSeo } from '../src/app/data/pageSeo';
import { curriculum } from '../src/app/data/curriculum';
import { LessonReading } from '../src/app/components/lesson/LessonReading';
import { LocaleProvider, type Locale } from '../src/app/i18n/locale';
import { careerPathSeo, pathsIndexSeo } from '../src/app/i18n/careerPaths';
import { PRIVACY_COPY } from '../src/app/i18n/privacy';
import { CHANGELOG_COPY, STORY_COPY } from '../src/app/i18n/story';
import { hasEnglish, localizePath } from '../src/app/i18n/paths';
import { moduleTitle } from '../src/app/i18n/curriculum';
import { localizeLesson } from '../src/app/i18n/lessons';
import { localizeFlatCommand } from '../src/app/i18n/reference';
import { CAREER_PATHS } from '../src/app/data/careerPaths';
import { CareerPathContent, CareerPathIndexContent } from '../src/app/components/paths/CareerPathPage';
import { allCommands } from '../src/app/components/reference/CommandDetails';
import { CommandIndexContent, CommandPageContent } from '../src/app/components/reference/CommandPage';
import { NextStepsContent } from '../src/app/components/NextSteps';
import { nextStepsSeo } from '../src/app/i18n/nextSteps';
import { ReelTipsContent } from '../src/app/components/ReelTips';
import { REELS_PATH, reelsSeo } from '../src/app/i18n/reels';
import { ClassGuideContent } from '../src/app/components/ClassGuide';
import { classGuideSeo } from '../src/app/i18n/classGuide';
import { CLASS_GUIDE_PATH } from '../src/app/i18n/classGuideLink';
import { CERTIFICATES_COPY } from '../src/app/i18n/certificates';
import { EXAM_COPY } from '../src/app/i18n/exams';
import { JOIN_COPY } from '../src/app/i18n/joinClass';
import { COMPETENCY_LEVELS } from '../src/app/data/competencies';
import { EXAMS } from '../src/app/data/exams/registry';
import { LegalNotice, TermsOfUse } from '../src/app/components/LegalPage';
import { LEGAL_NOTICE_COPY } from '../src/app/i18n/legalNotice';
import { LEGAL_NOTICE_PATH, TERMS_PATH } from '../src/app/i18n/legalPages';
import { TERMS_COPY } from '../src/app/i18n/terms';
import { APP_COPY } from '../src/app/i18n/app';
import * as cards from './og-cards';
import { LANDING_COPY } from '../src/app/i18n/landing';

const PAGES: Record<string, { seo: PageSeo; Component: ComponentType; card: cards.OgCard }> = {
  story: { seo: PAGE_SEO.story, Component: Story, card: cards.storyCard('fr') },
  comic: { seo: COMIC_COPY.fr.seo, Component: ComicFr, card: cards.comicCard('fr') },
  changelog: { seo: PAGE_SEO.changelog, Component: Changelog, card: cards.changelogCard('fr') },
  privacy: { seo: PAGE_SEO.privacy, Component: PrivacyPolicy, card: cards.privacyCard('fr') },
};

function render(path: string, node: ReactNode): string {
  return renderToString(<MemoryRouter initialEntries={[path]}>{node}</MemoryRouter>);
}

export interface RenderedPage {
  seo: PageSeo;
  body: string;
  /** What its share image says. */
  card: cards.OgCard | cards.HeroCard;
  /** The page is added to the built sitemap. */
  sitemap?: boolean;
  /** scripts/generate-sitemap.mjs already lists it. */
  listed?: boolean;
  /** True for the home page, or the French path of a page that also exists under /en. */
  alternates?: boolean | string;
  /** Opened by a personal link, with only its head served (see withHead). */
  personal?: boolean;
}

/**
 * The home page, as a newcomer on Linux sees it. index.html already has the French head: only the
 * body is taken for "/". Effects do not run here, so no session, storage or analytics is touched.
 */
export function renderHome(locale: Locale): RenderedPage {
  const seo = locale === 'en' ? PAGE_SEO.en : PAGE_SEO.home;
  return {
    seo,
    body: render(
      seo.path,
      <AuthProvider>
        <EnvironmentProvider>
          <ProgressProvider><Landing locale={locale} /></ProgressProvider>
        </EnvironmentProvider>
      </AuthProvider>,
    ),
    card: cards.homeCard(locale),
    alternates: true,
  };
}

/** Read aloud while a page without served content loads. */
export const loadingLabel = (locale: Locale): string => APP_COPY[locale].loading;

/** Images that no page announces as its own. */
export function looseImages(): Array<{ path: string; card: cards.HeroCard }> {
  return [
    // Former addresses of the home image: links already sent still ask for them.
    ...['/og-image.png', '/og-image-v2.png'].map((path) => ({ path, card: cards.homeCard('fr') })),
    ...['/og/en.png', '/og-image-en-v2.png'].map((path) => ({ path, card: cards.homeCard('en') })),
    // Linked from the support section, for anyone who wants to post it.
    { path: LANDING_COPY.fr.support.image, card: cards.supportCard('fr') },
    { path: LANDING_COPY.en.support.image, card: cards.supportCard('en') },
  ];
}

/** What withHead writes about the share image of a page. */
export function shareOf({ seo }: Pick<RenderedPage, 'seo'>) {
  return { title: shareTitle(seo), image: shareImagePath(seo.path), alt: shareImageAlt(seo) };
}

/** Pages opened from a link someone sends: a certificate, an invitation to a class, an exam. */
function personalPages(): RenderedPage[] {
  return (['fr', 'en'] as Locale[]).flatMap((locale) => {
    const prefix = locale === 'en' ? '/en' : '';
    const lang = locale === 'en' ? { lang: 'en' as const } : {};
    const certificate = cards.certificateCard(locale);
    return [
      { seo: { title: CERTIFICATES_COPY[locale].page.metaTitle, description: certificate.subtitle, path: `${prefix}/attestation`, ...lang }, card: certificate },
      { seo: { title: JOIN_COPY[locale].metaTitle, description: JOIN_COPY[locale].metaDescription, path: `${prefix}/app/join`, ...lang }, card: cards.joinCard(locale) },
      ...EXAMS.map((exam) => {
        const card = cards.examCard(exam, locale);
        const level = COMPETENCY_LEVELS.indexOf(exam.level) + 1;
        const title = `${EXAM_COPY[locale].seoTitle(level, exam.title[locale])} · Terminal Learning`;
        return { seo: { title, description: card.subtitle, path: `${prefix}/app/epreuve/${exam.id}`, ...lang }, card };
      }),
    ].map((page) => ({ ...page, body: '', personal: true }));
  });
}

export function renderPages(): RenderedPage[] {
  const pages: RenderedPage[] = Object.values(PAGES).map(({ seo, Component, card }) => ({
    seo,
    card,
    body: render(seo.path, <Component />),
    // A page that also exists in English links to its twin.
    ...(hasEnglish(seo.path) ? { alternates: seo.path } : {}),
  }));
  // The privacy policy in English: the same component, in an English LocaleProvider.
  pages.push({
    seo: { ...PRIVACY_COPY.en.seo, path: '/en/privacy', lang: 'en' },
    body: render('/en/privacy', <LocaleProvider locale="en"><PrivacyPolicy /></LocaleProvider>),
    card: cards.privacyCard('en'),
    alternates: '/privacy',
  });
  // The legal notice and the terms of use, in both languages.
  for (const locale of ['fr', 'en'] as Locale[]) {
    for (const { path: frPath, copy, Component, card } of [
      { path: LEGAL_NOTICE_PATH, copy: LEGAL_NOTICE_COPY, Component: LegalNotice, card: cards.legalNoticeCard(locale) },
      { path: TERMS_PATH, copy: TERMS_COPY, Component: TermsOfUse, card: cards.termsCard(locale) },
    ]) {
      const path = localizePath(frPath, locale);
      pages.push({
        seo: { ...copy[locale].seo, path, ...(locale === 'en' ? { lang: 'en' as const } : {}) },
        body: render(path, <LocaleProvider locale={locale}><Component /></LocaleProvider>),
        card,
        alternates: frPath,
      });
    }
  }
  // The story in English: STORY.en.md through the same component.
  pages.push({
    seo: STORY_COPY.en.seo,
    body: render('/en/story', <LocaleProvider locale="en"><Story /></LocaleProvider>),
    card: cards.storyCard('en'),
    alternates: '/story',
  });
  // The comic in English, with its own book.
  pages.push({
    seo: COMIC_COPY.en.seo,
    body: render('/en/bd', <LocaleProvider locale="en"><ComicEn /></LocaleProvider>),
    card: cards.comicCard('en'),
    alternates: COMIC_PATH,
  });
  // The changelog in English: CHANGELOG.en.md through the same component.
  pages.push({
    seo: CHANGELOG_COPY.en.seo,
    body: render('/en/changelog', <LocaleProvider locale="en"><ChangelogEn /></LocaleProvider>),
    card: cards.changelogCard('en'),
    alternates: '/changelog',
  });
  // /en is the home page itself in English ("/" is written apart, see prerender.mjs).
  pages.push(renderHome('en'));
  // The application depends on the learner (progress, system): its head only.
  for (const locale of ['fr', 'en'] as Locale[]) {
    const seo = appSeo(locale);
    pages.push({ seo, body: '', card: cards.appCard(locale, shareTitle(seo)), listed: locale === 'fr', sitemap: locale === 'en', alternates: '/app' });
  }
  const english = (node: ReactNode) => <LocaleProvider locale="en">{node}</LocaleProvider>;
  // The command reference, then the same list in English.
  pages.push({ seo: PAGE_SEO.reference, body: render(PAGE_SEO.reference.path, <CommandIndexContent />), card: cards.referenceCard('fr'), alternates: PAGE_SEO.reference.path });
  const referenceEn = referenceSeo('en');
  pages.push({ seo: referenceEn, body: render(referenceEn.path, english(<CommandIndexContent />)), card: cards.referenceCard('en'), sitemap: true, alternates: PAGE_SEO.reference.path });
  // One page per command and per language, shown for Linux (the default environment).
  const commands = allCommands.flatMap((cmd) => {
    const fr = commandPageSeo(cmd);
    const en = commandPageSeo(localizeFlatCommand(cmd, 'en'), 'en');
    return [
      { seo: fr, body: render(fr.path, <CommandPageContent cmd={cmd} selectedEnv="linux" />), card: cards.commandCard(cmd, 'fr'), sitemap: true, alternates: fr.path },
      { seo: en, body: render(en.path, english(<CommandPageContent cmd={cmd} selectedEnv="linux" />)), card: cards.commandCard(cmd, 'en'), sitemap: true, alternates: fr.path },
    ];
  });
  // Career paths, in French and in English: the same components, one LocaleProvider apart.
  const paths = (['fr', 'en'] as Locale[]).flatMap((locale) => {
    const inLocale = (node: ReactNode) => <LocaleProvider locale={locale}>{node}</LocaleProvider>;
    const index = pathsIndexSeo(locale);
    return [
      { seo: index, body: render(index.path, inLocale(<CareerPathIndexContent />)), card: cards.pathsCard(locale), alternates: '/parcours' },
      // One page per career path.
      ...CAREER_PATHS.map((path) => {
        const seo = careerPathSeo(path, locale);
        return {
          seo,
          body: render(seo.path, inLocale(<CareerPathContent path={path} />)),
          card: cards.pathCard(path, locale),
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
      card: cards.nextStepsCard(locale),
      alternates: '/et-apres',
    });
  }
  // The teachers' guide, in French and in English.
  for (const locale of ['fr', 'en'] as Locale[]) {
    const seo = classGuideSeo(locale);
    paths.push({
      seo,
      body: render(seo.path, <LocaleProvider locale={locale}><ClassGuideContent /></LocaleProvider>),
      card: cards.classGuideCard(locale),
      alternates: CLASS_GUIDE_PATH,
    });
  }
  // The tips of the Instagram reels, in French and in English.
  for (const locale of ['fr', 'en'] as Locale[]) {
    const seo = reelsSeo(locale);
    paths.push({
      seo,
      body: render(seo.path, <LocaleProvider locale={locale}><ReelTipsContent /></LocaleProvider>),
      card: cards.reelsCard(locale),
      alternates: REELS_PATH,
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
        { seo, body: render(seo.path, <LessonReading mod={mod} lesson={lesson} />), card: cards.lessonCard(mod, lesson, 'fr'), listed: true, alternates: seo.path },
        { seo: seoEn, body: render(seoEn.path, english(<LessonReading mod={mod} lesson={lesson} />)), card: cards.lessonCard(mod, lesson, 'en'), sitemap: true, alternates: seo.path },
      ];
    }),
  );
  return [...pages, ...personalPages(), ...commands, ...paths, ...lessons];
}
