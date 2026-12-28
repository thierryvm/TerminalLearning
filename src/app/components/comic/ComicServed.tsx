import { ComicHeader } from './ComicHeader';
import { ComicRich } from './ComicRich';
import { plateSrc, useBook } from './comicData';

/**
 * The page as it is written at build time (scripts/prerender-entry.tsx), before any script runs:
 * the cover where the reader will show it, then every word of the book and what each picture
 * shows. Styled with the classes of the main stylesheet only: comic.css comes with the reader.
 */
export function ComicServed() {
  const { comic, locale, t } = useBook();
  return (
    <div className="min-h-dvh bg-[var(--github-bg)] text-[var(--github-text-primary)]">
      <ComicHeader />
      <main>
        <h1 className="sr-only">{t.title}</h1>
        <div className="h-12 md:h-2" />
        <img src={plateSrc(0, locale)} width={1200} height={1697} alt={t.coverAlt} className="block mx-auto w-full h-auto md:w-auto md:h-[max(calc(100dvh-168px),850px)] lg:translate-x-[127px]" />
        <div className="max-w-[600px] mx-auto px-4 py-12 leading-relaxed">
          {comic.pages.map((page) => (
            <section key={page.n} aria-label={t.plate(page.n)}>
              {page.cases.map((item, i) => (
                <div key={i} className="mb-4">
                  {item.title && <h2 className="tl-display text-2xl font-bold mt-10">{item.title}</h2>}
                  {item.date && <p>{item.date}</p>}
                  {item.alt && <p className="text-sm text-[var(--github-text-secondary)]">{item.alt}</p>}
                  {item.text?.flatMap((words) => words.h).map((p) => <p key={p}><ComicRich text={p} /></p>)}
                </div>
              ))}
            </section>
          ))}
          <section>
            <h2 className="tl-display text-2xl font-bold mt-10">{t.glossary}</h2>
            <dl>{comic.lexicon.map(([word, meaning]) => <div key={word} className="mt-3"><dt className="font-bold">{word}</dt><dd>{meaning}</dd></div>)}</dl>
          </section>
        </div>
      </main>
    </div>
  );
}
