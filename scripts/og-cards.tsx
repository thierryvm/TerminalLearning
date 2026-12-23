/**
 * What the share image of each page says (drawn by scripts/og-image.mjs).
 *
 * Every word comes from the page's own copy, and the terminal of the home image
 * from the simulator itself, so an image cannot promise what the site no longer
 * says. The short labels that exist only here are in LABELS.
 */
import { renderToStaticMarkup } from 'react-dom/server';
import { BookOpen, ClipboardCheck, Compass, History, Lock, Milestone, School, ShieldCheck, Terminal, Users, type LucideIcon } from 'lucide-react';
import { allCommands, type FlatCommand } from '../src/app/components/reference/CommandDetails';
import { CAREER_PATHS, type CareerPath } from '../src/app/data/careerPaths';
import { COMPETENCY_LEVELS } from '../src/app/data/competencies';
import { curriculum, type Lesson, type Module } from '../src/app/data/curriculum';
import type { Exam } from '../src/app/data/exams/exam';
import { MODULE_ICONS } from '../src/app/data/moduleIcons';
import { PATH_ICONS } from '../src/app/data/pathIcons';
import { createInitialState, processCommand } from '../src/app/data/terminalEngine';
import { CERTIFICATES_COPY } from '../src/app/i18n/certificates';
import { localizeCareerPath } from '../src/app/i18n/careerPaths';
import { moduleTitle } from '../src/app/i18n/curriculum';
import { EXAM_COPY } from '../src/app/i18n/exams';
import { JOIN_COPY } from '../src/app/i18n/joinClass';
import { LANDING_COPY } from '../src/app/i18n/landing';
import { localizeLesson } from '../src/app/i18n/lessons';
import { CLASS_GUIDE_COPY } from '../src/app/i18n/classGuide';
import type { Locale } from '../src/app/i18n/locale';
import { NEXT_STEPS_COPY } from '../src/app/i18n/nextSteps';
import { PRIVACY_COPY } from '../src/app/i18n/privacy';
import { localizeFlatCommand } from '../src/app/i18n/reference';
import { CHANGELOG_COPY, STORY_COPY } from '../src/app/i18n/story';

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
  /** Lines of the terminal window, each made of coloured spans. */
  terminal?: Array<Array<{ text: string; fill: string }>>;
}

const EMERALD = '#10b981';
const AMBER = '#f59e0b';

const lessonsTotal = curriculum.reduce((n, m) => n + m.lessons.length, 0);

const LABELS = {
  fr: {
    footer: 'Gratuit · open source · sans installation',
    numbers: `${curriculum.length} modules, ${lessonsTotal} leçons et ${allCommands.length} commandes expliquées. Pour Linux, macOS et Windows.`,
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
    changelog: 'Projet open source',
    privacy: 'Tes données',
    privacyText: 'Ce que le site collecte, ce qu’il ne collecte pas, et tes droits.',
    nextText: 'Ouvrir le vrai terminal de ton ordinateur, et tes cinq premières minutes sans risque.',
    guideText: 'Quoi faire, à quel moment et pourquoi, du premier cours à l’évaluation.',
    exam: 'Un terminal, une mission, à réussir sans qu’on te donne les commandes.',
    join: 'Classe',
    certificate: 'Attestation vérifiable',
    certificateText: 'Des leçons réussies, vérifiées par le serveur de Terminal Learning.',
  },
  en: {
    footer: 'Free · open source · nothing to install',
    numbers: `${curriculum.length} modules, ${lessonsTotal} lessons and ${allCommands.length} commands explained. For Linux, macOS and Windows.`,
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
    changelog: 'Open source project',
    privacy: 'Your data',
    privacyText: 'What the site collects, what it does not collect, and your rights.',
    nextText: 'Open the real terminal of your computer, and your first five risk-free minutes.',
    guideText: 'What to do, when and why, from the first lesson to the assessment.',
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

/** What the simulator answers to a few first commands, in the colours of the site. */
export function homeTerminal(): NonNullable<OgCard['terminal']> {
  const prompt = { text: '$ ', fill: EMERALD };
  let state = createInitialState('linux');
  const rows: NonNullable<OgCard['terminal']> = [];
  for (const command of ['pwd', 'ls', 'ls projets']) {
    rows.push([prompt, { text: command, fill: '#e6edf3' }]);
    const out = processCommand(state, command, 'linux');
    state = out.newState;
    for (const line of out.lines) {
      const spans = line.parts ?? [{ text: line.text }];
      rows.push(spans.map((s) => ({ text: s.text, fill: 'style' in s && s.style === 'directory' ? '#58a6ff' : 'style' in s && s.style === 'executable' ? '#3fb950' : '#9da7b3' })));
    }
  }
  return [...rows, [prompt, { text: '█', fill: '#34d399' }]];
}

export function homeCard(locale: Locale): OgCard {
  const { hero } = LANDING_COPY[locale];
  return {
    ...card(locale, Terminal, EMERALD, {
      eyebrow: 'Linux · macOS · Windows',
      title: `${hero.titleStart} ${hero.titleAccent}`,
      subtitle: LABELS[locale].numbers,
    }),
    terminal: homeTerminal(),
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

export const changelogCard = (locale: Locale) =>
  card(locale, History, EMERALD, { eyebrow: LABELS[locale].changelog, title: CHANGELOG_COPY[locale].title, subtitle: CHANGELOG_COPY[locale].subtitle });

export const privacyCard = (locale: Locale) =>
  card(locale, Lock, EMERALD, { eyebrow: LABELS[locale].privacy, title: PRIVACY_COPY[locale].title, subtitle: LABELS[locale].privacyText });

export const nextStepsCard = (locale: Locale) =>
  card(locale, Milestone, EMERALD, { eyebrow: NEXT_STEPS_COPY[locale].eyebrow, title: NEXT_STEPS_COPY[locale].title, subtitle: LABELS[locale].nextText });

export const classGuideCard = (locale: Locale) =>
  card(locale, School, EMERALD, { eyebrow: CLASS_GUIDE_COPY[locale].eyebrow, title: CLASS_GUIDE_COPY[locale].title, subtitle: LABELS[locale].guideText });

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
