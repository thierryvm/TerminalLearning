import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from 'lucide-react';
import { LAST_PLATE } from '../../i18n/comic';
import { plateSrc, useBook } from './comicData';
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
  const [large, setLarge] = useState(false);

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
      if (document.querySelector('dialog[open]') || (e.target as HTMLElement).closest?.('.bd-frame-large')) return;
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

  // On a phone the enlarged plate would push its own button off the screen: it opens on top instead.
  const enlarge = () => {
    if (window.matchMedia('(max-width: 767px)').matches) onZoom(plateSrc(plate, locale), 1200, 1697, alt);
    else setLarge(!large);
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
          <div className={large ? 'bd-frame bd-frame-large' : 'bd-frame'} tabIndex={large ? 0 : undefined}>
            <img key={plate} src={plateSrc(plate, locale)} width={1200} height={1697} alt={alt} className="bd-page" />
          </div>
          <button type="button" className="bd-arrow" onClick={() => go(plate + 1)} aria-disabled={plate === LAST_PLATE} aria-label={t.next}><ChevronRight aria-hidden="true" /></button>
        </div>
        <div className="sr-only" aria-live="polite">{name}<Transcript plate={plate} /></div>
        <div className="bd-bar">
          <input type="range" min={0} max={LAST_PLATE} value={plate} onChange={(e) => go(Number(e.target.value))} aria-label={t.goTo} aria-valuetext={name} style={{ '--done': `${(plate / LAST_PLATE) * 100}%` } as React.CSSProperties} />
          <span className="bd-count">{placeAt(plate)}</span>
          <button type="button" onClick={enlarge} aria-pressed={large}>
            {large ? <ZoomOut size={17} aria-hidden="true" /> : <ZoomIn size={17} aria-hidden="true" />}
            {large ? t.reduce : t.enlarge}
          </button>
        </div>
      </div>
    </div>
  );
}
