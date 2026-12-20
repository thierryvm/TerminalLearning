/**
 * StaffQuickActions — THI-235 Sprint 2.A étape 2.bis.
 *
 * Role-gated quick actions section displayed on `/app` Dashboard for staff
 * users (teacher, super_admin). Anonymous and student users do not see this
 * section at all — preserves the anonymous-friendly UX of TL where a guest
 * can use the app without any role-specific UI.
 *
 * Pattern : industry-standard 2026 B2B SaaS "role-specific KPIs" pattern
 * (cf. Orbix 2026 dashboard design — 5 contextual decisions per role, not
 * 40 generic metrics). Cards are non-intrusive (1-2 max per role) and act
 * as discoverable entry points to role-gated routes the user might otherwise
 * miss in the Sidebar (empirical bug 19/05 : @thierry himself did not notice
 * the Sidebar "Mes classes" entry).
 *
 * Defense-in-depth :
 *   - Client-side : useUserRole() drives conditional rendering
 *   - Server-side : the linked routes (`/app/teacher`, `/app/admin`) are
 *     gated by RequireRole on the server (route component level). A malicious
 *     user manipulating useUserRole client-side cannot access protected data
 *     — only the UI hint disappears/appears.
 */
import { ChevronRight, School, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router';

import { useLocale } from '@/app/i18n/locale';
import { localizePath } from '@/app/i18n/paths';
import { TEACHER_GUIDE_COPY } from '@/app/i18n/teacherGuide';
import { APP_COPY } from '@/app/i18n/app';
import { useTeacherClasses } from '@/lib/hooks/useTeacherClasses';
import { useUserRole } from '@/lib/hooks/useUserRole';
import { Card } from '../ui/card';

interface QuickActionCardProps {
  icon: React.ReactNode;
  label: string;
  description: string;
  href: string;
  /** Announce description changes (numbers that arrive after loading). */
  live?: boolean;
}

function QuickActionCard({ icon, label, description, href, live = false }: QuickActionCardProps) {
  // A French path: the card opens the English twin of the page when there is one.
  const locale = useLocale();
  return (
    <Card
      variant="tl-surface"
      className="px-5 py-4 transition-colors hover:border-emerald-500/40 hover:bg-[var(--github-border-secondary)]/30 focus-within:border-emerald-500/40"
    >
      <Link
        to={localizePath(href, locale)}
        className="flex items-center gap-3 -mx-5 -my-4 px-5 py-4 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
      >
        <span className="text-emerald-400 shrink-0" aria-hidden="true">
          {icon}
        </span>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium text-[var(--github-text-primary)]">{label}</div>
          <div className="text-xs text-[var(--github-text-secondary)] truncate" aria-live={live ? 'polite' : undefined}>
            {description}
          </div>
        </div>
        <ChevronRight
          size={16}
          className="text-[var(--github-text-secondary)]/70 shrink-0"
          aria-hidden="true"
        />
      </Link>
    </Card>
  );
}

/**
 * « Mes classes » with live numbers (open classes, enrolled students), so a
 * teacher sees at a glance where their classes stand (feedback 15/12: the
 * static card went unnoticed). Mounted only for teachers, so the classes
 * query never runs for students or guests.
 */
function TeacherClassesCard() {
  const t = TEACHER_GUIDE_COPY[useLocale()];
  const { classes, loading, error } = useTeacherClasses();
  const open = classes.filter((c) => !c.archived_at);
  const students = open.reduce((n, c) => n + c.enrollment_count, 0);
  const description = loading
    ? t.shortcutLoading
    : error
      ? t.shortcutError
      : open.length > 0
        ? t.shortcutSummary(open.length, students)
        : classes.length > 0
          ? t.shortcutAllClosed
          : t.shortcutNone;
  return <QuickActionCard icon={<School size={20} />} label={t.shortcutLabel} description={description} href="/app/teacher" live />;
}

export function StaffQuickActions() {
  const { role } = useUserRole();
  const t = APP_COPY[useLocale()].dashboard;
  const isTeacher = role === 'teacher' || role === 'super_admin';
  const isSuperAdmin = role === 'super_admin';

  // No staff card visible → render nothing (preserves student/anonymous flow)
  if (!isTeacher && !isSuperAdmin) return null;

  return (
    <section className="mb-6" aria-labelledby="staff-quick-actions-heading">
      <h2
        id="staff-quick-actions-heading"
        className="text-xs text-[var(--github-text-secondary)] uppercase tracking-widest font-mono mb-3 px-1"
      >
        {t.tools}
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {isTeacher && <TeacherClassesCard />}
        {isSuperAdmin && (
          <QuickActionCard
            icon={<ShieldCheck size={20} />}
            label={t.admin}
            description={t.adminDetail}
            href="/app/admin"
          />
        )}
      </div>
    </section>
  );
}
