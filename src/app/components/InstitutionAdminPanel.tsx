/**
 * InstitutionAdminPanel — THI-280 Sprint 2.B Étape 4.
 *
 * Route `/app/institution` gated `<RequireRole allowed={['institution_admin', 'super_admin']}>`.
 *
 * What a school admin does here:
 *   - give the staff code to their teachers (SchoolStaff, migration 060);
 *   - approve or decline the pending requests of their school;
 *   - remove a teacher, hand over the classes left without one.
 * A super_admin sees the pending requests of every school; schools themselves
 * are managed in /app/admin (InstitutionsSection).
 *
 * Authorization layers (defense in depth) :
 *   1. UI :  <RequireRole allowed={['institution_admin', 'super_admin']}>
 *   2. RLS : profiles SELECT scoped to caller institution (migration 009)
 *   3. RPC : approve_teacher checks institution_admin role + same institution
 *            (migration 025 SECURITY DEFINER body)
 *   4. Trigger : prevent_role_escalation enforces role transitions (migration 010)
 *   5. Audit : admin_audit_log trigger captures all pending→teacher promotions
 *             regardless of path (migration 026)
 */
import { useNoIndex } from '@/app/hooks/useNoIndex';
import { useId, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { CheckCircle2, Globe, ShieldUser, UserCheck, X } from 'lucide-react';

import { RequireRole } from './auth/RequireRole';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Card } from './ui/card';
import { PageHeading, TileHeading } from './PageHeading';
import { isTestAccount } from '@/lib/testAccounts';
import { useInstitutionStaff } from '@/lib/hooks/useInstitutionStaff';
import { usePendingTeachers } from '@/lib/hooks/usePendingTeachers';
import { useUserRole } from '@/lib/hooks/useUserRole';
import { ClassesWithoutTeacher, SchoolTeachers, StaffCode } from './institution/SchoolStaff';
import { SCHOOLS_COPY } from '../i18n/schools';
import { ADMIN_COPY, localizeAdminError, localizeProfileName } from '../i18n/admin';
import { useLocale } from '../i18n/locale';

export function InstitutionAdminPanel() {
  return (
    <RequireRole allowed={['institution_admin', 'super_admin']}>
      <InstitutionAdminPanelContent />
    </RequireRole>
  );
}

