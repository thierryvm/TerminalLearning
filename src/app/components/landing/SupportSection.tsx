import { ArrowUpRight, Clock, Sprout, Wrench } from 'lucide-react';
import { FadeIn } from './FadeIn';
import { usePointerSpotlight } from './usePointerSpotlight';
import type { LANDING_COPY } from '../../i18n/landing';
import type { Locale } from '../../i18n/locale';

const KOFI_URL = 'https://ko-fi.com/thierryvm';
const SPONSORS_URL = 'https://github.com/sponsors/thierryvm';
const REPO_URL = 'https://github.com/thierryvm/TerminalLearning';

const USE_ICONS = [Clock, Wrench, Sprout];

const LINK = 'text-emerald-400 hover:text-emerald-300 underline underline-offset-2 decoration-emerald-400/40 hover:decoration-emerald-300 transition-colors rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--github-bg)]';

/** A cup with three wisps of steam. */
function CoffeeArt() {
  return (
    <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="tl-support-art size-16" aria-hidden="true">
      <path className="tl-support-steam" d="M20 20c-3-3 3-6 0-10" />
      <path className="tl-support-steam" d="M29 20c-3-3 3-6 0-10" />
      <path className="tl-support-steam" d="M38 20c-3-3 3-6 0-10" />
      <path d="M12 27h34v14a11 11 0 0 1-11 11H23a11 11 0 0 1-11-11z" fill="currentColor" fillOpacity="0.14" />
      <path d="M46 31h3a6.5 6.5 0 0 1 0 13h-3.4" />
      <path d="M10 58h38" />
      {/* The terminal prompt, printed on the cup. */}
      <path d="m22 35 5 4-5 4M31 44h6" />
    </svg>
  );
}

/** A heart that beats, with a prompt inside. */
function HeartArt() {
  return (
    <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="tl-support-art size-16" aria-hidden="true">
      <g className="tl-support-beat">
        <path d="M32 55S9 42 9 25.5A12.5 12.5 0 0 1 32 18.5 12.5 12.5 0 0 1 55 25.5C55 42 32 55 32 55z" fill="currentColor" fillOpacity="0.14" />
        <path d="m24 27 6 5-6 5M34 38h7" />
      </g>
    </svg>
  );
}

/**
 * The only place of the site that mentions donations: last section of the home page,
 * never in a lesson. It says first that everything stays free, and gives the same room
 * to those who help without money. Plain links: nothing loads from Ko-fi or GitHub.
 */
export function SupportSection({ copy }: { copy: (typeof LANDING_COPY)[Locale]['support'] }) {
  const onPointerMove = usePointerSpotlight<HTMLDivElement>('.tl-module');
  const doors = [
    { ...copy.kofi, id: 'soutenir-kofi', href: KOFI_URL, accent: 'tl-support-coffee', art: <CoffeeArt /> },
    { ...copy.sponsors, id: 'soutenir-sponsors', href: SPONSORS_URL, accent: 'tl-support-heart', art: <HeartArt /> },
  ];

  return (
    <section id="soutenir" aria-labelledby="soutenir-title" className="tl-lit px-6 py-20 md:py-24 scroll-mt-20">
      <div className="tl-lit-glow" aria-hidden="true" />
      <FadeIn direction="none" className="max-w-5xl mx-auto">
        <div className="text-center mb-10 md:mb-12">
          <p className="text-xs font-mono uppercase tracking-widest text-emerald-400 mb-3">{copy.eyebrow}</p>
          <h2 id="soutenir-title" className="tl-display tl-display-lit text-3xl md:text-4xl font-bold leading-tight mb-4">{copy.title}</h2>
          <p className="text-[var(--github-text-secondary)] text-base md:text-lg leading-relaxed text-pretty max-w-2xl mx-auto">{copy.lead}</p>
        </div>

        <div className="tl-modules grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-5" onPointerMove={onPointerMove}>
          {doors.map((door) => (
            <a
              key={door.id}
              href={door.href}
              target="_blank"
              rel="noopener noreferrer"
              className={`tl-card tl-card-link tl-module ${door.accent} flex flex-col rounded-2xl p-6 md:p-8 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60`}
            >
              <span className="flex items-start justify-between gap-4 mb-5">
                {door.art}
                <span className="rounded-full border border-[var(--github-border-primary)] px-2.5 py-1 text-xs font-mono text-[var(--github-text-secondary)]">{door.when}</span>
              </span>
              <span className="text-[var(--github-text-heading)] text-xl font-semibold mb-1.5">{door.title}</span>
              <span className="text-[var(--github-text-secondary)] text-base leading-relaxed mb-6">{door.text}</span>
              <span className="tl-support-cta mt-auto inline-flex min-h-11 items-center gap-1.5 self-start rounded-lg px-4 text-sm font-medium">
                {door.cta}
                <ArrowUpRight size={15} aria-hidden="true" />
                <span className="sr-only">({copy.newTab})</span>
              </span>
            </a>
          ))}
        </div>

        <h3 className="mt-12 mb-6 text-center text-sm font-semibold text-[var(--github-text-primary)]">{copy.usesTitle}</h3>
        <ul className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
          {copy.uses.map((use, i) => {
            const Icon = USE_ICONS[i];
            return (
              <li key={use.title} className="flex gap-3">
                <Icon size={18} className="mt-0.5 shrink-0 text-emerald-400" aria-hidden="true" />
                <div>
                  <p className="text-[var(--github-text-heading)] text-sm font-medium mb-1">{use.title}</p>
                  <p className="text-[var(--github-text-secondary)] text-sm leading-relaxed">{use.text}</p>
                </div>
              </li>
            );
          })}
        </ul>

        <p className="mt-12 text-center text-[var(--github-text-secondary)] text-sm md:text-base leading-relaxed text-pretty max-w-2xl mx-auto">
          {copy.freeStart}{' '}
          <a href={copy.image} target="_blank" rel="noopener noreferrer" className={LINK}>{copy.imageLink}</a>,{' '}
          <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className={LINK}>{copy.star}</a>,{' '}
          <a href={`${REPO_URL}/issues`} target="_blank" rel="noopener noreferrer" className={LINK}>{copy.bug}</a>{' '}
          {copy.freeEnd}
        </p>
      </FadeIn>
    </section>
  );
}
