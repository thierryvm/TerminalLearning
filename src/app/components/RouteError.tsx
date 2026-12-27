import { useEffect, useState } from 'react';
import { Link, isRouteErrorResponse, useRouteError } from 'react-router';
import { RefreshCw, Home } from 'lucide-react';
import { Sentry } from '@/lib/sentry';
import { isStaleChunkError, reloadOnceForStaleChunk } from '@/app/lib/lazyWithRetry';
import { reloadWithFreshAssets } from '@/app/lib/assetRepair';
import { Button } from './ui/button';

/**
 * Route-level error screen (React Router `ErrorBoundary`), replacing the raw
 * English "Unexpected Application Error!" developer page.
 *
 * - Stale chunk after a deploy: reload automatically (same guard as
 *   lazyWithRetry / main.tsx) and say so while it happens.
 * - Anything else: report to Sentry (React Router catches route errors, so the
 *   app-level Sentry.ErrorBoundary never sees them) and offer a reload button.
 */
export function RouteError() {
  const error = useRouteError();
  const stale = isStaleChunkError(error);
  // Decided once, at first render: the screen must say « rechargement » from
  // the start. A double call (StrictMode) is harmless: reloadOnceForStaleChunk
  // keeps a module-level pending flag and never reloads twice.
  const [reloading] = useState(() => stale && reloadOnceForStaleChunk());

  useEffect(() => {
    if (reloading) return;
    if (isRouteErrorResponse(error) && error.status === 404) return;
    Sentry.captureException(error);
  }, [error, reloading]);

  // The file may come back in a few seconds: the page then reloads by
  // itself, unless the visitor has left this screen.
  useEffect(() => {
    if (!stale || reloading) return;
    const left = new AbortController();
    void window.tlRepairPage?.(left.signal);
    return () => left.abort();
  }, [stale, reloading]);

  return (
    <main
      className="min-h-dvh bg-[var(--github-bg)] flex items-center justify-center px-6 text-[var(--github-text-primary)] font-mono"
    >
      <div className="max-w-md text-center space-y-4">
        {reloading ? (
          <>
            <p role="status" className="text-lg text-emerald-400">Une nouvelle version est disponible.</p>
            <p className="text-sm text-[var(--github-text-secondary)]">Rechargement en cours…</p>
          </>
        ) : (
          <>
            <p role="alert" className="text-lg text-[var(--github-red)]">Oups, la page n’a pas pu s’afficher.</p>
            <p className="text-sm text-[var(--github-text-secondary)]">
              {stale
                ? 'Le site vient d’être mis à jour. Recharge la page pour obtenir la dernière version.'
                : 'Une erreur inattendue s’est produite. Recharger la page suffit en général.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Button variant="emerald" size="cta-pill" onClick={reloadWithFreshAssets}>
                <RefreshCw size={15} aria-hidden="true" className="size-[15px]" />
                Recharger la page
              </Button>
              <Button variant="ghost-gh" size="cta-pill" asChild>
                <Link to="/" reloadDocument>
                  <Home size={15} aria-hidden="true" className="size-[15px]" />
                  Retour à l’accueil
                </Link>
              </Button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
