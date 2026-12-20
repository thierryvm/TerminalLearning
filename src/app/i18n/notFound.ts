/** The 404 page in each language. Guarded by src/test/i18n/notFound.test.tsx. */
import type { Locale } from './locale';

const fr = {
  terminal: {
    cd: ' cd /page-introuvable',
    error: 'bash: cd: /page-introuvable: No such file or directory',
    ls: ' ls ~/',
    listing: 'terminal-learning/  commandes/  leçons/',
  },
  pageTitle: 'Page introuvable — Terminal Learning',
  heading: 'Page introuvable',
  message: "Cette page n'existe pas — mais le terminal, lui, t'attend.",
  pills: {
    lessons: (n: number) => `${n} leçons`,
    commands: (n: number) => `${n}+ commandes`,
    environments: (n: number) => `${n} environnements`,
    free: '100% gratuit',
  },
  home: 'Accueil',
  start: "Commencer l'apprentissage",
  navAria: 'Navigation de secours',
  usefulPages: 'Pages utiles',
  links: {
    reference: { label: 'Référence', desc: 'Toutes les commandes expliquées' },
    story: { label: 'L’histoire', desc: 'Pourquoi cette app existe' },
    changelog: { label: 'Changelog', desc: 'Nouveautés et mises à jour' },
    privacy: { label: 'Confidentialité', desc: 'Tes données, ta vie privée' },
  },
  openSource: 'open source · 100% gratuit · pour débutants',
};

export type NotFoundCopy = typeof fr;

const en: NotFoundCopy = {
  terminal: {
    cd: ' cd /page-not-found',
    error: 'bash: cd: /page-not-found: No such file or directory',
    ls: ' ls ~/',
    listing: 'terminal-learning/  commands/  lessons/',
  },
  pageTitle: 'Page not found — Terminal Learning',
  heading: 'Page not found',
  message: 'This page does not exist — but the terminal is waiting for you.',
  pills: {
    lessons: (n: number) => `${n} lessons`,
    commands: (n: number) => `${n}+ commands`,
    environments: (n: number) => `${n} environments`,
    free: '100% free',
  },
  home: 'Home',
  start: 'Start learning',
  navAria: 'Fallback navigation',
  usefulPages: 'Useful pages',
  links: {
    reference: { label: 'Reference', desc: 'Every command explained' },
    story: { label: 'The story', desc: 'Why this app exists' },
    changelog: { label: 'Changelog', desc: 'What is new and updated' },
    privacy: { label: 'Privacy', desc: 'Your data, your private life' },
  },
  openSource: 'open source · 100% free · for beginners',
};

export const NOT_FOUND_COPY: Record<Locale, NotFoundCopy> = { fr, en };
