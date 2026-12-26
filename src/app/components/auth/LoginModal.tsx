import { useEffect, useRef, useState } from 'react';
import { supabase } from '../../../lib/supabase';
import { useFocusTrap } from '../../../lib/hooks/useFocusTrap';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { AgeGateStep } from './AgeGateStep';
import { FIELD_CLASS, SUBMIT_CLASS, TEXT_LINK_CLASS } from './fieldStyles';
import { PasswordResetRequest } from './PasswordResetRequest';
import { SuggestedPassword } from './SuggestedPassword';
import { getAgeBlockedUntil, isAgeVerified } from '../../../lib/auth/ageGate';
import { AUTH_COPY } from '../../i18n/auth';
import { useLocale } from '../../i18n/locale';
import { consumeReturnLanguage, rememberReturnLanguage } from '../../i18n/returnLanguage';
import { PRIVACY_PATH, TERMS_PATH } from '../../i18n/legalPages';
import { localizePath } from '../../i18n/paths';
import { consumeReturnTo } from '../../../lib/auth/returnToStorage';
import { authMessage, emailSchema, passwordProblem } from '../../../lib/auth/authMessages';
import { rememberEmailReturn } from '../../../lib/auth/emailReturn';
import { countEmailSignUp } from '../../../lib/signUpSource';

interface LoginModalProps {
  open: boolean;
  onClose: () => void;
  /** Opens on the forgotten password instead of the sign-in form. */
  initialMode?: 'login' | 'reset';
}

type Mode = 'login' | 'signup' | 'reset';

/**
 * What the age gate is currently standing in front of (THI-340).
 *
 * `'signup'` gates the whole creation form. A provider name gates that single
 * OAuth button: `signInWithOAuth` silently creates an account for a first-time
 * visitor, so "Continuer avec GitHub" is an account-creation surface even when
 * the modal says "Connexion". Email login is absent on purpose — it can only
 * authenticate an account that already exists, so gating it would add friction
 * for returning users while protecting nobody.
 */
type GateTarget = 'signup' | 'github' | 'google';

