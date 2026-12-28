/**
 * What the share image of each page says (drawn by scripts/og-image.mjs).
 *
 * Every word comes from the page's own copy, and the terminal of the home image
 * from the simulator itself, so an image cannot promise what the site no longer
 * says. The short labels that exist only here are in LABELS.
 */
import { renderToStaticMarkup } from 'react-dom/server';
import { BookOpen, ClipboardCheck, Compass, History, Landmark, Lock, Milestone, School, ScrollText, ShieldCheck, SquareTerminal, Terminal, Users, type LucideIcon } from 'lucide-react';
import { allCommands, type FlatCommand } from '../src/app/components/reference/CommandDetails';
import { CAREER_PATHS, type CareerPath } from '../src/app/data/careerPaths';
import { COMPETENCY_LEVELS } from '../src/app/data/competencies';
import { curriculum, type Lesson, type Module } from '../src/app/data/curriculum';
import type { Exam } from '../src/app/data/exams/exam';
import { MODULE_ICONS } from '../src/app/data/moduleIcons';
import { PATH_ICONS } from '../src/app/data/pathIcons';
import { createInitialState, processCommand, type TerminalEnv } from '../src/app/data/terminalEngine';
import { CERTIFICATES_COPY } from '../src/app/i18n/certificates';
import { localizeCareerPath } from '../src/app/i18n/careerPaths';
import { moduleTitle } from '../src/app/i18n/curriculum';
import { EXAM_COPY } from '../src/app/i18n/exams';
import { JOIN_COPY } from '../src/app/i18n/joinClass';
import { LANDING_COPY } from '../src/app/i18n/landing';
import { localizeLesson } from '../src/app/i18n/lessons';
import { COMIC_COPY, PLATES } from '../src/app/i18n/comic';
import { CLASS_GUIDE_COPY } from '../src/app/i18n/classGuide';
import { LEGAL_NOTICE_COPY } from '../src/app/i18n/legalNotice';
import type { Locale } from '../src/app/i18n/locale';
import { NEXT_STEPS_COPY } from '../src/app/i18n/nextSteps';
import { PRIVACY_COPY } from '../src/app/i18n/privacy';
import { localizeFlatCommand } from '../src/app/i18n/reference';
import { REELS_COPY } from '../src/app/i18n/reels';
import { CHANGELOG_COPY, STORY_COPY } from '../src/app/i18n/story';
import { TERMS_COPY } from '../src/app/i18n/terms';

export interface OgCard {
  eyebrow: string;
  title: string;
  subtitle: string;
  accent: string;
  /** SVG markup of the icon before the eyebrow. */
  icon: string;
  footer: string;
  /** The title is a command name. */
  mono?: boolean;
  /** Syntax shown under the summary of a command. */
  code?: string;
  /** Picture of a cover (JPEG, from the root of the repository), drawn on the right. */
  cover?: string;
}

export interface HeroTerminal {
  os: TerminalEnv;
  name: string;
  color: string;
  /** Each line is made of coloured spans. */
  lines: Array<Array<{ text: string; fill: string }>>;
}

/** Drawn by scripts/og-hero.mjs. */
export interface HeroCard {
  title: string;
  /** Last line of the title, in the colours of the three systems. */
  highlight: string;
  subtitle: string;
  footer: string;
  emblem: 'prompt' | 'heart';
  terminals: HeroTerminal[];
}

const EMERALD = '#10b981';
const AMBER = '#f59e0b';

const lessonsTotal = curriculum.reduce((n, m) => n + m.lessons.length, 0);

