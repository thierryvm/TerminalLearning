/**
 * What other pages need from the teachers' guide: its address, the words of
 * the link to it, and the three questions it answers. Apart from
 * classGuide.ts, so that the home page does not load the whole guide.
 */
import type { Locale } from './locale';

export const CLASS_GUIDE_PATH = '/guide-enseignant';

export const CLASS_GUIDE_LINK: Record<Locale, string> = {
  fr: 'Lire le guide pour les enseignants',
  en: 'Read the guide for teachers',
};

export const WHAT_WHEN_WHY: Record<Locale, { what: string; when: string; why: string }> = {
  fr: { what: 'Quoi', when: 'Quand', why: 'Pourquoi' },
  en: { what: 'What', when: 'When', why: 'Why' },
};
