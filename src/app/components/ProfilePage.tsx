/**
 * ProfilePage — THI-42 PR #1 (shell).
 *
 * Profile Hub minimal under `/app/profile`. Scope verrouillé D1-D4 :
 *  - D1 : pas de SettingsPage.tsx créée (obsolète post-AiSettings THI-112) —
 *         on link vers `/app/settings` existant pour AI key + consent management
 *  - D2 : Avatar OAuth read-only (GitHub `avatar_url` / Google `picture`).
 *         Upload custom Supabase Storage = PR #2 différable.
 *  - D3 : Environnement actif affiché en read-only avec lien vers la sidebar
 *         (switcher réel reste dans la Sidebar — extraction du composant = PR #2 ou plus tard).
 *  - D4 : Mini-PR lti-auditor déjà livrée.
 *
 * UserMenu (variant card + compact dropdown) gagne un lien "Mon profil"
 * vers cette page dans la même PR.
 *
 * Cette page ne mute rien côté serveur — c'est un hub read-only pour PR #1.
 * PR #2 ajoutera l'édition (pseudo, bio, langue, notif prefs, danger zone).
 * PR #3 ajoutera les sections role-aware (Mes classes pour teacher, Admin
 * Panel pour admin) dans le UserMenu dropdown ET ici via tabs.
 */
import { useNoIndex } from '@/app/hooks/useNoIndex';
import { useState } from 'react';
import { Link } from 'react-router';
import { Helmet } from 'react-helmet-async';
import { z } from 'zod';
import { ArrowLeft, Check, KeyRound, Mail, Monitor, Pencil, Sliders, X } from 'lucide-react';
import { Github } from '@/app/components/icons/GithubIcon';

import { useAuth } from '../context/AuthContext';
import { useEnvironment, ENV_META } from '../context/EnvironmentContext';
import { RequireAuth } from './auth/RequireAuth';
import { TeachingSection } from './profile/TeachingSection';
import { MyAssignmentsSection } from './profile/MyAssignmentsSection';
import { MyEvaluationsSection } from './profile/MyEvaluationsSection';
import { MyMoodleLinksSection } from './profile/MyMoodleLinksSection';
import { MyCertificatesSection } from './profile/MyCertificatesSection';
import { TerminalNameSection } from './profile/TerminalNameSection';
import { UserAvatar } from './auth/UserAvatar';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { LESSON_ACCOUNT, homePrompt } from '../data/commands/account';
import { terminalAccount } from '../../lib/username';
import { ACCOUNT_COPY } from '../i18n/account';
import { useLocale } from '../i18n/locale';
import { localizePath } from '../i18n/paths';

// THI-344 — display_name edit. user_metadata is free-form JSON (Supabase does
// not validate it), so we constrain it client-side. Rendering is React-escaped
// (no XSS), but we still trim + cap length to keep the UI sane.
const NAME_SCHEMA = z.string().trim().min(1).max(50);

// OAuth provider label + icon — mirrors the subset of providers we currently
// support in LoginModal (GitHub + Google email/password). Anything else
// falls back to the generic "Email" label.
function ProviderBadge({ provider }: { provider: string | undefined }) {
  const t = ACCOUNT_COPY[useLocale()].profile;
  if (provider === 'github') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--github-text-secondary)]">
        <Github size={12} aria-hidden="true" />
        {t.viaGithub}
      </span>
    );
  }
  if (provider === 'google') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--github-text-secondary)]">
        {/* lucide-react has no Google icon — we use a colored G letter */}
        <span aria-hidden="true" className="w-3 h-3 rounded-full bg-gradient-to-br from-blue-500 via-red-500 to-yellow-500" />
        {t.viaGoogle}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--github-text-secondary)]">
      <Mail size={12} aria-hidden="true" />
      {t.viaEmail}
    </span>
  );
}

export function ProfilePage() {
  const locale = useLocale();
  const t = ACCOUNT_COPY[locale].profile;
  return (
    <RequireAuth reason={t.mustSignIn}>
      <ProfilePageContent />
    </RequireAuth>
  );
}

