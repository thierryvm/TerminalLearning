/**
 * AdminPanel — THI-225 Phase 9 Admin Panel + THI-234 widgets data-driven.
 *
 * Route `/app/admin` gated par `<RequireRole allowed={['super_admin']}>`.
 *
 * Widgets LIVE (THI-234, migration 032 RPC SECURITY DEFINER + gate super_admin) :
 *   - Santé Supabase    → `admin_platform_stats()` (users, actifs 7j, leçons 30j/total, top 5)
 *   - Journal des pannes → `admin_failures()` (Python, machine Linux ; migration 063)
 *   - Inscriptions      → `admin_sign_ups()` (par semaine, venues des reels ; migration 065)
 *   - Activité élèves   → `admin_activity_heatmap()` (progress/jour sur 52 semaines, THI-77)
 *
 * Widgets placeholder (différés v2 post-démo) :
 *   - Sentry events     → nécessite route API + secret Sentry (plus lourd/risqué)
 *   - Application health → agrégats techniques (peu parlants pour la cible écoles)
 *
 * Les agrégats sont cross-user mais gated `super_admin` côté RPC (raise
 * PERMISSION_DENIED sinon) + REVOKE public/anon — defense in depth avec le
 * RequireRole UI. Voir migration 032 + `useAdminAnalytics`.
 */
import { useNoIndex } from '@/app/hooks/useNoIndex';
import { Helmet } from 'react-helmet-async';
import { Activity, AlertCircle, BarChart3, CalendarCheck, Database, ExternalLink, ShieldCheck, Trophy, Users, type LucideIcon } from 'lucide-react';

import { RequireRole } from './auth/RequireRole';
import { FailuresSection } from './admin/FailuresSection';
import { InstitutionsSection } from './admin/InstitutionsSection';
import { LtiPlatformsSection } from './admin/LtiPlatformsSection';
import { SignUpsSection } from './admin/SignUpsSection';
import { TicketsShortcut } from './admin/TicketsShortcut';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Progress } from './ui/progress';
import { PageHeading, TileHeading, accentStyle, type Accent } from './PageHeading';
import { useInstitutions } from '@/lib/hooks/useInstitutions';
import { useAdminAnalytics, type PlatformStats, type HeatmapDay } from '@/lib/hooks/useAdminAnalytics';
import { buildHeatmapGrid, heatmapLevel, heatmapMax, HEATMAP_WEEKS } from '@/lib/admin/heatmap';
import { ADMIN_COPY } from '../i18n/admin';
import { useLocale } from '../i18n/locale';

export function AdminPanel() {
  return (
    <RequireRole allowed={['super_admin']}>
      <AdminPanelContent />
    </RequireRole>
  );
}

function AdminPanelContent() {
  useNoIndex();
  const { stats, heatmap, loading, error } = useAdminAnalytics();
  const institutions = useInstitutions();
  const t = ADMIN_COPY[useLocale()].panel;

  return (
    <main className="flex-1 px-6 py-8 max-w-6xl mx-auto w-full">
      <Helmet>
        <title>{t.metaTitle}</title>
        <meta
          name="description"
          content={t.metaDescription}
        />
      </Helmet>

      <PageHeading icon={ShieldCheck} title={t.heading} intro={t.intro} />

      <TicketsShortcut />
      <FailuresSection />
      <SignUpsSection />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-10">
        <WidgetSupabaseHealth stats={stats} loading={loading} error={error} />
        <WidgetStudentHeatmap heatmap={heatmap} loading={loading} error={error} />
        <WidgetSentryEvents />
        <WidgetApplicationHealth />
      </div>

      <InstitutionsSection institutions={institutions} />
      {import.meta.env.VITE_LTI_ENABLED === 'true' && <LtiPlatformsSection schools={institutions.schools} />}

      <footer className="mt-10 pt-6 border-t border-[var(--github-border-primary)]">
        <Button asChild variant="ghost-gh" className="h-auto min-h-11 max-w-full gap-2 whitespace-normal text-sm">
          <a
            href="https://vercel.com/thierry-vanmeeterens-projects/terminal-learning/analytics"
            target="_blank"
            rel="noopener noreferrer"
          >
            {t.vercelLink}
            <ExternalLink size={12} aria-hidden="true" />
          </a>
        </Button>
        <p className="text-xs text-[var(--github-text-secondary)] mt-2">
          {t.footnote}
        </p>
      </footer>
    </main>
  );
}

