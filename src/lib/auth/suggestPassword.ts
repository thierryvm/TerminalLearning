import type { Locale } from '../../app/i18n/locale';
import { WORDS as EN } from './words/en';
import { WORDS as FR } from './words/fr';

/**
 * Not loaded on demand: a file that fails to load reloads the page (main.tsx),
 * which would lose the link of the email the visitor just opened.
 */
const WORDS: Record<Locale, readonly string[]> = { fr: FR, en: EN };

/**
 * Five words drawn from about 1,400 make more than 50 bits, what the CNIL
 * asks when the number of attempts is limited, as it is at sign-in.
 */
export const SUGGESTED_WORDS = 5;

const DRAWS = 2 ** 16;

/** A number from 0 to size - 1, each as likely as the others. */
export function randomIndex(size: number): number {
  const draw = new Uint16Array(1);
  // Without this limit the first words would come out a little more often.
  const limit = DRAWS - (DRAWS % size);
  do crypto.getRandomValues(draw);
  while (draw[0] >= limit);
  return draw[0] % size;
}

/** Drawn in the browser: nothing is sent or kept. */
export function suggestPassword(locale: Locale): string {
  const words = WORDS[locale];
  return Array.from({ length: SUGGESTED_WORDS }, () => words[randomIndex(words.length)]).join('-');
}
