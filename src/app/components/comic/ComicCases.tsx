import { useEffect, useRef, type MouseEvent } from 'react';
import { ArrowRight, ZoomIn } from 'lucide-react';
import { Link } from 'react-router';
import { LAST_PLATE } from '../../i18n/comic';
import { localizePath } from '../../i18n/paths';
import { FIRST_LESSON_PATH } from '../../lib/firstLesson';
import { CLAUDE_FROM, caseSrc, plateSrc, useBook, type ComicCase, type ComicText } from './comicData';
import { ComicRich } from './ComicRich';

export type Zoom = (src: string, width: number, height: number, alt: string) => void;

function Words({ text, claude }: { text: ComicText; claude: boolean }) {
  const look = text.k === 'd' || text.k === 'w' ? 'bd-dark' : text.k === 'bulle' ? 'bd-bubble' : text.sand && !claude ? 'bd-sand bd-note' : claude ? 'bd-sand' : 'bd-cream';
  return (
    <div className={`bd-words ${look}`}>
      {text.h.map((p) => <p key={p}><ComicRich text={p} /></p>)}
    </div>
  );
}

function Case({ item, claude, eager, onZoom }: { item: ComicCase; claude: boolean; eager: boolean; onZoom: Zoom }) {
  const { t } = useBook();
  if (item.title) {
    const part = item.part;
    const [head, tail] = part ? item.title.split(/\s*:\s*/) : [item.title];
    return (
      <div className={part ? 'bd-part' : 'bd-title'}>
        <h2>{tail && <small>{head}<span className="sr-only"> : </span></small>}{tail ?? head}</h2>
        {item.date && <p>{item.date}</p>}
      </div>
    );
  }
  const img = item.img;
  const picture = img && (
    <img src={caseSrc(img[0])} width={img[1]} height={img[2]} alt={item.alt ?? ''} loading={eager ? 'eager' : 'lazy'} decoding="async" />
  );
  return (
    <div className={`bd-case ${item.small ? 'bd-small' : ''}`}>
      {img && item.zoom ? (
        <button type="button" className="bd-zoomable" aria-label={t.enlargeImage(item.alt ?? '')} onClick={() => onZoom(caseSrc(img[0]), img[1], img[2], item.alt ?? '')}>
          {picture}
          <span><ZoomIn size={16} aria-hidden="true" />{t.enlarge}</span>
        </button>
      ) : picture}
      {item.text?.map((words) => <Words key={words.h[0]} text={words} claude={claude} />)}
    </div>
  );
}

/** The comic one panel under the other, with its words set as real text: phones, and whoever prefers it. */
export function ComicCases({ onPlate, onFinish, onZoom }: { onPlate: (n: number) => void; onFinish: (e: MouseEvent) => void; onZoom: Zoom }) {
  const root = useRef<HTMLDivElement>(null);
  const { comic, locale, t } = useBook();

  useEffect(() => {
    // The plate crossing the upper third of the screen is the one being read.
    const seen = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && onPlate(Number((e.target as HTMLElement).dataset.plate))),
      { rootMargin: '-30% 0px -69% 0px' },
    );
    root.current?.querySelectorAll('[data-plate]').forEach((el) => seen.observe(el));
    return () => seen.disconnect();
  }, [onPlate]);

  return (
    <div ref={root} className="bd-strip">
      <div className="bd-strip-inner">
        <section data-plate={0} id="planche-0">
          <img src={plateSrc(0, locale)} width={1200} height={1697} alt={t.coverAlt} className="bd-cover" />
        </section>
        {comic.pages.map((page) => (
          <section key={page.n} data-plate={page.n} id={`planche-${page.n}`} aria-label={t.plate(page.n)} className="bd-plate">
            {page.cases.map((item, i) => (
              <Case key={item.img?.[0] ?? i} item={item} claude={page.n >= CLAUDE_FROM} eager={page.n < 2} onZoom={onZoom} />
            ))}
          </section>
        ))}
        <p className="bd-onward"><Link to={localizePath(FIRST_LESSON_PATH, locale)} onClick={onFinish}>{t.onward}<ArrowRight size={18} aria-hidden="true" /></Link></p>
        <section data-plate={LAST_PLATE} id={`planche-${LAST_PLATE}`} className="bd-plate">
          <div className="bd-part"><h2>{t.glossary}</h2><p>{t.glossaryNote}</p></div>
          <dl className="bd-lexicon">
            {comic.lexicon.map(([word, meaning]) => (
              <div key={word}><dt>{word}</dt><dd>{meaning}</dd></div>
            ))}
          </dl>
        </section>
      </div>
    </div>
  );
}