interface WidgetCardProps {
  icon: LucideIcon;
  accent: Accent;
  /** The French title: the id of the heading comes from it, in every language. */
  idFrom: string;
  title: string;
  description: string;
  comingIn?: string;
  children?: React.ReactNode;
}

function WidgetCard({ icon, accent, idFrom, title, description, comingIn, children }: WidgetCardProps) {
  const t = ADMIN_COPY[useLocale()].panel;
  const headingId = `widget-${idFrom.toLowerCase().replace(/\s+/g, '-')}`;
  return (
    <Card
      variant="tl-surface"
      className={`px-5 py-5 gap-4 ${children ? 'tl-accent-top md:col-span-2' : 'border-dashed'}`}
      style={accentStyle(accent)}
      role="region"
      aria-labelledby={headingId}
    >
      <TileHeading id={headingId} icon={icon} accent={accent} title={title} intro={description} className="" />
      {children ?? (
        <p className="text-xs text-[var(--github-text-secondary)]">
          {t.liveData} {comingIn}
        </p>
      )}
    </Card>
  );
}

/**
 * Shared body wrapper for the data-driven widgets — renders loading / error /
 * empty states consistently, otherwise the children (the actual data view).
 */
function WidgetBody({
  loading,
  error,
  empty,
  emptyLabel,
  children,
}: {
  loading: boolean;
  error: Error | null;
  empty: boolean;
  emptyLabel?: string;
  children: React.ReactNode;
}) {
  const t = ADMIN_COPY[useLocale()].panel;
  if (loading) {
    return <p className="text-sm text-[var(--github-text-secondary)] font-mono">{t.loading}</p>;
  }
  if (error) {
    return (
      <p className="text-sm text-red-400" role="alert">
        {t.loadFailed}
      </p>
    );
  }
  if (empty) {
    return <p className="text-sm text-[var(--github-text-secondary)]">{emptyLabel ?? t.noData}</p>;
  }
  return <>{children}</>;
}

function Stat({ icon: Icon, accent, label, value }: { icon: LucideIcon; accent: Accent; label: string; value: number }) {
  const numberLocale = ADMIN_COPY[useLocale()].dateLocale;
  return (
    <Card variant="tl-stat" className="bg-[var(--github-bg)]/60">
      <span className="tl-icon-tile mb-2" style={accentStyle(accent)} aria-hidden="true"><Icon size={18} /></span>
      <div className="text-2xl text-[var(--github-text-heading)] font-mono">{value.toLocaleString(numberLocale)}</div>
      <div className="text-xs text-[var(--github-text-secondary)] text-center break-words">{label}</div>
    </Card>
  );
}

