/**
 * Title and description of each public page, in one place.
 *
 * Read by the pages themselves (usePageSEO) and by scripts/prerender.mjs,
 * which writes them into the HTML served before any JavaScript runs, so a
 * crawler sees the same head as a visitor.
 */
import { MODULE_PREVIEWS, TOTAL_COMMANDS } from './landingContent';
import { APP_COPY } from '../i18n/app';
import type { Locale } from '../i18n/locale';
import { localizePath } from '../i18n/paths';

export interface PageSeo {
  title: string;
  description: string;
  path: string;
  /** Language of the page when it is not French (sets html lang and og:locale). */
  lang?: 'en';
  /** Title of the link preview, when the tab title without the brand does not say enough. */
  shareTitle?: string;
}

/**
 * Title of the link preview (og:title, twitter:title): the page title without
 * the brand, which apps already show next to it (og:site_name, address, image).
 */
export function shareTitle({ title, shareTitle: own }: Pick<PageSeo, 'title' | 'shareTitle'>): string {
  return own ?? title.replace(/ [—|·] Terminal Learning \| /, ' — ').replace(/ [—|·] Terminal Learning$/, '');
}

/** Alternative text of the share image, which shows the brand and the title. */
export function shareImageAlt(seo: Pick<PageSeo, 'title' | 'shareTitle'>): string {
  return `Terminal Learning — ${shareTitle(seo).replace(/^Terminal Learning — /, '')}`;
}

/**
 * Messaging apps keep an image by its address: change the number when the drawing changes, or
 * they go on showing the old one.
 */
const HOME_IMAGES: Record<string, string> = { '/': '/og-image-v2.png', '/en': '/og-image-en-v2.png' };

/** Address of the share image of a page, drawn at build time (scripts/og-image.mjs, og-hero.mjs). */
export function shareImagePath(path: string): string {
  return HOME_IMAGES[path] ?? `/og${path}.png`;
}

export const PAGE_SEO = {
  // Same words as index.html, which is served as is at "/" (guarded by src/test/shareCards.test.ts).
  home: {
    title: 'Terminal Learning — Apprends le terminal pas à pas',
    description: `Apprends le terminal gratuitement : ${MODULE_PREVIEWS.length} modules progressifs (Linux, macOS, Windows), émulateur interactif, progression sauvegardée. Débutants, open source.`,
    path: '/',
  },
  story: {
    title: 'Notre histoire — Terminal Learning | Collaboration humain et IA',
    description:
      "L'histoire vraie de Terminal Learning : un autodidacte passionné, une IA (Claude Sonnet/Opus), et la preuve qu'on peut construire une plateforme sérieuse avec les bons outils. Choix techniques, débats, idées validées et écartées.",
    path: '/story',
  },
  changelog: {
    title: 'Changelog — Terminal Learning | Projet open source éducatif',
    description:
      "Suivez l'évolution de Terminal Learning : décisions d'architecture, métriques de performance (INP −98%, bundle −88%), sécurité OWASP et RBAC. Transparence totale sur une plateforme d'apprentissage du terminal gratuite et open source.",
    path: '/changelog',
  },
  privacy: {
    title: 'Politique de confidentialité — Terminal Learning',
    description:
      "Ce que Terminal Learning collecte et ne collecte pas : usage anonyme sans compte, données d'un compte optionnel, durée de conservation, tes droits RGPD et comment les exercer.",
    path: '/privacy',
  },
  reference: {
    title: 'Référence des commandes — Terminal Learning',
    description: `Référence complète de ${TOTAL_COMMANDS} commandes terminal : compatibilité et variantes par OS (Linux / macOS / Windows PowerShell), syntaxe, exemples, erreurs courantes et sources officielles. Navigation, fichiers, permissions, réseau, Git/GitHub.`,
    path: '/app/reference',
  },
  en: {
    title: 'Terminal Learning — Learn the terminal, step by step',
    description: `Free, open-source interactive course to learn the command line: lessons, ${TOTAL_COMMANDS}+ documented commands and a practice terminal in your browser, for Linux, macOS and Windows.`,
    path: '/en',
    lang: 'en',
  },
  paths: {
    title: 'Parcours par métier — Terminal Learning | Apprendre le terminal pour ton métier',
    description:
      "Développeur, admin système, data, cybersécurité, hacking éthique, support informatique, créatifs, études en informatique : le chemin à suivre dans les modules du terminal pour ton métier, avec des liens directs vers les leçons. Gratuit, Linux, macOS et Windows.",
    path: '/parcours',
  },
} satisfies Record<string, PageSeo>;

