/// <reference types="node" />
/**
 * The comic (/bd): the figures it announces, the files it asks for, the words
 * given to whoever cannot see the pictures, and the reader itself.
 */
import { existsSync, readdirSync } from 'fs';
import { resolve } from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { ComicEn } from '../app/components/comic/ComicEn';
import { ComicFr } from '../app/components/comic/ComicFr';
import { ComicSection, ComicStoryLink } from '../app/components/comic/ComicDoors';
import { CLAUDE_FROM, caseSrc, plateSrc, type Comic } from '../app/components/comic/comicData';
import en from '../app/components/comic/comic.en.json';
import fr from '../app/components/comic/comic.fr.json';
import { LocaleProvider } from '../app/i18n/locale';
import { hasEnglish } from '../app/i18n/paths';
import { COMIC_COPY, COMIC_PATH, LAST_PLATE, PLATES } from '../app/i18n/comic';
import { FIRST_LESSON_PATH } from '../app/lib/firstLesson';

const PUBLIC = resolve(__dirname, '../../public');
const BOOKS = [['fr', fr as unknown as Comic], ['en', en as unknown as Comic]] as const;

describe.each(BOOKS)('the book (%s)', (locale, comic) => {
  const cases = comic.pages.flatMap((p) => p.cases);
  const pictures = cases.flatMap((c) => (c.img ? [{ file: c.img[0], alt: c.alt ?? '' }] : []));

  it('has the number of plates the site announces', () => {
    expect(comic.pages.map((p) => p.n)).toEqual(Array.from({ length: PLATES }, (_, i) => i + 1));
    const t = COMIC_COPY[locale];
    for (const text of [t.seo.description, t.door.text, t.storyLink.text]) expect(text).toContain(String(PLATES));
  });

  it('has every picture it asks for, and no other', () => {
    const missing = [
      ...pictures.map((p) => caseSrc(p.file)),
      ...Array.from({ length: LAST_PLATE + 1 }, (_, n) => plateSrc(n, locale)),
      ...[0, 2, 4].map((n) => `/bd/${locale}/small-${n}.webp`),
    ].filter((src) => !existsSync(PUBLIC + src));
    expect(missing).toEqual([]);
  });

  it('describes every picture', () => {
    expect(pictures.filter((p) => p.alt.length < 15).map((p) => p.file)).toEqual([]);
  });

  it('only uses the tags the reader knows', () => {
    const tags = cases.flatMap((c) => c.text ?? []).flatMap((t) => t.h).flatMap((h) => h.match(/<[^>]*>/g) ?? []);
    expect([...new Set(tags)].filter((tag) => !/^<\/?(b|i|code)>$/.test(tag))).toEqual([]);
  });

  it('leaves no empty tag', () => {
    expect(JSON.stringify(comic).match(/<(\w+)><\/\1>/g)).toBeNull();
  });

  it('opens each chapter on a plate that carries its title', () => {
    for (const [n, title] of comic.chapters.filter(([n]) => n !== LAST_PLATE)) {
      expect(comic.pages[n - 1].cases.some((c) => c.part && c.title === title)).toBe(true);
    }
    expect(comic.chapters[comic.chapters.length - 1][0]).toBe(LAST_PLATE);
    expect(comic.chapters.some(([n]) => n === CLAUDE_FROM)).toBe(true);
  });
});

it('tells the same story in both languages, panel for panel', () => {
  const shape = (comic: Comic) => comic.pages.map((p) => p.cases.map((c) => [Boolean(c.img), c.part ?? 0, Boolean(c.title), (c.text ?? []).length]));
  expect(shape(BOOKS[1][1])).toEqual(shape(BOOKS[0][1]));
  expect(BOOKS[1][1].chapters.map(([n]) => n)).toEqual(BOOKS[0][1].chapters.map(([n]) => n));
  expect(hasEnglish(COMIC_PATH)).toBe(true);
});

it('keeps no picture that no language shows', () => {
  const used = new Set(BOOKS.flatMap(([, comic]) => comic.pages.flatMap((p) => p.cases).flatMap((c) => (c.img ? [`${c.img[0]}.webp`] : []))));
  expect(readdirSync(`${PUBLIC}/bd/c`).filter((f) => !used.has(f))).toEqual([]);
});