function InstitutionAdminPanelContent() {
  useNoIndex();
  const {
    pendingTeachers,
    loading,
    approving,
    declining,
    lastDeclined,
    error,
    lastSuccess,
    approve,
    decline,
    clearLastSuccess,
  } = usePendingTeachers();
  const { role } = useUserRole();
  const locale = useLocale();
  const t = ADMIN_COPY[locale].institution;

  // Sprint 2.B.2 — scope visible distingue le path forensique :
  //   - super_admin  → 'global'      (cross-institution allowed via migration 027)
  //   - institution_admin → 'institution' (same-institution only)
  // Cohérent avec metadata.scope inséré par la RPC dans admin_audit_log.
  const isSuperAdmin = role === 'super_admin';
  const staff = useInstitutionStaff(role === 'institution_admin');
  const { school } = staff;
  const scopeLabel = isSuperAdmin ? t.scopeAll : (school?.name ?? t.scopeOwn);
  const scopeDescription = isSuperAdmin ? t.scopeAllText : t.scopeOwnText;

  return (
    <div className="flex-1 px-6 py-8 max-w-4xl mx-auto w-full">
      <Helmet>
        <title>{t.metaTitle}</title>
        <meta
          name="description"
          content={t.metaDescription}
        />
      </Helmet>

      <PageHeading
        icon={ShieldUser}
        title={t.heading}
        intro={scopeDescription}
        badge={
          // Sprint 2.B.2 — the scope stays visible (forensic clarity).
          <Badge
            variant={isSuperAdmin ? 'pill-emerald' : 'pill-muted'}
            className="max-w-full shrink whitespace-normal break-words px-2.5 py-0.5"
            aria-label={t.scopeAria(scopeLabel)}
          >
            {isSuperAdmin && <Globe size={11} aria-hidden="true" />}
            {scopeLabel}
          </Badge>
        }
      />

      {role === 'institution_admin' && staff.loading && (
        <p className="mb-8 text-sm text-[var(--github-text-secondary)]">{SCHOOLS_COPY[locale].staff.loading}</p>
      )}
      {staff.failed && (
        <p role="alert" className="mb-8 text-sm text-[var(--github-red)]">{SCHOOLS_COPY[locale].staff.readFailed}</p>
      )}
      {school && <StaffCode school={school} staff={staff} />}

      <section aria-labelledby="pending-teachers-heading">
        <TileHeading
          id="pending-teachers-heading"
          icon={UserCheck}
          accent="amber"
          title={t.pendingHeading}
          aside={!loading && (
            <span className="text-sm text-[var(--github-text-secondary)] font-mono">({pendingTeachers.length})</span>
          )}
          className="mb-4"
        />

        {/* aria-live scope limited to the dynamic block (list + error + states)
            so screen readers don't re-announce the static heading on each
            refresh (ui-auditor M1). */}
        <div aria-live="polite" aria-busy={loading}>
          {/* Sprint 2.B.2 — feedback success post-approve.
              Affiche le displayName promu + scope utilisé (path forensique).
              Auto-clear après 8s (timer dans le hook). Bouton X pour dismiss
              manuel — cohérent avec le pattern toast inline non-bloquant. */}
          {lastDeclined && !error && (
            <p role="status" className="mb-4 text-sm text-[var(--github-text-secondary)] font-mono">
              {t.declined(localizeProfileName(lastDeclined, locale))}
            </p>
          )}

          {lastSuccess && !error && (
            <Card
              variant="tl-surface"
              className="mb-4 px-4 py-3 border-emerald-500/40 bg-emerald-500/5"
              role="status"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-emerald-400 shrink-0" aria-hidden="true">
                    <CheckCircle2 size={16} />
                  </span>
                  <p className="text-sm text-emerald-300 font-mono min-w-0 break-words">
                    <span className="font-semibold">{localizeProfileName(lastSuccess.displayName, locale)}</span>{' '}
                    {t.approvedAs}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost-gh"
                  size="icon-lg"
                  className="shrink-0 text-emerald-300/70 hover:text-emerald-300"
                  onClick={clearLastSuccess}
                  aria-label={t.closeConfirmationAria}
                >
                  <X size={14} aria-hidden="true" />
                </Button>
              </div>
            </Card>
          )}

          {error && (
            <Card
              variant="tl-surface"
              className="mb-4 px-4 py-3 border-[var(--github-red)]/40 bg-[var(--github-red)]/5"
              role="alert"
            >
              <p className="text-sm text-[var(--github-red)] font-mono">{localizeAdminError(error.message, locale)}</p>
            </Card>
          )}

          {loading ? (
            <p className="text-sm text-[var(--github-text-secondary)] font-mono">
              {t.loading}
            </p>
          ) : pendingTeachers.length === 0 ? (
            <Card variant="tl-surface" className="px-5 py-6 text-center gap-2">
              <span className="text-emerald-400 mx-auto" aria-hidden="true">
                <CheckCircle2 size={24} />
              </span>
              <p className="text-sm text-[var(--github-text-primary)]">
                {t.empty}
              </p>
              <p className="text-xs text-[var(--github-text-secondary)] font-mono">
                {t.emptyHint}
              </p>
            </Card>
          ) : (
            <ul className="space-y-3" role="list">
              {pendingTeachers.map((profile) => (
                <li key={profile.id}>
                  <PendingTeacherCard
                    profile={profile}
                    mustShowEmail={!isSuperAdmin}
                    email={school?.pending.find((p) => p.id === profile.id)?.email}
                    approving={approving === profile.id}
                    declining={declining === profile.id}
                    onApprove={async () => {
                      if (await approve(profile.id)) void staff.refresh();
                    }}
                    onDecline={() => decline(profile.id)}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {school && <SchoolTeachers school={school} staff={staff} />}
      {school && <ClassesWithoutTeacher school={school} staff={staff} />}
    </div>
  );
}

interface PendingTeacherCardProps {
  profile: {
    id: string;
    display_name: string | null;
    username: string | null;
    sector: string | null;
    role_requested_at: string | null;
    teacher_request_note: string | null;
    created_at: string;
  };
  /** Shown to the school admin while the request waits, to recognise the person. */
  email?: string;
  /** Without the address, a school admin cannot tell who is asking: no approval. */
  mustShowEmail: boolean;
  approving: boolean;
  declining: boolean;
  onApprove: () => void;
  onDecline: () => Promise<boolean>;
}

function PendingTeacherCard({ profile, email, mustShowEmail, approving, declining, onApprove, onDecline }: PendingTeacherCardProps) {
  const [confirmDecline, setConfirmDecline] = useState(false);
  const locale = useLocale();
  const t = ADMIN_COPY[locale].institution;
  const displayName = profile.display_name ?? profile.username ?? t.unnamed;
  const testAccount = isTestAccount(profile.id);
  const testHelpId = useId();
  const noEmailId = useId();
  const noEmail = mustShowEmail && !email && !testAccount;
  const requestedAt = profile.role_requested_at ?? profile.created_at;
  const requestedDate = new Date(requestedAt).toLocaleDateString(ADMIN_COPY[locale].dateLocale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <Card variant="tl-surface" className="px-5 py-4 gap-1">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-[var(--github-text-primary)] truncate">
            {displayName}
          </p>
          {testAccount && (
            <>
              <Badge variant="pill-amber" className="mt-1 px-2 py-0.5">
                {t.testAccount}
              </Badge>
              <p id={testHelpId} className="mt-1 text-xs text-[var(--github-text-secondary)]">
                {t.testAccountHelp}
              </p>
            </>
          )}
          <p className="text-xs text-[var(--github-text-secondary)] font-mono">
            {t.requestedOn(requestedDate, profile.sector)}
          </p>
          {email && <p className="mt-1 text-sm text-[var(--github-text-primary)] break-all"><bdi>{email}</bdi></p>}
          {noEmail && <p id={noEmailId} className="mt-1 text-sm text-amber-400">{t.noEmail}</p>}
          {profile.teacher_request_note && (
            <p className="mt-2 text-sm text-[var(--github-text-secondary)] break-words">
              {t.quoted(profile.teacher_request_note)}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {confirmDecline ? (
            <>
              <Button
                type="button"
                variant="destructive"
                className="min-h-11"
                onClick={async () => {
                  // On success the card leaves the list; on failure, back to the plain buttons.
                  if (!(await onDecline())) setConfirmDecline(false);
                }}
                disabled={approving || declining}
                aria-label={t.confirmDeclineAria(displayName)}
              >
                {t.confirmDecline}
              </Button>
              <Button
                type="button"
                variant="ghost-gh"
                className="min-h-11"
                autoFocus
                onClick={() => setConfirmDecline(false)}
                aria-label={t.cancelDeclineAria(displayName)}
              >
                {t.cancel}
              </Button>
            </>
          ) : (
            <Button
              type="button"
              variant="ghost-gh"
              className="min-h-11"
              onClick={() => setConfirmDecline(true)}
              disabled={testAccount || approving || declining}
              aria-describedby={testAccount ? testHelpId : undefined}
              aria-label={t.declineAria(displayName)}
            >
              {t.decline}
            </Button>
          )}
          <Button
            type="button"
            variant="emerald-soft"
            className="min-h-11 gap-2"
            onClick={onApprove}
            disabled={testAccount || noEmail || approving || declining}
            aria-describedby={testAccount ? testHelpId : noEmail ? noEmailId : undefined}
            aria-label={t.approveAria(displayName)}
          >
            <UserCheck size={16} aria-hidden="true" />
            {approving ? t.approving : t.approve}
          </Button>
        </div>
      </div>
    </Card>
  );
}