function WidgetSupabaseHealth({
  stats,
  loading,
  error,
}: {
  stats: PlatformStats | null;
  loading: boolean;
  error: Error | null;
}) {
  const t = ADMIN_COPY[useLocale()].panel.supabase;
  const topMax = Math.max(1, ...(stats?.top_lessons.map((l) => l.completions) ?? []));
  return (
    <WidgetCard
      icon={Database}
      accent="sky"
      idFrom={ADMIN_COPY.fr.panel.supabase.title}
      title={t.title}
      description={t.description}
    >
      <WidgetBody loading={loading} error={error} empty={!stats}>
        {stats && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="grid grid-cols-2 gap-3">
              <Stat icon={Users} accent="sky" label={t.users} value={stats.total_users} />
              <Stat icon={Activity} accent="emerald" label={t.active} value={stats.active_users_7d} />
              <Stat icon={CalendarCheck} accent="amber" label={t.completed30} value={stats.lessons_completed_30d} />
              <Stat icon={Trophy} accent="violet" label={t.completedTotal} value={stats.lessons_completed_total} />
            </div>
            {stats.top_lessons.length > 0 && (
              <div className="min-w-0">
                <h3 className="mb-3 text-sm font-medium text-[var(--github-text-primary)]">{t.topLessons}</h3>
                <ol className="space-y-3">
                  {stats.top_lessons.map((l) => (
                    <li key={l.lesson_id} className="text-sm">
                      <div className="flex items-center justify-between gap-3 text-[var(--github-text-secondary)]">
                        <span className="font-mono truncate">{l.lesson_id}</span>
                        <span className="text-[var(--github-text-primary)] font-mono shrink-0">{l.completions}</span>
                      </div>
                      <Progress variant="tl" className="mt-1.5" value={(l.completions / topMax) * 100} aria-hidden="true" />
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        )}
      </WidgetBody>
    </WidgetCard>
  );
}

function WidgetSentryEvents() {
  const t = ADMIN_COPY[useLocale()].panel.sentry;
  return (
    <WidgetCard
      icon={AlertCircle}
      accent="amber"
      idFrom={ADMIN_COPY.fr.panel.sentry.title}
      title={t.title}
      description={t.description}
      comingIn={t.comingIn}
    />
  );
}

function WidgetApplicationHealth() {
  const t = ADMIN_COPY[useLocale()].panel.health;
  return (
    <WidgetCard
      icon={ShieldCheck}
      accent="violet"
      idFrom={ADMIN_COPY.fr.panel.health.title}
      title={t.title}
      description={t.description}
      comingIn={t.comingIn}
    />
  );
}

// GitHub-style intensity palette (0 = aucune activité → 4 = jour le plus actif).
// emerald = couleur accent du projet (cohérent Sidebar / progress bar).
const HEATMAP_LEVEL_CLASS = [
  'bg-[var(--github-bg)] border border-[var(--github-border-primary)]/40',
  'bg-emerald-900/70',
  'bg-emerald-700',
  'bg-emerald-500',
  'bg-emerald-400',
] as const;

function WidgetStudentHeatmap({
  heatmap,
  loading,
  error,
}: {
  heatmap: HeatmapDay[];
  loading: boolean;
  error: Error | null;
}) {
  const cells = buildHeatmapGrid(heatmap);
  const max = heatmapMax(cells);
  const totalCompletions = cells.reduce((sum, c) => sum + c.completions, 0);
  const t = ADMIN_COPY[useLocale()].panel.heatmap;

  return (
    <WidgetCard
      icon={BarChart3}
      accent="emerald"
      idFrom={ADMIN_COPY.fr.panel.heatmap.title}
      title={t.title}
      description={t.description(HEATMAP_WEEKS)}
    >
      <WidgetBody loading={loading} error={error} empty={false}>
        <div className="overflow-x-auto">
          <div
            className="grid grid-rows-7 grid-flow-col auto-cols-[minmax(10px,1fr)] gap-[2px] sm:gap-[3px]"
            role="img"
            aria-label={
              totalCompletions === 0
                ? t.ariaEmpty(HEATMAP_WEEKS)
                : t.aria(totalCompletions, HEATMAP_WEEKS, max)
            }
          >
            {cells.map((c) => (
              <span
                key={c.date}
                className={`rounded-[2px] aspect-square ${HEATMAP_LEVEL_CLASS[heatmapLevel(c.completions, max)]}`}
                title={t.cellTitle(c.date, c.completions)}
                aria-hidden="true"
              />
            ))}
          </div>
        </div>
        <p className="mt-2 text-xs text-[var(--github-text-secondary)]/70 font-mono inline-flex items-center gap-2">
          <Activity size={12} aria-hidden="true" />
          {t.summary(totalCompletions, max)}
        </p>
      </WidgetBody>
    </WidgetCard>
  );
}
