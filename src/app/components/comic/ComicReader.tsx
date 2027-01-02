import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { BookOpen, List, Rows3, X, ZoomOut } from 'lucide-react';
import { Link } from 'react-router';
import { usePageSEO } from '../../hooks/useLessonSEO';
import { COMIC_PATH, LAST_PLATE, PLATES } from '../../i18n/comic';
import { localizePath } from '../../i18n/paths';
import { useAlternates } from '../../i18n/useAlternates';
import { FIRST_LESSON_PATH } from '../../lib/firstLesson';
import { useBook } from './comicData';
import { ComicCases, type Zoom } from './ComicCases';
import { ComicHeader } from './ComicHeader';
import { ComicPlates } from './ComicPlates';
import { saveCases, savePlate, savedCases, savedPlate } from './comicMemory';
import './comic.css';

export function ComicReader() {
  const { comic, locale, t, placeAt, chapterAt } = useBook();
  usePageSEO(t.seo);
  useAlternates(COMIC_PATH);
  const [cases, setCases] = useState(savedCases);
  const [plate, setPlate] = useState(0);
  const [resume, setResume] = useState(savedPlate);
  const [zoomed, setZoomed] = useState<Parameters<Zoom> | null>(null);
  const chapters = useRef<HTMLDialogElement>(null);
  const zoom = useRef<HTMLDialogElement>(null);
  /** The plate to show once the other view is on screen. */
  const landOn = useRef<number | null>(null);
  const viewButton = useRef<HTMLButtonElement>(null);
  const last = useRef(0);

  const reading = useCallback((n: number) => {
    const before = last.current;
    last.current = n;
    setPlate(n);
    // The bookmark only moves once the offer to resume is taken, closed or overtaken.
    if (resume > 1 && n < resume) return;
    if (resume) setResume(0);
    if (n === 0) return;
    // Read to the end: nothing left to resume. A detour by the glossary keeps the bookmark.
    if (n !== LAST_PLATE) savePlate(n);
    else if (before === LAST_PLATE - 1) savePlate(null);
  }, [resume]);

  /** Leaving from the last plate is the end of the book too, without the glossary. A new tab leaves nothing. */
  const finish = (e: MouseEvent) => {
    if (last.current !== LAST_PLATE && !e.ctrlKey && !e.metaKey && !e.shiftKey) savePlate(null);
  };

  const go = useCallback((n: number) => {
    const to = Math.min(LAST_PLATE, Math.max(0, n));
    // The offer to resume leaves the page first, or the plate would land under the bar.
    flushSync(() => reading(to));
    if (cases) document.getElementById(`planche-${to}`)?.scrollIntoView();
    else document.querySelector('.bd-desk')?.scrollIntoView({ block: 'start' });
  }, [cases, reading]);

  useEffect(() => {
    if (landOn.current === null) return;
    viewButton.current?.focus({ preventScroll: true });
    if (cases && landOn.current) document.getElementById(`planche-${landOn.current}`)?.scrollIntoView();
    landOn.current = null;
  }, [cases]);

  const toggle = () => { landOn.current = plate; setCases(!cases); saveCases(!cases); window.scrollTo(0, 0); };
  const open = useCallback<Zoom>((...picture) => { setZoomed(picture); zoom.current?.showModal(); }, []);

  return (
    <div className="bd-reader min-h-dvh bg-[var(--github-bg)] text-[var(--github-text-primary)]">
      <ComicHeader>
        {!cases && (
          <>
            {/* Whenever the list of chapters has no room beside the plate. */}
            <span className="bd-chapters-button"><button type="button" onClick={() => chapters.current?.showModal()} className="bd-tool"><List size={16} aria-hidden="true" /><span>{t.chapters}</span></button></span>
            <button ref={viewButton} type="button" onClick={toggle} className="bd-tool"><Rows3 size={16} aria-hidden="true" /><span>{t.cases}</span></button>
          </>
        )}
      </ComicHeader>

      <main>
        <h1 className="sr-only">{t.title}</h1>
        {resume > 1 && (
          <p className="bd-resume">
            <button type="button" onClick={() => go(resume)}>{t.resume(resume)}</button>
            <button type="button" onClick={() => setResume(0)} aria-label={t.close}><X size={18} aria-hidden="true" /></button>
          </p>
        )}
        {cases ? (
          <>
            <div className="bd-sticky">
              <button type="button" onClick={() => chapters.current?.showModal()}>
                <List size={18} aria-hidden="true" />
                <span>{plate === 0 ? t.chapters : chapterAt(plate)}</span>
              </button>
              <span className="bd-count">{placeAt(plate)}</span>
              <button ref={viewButton} type="button" onClick={toggle}><BookOpen size={18} aria-hidden="true" />{t.plates}</button>
              <i style={{ transform: `scaleX(${plate / LAST_PLATE})` }} />
            </div>
            <ComicCases onPlate={reading} onFinish={finish} onZoom={open} />
          </>
        ) : <ComicPlates plate={plate} go={go} onZoom={open} />}

        {/* From the last plate on: the glossary after it is not everyone's way out. */}
        {(cases || plate >= PLATES) && (
          <section className="px-6 py-14 text-center max-w-xl mx-auto">
            <h2 className="tl-display text-2xl md:text-3xl font-bold mb-3">{t.endTitle}</h2>
            <p className="text-[var(--github-text-secondary)] leading-relaxed mb-6">{t.endText}</p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link to={localizePath(FIRST_LESSON_PATH, locale)} onClick={finish} className="bd-go">{t.start}</Link>
              <Link to={localizePath('/story', locale)} onClick={finish} className="bd-tool">{t.story}</Link>
            </div>
          </section>
        )}
        <p className="px-6 pb-8 text-center text-sm text-[var(--github-text-secondary)]">{t.credit}</p>
      </main>

      <dialog ref={chapters} className="bd-sheet" aria-label={t.chapters} onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
        <div>
          <p><b>{t.chapters}</b><button type="button" onClick={() => chapters.current?.close()} aria-label={t.close}><X size={20} aria-hidden="true" /></button></p>
          <ul>
            {comic.chapters.map(([n, title]) => (
              <li key={n}><button type="button" aria-current={chapterAt(plate) === title ? 'true' : undefined} onClick={() => { chapters.current?.close(); go(n); }}><span>{title}</span><small>{n < LAST_PLATE && n}</small></button></li>
            ))}
          </ul>
        </div>
      </dialog>

      <dialog ref={zoom} className="bd-zoom" aria-label={t.enlarged} onClose={() => setZoomed(null)}>
        {/* A tap anywhere on the picture closes it too: the button must never be the only way out. */}
        <div tabIndex={0} onClick={() => zoom.current?.close()}>{zoomed && <img src={zoomed[0]} width={zoomed[1]} height={zoomed[2]} alt={zoomed[3]} />}</div>
        <button type="button" onClick={() => zoom.current?.close()}><ZoomOut size={20} aria-hidden="true" />{t.reduce}</button>
      </dialog>
    </div>
  );
}