const LABELS = {
  fr: {
    footer: 'Gratuit · open source · sans installation',
    numbers: `${curriculum.length} modules, ${lessonsTotal} leçons et ${allCommands.length} commandes expliquées. Pour Linux, macOS et Windows.`,
    hello: 'Bonjour',
    support: 'Je soutiens',
    supportText: 'Apprendre le terminal, gratuitement, sous Linux, macOS et Windows.',
    app: 'Les modules',
    lesson: 'Leçon',
    command: 'Commande',
    reference: 'Référence',
    referenceTitle: `${allCommands.length} commandes expliquées`,
    referenceText: 'Syntaxe, exemples et erreurs courantes, sous Linux, macOS et Windows.',
    paths: 'Parcours par métier',
    pathsTitle: `${CAREER_PATHS.length} parcours pour ton métier`,
    pathsText: 'Les modules à suivre, dans l’ordre, avec les leçons qui comptent pour toi.',
    path: 'Parcours métier',
    story: 'Humain et IA',
    comicText: `Un vibecoder, une IA, des doutes et des erreurs, en ${PLATES} planches.`,
    changelog: 'Projet open source',
    privacy: 'Tes données',
    privacyText: 'Ce que le site collecte, ce qu’il ne collecte pas, et tes droits.',
    legal: 'Le site',
    noticeText: 'Qui publie ce site, comment le joindre, et qui l’héberge.',
    termsText: 'Les règles pour utiliser le site, en mots simples.',
    nextText: 'Ouvrir le vrai terminal de ton ordinateur, et tes cinq premières minutes sans risque.',
    guideText: 'Quoi faire, à quel moment et pourquoi, du premier cours à l’évaluation.',
    reels: 'Astuces de terminal',
    reelsText: 'Chaque astuce mène à sa leçon, avec un terminal pour l’essayer.',
    exam: 'Un terminal, une mission, à réussir sans qu’on te donne les commandes.',
    join: 'Classe',
    certificate: 'Attestation vérifiable',
    certificateText: 'Des leçons réussies, vérifiées par le serveur de Terminal Learning.',
  },
  en: {
    footer: 'Free · open source · nothing to install',
    numbers: `${curriculum.length} modules, ${lessonsTotal} lessons and ${allCommands.length} commands explained. For Linux, macOS and Windows.`,
    hello: 'Hello',
    support: 'I support',
    supportText: 'Learn the terminal, for free, on Linux, macOS and Windows.',
    app: 'The modules',
    lesson: 'Lesson',
    command: 'Command',
    reference: 'Reference',
    referenceTitle: `${allCommands.length} commands explained`,
    referenceText: 'Syntax, examples and common mistakes, on Linux, macOS and Windows.',
    paths: 'Career paths',
    pathsTitle: `${CAREER_PATHS.length} paths for your job`,
    pathsText: 'The modules to take, in order, with the lessons that matter to you.',
    path: 'Career path',
    story: 'A human and an AI',
    comicText: `A vibecoder, an AI, doubts and mistakes, in ${PLATES} pages.`,
    changelog: 'Open source project',
    privacy: 'Your data',
    privacyText: 'What the site collects, what it does not collect, and your rights.',
    legal: 'The site',
    noticeText: 'Who publishes this site, how to reach them, and who hosts it.',
    termsText: 'The rules for using the site, in plain words.',
    nextText: 'Open the real terminal of your computer, and your first five risk-free minutes.',
    guideText: 'What to do, when and why, from the first lesson to the assessment.',
    reels: 'Terminal tips',
    reelsText: 'Each tip leads to its lesson, with a terminal to try it.',
    exam: 'A terminal, a mission, to complete without being given the commands.',
    join: 'Class',
    certificate: 'Verifiable certificate',
    certificateText: 'Completed lessons, verified by the Terminal Learning server.',
  },
} satisfies Record<Locale, Record<string, string>>;

const iconMarkup = (Icon: LucideIcon, color: string) => renderToStaticMarkup(<Icon size={30} color={color} strokeWidth={2} />);

function card(locale: Locale, Icon: LucideIcon, accent: string, words: Pick<OgCard, 'eyebrow' | 'title' | 'subtitle'>): OgCard {
  return { ...words, accent, icon: iconMarkup(Icon, accent), footer: LABELS[locale].footer };
}

const SYSTEMS: Array<Omit<HeroTerminal, 'lines'> & { prompt: string }> = [
  { os: 'linux', name: 'Linux', color: '#f59e0b', prompt: '~$ ' },
  { os: 'macos', name: 'macOS', color: '#8b5cf6', prompt: '~ % ' },
  { os: 'windows', name: 'Windows', color: '#0ea5e9', prompt: 'PS> ' },
];
const SPAN_FILLS: Record<string, string> = { directory: '#58a6ff', executable: '#3fb950' };

/** What the simulator answers to a few first commands, on each system. */
export function heroTerminals(locale: Locale): HeroTerminal[] {
  const hello = `echo ${LABELS[locale].hello}`;
  const commands: Record<TerminalEnv, string[]> = { linux: ['pwd', 'ls projets'], macos: ['pwd'], windows: ['whoami', hello] };
  return SYSTEMS.map(({ prompt, ...system }) => {
    let state = createInitialState(system.os);
    const lines: HeroTerminal['lines'] = [];
    for (const command of commands[system.os]) {
      lines.push([{ text: prompt, fill: system.color }, { text: command, fill: '#e6edf3' }]);
      const out = processCommand(state, command, system.os);
      state = out.newState;
      for (const line of out.lines) {
        const spans: Array<{ text: string; style?: string }> = line.parts ?? [{ text: line.text }];
        lines.push(spans.map((s) => ({ text: s.text, fill: SPAN_FILLS[s.style ?? ''] ?? '#9da7b3' })));
      }
    }
    return { ...system, lines };
  });
}

export function homeCard(locale: Locale): HeroCard {
  const { hero } = LANDING_COPY[locale];
  return {
    title: hero.titleStart,
    highlight: hero.titleAccent,
    subtitle: LABELS[locale].numbers,
    footer: LABELS[locale].footer,
    emblem: 'prompt',
    terminals: heroTerminals(locale),
  };
}

/** For anyone who wants to talk about the project: no amount, no date, no word about a donation. */
export function supportCard(locale: Locale): HeroCard {
  return {
    title: LABELS[locale].support,
    highlight: 'Terminal Learning',
    subtitle: LABELS[locale].supportText,
    footer: LABELS[locale].footer,
    emblem: 'heart',
    terminals: heroTerminals(locale),
  };
}

