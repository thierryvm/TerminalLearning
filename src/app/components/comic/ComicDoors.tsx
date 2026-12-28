import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { COMIC_COPY, COMIC_PATH } from '../../i18n/comic';
import { useLocale, type Locale } from '../../i18n/locale';
import { localizePath } from '../../i18n/paths';
import { FadeIn } from '../landing/FadeIn';
import { usePointerSpotlight } from '../landing/usePointerSpotlight';

/** Small copies of three plates: the full ones weigh ten times more. */
const smallPlate = (n: number, locale: Locale) => `/bd/${locale}/small-${n}.webp`;

/** Home page, right above the support section. */
export function ComicSection({ locale }: { locale: Locale }) {
  const t = COMIC_COPY[locale].door;
  const onPointerMove = usePointerSpotlight<HTMLDivElement>('.tl-module');
  return (
    <section aria-labelledby="bd-title" className="px-6 py-16 md:py-20">
      <FadeIn direction="none" className="tl-modules max-w-5xl mx-auto" onPointerMove={onPointerMove}>
        <div className="tl-card tl-module bd-door rounded-2xl grid md:grid-cols-[1fr_1.05fr] items-center overflow-hidden">
          <div className="p-6 md:p-10 max-md:order-2 max-md:pt-0">
            <h2 id="bd-title" className="tl-display text-3xl md:text-4xl font-bold leading-tight mb-4">{t.title}</h2>
            <p className="text-[var(--github-text-secondary)] text-base md:text-lg leading-relaxed text-pretty mb-7">{t.text}</p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              <Link to={localizePath(COMIC_PATH, locale)} className="bd-read">{t.read} <ArrowRight size={16} aria-hidden="true" /></Link>
              <span className="text-sm text-[var(--github-text-secondary)]">{t.note}</span>
            </div>
          </div>
          <div className="bd-fan" aria-hidden="true">
            {[4, 2, 0].map((n) => <img key={n} src={smallPlate(n, locale)} width={560} height={792} alt="" loading="lazy" decoding="async" />)}
          </div>
        </div>
      </FadeIn>
    </section>
  );
}

/** Top of « Notre histoire », under the title, and the page behind the link of the Instagram account. */
export function ComicStoryLink({ title }: { title?: string }) {
  const locale = useLocale();
  const t = COMIC_COPY[locale].storyLink;
  return (
    <Link to={localizePath(COMIC_PATH, locale)} className="tl-card tl-card-link tl-module bd-door w-full flex items-center gap-4 rounded-xl p-3 pr-5 mb-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60">
      <img src={smallPlate(0, locale)} width={560} height={792} alt="" className="w-16 h-auto rounded-sm" />
      <span className="flex-1">
        <span className="block font-semibold text-[var(--github-text-heading)]">{title ?? t.title}</span>
        <span className="block text-sm text-[var(--github-text-secondary)]">{t.text}</span>
      </span>
      <ArrowRight size={18} className="tl-module-arrow" aria-hidden="true" />
    </Link>
  );
}