export function LoginModal({ open, onClose, initialMode = 'login' }: LoginModalProps) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingOAuth, setLoadingOAuth] = useState<'github' | 'google' | null>(null);
  const [success, setSuccess] = useState(false);
  const [blockedUntil, setBlockedUntil] = useState<string | null>(null);
  const [gateTarget, setGateTarget] = useState<GateTarget | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const answerRef = useRef<HTMLDivElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const pressedOutside = useRef(false);
  const suggestedRef = useRef('');
  const locale = useLocale();
  const { login: t, reset, password: newPassword, errors } = AUTH_COPY[locale];
  const title = { login: t.titleLogin, signup: t.titleSignup, reset: reset.title }[mode];

  useFocusTrap(open, dialogRef);

  // Changing step removes the button that had the focus: without this it falls
  // out of the window, and a screen reader does not hear the new title.
  useEffect(() => {
    if (open && !dialogRef.current?.contains(document.activeElement)) (answerRef.current ?? titleRef.current)?.focus();
  }, [open, mode, gateTarget, success]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const resetForm = () => {
    setEmail('');
    setPassword('');
    setError(null);
    setSuccess(false);
  };

  // Closing resets the modal to its initial state, mode included. Without that
  // reset, reopening after closing on the signup tab would land straight on the
  // creation form with gateTarget already cleared — i.e. past the gate. Doing
  // it here keeps the flags out of render: getAgeBlockedUntil() deletes the key
  // once it has lapsed, so reading it during render would be a side effect.
  const handleClose = () => {
    resetForm();
    setMode(initialMode);
    setGateTarget(null);
    setBlockedUntil(null);
    onClose();
  };

  /**
   * Read the gate flags fresh from storage. A blocked device must see the
   * refusal again; a device that has not answered must answer.
   */
  const readGateState = (): { needed: boolean; blocked: string | null } => {
    const blocked = getAgeBlockedUntil();
    return { needed: blocked !== null || !isAgeVerified(), blocked };
  };

  const switchMode = (next: Mode) => {
    setSuccess(false);
    setError(null);
    // Suggested for a new account, it could no longer be read on the way back.
    if (password === suggestedRef.current) setPassword('');
    setMode(next);

    if (next !== 'signup') {
      setGateTarget(null);
      return;
    }
    const { needed, blocked } = readGateState();
    setBlockedUntil(blocked);
    setGateTarget(needed ? 'signup' : null);
  };

  const fillPassword = (suggested: string) => {
    suggestedRef.current = suggested;
    setPassword(suggested);
    setError(null);
  };

  const validate = (): string | null => {
    const emailResult = emailSchema.safeParse(email);
    if (!emailResult.success) return t.invalidEmail;
    return passwordProblem(password, errors, mode === 'signup', email);
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      (validationError === t.invalidEmail ? emailRef : passwordRef).current?.focus();
      return;
    }

    setLoading(true);
    setError(null);

    if (mode === 'signup') rememberEmailReturn(locale);
    const { data, error: authError } =
      mode === 'login'
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({
            email,
            password,
            // THI-340. Email signup returns no session (confirmation is on), so
            // the client cannot stamp the profile afterwards — the declaration
            // rides along in user metadata and handle_new_user() turns it into
            // a server-chosen timestamp at profile creation (migration 035).
            // The form only renders once the gate has passed, so reaching here
            // means the screen was answered.
            options: { data: { age_confirmed: true } },
          });

    setLoading(false);

    if (authError) {
      setError(authMessage(authError, errors));
      passwordRef.current?.focus();
    } else if (mode === 'signup') {
      setSuccess(true);
      countEmailSignUp(data?.user);
    } else {
      // Same return as the OAuth path (AuthCallback): a page that asked for
      // sign-in (/app/join?code=…, a Moodle launch on /app/lti) gets the user
      // back. consumeReturnTo() only returns allowlisted same-site paths.
      const back = consumeReturnTo();
      const language = consumeReturnLanguage();
      handleClose();
      if (back) window.location.assign(localizePath(back, language));
    }
  };

  const handleOAuth = async (provider: 'github' | 'google') => {
    if (!supabase || loadingOAuth) return;
    setLoadingOAuth(provider);
    setError(null);
    // The provider sends the visitor back to /auth/callback, which has no
    // language: remember the one of this page for the return.
    rememberReturnLanguage(locale);
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
        scopes: provider === 'github' ? 'read:user user:email' : undefined,
      },
    });
    // On success the page redirects — setLoadingOAuth only needed on error
    if (oauthError) {
      setError(authMessage(oauthError, errors));
      setLoadingOAuth(null);
    }
  };

  /**
   * OAuth entry point. Stands the gate up first when this device has not
   * answered yet — see GateTarget for why login-mode OAuth is gated too.
   */
  const requestOAuth = (provider: 'github' | 'google') => {
    const { needed, blocked } = readGateState();
    if (needed) {
      setBlockedUntil(blocked);
      setGateTarget(provider);
      return;
    }
    void handleOAuth(provider);
  };

  const handleGateVerified = () => {
    // AgeGateStep has already written the pass flag to sessionStorage, so the
    // next readGateState() will see it — no duplicate state to keep in sync.
    const target = gateTarget;
    setGateTarget(null);
    // The gate stood in front of a specific provider button — resume the action
    // the visitor originally asked for instead of making them click twice.
    if (target === 'github' || target === 'google') void handleOAuth(target);
  };

  return (
    <div
      // THI-152 brick 7/9: py/px env(safe-area-inset-*) on the fullscreen
      // backdrop ensures the centered modal does not get clipped by iOS
      // status bar / home indicator / notch in PWA standalone mode. The
      // flex centering remains, but happens inside the safe-area inset.
      // The card centers with my-auto, so a card taller than the screen
      // (keyboard open, age gate) scrolls from its top instead of being cut.
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 backdrop-blur-sm pt-[var(--inset-top)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]"
      // A press that starts in a field and ends out here (selecting text with
      // the mouse) also sends a click here: only a press begun outside closes.
      onPointerDown={(e) => { pressedOutside.current = e.target === e.currentTarget; }}
      onClick={(e) => { if (e.target === e.currentTarget && pressedOutside.current) handleClose(); }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="login-modal-title"
        className="tl-accent-top bg-[var(--github-bg-tertiary)] border border-[var(--github-border-primary)] rounded-xl p-6 w-full max-w-sm mx-4 my-auto shadow-2xl"
      >
        <div className="flex justify-between items-center mb-6">
          <h2 ref={titleRef} tabIndex={-1} id="login-modal-title" className="focus:outline-none text-lg font-semibold text-[var(--github-text-primary)] font-mono">
            {title}
          </h2>
          <Button
            type="button"
            variant="tl-icon-ghost"
            size="icon-lg"
            onClick={handleClose}
            aria-label={t.close}
            className="-mr-2 text-xl leading-none rounded-lg"
          >
            ×
          </Button>
        </div>

        {success ? (
          <div ref={answerRef} tabIndex={-1} className="py-4 focus:outline-none">
            <p className="text-emerald-400 font-mono text-sm">
              {t.checkInbox}
            </p>
            <p className="mt-3 text-xs text-[var(--github-text-secondary)]">{t.nothingReceived}</p>
          </div>
        ) : mode === 'reset' ? (
          <>
            <PasswordResetRequest initialEmail={email} />
            <p className="mt-2 text-center">
              <Button
                type="button"
                variant="link"
                size="link-inline"
                onClick={() => switchMode('login')}
                className={`min-h-11 px-2 text-xs font-mono ${TEXT_LINK_CLASS}`}
              >
                {t.back}
              </Button>
            </p>
          </>
        ) : gateTarget !== null ? (
          <>
            <AgeGateStep
              onVerified={handleGateVerified}
              onDismiss={handleClose}
              blockedUntil={blockedUntil}
            />
            <p className="mt-2 text-center text-xs text-[var(--github-text-secondary)] font-mono">
              {gateTarget === 'signup' ? (
                <>
                  {t.haveAccount}
                  <Button
                    type="button"
                    variant="link"
                    size="link-inline"
                    onClick={() => switchMode('login')}
                    className={`min-h-11 px-1 ${TEXT_LINK_CLASS}`}
                  >
                    {t.signIn}
                  </Button>
                </>
              ) : (
                // Gate raised by an OAuth click — let the visitor step back to
                // the form they came from rather than trapping them.
                <Button
                  type="button"
                  variant="link"
                  size="link-inline"
                  onClick={() => setGateTarget(null)}
                  className={`min-h-11 px-1 ${TEXT_LINK_CLASS}`}
                >
                  {t.back}
                </Button>
              )}
            </p>
          </>
        ) : (
          <>
            {/* OAuth buttons */}
            <div className="space-y-2 mb-4">
              <Button
                type="button"
                variant="ghost-gh"
                size="tl-install-cta"
                onClick={() => requestOAuth('github')}
                disabled={loadingOAuth !== null}
                className="min-h-11 bg-[var(--github-bg)] text-[var(--github-text-primary)] hover:text-[var(--github-text-primary)] hover:border-emerald-500/50 focus-visible:border-[var(--github-border-primary)] font-mono disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loadingOAuth === 'github' ? (
                  <span className="w-4 h-4 border-2 border-[#e6edf3]/30 border-t-[#e6edf3] rounded-full animate-spin" />
                ) : (
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"/></svg>
                )}
                {loadingOAuth === 'github' ? t.redirecting : t.continueWith('GitHub')}
              </Button>
              <Button
                type="button"
                variant="ghost-gh"
                size="tl-install-cta"
                onClick={() => requestOAuth('google')}
                disabled={loadingOAuth !== null}
                className="min-h-11 bg-[var(--github-bg)] text-[var(--github-text-primary)] hover:text-[var(--github-text-primary)] hover:border-emerald-500/50 focus-visible:border-[var(--github-border-primary)] font-mono disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loadingOAuth === 'google' ? (
                  <span className="w-4 h-4 border-2 border-[#e6edf3]/30 border-t-[#e6edf3] rounded-full animate-spin" />
                ) : (
                  <svg className="w-4 h-4" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
                )}
                {loadingOAuth === 'google' ? t.redirecting : t.continueWith('Google')}
              </Button>
            </div>

            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[var(--github-border-primary)]" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-[var(--github-bg-tertiary)] px-2 text-xs text-[var(--github-text-secondary)] font-mono">{t.orByEmail}</span>
              </div>
            </div>

            {/* Email / password form */}
            <form onSubmit={handleEmailAuth} noValidate className="space-y-3">
              <Input
                ref={emailRef}
                type="email"
                name="email"
                autoComplete="email"
                inputMode="email"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder={t.emailPlaceholder}
                aria-label={reset.emailLabel}
                aria-describedby={error ? 'login-error' : undefined}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={FIELD_CLASS}
                required
              />
              <Input
                ref={passwordRef}
                type="password"
                name="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                placeholder={t.passwordPlaceholder}
                aria-label={t.passwordPlaceholder}
                aria-describedby={[mode === 'signup' && 'login-password-rule', error && 'login-error'].filter(Boolean).join(' ') || undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={FIELD_CLASS}
                required
              />
              {mode === 'signup' && (
                <>
                  <p id="login-password-rule" className="text-xs text-[var(--github-text-secondary)]">{newPassword.rule}</p>
                  <SuggestedPassword value={password} onSuggest={fillPassword} disabled={loading} />
                </>
              )}

              {mode === 'login' && (
                <p className="text-right -mt-1">
                  <Button
                    type="button"
                    variant="link"
                    size="link-inline"
                    onClick={() => switchMode('reset')}
                    className={`min-h-11 text-xs font-mono ${TEXT_LINK_CLASS}`}
                  >
                    {t.forgotPassword}
                  </Button>
                </p>
              )}

              {error && (
                <p id="login-error" role="alert" className="text-[var(--github-red)] text-xs font-mono">{error}</p>
              )}

              <Button
                type="submit"
                variant="emerald"
                size="tl-install-cta"
                disabled={loading}
                className={SUBMIT_CLASS}
              >
                {loading ? '...' : mode === 'login' ? t.signIn : t.createTheAccount}
              </Button>
            </form>

            <p className="mt-2 text-center text-xs text-[var(--github-text-secondary)] font-mono">
              {mode === 'login' ? t.noAccount : t.haveAccount}
              <Button
                type="button"
                variant="link"
                size="link-inline"
                onClick={() => switchMode(mode === 'login' ? 'signup' : 'login')}
                className={`min-h-11 px-1 ${TEXT_LINK_CLASS}`}
              >
                {mode === 'login' ? t.createAccount : t.signIn}
              </Button>
            </p>
            {/* Shown when signing in too: a first GitHub or Google sign-in creates the account. */}
            <p className="mt-2 text-center text-xs leading-relaxed text-[var(--github-text-secondary)]">
              {t.terms.before}
              <a href={localizePath(TERMS_PATH, locale)} target="_blank" rel="noopener" className={TEXT_LINK_CLASS}>{t.terms.link}</a>
              {t.terms.between}
              <a href={localizePath(PRIVACY_PATH, locale)} target="_blank" rel="noopener" className={TEXT_LINK_CLASS}>{t.terms.privacy}</a>
              {t.terms.after}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
