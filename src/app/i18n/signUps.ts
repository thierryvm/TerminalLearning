import type { Locale } from './locale';

/** The sign-ups of the last weeks on the admin panel (migration 065). */
export interface SignUpsCopy {
  title: string;
  intro: string;
  loading: string;
  failed: string;
  /** Name of the table for a screen reader. */
  table: string;
  week: string;
  /** `date`: the Monday. */
  weekOf: (date: string) => string;
  thisWeek: string;
  accounts: string;
  fromReels: string;
  notCounted: string;
  note: string;
}

export const SIGN_UPS_COPY: Record<Locale, SignUpsCopy> = {
  fr: {
    title: 'Inscriptions',
    intro: 'Comptes créés chaque semaine, et combien viennent de la page du lien Instagram (/reels).',
    loading: 'Chargement…',
    failed: 'Les inscriptions n\'ont pas pu être lues. Réessaie dans un instant.',
    table: 'Inscriptions par semaine',
    week: 'Semaine',
    weekOf: (date) => `Du ${date}`,
    thisWeek: 'en cours',
    accounts: 'Comptes créés',
    fromReels: 'Venus d\'Instagram',
    notCounted: 'non compté',
    note: 'C\'est une estimation. Quelqu\'un qui voit un reel puis revient un autre jour n\'est pas compté, et une inscription Google ou GitHub ne l\'est que depuis la leçon d\'une astuce. À l\'inverse, n\'importe qui peut gonfler ce nombre, sans jamais dépasser les comptes créés.',
  },
  en: {
    title: 'Sign-ups',
    intro: 'Accounts created each week, and how many came from the page behind the Instagram link (/reels).',
    loading: 'Loading…',
    failed: 'The sign-ups could not be read. Try again in a moment.',
    table: 'Sign-ups per week',
    week: 'Week',
    weekOf: (date) => `From ${date}`,
    thisWeek: 'in progress',
    accounts: 'Accounts created',
    fromReels: 'From Instagram',
    notCounted: 'not counted',
    note: 'This is an estimate. Someone who sees a reel and comes back another day is not counted, and a Google or GitHub sign-up only is from the lesson of a tip. On the other hand, anyone can inflate this number, though never beyond the accounts created.',
  },
};
