import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { Terminal, ArrowLeft, Shield, ArrowUp } from 'lucide-react';
import { Button } from './ui/button';
import { AnalyticsOptOut } from './AnalyticsOptOut';
import { usePageSEO } from '../hooks/useLessonSEO';
import { useLocale } from '../i18n/locale';
import { localizePath } from '../i18n/paths';
import { PRIVACY_COPY } from '../i18n/privacy';
import { useAlternates } from '../i18n/useAlternates';
import { LanguageSwitch } from '../i18n/LanguageSwitch';

/**
 * @component PrivacyPolicy
 * @description Politique de confidentialité (RGPD belge/européen).
 * Usage anonyme sans collecte ; compte optionnel (Supabase Auth) = données
 * personnelles collectées, décrites aux §2 et §3.
 */
export function PrivacyPolicy() {
  const navigate = useNavigate();
  const locale = useLocale();
  const t = PRIVACY_COPY[locale];
  const [showScrollTop, setShowScrollTop] = useState(false);
  usePageSEO({
    ...t.seo,
    path: localizePath('/privacy', locale),
  });
  useAlternates('/privacy');

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 600);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // The page is loaded on demand, after the browser looked for the anchor (/privacy#analytics).
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView();
  }, []);

  const items = (list: React.ReactNode[]) => list.map((item, i) => <li key={i}>{item}</li>);

  return (
    <div lang={locale} className="min-h-dvh bg-[var(--github-bg)] text-[var(--github-text-primary)]">
      {/* Nav */}
      <nav className="border-b border-[var(--github-border-primary)]/50 px-6 pb-4 pt-[max(1rem,var(--inset-top))] flex items-center justify-between max-w-4xl mx-auto">
        <div className="flex items-center gap-2.5">
          <Terminal size={18} className="text-emerald-400" />
          <span className="font-mono text-sm text-[var(--github-text-primary)]">Terminal Learning</span>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="nav-link"
            size="link-inline"
            onClick={() => navigate(localizePath('/', locale))}
            className="text-sm gap-2"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            {t.back}
          </Button>
          <LanguageSwitch />
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-6 py-12">
        <div className="flex items-center gap-3 mb-8">
          <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
            <Shield size={20} className="text-emerald-400" />
          </div>
          <div>
            <h1 className="tl-display tl-display-lit text-2xl sm:text-3xl font-semibold">{t.title}</h1>
            <p className="text-[var(--github-text-secondary)] text-sm">{t.updated}</p>
          </div>
        </div>

        <div className="space-y-8 text-[var(--github-text-secondary)] leading-relaxed">

          <section>
            <h2 className="text-lg font-semibold text-[var(--github-text-primary)] mb-3">{t.s1.title}</h2>
            <p>{t.s1.body}</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[var(--github-text-primary)] mb-3">{t.s2.title}</h2>
            <p className="mb-3">{t.s2.lead}</p>
            <h3 className="text-[var(--github-text-primary)] font-medium mb-2">{t.s2.anonTitle}</h3>
            <ul className="list-disc list-inside space-y-2 ml-2 mb-4">{items(t.s2.anon)}</ul>
            <h3 className="text-[var(--github-text-primary)] font-medium mb-2">{t.s2.accountTitle}</h3>
            <p className="text-sm mb-2">{t.s2.accountLead}</p>
            <ul className="list-disc list-inside space-y-2 ml-2">{items(t.s2.account)}</ul>
            <div className="mt-4 p-4 rounded-lg border border-[var(--github-border-primary)] bg-[var(--github-border-secondary)]">
              <h3 className="text-[var(--github-text-primary)] font-medium mb-2">{t.s2.classesTitle}</h3>
              <p className="text-sm">{t.s2.classes}</p>
              <p className="text-sm mt-2">{t.s2.teacherRequest}</p>
            </div>
            <div className="mt-4 p-4 rounded-lg border border-[var(--github-border-primary)] bg-[var(--github-border-secondary)]">
              <h3 className="text-[var(--github-text-primary)] font-medium mb-2">{t.s2.minorsTitle}</h3>
              <p className="text-sm">{t.s2.minors}</p>
            </div>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[var(--github-text-primary)] mb-3">{t.s3.title}</h2>

            <div className="space-y-4">
              <div className="p-4 rounded-lg border border-[var(--github-border-primary)] bg-[var(--github-border-secondary)]">
                <h3 className="text-[var(--github-text-primary)] font-medium mb-2">{t.s3.vercelTitle}</h3>
                <p className="text-sm">{t.s3.vercel}</p>
              </div>

              <div className="p-4 rounded-lg border border-[var(--github-border-primary)] bg-[var(--github-border-secondary)]">
                <h3 className="text-[var(--github-text-primary)] font-medium mb-2">{t.s3.supabaseTitle}</h3>
                <p className="text-sm">{t.s3.supabase}</p>
              </div>

              <div className="p-4 rounded-lg border border-[var(--github-border-primary)] bg-[var(--github-border-secondary)]">
                <h3 className="text-[var(--github-text-primary)] font-medium mb-2">{t.s3.supportTitle}</h3>
                <p className="text-sm">{t.s3.support}</p>
              </div>

              <div id="analytics" className="scroll-mt-24 p-4 rounded-lg border border-[var(--github-border-primary)] bg-[var(--github-border-secondary)]">
                <h3 className="text-[var(--github-text-primary)] font-medium mb-2">{t.s3.analyticsTitle}</h3>
                <p className="text-sm">{t.s3.analytics}</p>
                <AnalyticsOptOut copy={t.s3.optOut} />
              </div>

            </div>
          </section>

          <section id="ai-processing" className="scroll-mt-24">
            <h2 className="text-lg font-semibold text-[var(--github-text-primary)] mb-3">{t.s4.title}</h2>
            <p className="mb-3">{t.s4.intro}</p>
            <p className="mb-3 text-sm">{t.s4.aiAct}</p>

            <div className="space-y-4">
              <div className="p-4 rounded-lg border border-[var(--github-border-primary)] bg-[var(--github-border-secondary)]">
                <h3 className="text-[var(--github-text-primary)] font-medium mb-2">{t.s4.archTitle}</h3>
                <p className="text-sm">{t.s4.arch}</p>
              </div>

              <div className="p-4 rounded-lg border border-[var(--github-border-primary)] bg-[var(--github-border-secondary)]">
                <h3 className="text-[var(--github-text-primary)] font-medium mb-2">{t.s4.sentTitle}</h3>
                <ul className="list-disc list-inside space-y-1 text-sm ml-2">{items(t.s4.sent)}</ul>
              </div>

              <div className="p-4 rounded-lg border border-[var(--github-border-primary)] bg-[var(--github-border-secondary)]">
                <h3 className="text-[var(--github-text-primary)] font-medium mb-2">{t.s4.notSentTitle}</h3>
                <ul className="list-disc list-inside space-y-1 text-sm ml-2">{items(t.s4.notSent)}</ul>
              </div>

              <div className="p-4 rounded-lg border border-[var(--github-border-primary)] bg-[var(--github-border-secondary)]">
                <h3 className="text-[var(--github-text-primary)] font-medium mb-2">{t.s4.keyTitle}</h3>
                <p className="text-sm mb-2">{t.s4.keyLead}</p>
                <ul className="list-disc list-inside space-y-1 text-sm ml-2">{items(t.s4.key)}</ul>
                <h4 className="text-[var(--github-text-primary)] font-medium mt-4 mb-2 text-sm">{t.s4.threatTitle}</h4>
                <p className="text-sm mb-2">{t.s4.threatLead}</p>
                <ul className="list-disc list-inside space-y-1 text-sm ml-2">{items(t.s4.threats)}</ul>
              </div>

              <div className="p-4 rounded-lg border border-[var(--github-border-primary)] bg-[var(--github-border-secondary)]">
                <h3 className="text-[var(--github-text-primary)] font-medium mb-2">{t.s4.consentTitle}</h3>
                <p className="text-sm">{t.s4.consent}</p>
              </div>

              <div className="p-4 rounded-lg border border-[var(--github-border-primary)] bg-[var(--github-border-secondary)]">
                <h3 className="text-[var(--github-text-primary)] font-medium mb-2">{t.s4.providersTitle}</h3>
                <p className="text-sm mb-2">{t.s4.providersLead}</p>
                <ul className="list-disc list-inside space-y-1 text-sm ml-2">{items(t.s4.providers)}</ul>
                <p className="text-sm mt-3">{t.s4.tip}</p>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[var(--github-text-primary)] mb-3">{t.s5.title}</h2>
            <p>{t.s5.body}</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[var(--github-text-primary)] mb-3">{t.s6.title}</h2>
            <p className="mb-3">{t.s6.lead}</p>
            <ul className="list-disc list-inside space-y-2 ml-2">{items(t.s6.rights)}</ul>
            <p className="mt-3 text-sm">{t.s6.account}</p>
            <p className="mt-3">{t.s6.contact}</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[var(--github-text-primary)] mb-3">{t.s7.title}</h2>
            <p>{t.s7.body}</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-[var(--github-text-primary)] mb-3">{t.s8.title}</h2>
            <p>{t.s8.body}</p>
          </section>
        </div>
      </main>

      <footer className="border-t border-[var(--github-border-primary)]/50 px-6 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center text-[var(--github-text-secondary)] text-sm">
        <span className="font-mono">Terminal Learning</span>{t.footer}
      </footer>

      {/* ── SCROLL TO TOP ───────────────────────────────────────── */}
      {showScrollTop && (
        <Button
          variant="floating"
          size="icon-round"
          onClick={() => {
            const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
          }}
          aria-label={t.scrollTop}
          className="fixed right-6 bottom-[max(1.5rem,env(safe-area-inset-bottom))] z-50 w-11 h-11 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
        >
          <ArrowUp size={18} aria-hidden="true" />
        </Button>
      )}
    </div>
  );
}
