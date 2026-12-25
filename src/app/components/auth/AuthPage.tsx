import { useEffect, useRef, type ReactNode } from 'react';
import { Helmet } from 'react-helmet-async';
import { useLocale } from '../../i18n/locale';

/**
 * A full page of the sign-in journey, in the look of the sign-in window. The
 * title takes the focus when it changes, so a screen reader announces the step.
 * The address has no language of its own, so the page says which one it speaks.
 */
export function AuthPage({ title, children }: { title: string; children: ReactNode }) {
  const locale = useLocale();
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus();
  }, [title]);

  return (
    <main lang={locale} className="min-h-dvh bg-[var(--github-bg)] flex items-start justify-center overflow-y-auto pt-[var(--inset-top)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
      <Helmet>
        <title>{`${title} — Terminal Learning`}</title>
      </Helmet>
      <div className="px-4 py-6 my-auto w-full max-w-sm">
        <div className="tl-accent-top bg-[var(--github-bg-tertiary)] border border-[var(--github-border-primary)] rounded-xl p-6 shadow-2xl">
          <h1
            ref={heading}
            tabIndex={-1}
            className="text-lg font-semibold text-[var(--github-text-primary)] font-mono mb-4 focus:outline-none"
          >
            {title}
          </h1>
          {children}
        </div>
      </div>
    </main>
  );
}