function ProfilePageContent() {
  useNoIndex();
  // RequireAuth above guarantees user is non-null and session is initialized.
  const { user } = useAuth();
  const { selectedEnv } = useEnvironment();
  const locale = useLocale();
  const t = ACCOUNT_COPY[locale].profile;
  // Hooks must run before any early return (rules-of-hooks). nameValue is seeded
  // from displayName in startEdit() (displayName is derived after the guard).
  const [isEditing, setIsEditing] = useState(false);
  const [nameValue, setNameValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user) return null; // type-narrowing for TS — never reached at runtime

  const avatarUrl =
    (user.user_metadata?.avatar_url as string | undefined) ??
    (user.user_metadata?.picture as string | undefined);
  const displayName =
    (user.user_metadata?.full_name as string | undefined) ??
    (user.user_metadata?.user_name as string | undefined) ??
    user.email?.split('@')[0] ??
    t.user;
  const initials = displayName[0].toUpperCase();
  const provider = user.app_metadata?.provider;

  const envMeta = ENV_META[selectedEnv];

  const startEdit = () => {
    setNameValue(displayName);
    setError(null);
    setIsEditing(true);
  };

  const handleSave = async () => {
    const parsed = NAME_SCHEMA.safeParse(nameValue);
    if (!parsed.success) {
      const code = parsed.error.issues[0]?.code;
      setError(code === 'too_small' ? t.nameEmpty : code === 'too_big' ? t.nameTooLong : t.nameInvalid);
      return;
    }
    // Resolve the client + guard BEFORE setSaving(true) so the spinner only
    // starts when the network call will actually happen (code-reviewer: a guard
    // inside the try after setSaving is correct today but fragile to refactor).
    const { supabase } = await import('../../lib/supabase');
    if (!supabase) {
      setError(t.unavailable);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      // updateUser acts on the caller's own JWT — no cross-user surface. The
      // emitted USER_UPDATED event refreshes `user` via AuthContext, so the
      // displayed name re-renders without a manual refetch.
      const { error: updateError } = await supabase.auth.updateUser({
        data: { full_name: parsed.data },
      });
      if (updateError) {
        setError(updateError.message);
        return;
      }
      setIsEditing(false);
    } catch {
      setError(t.network);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex-1 px-6 py-8 max-w-4xl mx-auto w-full">
      <Helmet>
        <title>{t.pageTitle}</title>
        <meta name="description" content={t.pageDescription} />
      </Helmet>

      <Link
        to={localizePath('/app', locale)}
        className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--github-text-secondary)] hover:text-[var(--github-text-primary)] transition-colors mb-4 -mx-2 px-2 py-3 min-h-11 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
      >
        <ArrowLeft size={12} aria-hidden="true" />
        {t.backDashboard}
      </Link>

      <h1 className="tl-display tl-display-lit text-2xl sm:text-3xl font-semibold mb-2">{t.heading}</h1>
      <p className="text-sm text-[var(--github-text-secondary)] mb-8">
        {t.intro} <span className="text-[var(--github-text-secondary)]/70">{t.introSoon}</span>
      </p>

      {/* ── Identité ──────────────────────────────────────────────────── */}
      <section className="mb-8" aria-labelledby="profile-identity-heading">
        <h2 id="profile-identity-heading" className="text-sm font-medium text-[var(--github-text-secondary)] font-mono uppercase tracking-wider mb-3">
          {t.identity}
        </h2>
        <div className="px-5 py-5 rounded-lg bg-[var(--github-border-secondary)] border border-[var(--github-border-primary)] flex items-center gap-5">
          <UserAvatar avatarUrl={avatarUrl} initials={initials} size="lg" />
          <div className="min-w-0 flex-1">
            {isEditing ? (
              <div>
                {/* shadcn Input ships light-mode tokens (bg-input-background / border-input)
                    but the app theme is GitHub-dark via CSS vars (no `dark` class), so we
                    override the colors to match the other fields (cf. SupportTicketModal).
                    twMerge keeps these over the defaults. Contrast fix — @thierry review. */}
                <label htmlFor="profile-display-name" className="sr-only">
                  {t.displayName}
                </label>
                <Input
                  id="profile-display-name"
                  value={nameValue}
                  onChange={(e) => setNameValue(e.target.value)}
                  maxLength={50}
                  autoFocus
                  disabled={saving}
                  autoComplete="name"
                  spellCheck={false}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? 'profile-display-name-error' : undefined}
                  className="text-base bg-[var(--github-bg-secondary)] text-[var(--github-text-primary)] border-[var(--github-border-primary)] placeholder:text-[var(--github-text-secondary)] focus-visible:ring-2 focus-visible:ring-emerald-500/60 focus-visible:border-emerald-500/40"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSave();
                    if (e.key === 'Escape') setIsEditing(false);
                  }}
                />
                {error && (
                  <p id="profile-display-name-error" role="alert" className="mt-1 text-xs text-[var(--github-red)] font-mono">
                    {error}
                  </p>
                )}
                <div className="mt-2 flex items-center gap-2">
                  <Button
                    variant="emerald-soft"
                    size="link-inline"
                    onClick={handleSave}
                    disabled={saving}
                    className="gap-1.5 px-3 min-h-11 rounded-md text-xs"
                  >
                    <Check size={13} aria-hidden="true" />
                    {saving ? t.saving : t.save}
                  </Button>
                  <Button
                    variant="ghost"
                    size="link-inline"
                    onClick={() => setIsEditing(false)}
                    disabled={saving}
                    className="gap-1.5 px-3 min-h-11 rounded-md text-xs"
                  >
                    <X size={13} aria-hidden="true" />
                    {t.cancel}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <p className="text-lg text-[var(--github-text-primary)] font-medium truncate">{displayName}</p>
                <Button
                  variant="ghost"
                  size="link-inline"
                  onClick={startEdit}
                  aria-label={t.editAria}
                  className="shrink-0 gap-1 px-2 min-h-11 rounded-md text-xs text-[var(--github-text-secondary)] hover:text-emerald-300"
                >
                  <Pencil size={12} aria-hidden="true" />
                  {t.edit}
                </Button>
              </div>
            )}
            <p className="text-sm text-[var(--github-text-secondary)] truncate font-mono mt-0.5">{user.email}</p>
            <div className="mt-2">
              <ProviderBadge provider={typeof provider === 'string' ? provider : undefined} />
            </div>
          </div>
        </div>
      </section>

      <TerminalNameSection />

      {/* ── Environnement actif ──────────────────────────────────────────── */}
      <section className="mb-8" aria-labelledby="profile-env-heading">
        <h2 id="profile-env-heading" className="text-sm font-medium text-[var(--github-text-secondary)] font-mono uppercase tracking-wider mb-3">
          {t.envHeading}
        </h2>
        <div className="px-5 py-4 rounded-lg bg-[var(--github-border-secondary)] border border-[var(--github-border-primary)] flex items-start gap-4">
          <Monitor size={20} className={`${envMeta.color} shrink-0 mt-0.5`} aria-hidden="true" />
          <div className="flex-1 min-w-0">
            <p className="text-sm text-[var(--github-text-primary)] font-medium">{envMeta.label}</p>
            {/* break-words so the shell + prompt preview wrap cleanly on mobile
                instead of overflowing / colliding with the hint (was a right-aligned
                shrink-0 <p> that overlapped the wrapped text at 390px). */}
            <p className="text-xs text-[var(--github-text-secondary)] font-mono break-words">
              {envMeta.shell} · {homePrompt(selectedEnv, terminalAccount(user) ?? LESSON_ACCOUNT)}
            </p>
            <p className="text-xs text-[var(--github-text-secondary)]/70 font-mono mt-1">
              {t.envHint}
            </p>
          </div>
        </div>
      </section>

      <MyAssignmentsSection />
      <MyEvaluationsSection />
      <MyCertificatesSection />
      <MyMoodleLinksSection />
      <TeachingSection />

      {/* ── Paramètres ────────────────────────────────────────────────── */}
      <section aria-labelledby="profile-settings-heading">
        <h2 id="profile-settings-heading" className="text-sm font-medium text-[var(--github-text-secondary)] font-mono uppercase tracking-wider mb-3">
          {t.settings}
        </h2>
        <div className="space-y-2">
          <Link
            to={localizePath('/app/settings', locale)}
            className="flex items-center gap-3 px-5 py-4 rounded-lg bg-[var(--github-border-secondary)] border border-[var(--github-border-primary)] hover:border-emerald-500/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
          >
            <KeyRound size={20} className="text-[var(--github-text-secondary)]" aria-hidden="true" />
            <div className="flex-1 min-w-0">
              <p className="text-sm text-[var(--github-text-primary)] font-medium">{t.aiSettings}</p>
              <p className="text-xs text-[var(--github-text-secondary)] font-mono">
                {t.aiSettingsText}
              </p>
            </div>
          </Link>
          <div className="flex items-center gap-3 px-5 py-4 rounded-lg bg-[var(--github-border-secondary)] border border-[var(--github-border-primary)] opacity-60">
            <Sliders size={20} className="text-[var(--github-text-secondary)]" aria-hidden="true" />
            <div className="flex-1 min-w-0">
              <p className="text-sm text-[var(--github-text-primary)] font-medium">{t.advanced}</p>
              <p className="text-xs text-[var(--github-text-secondary)] font-mono">
                {t.advancedText}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
