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
    note: 'C\'est un minimum : quelqu\'un qui voit un reel puis revient plus tard par Google n\'est pas compté.',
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
    note: 'This is a minimum: someone who sees a reel and comes back later through Google is not counted.',
  },
};
