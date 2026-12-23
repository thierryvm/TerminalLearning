import { Suspense } from 'react';
import { RouterProvider } from 'react-router';
import { HelmetProvider } from 'react-helmet-async';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { Sentry } from '../lib/sentry';
import { useCspNonce } from '../lib/hooks/useCspNonce';
import { router } from './routes';
import { AuthProvider } from './context/AuthContext';
import { ProgressProvider } from './context/ProgressContext';
import { isAnalyticsOff } from './lib/analyticsOptOut';
import { CareerPathAccountSync } from './lib/careerPathAccountSync';
import { EnvironmentProvider } from './context/EnvironmentContext';
import { PageLoader } from './components/PageLoader';
import { Button } from './components/ui/button';
import { StatusBarBackdrop } from './components/StatusBarBackdrop';

function FallbackUI() {
  return (
    <div className="min-h-dvh bg-[var(--github-bg)] flex items-center justify-center text-[var(--github-text-primary)] font-mono">
      <div className="text-center space-y-4">
        <p className="text-[var(--github-red)] text-lg">Une erreur inattendue s'est produite.</p>
        <Button
          variant="outline"
          onClick={() => window.location.reload()}
          className="text-sm text-emerald-400 hover:text-emerald-300 hover:bg-transparent bg-transparent border-emerald-500/30"
        >
          Recharger la page
        </Button>
      </div>
    </div>
  );
}

export default function App() {
  // Initialize CSP nonce from meta tag injected by Edge Function
  useCspNonce();
  return (
    <HelmetProvider>
    <Sentry.ErrorBoundary fallback={<FallbackUI />}>
      <AuthProvider>
        <CareerPathAccountSync />
        <EnvironmentProvider>
          <ProgressProvider>
            <StatusBarBackdrop />
            <Suspense fallback={<PageLoader />}>
              <RouterProvider router={router} />
            </Suspense>
            {/*
              AI tutor panel is mounted per-route (LessonPage with full
              lessonContext, Dashboard + CommandReference without) rather
              than globally — see THI-111. The panel is intentionally
              absent on the landing, /changelog, /story and /admin
              because there is no learning context to ground it.
            */}
            {/* A certificate id is a bearer link (migration 044): never sent to analytics. */}
            {/* Nothing leaves a device whose owner opted out (/privacy, lib/analyticsOptOut). */}
            <Analytics beforeSend={(event) => (isAnalyticsOff() ? null : { ...event, url: event.url.replace(/\/attestation\/[^/?#]+/, '/attestation/[id]') })} />
            <SpeedInsights beforeSend={(event) => (isAnalyticsOff() ? null : event)} />
          </ProgressProvider>
        </EnvironmentProvider>
      </AuthProvider>
    </Sentry.ErrorBoundary>
    </HelmetProvider>
  );
}
