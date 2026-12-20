/**
 * The /story page and the frame of a markdown page (MarkdownPage.tsx) in each
 * language. The story itself lives in STORY.md (French, the original) and
 * STORY.en.md (its translation); src/test/i18n/story.test.tsx keeps the two
 * files in step, section by section.
 */
import type { Locale } from './locale';
import { PAGE_SEO, type PageSeo } from '../data/pageSeo';

interface StoryCopy {
  title: string;
  subtitle: string;
  seo: PageSeo;
}

export const STORY_COPY: Record<Locale, StoryCopy> = {
  fr: {
    title: 'Notre histoire',
    subtitle: 'Journal ouvert de la collaboration — choix techniques, débats, idées validées et écartées.',
    seo: PAGE_SEO.story,
  },
  en: {
    title: 'Our story',
    subtitle: 'An open journal of the collaboration — technical choices, debates, ideas kept and ideas dropped.',
    seo: {
      title: 'Our story — Terminal Learning | A human and an AI working together',
      description:
        'The true story of Terminal Learning: a passionate self-taught learner, an AI (Claude Sonnet/Opus), and the proof that a serious platform can be built with the right tools. Technical choices, debates, ideas kept and ideas dropped.',
      path: '/en/story',
      lang: 'en',
    },
  },
};

/**
 * The /changelog page. The entries live in CHANGELOG.md (French, the original)
 * and CHANGELOG.en.md (its translation); src/test/i18n/changelog.test.tsx keeps
 * the two files in step, line for line.
 */
export const CHANGELOG_COPY: Record<Locale, StoryCopy> = {
  fr: {
    title: 'Changelog',
    subtitle: 'Les évolutions majeures du projet — défis, décisions, impact mesurable.',
    seo: PAGE_SEO.changelog,
  },
  en: {
    title: 'Changelog',
    subtitle: 'The major changes to the project — challenges, decisions, measurable impact.',
    seo: {
      title: 'Changelog — Terminal Learning | Open source educational project',
      description:
        'Follow the evolution of Terminal Learning: architecture decisions, performance metrics (INP −98%, bundle −88%), OWASP security and RBAC. Full transparency on a free, open source platform for learning the terminal.',
      path: '/en/changelog',
      lang: 'en',
    },
  },
};

interface MarkdownPageCopy {
  back: string;
  home: string;
  scrollTop: string;
  readingTime: (minutes: number) => string;
  archives: (count: number) => string;
}

export const MARKDOWN_PAGE_COPY: Record<Locale, MarkdownPageCopy> = {
  fr: {
    back: 'Retour',
    home: '← Accueil',
    scrollTop: 'Retour en haut',
    readingTime: (minutes) => `≈ ${minutes} min de lecture`,
    archives: (count) => `Archives : ${count} ${count > 1 ? 'entrées plus anciennes' : 'entrée plus ancienne'}`,
  },
  en: {
    back: 'Back',
    home: '← Home',
    scrollTop: 'Back to top',
    readingTime: (minutes) => `≈ ${minutes} min read`,
    archives: (count) => `Archives: ${count} ${count > 1 ? 'older entries' : 'older entry'}`,
  },
};
