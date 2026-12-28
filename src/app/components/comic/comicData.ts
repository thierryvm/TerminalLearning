import { createContext, use } from 'react';
import { COMIC_COPY, LAST_PLATE, PLATES, type ComicCopy } from '../../i18n/comic';
import type { Locale } from '../../i18n/locale';

export interface ComicText {
  /** k: narration, d: dark box, w: words of the picture, bulle: speech bubble. */
  k: string;
  /** Paragraphs. The only tags are <b>, <i> and <code>: see ComicRich. */
  h: string[];
  sand?: number;
}

export interface ComicCase {
  title?: string;
  date?: string;
  /** The title opens a part of the book. */
  part?: number;
  /** File name, width, height. */
  img?: [string, number, number];
  /** What the picture shows, for whoever cannot see it. */
  alt?: string;
  zoom?: number;
  small?: number;
  text?: ComicText[];
}

export interface Comic {
  pages: { n: number; cases: ComicCase[] }[];
  chapters: [number, string][];
  lexicon: [string, string][];
}

/** From this plate on, Claude tells the story, not Thierry. */
export const CLAUDE_FROM = 43;

export const plateSrc = (n: number, locale: Locale) => `/bd/${locale}/${n}.webp`;
export const caseSrc = (file: string) => `/bd/c/${file}.webp`;

export interface Book {
  comic: Comic;
  locale: Locale;
  t: ComicCopy;
  /** The glossary closes the book, but it is not a numbered plate. */
  placeAt: (n: number) => string;
  chapterAt: (n: number) => string;
}

export function openBook(comic: Comic, locale: Locale): Book {
  const t = COMIC_COPY[locale];
  return {
    comic,
    locale,
    t,
    placeAt: (n) => (n === 0 ? t.cover : n === LAST_PLATE ? t.glossaryShort : `${n} / ${PLATES}`),
    chapterAt: (n) => comic.chapters.filter(([start]) => start <= n).pop()?.[1] ?? t.cover,
  };
}

export const BookContext = createContext<Book | null>(null);

export function useBook(): Book {
  const book = use(BookContext);
  if (!book) throw new Error('useBook: no book around this component');
  return book;
}