describe('the reader', () => {
  const t = COMIC_COPY.fr;
  let phone = false;

  beforeEach(() => {
    localStorage.clear();
    window.matchMedia = ((query: string) => ({ matches: phone && query.includes('max-width: 767px'), media: query, addEventListener: vi.fn(), removeEventListener: vi.fn() })) as unknown as typeof window.matchMedia;
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    Element.prototype.scrollIntoView = vi.fn();
    HTMLDialogElement.prototype.showModal = function () { this.open = true; };
    HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new Event('close')); };
  });
  afterEach(cleanup);

  const open = () => render(<MemoryRouter initialEntries={[COMIC_PATH]}><ComicFr /></MemoryRouter>);
  const zoom = (box: HTMLElement) => box.querySelector<HTMLDialogElement>('dialog.bd-zoom')!;

  it('turns the plates on a computer, by button and by key, and remembers the page', () => {
    phone = false;
    const { container } = open();
    const plate = () => container.querySelector('.bd-page')!.getAttribute('src');
    expect(plate()).toBe('/bd/fr/0.webp');
    fireEvent.click(screen.getByRole('button', { name: t.next }));
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(plate()).toBe('/bd/fr/2.webp');
    expect(localStorage.getItem('tl-comic-plate')).toBe('2');
    cleanup();
    open();
    fireEvent.click(screen.getByRole('button', { name: t.resume(2) }));
    expect(screen.getByText(`2 / ${PLATES}`)).toBeTruthy();
  });

  it('keeps the bookmark after a look at the glossary, and drops it at the end of the book', () => {
    phone = false;
    localStorage.setItem('tl-comic-plate', '20');
    open();
    fireEvent.click(screen.getByRole('button', { name: t.resume(20) }));
    fireEvent.keyDown(window, { key: 'End' });
    expect(localStorage.getItem('tl-comic-plate')).toBe('20');
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(localStorage.getItem('tl-comic-plate')).toBe(String(PLATES));
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(localStorage.getItem('tl-comic-plate')).toBeNull();
  });

  it('offers the whole page or the full width on a computer, and remembers it', () => {
    phone = false;
    const { container } = open();
    const pressed = (name: string) => screen.getByRole('button', { name }).getAttribute('aria-pressed');
    fireEvent.click(screen.getByRole('button', { name: t.wholePage }));
    expect(container.querySelector('.bd-frame-whole')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t.fullWidth }));
    expect([pressed(t.wholePage), pressed(t.fullWidth)]).toEqual(['false', 'true']);
    cleanup();
    const again = open().container;
    expect(again.querySelector('.bd-frame-large')).toBeTruthy();
    // A second press goes back to the usual size, and that is remembered too.
    fireEvent.click(screen.getByRole('button', { name: t.fullWidth }));
    expect(again.querySelector('.bd-frame-large')).toBeNull();
    expect(localStorage.getItem('tl-comic-fit')).toBeNull();
  });

  it('opens panel by panel on a phone, and keeps the other view once it is chosen', () => {
    phone = true;
    const first = open().container;
    expect(first.querySelector('.bd-strip')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t.plates }));
    cleanup();
    expect(open().container.querySelector('.bd-strip')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: t.cases }));
    cleanup();
    phone = false;
    expect(open().container.querySelector('.bd-strip')).toBeTruthy();
  });

  it('ignores a remembered setting it does not know', () => {
    phone = false;
    localStorage.setItem('tl-comic-view', 'scroll');
    localStorage.setItem('tl-comic-fit', 'huge');
    const { container } = open();
    expect(container.querySelector('.bd-frame')!.className.trim()).toBe('bd-frame');
  });

  it('leads from the last plate to the first lesson, before the glossary', () => {
    phone = false;
    localStorage.setItem('tl-comic-plate', String(PLATES - 1));
    open();
    fireEvent.click(screen.getByRole('button', { name: t.resume(PLATES - 1) }));
    expect(screen.queryByRole('link', { name: t.start })).toBeNull();
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    const start = screen.getByRole('link', { name: t.start });
    expect(start.getAttribute('href')).toBe(FIRST_LESSON_PATH);
    // Leaving for the lesson is the end of the book: nothing left to resume.
    expect(localStorage.getItem('tl-comic-plate')).toBe(String(PLATES));
    fireEvent.click(start, { ctrlKey: true });
    expect(localStorage.getItem('tl-comic-plate'), 'a new tab leaves the book open').toBe(String(PLATES));
    fireEvent.click(start);
    expect(localStorage.getItem('tl-comic-plate')).toBeNull();
    cleanup();
    phone = true;
    open();
    const link = screen.getByRole('link', { name: t.onward });
    expect(link.getAttribute('href')).toBe(FIRST_LESSON_PATH);
    const after = (id: string) => document.getElementById(id)!.compareDocumentPosition(link);
    expect(after(`planche-${PLATES}`) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(after(`planche-${LAST_PLATE}`) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
  });

  it('shows the words as text on a phone', () => {
    phone = true;
    open();
    expect(screen.getByText('Je m’appelle Thierry.')).toBeTruthy();
  });

  it('reads in English at its English address, with links that stay in English', () => {
    phone = true;
    const { container } = render(<MemoryRouter initialEntries={[`/en${COMIC_PATH}`]}><LocaleProvider locale="en"><ComicEn /></LocaleProvider></MemoryRouter>);
    expect(screen.getByText('My name is Thierry.')).toBeTruthy();
    expect([...container.querySelectorAll('a')].map((a) => a.getAttribute('href')).filter((h) => h !== COMIC_PATH && !h?.startsWith('/en'))).toEqual([]);
  });

  it('closes an enlarged picture by its button and by a tap on the picture', () => {
    phone = true;
    const { container } = open();
    const enlarge = container.querySelector('.bd-zoomable')!;
    fireEvent.click(enlarge);
    expect(zoom(container).open).toBe(true);
    fireEvent.click(screen.getByText(t.reduce));
    expect(zoom(container).open).toBe(false);
    fireEvent.click(enlarge);
    fireEvent.click(zoom(container).querySelector('img')!);
    expect(zoom(container).open).toBe(false);
  });

  it('enlarges a whole plate in that same window on a phone, where the button would leave the screen', () => {
    phone = true;
    const { container } = open();
    fireEvent.click(screen.getByRole('button', { name: t.plates }));
    fireEvent.click(screen.getByRole('button', { name: t.enlarge }));
    expect(zoom(container).open).toBe(true);
    expect(container.querySelector('.bd-frame-large')).toBeNull();
    // The plate behind stays where it is.
    const behind = container.querySelector('.bd-page')!.getAttribute('src');
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(container.querySelector('.bd-page')!.getAttribute('src')).toBe(behind);
  });
});

it('is one tap away from the home page and from the story', () => {
  render(<MemoryRouter><ComicSection locale="fr" /><ComicStoryLink /></MemoryRouter>);
  expect(screen.getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual([COMIC_PATH, COMIC_PATH]);
});
