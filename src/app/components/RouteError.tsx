import { useEffect, useState } from 'react';
import { Link, isRouteErrorResponse, useRouteError } from 'react-router';
import { RefreshCw, Home } from 'lucide-react';
import { Sentry } from '../../lib/sentry';
import { isStaleChunkError, reloadOnceForStaleChunk } from '../lib/lazyWithRetry';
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
  const [reloading] = useState(() => stale && reloadOnceForStaleChunk());

  useEffect(() => {
    if (reloading) return;
    if (isRouteErrorResponse(error) && error.status === 404) return;
    Sentry.captureException(error);
  }, [error, reloading]);

  return (
    <main
      role="alert"
      className="min-h-dvh bg-[var(--github-bg)] flex items-center justify-center px-6 text-[var(--github-text-primary)] font-mono"
    >
      <div className="max-w-md text-center space-y-4">
        {reloading ? (
          <>
            <p className="text-lg text-emerald-400">Une nouvelle version est disponible.</p>
            <p className="text-sm text-[var(--github-text-secondary)]">Rechargement en cours…</p>
          </>
        ) : (
          <>
            <p className="text-lg text-[var(--github-red)]">Oups, la page n'a pas pu s'afficher.</p>
            <p className="text-sm text-[var(--github-text-secondary)]">
              {stale
                ? 'Le site vient d’être mis à jour. Recharge la page pour obtenir la dernière version.'
                : 'Une erreur inattendue s’est produite. Recharger la page suffit en général.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Button onClick={() => window.location.reload()} className="gap-2">
                <RefreshCw size={16} aria-hidden="true" />
                Recharger la page
              </Button>
              <Button variant="outline" asChild className="gap-2">
                <Link to="/" reloadDocument>
                  <Home size={16} aria-hidden="true" />
                  Retour à l'accueil
                </Link>
              </Button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
