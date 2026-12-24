import { useState, useEffect, Suspense, type CSSProperties, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { lazyWithRetry } from '../lib/lazyWithRetry';
import { FadeIn } from './landing/FadeIn';
import {
  Terminal, ChevronRight, BookOpen,
  CheckCircle2, Zap, Clock, Star, Heart,
  Compass, Monitor, LogIn, Share2, Check, Download, ArrowUp, GraduationCap,
  ArrowRight,
} from 'lucide-react';
import { Github } from '@/app/components/icons/GithubIcon';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useLandingAlternates } from '../hooks/useLandingAlternates';
import { TerminalPreview } from './landing/TerminalPreview';
import { ENV_GLOW } from './landing/envGlow';
import { usePointerSpotlight } from './landing/usePointerSpotlight';
import { useAuth } from '../context/AuthContext';
import { useProgress } from '../context/ProgressContext';
import { Button } from './ui/button';
import { Badge } from './ui/badge';

// THI-118 — defer non-critical chunks to keep the landing critical path lean.
// UserMenu only renders for logged-in users (minority of landing visitors);
// LoginModal / PWAInstallModal only mount after user interaction.
// lazyWithRetry (not bare lazy) so a stale chunk after a deploy auto-recovers
// instead of surfacing React Router's default error screen — see the
// `UserMenu-<hash>.js` "Failed to fetch dynamically imported module" report.
const UserMenu = lazyWithRetry(() => import('./auth/UserMenu').then((m) => ({ default: m.UserMenu })));
const LoginModal = lazyWithRetry(() => import('./auth/LoginModal').then((m) => ({ default: m.LoginModal })));
const PWAInstallModal = lazyWithRetry(() => import('./PWAInstallModal').then((m) => ({ default: m.PWAInstallModal })));
// The motion tour sits below the fold: its code and CSS load after the hero.
const Showreel = lazyWithRetry(() => import('./landing/Showreel').then((m) => ({ default: m.Showreel })));
import { useEnvironment, ENV_META, type SelectedEnvironment } from '../context/EnvironmentContext';
import { EnvIcon } from './EnvIcon';
import { TOTAL_LESSONS, TOTAL_COMMANDS, SUPPORTERS } from '../data/landingContent';
import { MODULE_ICONS } from '../data/moduleIcons';
import { LocaleProvider, type Locale } from '../i18n/locale';
import { CLASS_GUIDE_LINK, CLASS_GUIDE_PATH } from '../i18n/classGuideLink';
import { localizePath } from '../i18n/paths';
import { localizeCareerPath } from '../i18n/careerPaths';
import { useCareerPath } from '../lib/careerPathChoice';
import { LANDING_COPY, getLandingContent, getCareerPaths } from '../i18n/landing';
import { usePageSEO } from '../hooks/useLessonSEO';
import { PAGE_SEO } from '../data/pageSeo';
import { FIRST_LESSON_PATH, hasAnyProgress, hasStoredSession } from '../lib/firstLesson';

const ENVIRONMENTS: SelectedEnvironment[] = ['linux', 'macos', 'windows'];

/** Shared look of the links inside running text. */
const TEXT_LINK = 'text-emerald-400 hover:text-emerald-300 underline underline-offset-2 decoration-emerald-400/40 hover:decoration-emerald-300 transition-colors rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--github-bg)]';

/**
 * Every section opens the same way: a small label, the title, one sentence.
 * `lit` is for the sections the page wants noticed: the title picks up the colour of the chosen system.
 */
function SectionHeading({ eyebrow, title, id, align = 'center', lit = false, children }: {
  eyebrow: string;
  title: ReactNode;
  id?: string;
  align?: 'center' | 'left';
  lit?: boolean;
  children?: ReactNode;
}) {
  const centered = align === 'center';
  return (
    <div className={centered ? 'text-center mb-10 md:mb-12' : 'mb-8'}>
      <p className="text-xs font-mono uppercase tracking-widest text-emerald-400 mb-3">{eyebrow}</p>
      <h2 id={id} className={`tl-display ${lit ? 'tl-display-lit ' : ''}text-3xl md:text-4xl font-bold leading-tight mb-3`}>{title}</h2>
      {children && (
        <p className={`text-[var(--github-text-secondary)] text-base md:text-lg leading-relaxed text-pretty ${centered ? 'max-w-2xl mx-auto' : 'max-w-xl'}`}>
          {children}
        </p>
      )}
    </div>
  );
}

// ── Component ────────────────────────────────────────────────────────────────

/**
 * Head tags of the home page. index.html already carries the French ones, but a
 * visitor can come from a page served with its own head (certificate, invitation).
 */
function HomeHead({ locale }: { locale: Locale }) {
  // The language of the document belongs to EnglishRoutes, the parent of every /en page.
  usePageSEO(locale === 'en' ? PAGE_SEO.en : PAGE_SEO.home);
  return null;
}