export function appCard(locale: Locale, title: string): OgCard {
  return card(locale, BookOpen, EMERALD, { eyebrow: LABELS[locale].app, title, subtitle: LABELS[locale].numbers });
}

export function referenceCard(locale: Locale): OgCard {
  const t = LABELS[locale];
  return card(locale, Terminal, EMERALD, { eyebrow: t.reference, title: t.referenceTitle, subtitle: t.referenceText });
}

export function commandCard(source: FlatCommand, locale: Locale): OgCard {
  const cmd = localizeFlatCommand(source, locale);
  return {
    ...card(locale, Terminal, EMERALD, { eyebrow: LABELS[locale].command, title: cmd.name, subtitle: cmd.summary }),
    mono: true,
    code: cmd.syntax,
  };
}

export function pathsCard(locale: Locale): OgCard {
  const t = LABELS[locale];
  return card(locale, Compass, AMBER, { eyebrow: t.paths, title: t.pathsTitle, subtitle: t.pathsText });
}

export function pathCard(path: CareerPath, locale: Locale): OgCard {
  const { title, audience } = localizeCareerPath(path, locale);
  return card(locale, PATH_ICONS[path.slug] ?? Compass, AMBER, { eyebrow: LABELS[locale].path, title, subtitle: audience });
}

export function lessonCard(mod: Module, source: Lesson, locale: Locale): OgCard {
  const lesson = localizeLesson(mod.id, source, locale);
  return card(locale, MODULE_ICONS[mod.iconName] ?? BookOpen, mod.color, {
    eyebrow: `${LABELS[locale].lesson} · ${moduleTitle(mod, locale)}`,
    title: lesson.title,
    subtitle: lesson.description,
  });
}

export const storyCard = (locale: Locale) =>
  card(locale, Users, EMERALD, { eyebrow: LABELS[locale].story, title: STORY_COPY[locale].title, subtitle: STORY_COPY[locale].subtitle });

export const comicCard = (locale: Locale): OgCard => {
  const { title } = COMIC_COPY[locale].door;
  return {
    ...card(locale, BookOpen, AMBER, { eyebrow: LABELS[locale].story, title, subtitle: LABELS[locale].comicText }),
    cover: `scripts/covers/${locale}.jpg`,
  };
};

export const changelogCard = (locale: Locale) =>
  card(locale, History, EMERALD, { eyebrow: LABELS[locale].changelog, title: CHANGELOG_COPY[locale].title, subtitle: CHANGELOG_COPY[locale].subtitle });

export const privacyCard = (locale: Locale) =>
  card(locale, Lock, EMERALD, { eyebrow: LABELS[locale].privacy, title: PRIVACY_COPY[locale].title, subtitle: LABELS[locale].privacyText });

export const legalNoticeCard = (locale: Locale) =>
  card(locale, Landmark, EMERALD, { eyebrow: LABELS[locale].legal, title: LEGAL_NOTICE_COPY[locale].title, subtitle: LABELS[locale].noticeText });

export const termsCard = (locale: Locale) =>
  card(locale, ScrollText, EMERALD, { eyebrow: LABELS[locale].legal, title: TERMS_COPY[locale].title, subtitle: LABELS[locale].termsText });

export const nextStepsCard = (locale: Locale) =>
  card(locale, Milestone, EMERALD, { eyebrow: NEXT_STEPS_COPY[locale].eyebrow, title: NEXT_STEPS_COPY[locale].title, subtitle: LABELS[locale].nextText });

export const classGuideCard = (locale: Locale) =>
  card(locale, School, EMERALD, { eyebrow: CLASS_GUIDE_COPY[locale].eyebrow, title: CLASS_GUIDE_COPY[locale].title, subtitle: LABELS[locale].guideText });

export const reelsCard = (locale: Locale) =>
  card(locale, SquareTerminal, EMERALD, { eyebrow: LABELS[locale].reels, title: REELS_COPY[locale].title, subtitle: LABELS[locale].reelsText });

export const examCard = (exam: Exam, locale: Locale) =>
  card(locale, ClipboardCheck, AMBER, {
    eyebrow: EXAM_COPY[locale].kicker(COMPETENCY_LEVELS.indexOf(exam.level) + 1),
    title: exam.title[locale],
    subtitle: LABELS[locale].exam,
  });

export const joinCard = (locale: Locale) =>
  card(locale, School, EMERALD, { eyebrow: LABELS[locale].join, title: JOIN_COPY[locale].title, subtitle: JOIN_COPY[locale].intro });

/** The same image for every certificate: the holder's name is on the page only, never on a public picture. */
export const certificateCard = (locale: Locale) =>
  card(locale, ShieldCheck, EMERALD, { eyebrow: LABELS[locale].certificate, title: CERTIFICATES_COPY[locale].page.kicker, subtitle: LABELS[locale].certificateText });
