import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { ChevronLeft, ChevronRight, MoveHorizontal, Scan, ZoomIn } from 'lucide-react';
import { LAST_PLATE } from '../../i18n/comic';
import { plateSrc, useBook } from './comicData';
import { saveFit, savedFit, type Fit } from './comicMemory';
import { ComicRich } from './ComicRich';
import type { Zoom } from './ComicCases';

/** The words of a plate for screen readers: the picture alone would leave them out. */
function Transcript({ plate }: { plate: number }) {
  const { comic } = useBook();
  const page = comic.pages.find((p) => p.n === plate);
  if (plate === LAST_PLATE) return <dl>{comic.lexicon.map(([w, m]) => <div key={w}><dt>{w}</dt><dd>{m}</dd></div>)}</dl>;
  return page?.cases.map((c, i) => (
    <div key={i}>
      {c.title && <h2>{c.title}</h2>}
      {c.date && <p>{c.date}</p>}
      {c.alt && <p>{c.alt}</p>}
      {c.text?.flatMap((t) => t.h).map((p) => <p key={p}><ComicRich text={p} /></p>)}
    </div>
  ));
}

export function ComicPlates({ plate, go, onZoom }: { plate: number; go: (n: number) => void; onZoom: Zoom }) {
  const { comic, locale, t, placeAt, chapterAt } = useBook();
  const [fit, setFit] = useState(savedFit);

  useEffect(() => {
    // The neighbours are fetched ahead: turning the page shows no blank.
    for (const n of [plate + 1, plate + 2, plate - 1]) {
      if (n >= 0 && n <= LAST_PLATE) new Image().src = plateSrc(n, locale);
    }
  }, [plate, locale]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || (e.target as HTMLElement).tagName === 'INPUT') return;
      // In an enlarged picture or in the list of chapters, the keys move around what is open.
      if (document.querySelector('dialog[open]')) return;
      if (e.key === 'ArrowRight') go(plate + 1);
      else if (e.key === 'ArrowLeft') go(plate - 1);
      else if (e.key === 'Home') go(0);
      else if (e.key === 'End') go(LAST_PLATE);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [plate, go]);

  const name = plate === 0 ? t.cover : plate === LAST_PLATE ? t.glossary : t.plate(plate);
  const alt = plate === 0 ? t.coverAlt : name;

  /** A second press on the same button goes back to the usual size. */
  const choose = (wanted: Fit) => {
    const next = fit === wanted ? null : wanted;
    flushSync(() => setFit(next));
    saveFit(next);
    // Chosen from further down, the whole plate would stay above the screen.
    if (next === 'page') document.querySelector('.bd-desk')?.scrollIntoView({ block: 'start' });
  };

  return (
    <div className="bd-desk">
      <nav aria-label={t.chapters} className="bd-chapters">
        <ul>
          {[[0, t.cover] as [number, string], ...comic.chapters].map(([n, title]) => {
            const [head, tail] = title.split(/\s*:\s*/);
            const here = chapterAt(plate) === title;
            return (
              <li key={n}>
                <button type="button" aria-current={here ? 'true' : undefined} onClick={() => go(n)}>
                  <span>{tail ?? head}</span>
                  <small>{tail ? t.chapterPlate(head, n) : n && n < LAST_PLATE ? t.plate(n) : ''}</small>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="bd-stage">
        <div className="bd-turn">
          <button type="button" className="bd-arrow" onClick={() => go(plate - 1)} aria-disabled={plate === 0} aria-label={t.previous}><ChevronLeft aria-hidden="true" /></button>
          <div className={`bd-frame ${fit === 'width' ? 'bd-frame-large' : fit === 'page' ? 'bd-frame-whole' : ''}`}>
            <img key={plate} src={plateSrc(plate, locale)} width={1200} height={1697} alt={alt} className="bd-page" />
          </div>
          <button type="button" className="bd-arrow" onClick={() => go(plate + 1)} aria-disabled={plate === LAST_PLATE} aria-label={t.next}><ChevronRight aria-hidden="true" /></button>
        </div>
        <div className="sr-only" aria-live="polite">{name}<Transcript plate={plate} /></div>
        <div className="bd-bar">
          <input type="range" min={0} max={LAST_PLATE} value={plate} onChange={(e) => go(Number(e.target.value))} aria-label={t.goTo} aria-valuetext={name} style={{ '--done': `${(plate / LAST_PLATE) * 100}%` } as React.CSSProperties} />
          <span className="bd-count">{placeAt(plate)}</span>
          {/* No column to widen on a phone or a tablet: the plate opens on top of the page instead. */}
          <span className="lg:hidden"><button type="button" onClick={() => onZoom(plateSrc(plate, locale), 1200, 1697, alt)}><ZoomIn size={17} aria-hidden="true" />{t.enlarge}</button></span>
          <span className="bd-fits">
            <button type="button" className="bd-fit-whole" aria-pressed={fit === 'page'} onClick={() => choose('page')}><Scan size={17} aria-hidden="true" />{t.wholePage}</button>
            <button type="button" className="bd-fit-wide" aria-pressed={fit === 'width'} onClick={() => choose('width')}><MoveHorizontal size={17} aria-hidden="true" />{t.fullWidth}</button>
          </span>
        </div>
      </div>
    </div>
  );
}