/** The English home page at "/en": the same page, in English. */
export function EnglishLanding() {
  return <Landing locale="en" />;
}

/** Landing page — public entry point at "/" ("/en" in English) */
export function Landing({ locale = 'fr' }: { locale?: Locale }) {
  const t = LANDING_COPY[locale];
  const followedPath = useCareerPath();
  const {
    FEATURES, ROADMAP_AVAILABLE, ROADMAP_IN_PROGRESS, ROADMAP_PLANNED,
    TRUST_BADGES, LEVEL_BADGE, STATS, ENV_LEVELS, MODULE_PREVIEWS, FOR_TEACHERS,
  } = getLandingContent(locale);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { progress, syncStatus } = useProgress();
  const [loginOpen, setLoginOpen] = useState(false);
  const { selectedEnv, setEnvironment } = useEnvironment();
  const [shared, setShared] = useState(false);
  const { isInstalled } = usePWAInstall();
  const [showPWAModal, setShowPWAModal] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();

  useLandingAlternates();

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 600);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // THI-235 Sprint 2.A étape 2.bis — open LoginModal automatically when a
  // guest is redirected here from a role-gated route (RequireRole/RequireAuth
  // fallback `Se connecter` button). The intended destination is stored in
  // sessionStorage (`auth_return_to`) and consumed by AuthCallback post-login.
  // We immediately strip the query param to keep the URL clean + avoid the
  // modal reopening on history.back navigation.
  // security-auditor M1 fix : the cleanup runs whenever the param is present,
  // even for already-authenticated users — keeps the URL clean rather than
  // leaving `?login=open` stuck in the address bar.
  useEffect(() => {
    if (searchParams.get('login') !== 'open') return;
    // Synchronous setState within an effect is acceptable here because it
    // runs once per query-param transition and is bracketed by setSearchParams
    // which also schedules its own batched update (no cascading renders).
    /* eslint-disable react-hooks/set-state-in-effect -- intentional one-shot trigger on query param entry */
    if (!user) {
      setLoginOpen(true);
    }
    const next = new URLSearchParams(searchParams);
    next.delete('login');
    setSearchParams(next, { replace: true });
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [searchParams, setSearchParams, user]);

  const handleShare = async () => {
    const url = t.share.url;
    const text = t.share.text(MODULE_PREVIEWS.length);
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Terminal Learning', text, url });
      } catch {
        // user cancelled — no action needed
      }
    } else {
      await navigator.clipboard.writeText(url);
      setShared(true);
      setTimeout(() => setShared(false), 2000);
    }
  };

  // A newcomer opens the first lesson at once; anyone with progress, a career path or an account finds their dashboard.
  const isNewcomer = !user && !hasStoredSession() && !followedPath && !hasAnyProgress(progress);
  const startPath = localizePath(isNewcomer ? FIRST_LESSON_PATH : '/app', locale);

  const envMeta = ENV_META[selectedEnv];
  const envIndex = ENVIRONMENTS.indexOf(selectedEnv);
  const moduleCount = MODULE_PREVIEWS.length;
  const careerPaths = getCareerPaths(locale);
  const onModulesPointerMove = usePointerSpotlight<HTMLDivElement>('.tl-module');

  return (
    <LocaleProvider locale={locale}>
    <HomeHead locale={locale} />
    <div
      lang={locale}
      className="tl-page min-h-dvh bg-[var(--github-bg)] text-[var(--github-text-primary)]"
      style={{ '--env-glow': ENV_GLOW[selectedEnv] } as CSSProperties}
    >
      {/* Mount LoginModal only after the user opens it — keeps the lazy
          chunk out of the landing critical path (THI-118). */}
      {loginOpen && (
        <Suspense fallback={null}>
          <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />
        </Suspense>
      )}

      {/* ── NAV ─────────────────────────────────────────────────── */}
      {/* THI-152 brick 7bis: pt-[max(1rem,var(--inset-top))]
          shifts the nav (Terminal logo + GitHub + Login + "Commencer →")
          below the iOS status bar and its edge blur in PWA standalone mode
          (Add to Home Screen; --inset-top in theme.css). On Safari classic
          mobile and on desktop, it resolves to 0 → max(1rem, 0) = 1rem
          (= py-4 baseline, no regression).
          Layout.tsx already handles its own mobile top bar via the flex-1
          wrapper safe-area paddings (mini-PR 7/9), but Landing does NOT
          use Layout — it has its own nav, hence this dedicated fix.
          The bar scrolls away with the page: `overflow-x: hidden` on both html and
          body (theme.css, THI-149 guard) makes body the scroll container of any
          `position: sticky`, so a sticky bar would never stick here. */}
      <header className="border-b border-[var(--github-border-secondary)]">
      <nav className="px-4 sm:px-6 pb-4 md:pb-3 pt-[max(1rem,var(--inset-top))] md:pt-[max(0.75rem,var(--inset-top))] flex items-center justify-between max-w-6xl mx-auto">
        <div className="flex items-center gap-2 shrink-0">
          <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
            <Terminal size={18} className="text-emerald-400" aria-hidden="true" />
          </div>
          <span className="font-mono text-[var(--github-text-heading)] text-sm hidden sm:block whitespace-nowrap">Terminal Learning</span>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <Button asChild variant="nav-link" size="link-inline" className="hidden md:inline-flex text-sm mr-2">
            <Link to={localizePath('/parcours', locale)}>{t.nav.paths}</Link>
          </Button>
          {/* Sourcery #248 fixup: use TL design system variant (tl-icon-ghost + icon-lg = 44×44 built-in) via asChild, NOT shadcn ghost+icon which uses default ring-ring/50 tokens incompatible with TL emerald focus rings. Negative margin preserves visual spacing unchanged. */}
          <Button
            asChild
            variant="tl-icon-ghost"
            size="icon-lg"
            className="-m-2.5"
          >
            <a
              href="https://github.com/thierryvm/TerminalLearning"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t.nav.githubAria}
            >
              <Github size={18} aria-hidden="true" />
            </a>
          </Button>
          <Button asChild variant="nav-link" size="link-inline" className="text-sm font-mono font-normal min-h-11 min-w-11 justify-center sm:min-h-8 sm:min-w-8 sm:h-auto">
            <Link to={t.nav.switchTo.to} hrefLang={t.nav.switchTo.lang} lang={t.nav.switchTo.lang} aria-label={t.nav.switchTo.aria}>
              {t.nav.switchTo.label}
            </Link>
          </Button>
          {user ? (
            <Suspense fallback={null}>
              <UserMenu syncStatus={syncStatus} variant="compact" />
            </Suspense>
          ) : (
            <Button
              variant="nav-link"
              size="link-inline"
              onClick={() => setLoginOpen(true)}
              aria-label={t.nav.login}
              className="gap-1.5 text-sm font-mono font-normal min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 sm:h-auto"
            >
              <LogIn size={18} className="sm:hidden" aria-hidden="true" />
              <span className="hidden sm:inline">{t.nav.login}</span>
            </Button>
          )}
          {/* A real link: it already works in the served HTML, before React starts. */}
          <Button asChild variant="emerald-nav" size="nav-pill" className="group gap-1 sm:gap-1.5 shrink-0">
            <Link to={startPath}>
              {t.nav.start} <ChevronRight size={14} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </nav>
      </header>

      <main>
      {/* ── HERO ────────────────────────────────────────────────── */}
      <section className="relative max-w-6xl mx-auto px-6 pt-14 md:pt-20 pb-16 text-center">
        {/* One soft light behind the title. No pattern, nothing that moves. */}
        <div className="hero-glow absolute inset-0 pointer-events-none" aria-hidden="true" />

        {/* Hero content — no JS animation so the h1 (LCP element) is visible on first paint */}
        <div className="relative">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-xs font-mono mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
            {t.hero.badge}
          </span>

          <h1 className="tl-display text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold leading-[1.08] mb-5">
            {t.hero.titleStart}{' '}
            <span className="text-emerald-400 whitespace-nowrap">
              {t.hero.titleAccent}
              <span className="tl-caret" aria-hidden="true" />
            </span>
          </h1>

          <p className="text-[var(--github-text-secondary)] text-lg md:text-xl max-w-2xl mx-auto mb-8 leading-relaxed text-balance">
            {t.hero.lead(TOTAL_LESSONS, TOTAL_COMMANDS)}
          </p>

          {/* CTAs — right under the promise, so the way in is on the first screen, phone included */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 mb-12 md:mb-14">
            <Button asChild variant="emerald" size="cta-hero" className="group px-5 sm:px-8 shadow-lg shadow-emerald-500/20">
              <Link to={startPath} aria-label={t.hero.ctaAria}>
                {/* Under 360 px the label alone fills the button: the two icons would be pushed against its edges. */}
                <Terminal size={18} className="max-[359px]:hidden" aria-hidden="true" />
                {t.hero.cta}
                <ChevronRight size={16} className="max-[359px]:hidden transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="ghost-gh" size="cta-hero" className="px-5 sm:px-8 font-medium">
              <Link to={localizePath('/parcours', locale)}>
                <Compass size={17} aria-hidden="true" />
                {t.hero.careerCta}
              </Link>
            </Button>
          </div>

          {/* ── Environment selector ─────────────────────────────── */}
          <div className="mb-10">
            <p className="text-[var(--github-text-secondary)] text-xs font-mono mb-3 uppercase tracking-widest">
              {t.hero.envTitle}
            </p>
            <div className="flex justify-center mb-6">
            <div className="tl-card inline-flex items-center gap-1 p-1 rounded-xl">
              <div className="relative grid grid-cols-3">
                {/* The highlight slides from one system to the next and takes its colour. */}
                <span
                  aria-hidden="true"
                  className={`absolute inset-y-0 left-0 w-1/3 rounded-lg border transition-[transform,background-color,border-color] duration-300 ease-out ${envMeta.bgColor} ${envMeta.borderColor}`}
                  style={{ transform: `translateX(${envIndex * 100}%)` }}
                />
                {ENVIRONMENTS.map((envId) => {
                  const meta = ENV_META[envId];
                  const active = selectedEnv === envId;
                  return (
                    <button
                      key={envId}
                      type="button"
                      onClick={() => setEnvironment(envId)}
                      className={`relative flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-5 py-2 min-h-11 min-w-[92px] sm:min-w-[116px] rounded-lg text-xs sm:text-sm font-medium transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 ${
                        active
                          ? meta.color
                          : 'text-[var(--github-text-secondary)] hover:text-[var(--github-text-primary)]'
                      }`}
                      aria-pressed={active}
                    >
                      <EnvIcon envId={envId} size={14} />
                      {meta.label}
                    </button>
                  );
                })}
              </div>
              {/* WSL — future only. Hidden on phones, where the three live systems take the full row. */}
              <span
                className="hidden sm:flex items-center gap-2 px-4 py-2 min-h-11 rounded-lg text-sm text-[var(--github-subtle)] cursor-not-allowed"
                title={t.hero.wslTitle}
                aria-disabled="true"
              >
                <Monitor size={14} aria-hidden="true" />
                WSL
                <span className="text-xs font-mono bg-[var(--github-border-secondary)] px-1.5 py-0.5 rounded text-[var(--github-text-secondary)]">{t.hero.soon}</span>
              </span>
            </div>
            </div>

            {/* Terminal preview — the product itself, in the chosen system */}
            <TerminalPreview />

            {/* ── 3 levels per environment ──────────────────────── */}
            <div
              key={selectedEnv}
              className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-4 text-left max-w-5xl mx-auto animate-fade-in-up"
            >
              {ENV_LEVELS[selectedEnv].map((lvl) => (
                <div key={lvl.level} className="tl-card rounded-xl p-5">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-mono text-[var(--github-text-secondary)]">
                      {t.hero.level(lvl.level)}
                    </span>
                    {/* Three bars, as many lit as the level: one colour says "further", not "something else". */}
                    <span className="flex items-end gap-[3px]" aria-hidden="true">
                      {[1, 2, 3].map((bar) => (
                        <span
                          key={bar}
                          className={`w-1 rounded-[1px] ${bar <= lvl.level ? 'bg-emerald-400' : 'bg-[var(--github-border-primary)]'}`}
                          style={{ height: 3 + bar * 3 }}
                        />
                      ))}
                    </span>
                  </div>
                  <div className="text-base font-semibold text-[var(--github-text-heading)] mb-1.5">{lvl.label}</div>
                  <div className="text-[var(--github-text-secondary)] text-sm mb-4 leading-relaxed">{lvl.description}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {lvl.commands.map((cmd) => (
                      <code
                        key={cmd}
                        className="text-xs font-mono px-1.5 py-0.5 rounded bg-[var(--github-bg)] text-[var(--github-text-primary)] border border-[var(--github-border-secondary)]"
                      >
                        {cmd}
                      </code>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Secondary actions */}
          <div className="flex flex-wrap gap-2 sm:gap-3 items-center justify-center [&>button]:min-h-11 [&>button]:px-4 sm:[&>button]:px-6">
            <Button
              variant="ghost-gh"
              size="cta-pill"
              onClick={() => document.getElementById('roadmap')?.scrollIntoView({ behavior: 'smooth' })}
            >
              <Compass size={15} aria-hidden="true" />
              {t.hero.roadmap}
            </Button>

            <Button
              variant="ghost-gh-neutral"
              size="cta-pill"
              onClick={handleShare}
              aria-label={t.hero.shareAria}
            >
              {shared ? (
                <>
                  <Check size={15} className="text-emerald-400" aria-hidden="true" />
                  <span className="text-emerald-400">{t.hero.copied}</span>
                </>
              ) : (
                <>
                  <Share2 size={15} aria-hidden="true" />
                  {t.hero.share}
                </>
              )}
            </Button>

            {!isInstalled && (
              <Button
                variant="ghost-gh"
                size="cta-pill"
                onClick={() => setShowPWAModal(true)}
              >
                <Download size={15} aria-hidden="true" />
                {t.hero.install}
              </Button>
            )}
          </div>
        </div>
      </section>

      {showPWAModal && (
        <Suspense fallback={null}>
          <PWAInstallModal onClose={() => setShowPWAModal(false)} />
        </Suspense>
      )}

      {/* ── STATS + TRUST ───────────────────────────────────────── */}
      <section className="max-w-6xl mx-auto px-6 py-10">
        {/* One band, four figures: the hairlines are the gaps of the grid. The figures are set in
            Inter, and the two mono links of the nav in the regular weight, so the page asks for
            one weight of the mono font instead of three. */}
        <FadeIn>
          {/* The rounded clip sits on a child: WebKit can mis-clip the corners of an element it is animating. */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-px rounded-2xl overflow-hidden border border-[var(--github-border-secondary)] bg-[var(--github-border-secondary)]">
            {STATS.map((stat) => (
              <div key={stat.label} className="flex flex-col items-center gap-1 px-4 py-6 md:py-7 bg-[var(--github-bg-tertiary)]">
                <span className="text-3xl md:text-4xl font-semibold tracking-tight tabular-nums text-[var(--github-text-heading)]">{stat.value}</span>
                <span className="text-[var(--github-text-secondary)] text-sm">{stat.label}</span>
              </div>
            ))}
          </div>
        </FadeIn>

        <div className="mt-6 flex flex-wrap gap-2.5 justify-center">
          {TRUST_BADGES.map((badge, i) => {
            const Icon = badge.icon;
            const pill = (
              <FadeIn as="span" delay={i * 70} className="inline-flex">
                <Badge variant="pill-muted" className="text-xs [&>svg]:size-[13px]">
                  <Icon aria-hidden="true" />
                  {badge.label}
                </Badge>
              </FadeIn>
            );

            if (badge.href) {
              return (
                <a
                  key={badge.label}
                  href={badge.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={badge.label}
                  className="hover:opacity-80 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 rounded-full"
                >
                  {pill}
                </a>
              );
            }
            return <span key={badge.label}>{pill}</span>;
          })}
        </div>
      </section>

      {/* ── SHOWREEL ────────────────────────────────────────────── */}
      <section
        id="apercu"
        aria-labelledby="apercu-title"
        className="max-w-6xl mx-auto px-6 py-16 md:py-20"
      >
        <FadeIn direction="none">
          <SectionHeading eyebrow={t.showreel.eyebrow} title={t.showreel.title} id="apercu-title">
            {t.showreel.lead}
          </SectionHeading>
        </FadeIn>
        {/* Same height as the stage, so nothing below moves when it loads. */}
        <Suspense fallback={<div className="h-[40rem] sm:h-[33rem] lg:h-[26.25rem]" aria-hidden="true" />}>
          <Showreel />
        </Suspense>
      </section>

      {/* ── MODULE PREVIEW ──────────────────────────────────────── */}
      <section className="tl-lit max-w-6xl mx-auto px-6 py-16 md:py-20">
        <div className="tl-lit-glow" aria-hidden="true" />
        <FadeIn direction="none">
          <SectionHeading eyebrow={t.modules.eyebrow} title={t.modules.title(moduleCount)} lit>
            {t.modules.lead}
          </SectionHeading>

          <div
            onPointerMove={onModulesPointerMove}
            className="tl-modules grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4"
          >
            {MODULE_PREVIEWS.map((mod, i) => {
              const Icon = MODULE_ICONS[mod.iconName] ?? BookOpen;
              const levelBadge = LEVEL_BADGE[mod.level ?? 1] ?? LEVEL_BADGE[1];
              // The last card widens to close the row, whatever the number of modules.
              const isLast = i === moduleCount - 1;
              const closeRow = isLast
                ? `${moduleCount % 2 === 1 ? 'sm:col-span-2' : ''} ${
                    moduleCount % 3 === 2 ? 'lg:col-span-2' : moduleCount % 3 === 1 ? 'lg:col-span-3' : 'lg:col-span-1'
                  }`
                : '';
              return (
                <FadeIn key={mod.id} delay={i * 50} className={closeRow}>
                  <Link
                    to={localizePath(`/app/learn/${mod.id}/${mod.firstLessonId}`, locale)}
                    aria-label={t.modules.cardAria(mod.title, mod.description)}
                    className="tl-card tl-card-link tl-module block h-full rounded-xl p-4 sm:p-5 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
                    style={{ '--tl-accent': mod.color } as CSSProperties}
                  >
                    <div className="flex items-center gap-3">
                      <div className="tl-module-icon p-2 rounded-lg shrink-0">
                        <Icon size={16} aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[var(--github-text-secondary)] text-xs font-mono mb-0.5">
                          {t.modules.number(i + 1)} · {levelBadge.label}
                        </p>
                        <h3 className="text-[var(--github-text-heading)] font-semibold text-base leading-snug">{mod.title}</h3>
                      </div>
                      <ArrowRight size={16} className="tl-module-arrow shrink-0" aria-hidden="true" />
                    </div>
                    {/* On a phone the description stays in the link's name only: twelve full cards made the page endless. */}
                    <p className="hidden sm:block mt-3 text-[var(--github-text-secondary)] text-sm leading-relaxed">{mod.description}</p>
                    <p className="mt-1.5 sm:mt-3 pl-[2.875rem] sm:pl-0 flex items-center gap-1.5 text-emerald-400 text-xs">
                      <CheckCircle2 size={11} className="hidden sm:block" aria-hidden="true" />
                      {t.modules.lessons(mod.lessonCount)}
                    </p>
                  </Link>
                </FadeIn>
              );
            })}
          </div>

          <p className="mt-8 text-center text-[var(--github-text-secondary)] text-sm">
            {t.modules.included(moduleCount)}
          </p>
        </FadeIn>
      </section>

      {/* ── CAREER PATHS ────────────────────────────────────────── */}
      <section
        id="parcours"
        aria-labelledby="parcours-title"
        className="tl-lit border-y border-[var(--github-border-secondary)] bg-[var(--github-bg-secondary)]"
      >
        <div className="tl-lit-glow" aria-hidden="true" />
        <div className="max-w-6xl mx-auto px-6 py-16 md:py-20 grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-8 lg:gap-16 items-start">
          <FadeIn direction="none">
            <SectionHeading eyebrow={t.careers.eyebrow} title={t.careers.title} id="parcours-title" align="left" lit>
              {t.careers.lead}
            </SectionHeading>
            {followedPath ? (
              <p className="text-sm text-[var(--github-text-secondary)]">
                {t.modules.careerFollowing}{' '}
                <Link to={localizePath(`/parcours/${followedPath.slug}`, locale)} className={`inline-flex items-center min-h-11 font-medium ${TEXT_LINK}`}>
                  {localizeCareerPath(followedPath, locale).title}
                </Link>
                {' · '}
                <Link to={localizePath('/parcours', locale)} className={`inline-flex items-center min-h-11 ${TEXT_LINK}`}>
                  {t.modules.careerOthers}
                </Link>
              </p>
            ) : (
              <Link to={localizePath('/parcours', locale)} className={`inline-flex items-center gap-1.5 min-h-11 text-sm font-medium ${TEXT_LINK}`}>
                {t.modules.careerLink}
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            )}
          </FadeIn>

          <FadeIn>
            {/* A route with numbered stops: the rail and the stops are decoration, the links are the list. */}
            <ul className="tl-card tl-halo rounded-2xl divide-y divide-[var(--github-border-secondary)] overflow-hidden">
              {careerPaths.map((path, i) => (
                <li key={path.slug}>
                  <Link
                    to={localizePath(`/parcours/${path.slug}`, locale)}
                    data-followed={followedPath?.slug === path.slug ? 'true' : undefined}
                    className="tl-stop flex items-center gap-3 sm:gap-4 px-4 sm:px-5 py-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500/60"
                    style={{ '--i': i } as CSSProperties}
                  >
                    <span className="tl-stop-node" aria-hidden="true">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[var(--github-text-heading)] font-medium">{path.title}</span>
                      <span className="block text-[var(--github-text-secondary)] text-sm leading-relaxed">{path.audience}</span>
                    </span>
                    <ArrowRight size={16} className="tl-stop-arrow shrink-0" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </FadeIn>
        </div>
      </section>

      {/* ── FEATURES ────────────────────────────────────────────── */}
      <section className="max-w-6xl mx-auto px-6 py-16 md:py-20">
        <FadeIn direction="none">
          <SectionHeading eyebrow={t.features.eyebrow} title={t.features.title}>
            {t.features.lead}
          </SectionHeading>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {FEATURES.map((f, i) => {
              const Icon = f.icon;
              return (
                <FadeIn key={f.title} delay={i * 80} className="tl-card rounded-xl p-5 sm:p-6">
                  <div className="flex items-start gap-4">
                    <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 shrink-0">
                      <Icon size={18} className="text-emerald-400" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="text-[var(--github-text-heading)] font-semibold text-base mb-1">{f.title}</h3>
                      <p className="text-[var(--github-text-secondary)] text-sm leading-relaxed">{f.description}</p>
                    </div>
                  </div>
                </FadeIn>
              );
            })}
          </div>
        </FadeIn>
      </section>

      {/* ── TEACHERS ────────────────────────────────────────────── */}
      <section
        id="enseignants"
        aria-labelledby="enseignants-title"
        className="max-w-6xl mx-auto px-6 pb-16 md:pb-20"
      >
        <FadeIn direction="none">
          <div className="tl-card rounded-2xl p-6 md:p-10">
            <div className="flex items-center gap-2 mb-3 text-emerald-400 text-xs font-mono uppercase tracking-widest">
              <GraduationCap size={15} aria-hidden="true" />
              {t.teachers.eyebrow}
            </div>
            <h2 id="enseignants-title" className="tl-display text-2xl md:text-3xl font-bold leading-tight mb-3">
              {t.teachers.title}
            </h2>
            <p className="text-[var(--github-text-secondary)] mb-8 max-w-2xl text-base md:text-lg leading-relaxed">
              {t.teachers.lead}
            </p>
            <ul className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              {FOR_TEACHERS.map((item) => (
                <li key={item.title} className="flex gap-3">
                  {/* A tick only for what a class can use today; what is coming gets a clock. */}
                  {item.soon ? (
                    <Clock size={16} className="text-[var(--github-text-secondary)] mt-0.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 size={16} className="text-emerald-400 mt-0.5 shrink-0" aria-hidden="true" />
                  )}
                  <div>
                    <h3 className="text-[var(--github-text-heading)] font-medium text-sm mb-1">{item.title}</h3>
                    <p className="text-[var(--github-text-secondary)] text-sm leading-relaxed">{item.description}</p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
              <Button variant="emerald-nav" size="cta-pill-sm" onClick={() => navigate(localizePath('/app', locale))} className="group gap-1.5 self-start min-h-11">
                {t.teachers.cta} <ChevronRight size={14} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Button>
              <p className="text-[var(--github-text-secondary)] text-sm">
                {t.teachers.note}{' '}
                <Link to={localizePath(CLASS_GUIDE_PATH, locale)} className={TEXT_LINK}>{CLASS_GUIDE_LINK[locale]}</Link>.
              </p>
            </div>
          </div>
        </FadeIn>
      </section>

      {/* ── ROADMAP ─────────────────────────────────────────────── */}
      <section id="roadmap" className="max-w-6xl mx-auto px-6 py-16 md:py-20 scroll-mt-20 border-t border-[var(--github-border-secondary)]">
        <FadeIn direction="none">
          <SectionHeading eyebrow={t.roadmap.eyebrow} title={t.roadmap.title}>
            {t.roadmap.leadStart}{' '}
            <Link to={localizePath('/changelog', locale)} className={TEXT_LINK}>{t.roadmap.changelog}</Link>.
          </SectionHeading>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Available */}
            <div className="tl-card rounded-xl p-5 sm:p-6">
              <div className="flex items-center gap-2 mb-5 pb-4 border-b border-[var(--github-border-secondary)]">
                <CheckCircle2 size={16} className="text-emerald-400" aria-hidden="true" />
                <span className="text-[var(--github-text-heading)] text-sm font-semibold">{t.roadmap.available}</span>
                <span className="ml-auto text-xs px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-mono">live</span>
              </div>
              <div className="space-y-5">
                {ROADMAP_AVAILABLE.map((group) => (
                  <div key={group.group}>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--github-text-primary)] mb-2">
                      {group.group}
                    </h3>
                    <ul className="space-y-2">
                      {group.items.map((item) => (
                        <li key={item} className="flex items-start gap-2 text-sm text-[var(--github-text-secondary)] leading-snug">
                          <Check size={13} className="text-emerald-400 mt-0.5 shrink-0" aria-hidden="true" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            {/* In progress */}
            <div className="tl-card rounded-xl p-5 sm:p-6">
              <div className="flex items-center gap-2 mb-5 pb-4 border-b border-[var(--github-border-secondary)]">
                <span className="w-4 h-4 flex items-center justify-center shrink-0" aria-hidden="true">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-400 animate-pulse" />
                </span>
                <span className="text-[var(--github-text-heading)] text-sm font-semibold">{t.roadmap.inProgress}</span>
                <span className="ml-auto text-xs px-2 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 font-mono">beta</span>
              </div>
              <div className="space-y-5">
                {ROADMAP_IN_PROGRESS.map((group) => (
                  <div key={group.group}>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--github-text-primary)] mb-2">
                      {group.group}
                    </h3>
                    <ul className="space-y-2">
                      {group.items.map((item) => (
                        <li key={item} className="flex items-start gap-2 text-sm text-[var(--github-text-secondary)] leading-snug">
                          <Zap size={13} className="text-blue-400 mt-0.5 shrink-0" aria-hidden="true" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            {/* Planned */}
            <div className="tl-card rounded-xl p-5 sm:p-6">
              <div className="flex items-center gap-2 mb-5 pb-4 border-b border-[var(--github-border-secondary)]">
                <Clock size={16} className="text-[var(--github-text-secondary)]" aria-hidden="true" />
                <span className="text-[var(--github-text-heading)] text-sm font-semibold">{t.roadmap.later}</span>
              </div>
              <div className="space-y-5">
                {ROADMAP_PLANNED.map((group) => (
                  <div key={group.group}>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--github-text-primary)] mb-2">
                      {group.group}
                    </h3>
                    <ul className="space-y-2">
                      {group.items.map((item) => (
                        <li key={item} className="flex items-start gap-2 text-sm text-[var(--github-text-secondary)] leading-snug">
                          <span className="w-2.5 h-2.5 rounded-full border border-[var(--github-text-tertiary)] mt-1 shrink-0" aria-hidden="true" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </FadeIn>
      </section>

      {/* ── ABOUT ───────────────────────────────────────────────── */}
      <section className="max-w-3xl mx-auto px-6 py-16 md:py-20 border-t border-[var(--github-border-secondary)]">
        <FadeIn direction="none">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[var(--github-border-primary)] text-[var(--github-text-secondary)] text-xs font-mono mb-6">
            <Star size={12} className="text-amber-400" aria-hidden="true" />
            {t.about.badge}
          </div>
          <h2 className="tl-display text-3xl md:text-4xl font-bold leading-tight mb-5">{t.about.title}</h2>
          <p className="text-[var(--github-text-secondary)] text-base md:text-lg leading-relaxed mb-4">
            {t.about.p1Start}
            <strong className="text-[var(--github-text-heading)]">{t.about.p1Strong}</strong>{t.about.p1End}
          </p>
          <p className="text-[var(--github-text-secondary)] text-base md:text-lg leading-relaxed">
            {t.about.p2Start}{' '}
            <a
              href="https://github.com/thierryvm/TerminalLearning"
              target="_blank"
              rel="noopener noreferrer"
              className={TEXT_LINK}
            >
              {t.about.star}
            </a>
            ,{' '}
            <a
              href="https://github.com/thierryvm/TerminalLearning/issues"
              target="_blank"
              rel="noopener noreferrer"
              className={TEXT_LINK}
            >
              {t.about.bug}
            </a>
            {' '}{t.about.p2End}
          </p>
        </FadeIn>
      </section>

      {/* ── HALL OF FAME ────────────────────────────────────────── */}
      {SUPPORTERS.length > 0 && (
        <section className="max-w-6xl mx-auto px-6 py-16 border-t border-[var(--github-border-secondary)]">
          <h2 className="tl-display text-2xl font-bold mb-8">Hall of Fame</h2>
          <div className="flex flex-wrap gap-2">
            {SUPPORTERS.map((name) => (
              <span key={name} className="px-3 py-1.5 rounded-full border border-amber-500/20 bg-amber-500/5 text-amber-400 text-sm font-mono">
                {name}
              </span>
            ))}
          </div>
        </section>
      )}

      </main>

      {/* ── SCROLL TO TOP ───────────────────────────────────────── */}
      {showScrollTop && (
        <Button
          variant="floating"
          size="icon-round"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label={t.scrollTop}
          className="fixed bottom-[max(1.5rem,env(safe-area-inset-bottom))] right-6 z-50"
        >
          <ArrowUp size={18} />
        </Button>
      )}

      {/* ── FOOTER ──────────────────────────────────────────────── */}
      <footer className="border-t border-[var(--github-border-secondary)] px-6 py-8 pb-[max(2rem,env(safe-area-inset-bottom))]">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-[var(--github-text-secondary)] text-sm font-mono">
            <Terminal size={14} className="text-emerald-400" aria-hidden="true" />
            Terminal Learning · MIT License
          </div>
          <nav
            aria-label={t.footer.aria}
            className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-[var(--github-text-secondary)]"
          >
            <Button variant="nav-link" size="footer-link" onClick={() => navigate(localizePath('/app', locale))}>{t.footer.app}</Button>
            <Button asChild variant="nav-link" size="footer-link"><Link to={localizePath('/parcours', locale)}>{t.footer.paths}</Link></Button>
            <a
              href="https://github.com/thierryvm/TerminalLearning"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center min-h-11 px-2 hover:text-[var(--github-text-primary)] transition-colors"
            >
              GitHub
            </a>
            <Button variant="nav-link" size="footer-link" onClick={() => navigate(localizePath('/changelog', locale))}>Changelog</Button>
            <Button variant="nav-link" size="footer-link" onClick={() => navigate(localizePath('/story', locale))}>{t.footer.story}</Button>
            <Button variant="nav-link" size="footer-link" onClick={() => navigate(localizePath('/privacy', locale))}>{t.footer.privacy}</Button>
            <Button asChild variant="nav-link" size="footer-link">
              <Link to={t.footer.switchTo.to} hrefLang={t.footer.switchTo.lang} lang={t.footer.switchTo.lang}>{t.footer.switchTo.label}</Link>
            </Button>
          </nav>
          <p className="text-[var(--github-text-secondary)] text-xs flex items-center gap-1">
            {t.footer.madeWith} <Heart size={10} className="text-pink-400" aria-hidden="true" /><span className="sr-only">{t.footer.love}</span> {t.footer.inBelgium}
          </p>
        </div>
      </footer>
    </div>
    </LocaleProvider>
  );
}
