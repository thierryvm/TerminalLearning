import { useMemo } from 'react';
import { BookContext, openBook, type Comic } from './comicData';
import { ComicReader } from './ComicReader';
import { ComicServed } from './ComicServed';
import type { Locale } from '../../i18n/locale';

export function ComicPage({ comic, locale }: { comic: Comic; locale: Locale }) {
  const book = useMemo(() => openBook(comic, locale), [comic, locale]);
  return <BookContext value={book}>{typeof window === 'undefined' ? <ComicServed /> : <ComicReader />}</BookContext>;
}
