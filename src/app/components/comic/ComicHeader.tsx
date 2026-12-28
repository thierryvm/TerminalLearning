import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { LanguageSwitch } from '../../i18n/LanguageSwitch';
import { localizePath } from '../../i18n/paths';
import { BackLink } from '../BackLink';
import { BrandLogo } from '../BrandLogo';
import { useBook } from './comicData';

export function ComicHeader({ children }: { children?: ReactNode }) {
  const { locale } = useBook();
  return (
    <header className="max-w-[1240px] mx-auto pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] md:pl-[max(1.5rem,env(safe-area-inset-left))] md:pr-[max(1.5rem,env(safe-area-inset-right))] pb-3 pt-[max(0.75rem,var(--inset-top))] flex items-center justify-between gap-3">
      <Link to={localizePath('/', locale)} className="flex items-center gap-2.5 min-h-11 min-w-11 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60">
        <BrandLogo />
        <span className="font-mono text-sm max-sm:sr-only">Terminal Learning</span>
      </Link>
      <div className="flex items-center gap-2">
        {children}
        <BackLink look="nav" />
        <LanguageSwitch />
      </div>
    </header>
  );
}