/** Title, description and path of the page of one career path (/parcours/:slug). */
export function careerPathPageSeo(path: { slug: string; title: string; audience: string }): PageSeo {
  return {
    title: `Parcours ${path.title} — apprendre le terminal | Terminal Learning`,
    description: `${path.audience} Les modules du terminal à suivre dans l'ordre, les leçons clés en lien direct et des ressources gratuites pour la suite. Gratuit, sans compte, Linux, macOS et Windows.`,
    path: `/parcours/${path.slug}`,
  };
}

/** The application (/app, /en/app). Its tab says "Dashboard", which tells nothing to whom receives the link. */
export function appSeo(locale: Locale = 'fr'): PageSeo {
  const t = APP_COPY[locale].dashboard;
  return {
    title: t.seoTitle,
    description: t.seoDescription,
    shareTitle: locale === 'en' ? `Learn the terminal in ${MODULE_PREVIEWS.length} modules` : `Apprendre le terminal en ${MODULE_PREVIEWS.length} modules`,
    path: localizePath('/app', locale),
    ...(locale === 'en' ? { lang: 'en' as const } : {}),
  };
}

/** Title, description and path of the page of one command (/app/reference/:slug). */
export function commandPageSeo(
  cmd: { id: string; name: string; summary: string; syntax: string },
  locale: Locale = 'fr',
): PageSeo {
  const path = localizePath(`/app/reference/${cmd.id.replace(/_/g, '-')}`, locale);
  // `cmd` is given in the language of the page (i18n/reference: localizeCommand).
  if (locale === 'en') {
    return {
      title: `${cmd.name}: ${cmd.summary} — Terminal Learning`,
      description: `${cmd.summary}. Syntax: ${cmd.syntax}. Explained examples, common mistakes and the Linux, macOS and Windows variants, to try in a free online terminal.`,
      path,
      lang: 'en',
    };
  }
  return {
    title: `${cmd.name} : ${cmd.summary} — Terminal Learning`,
    description: `${cmd.summary}. Syntaxe : ${cmd.syntax}. Exemples expliqués, erreurs courantes et variantes Linux, macOS et Windows, à essayer dans un terminal en ligne gratuit.`,
    path,
  };
}

/** Title, description and path of the command reference (/app/reference). */
export function referenceSeo(locale: Locale = 'fr'): PageSeo {
  if (locale !== 'en') return PAGE_SEO.reference;
  return {
    title: 'Command reference — Terminal Learning',
    description: `Complete reference of ${TOTAL_COMMANDS} terminal commands: compatibility and variants by OS (Linux / macOS / Windows PowerShell), syntax, examples, common mistakes and official sources. Navigation, files, permissions, network, Git/GitHub.`,
    path: localizePath('/app/reference', 'en'),
    lang: 'en',
  };
}

/** Title, description and path of the page of one lesson (/app/learn/:module/:lesson). */
export function lessonPageSeo(
  mod: { id: string; title: string },
  lesson: { id: string; title: string; description: string },
  locale: Locale = 'fr',
): PageSeo {
  return {
    title: `${lesson.title} — ${mod.title} | Terminal Learning`,
    description: lesson.description
      ? `${lesson.description.replace(/[.\s]+$/, '')}. ${APP_COPY[locale].lesson.seoContext(mod.title)}`
      : APP_COPY[locale].lesson.seoFallback(lesson.title, mod.title),
    path: localizePath(`/app/learn/${mod.id}/${lesson.id}`, locale),
    ...(locale === 'en' ? { lang: 'en' as const } : {}),
  };
}
