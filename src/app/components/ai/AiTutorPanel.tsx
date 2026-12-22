/**
 * AiTutorPanel — THI-111 step 6/8.
 *
 * The BYOK AI tutor (cf. ADR-002 + ADR-005), next to the page, which is
 * never blurred nor blocked: the learner asks about a lesson they can still read, scroll and type in.
 *  - phone (< 768 px): full screen, a modal dialog (focus trap)
 *  - tablet and laptop: a floating card in the corner, the page stays usable
 *  - wide screen (>= 1536 px): a column on the right, the page makes room for
 *    it (`data-tutor-open` on <html>, rule in theme.css)
 *
 * Lifecycle:
 *  - render returns `null` when `VITE_AI_TUTOR_ENABLED !== 'true'` (plan §10.1
 *    feature flag — kill-switch via Vercel env without a revert PR)
 *  - opens via the bottom-right trigger or `Ctrl+I` / `Cmd+I` (plan §10.3)
 *  - first-time UX: consent gate → key entry → conversation
 *
 * Defense-in-depth:
 *  - `useAiTutor` runs sanitizeUserInput / sanitizeModelChunk / detectKeyLeak
 *  - `MessageList` renders via react-markdown WITHOUT rehype-raw (HTML stays
 *    inert) and without anchor href → links cannot exfiltrate
 *  - the key input uses `type="password"` + `autocomplete="off"` so browser
 *    form-fillers / extensions don't see it
 */
import { useFocusTrap } from '@/lib/hooks/useFocusTrap';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';

import { buildPlatformContext } from '@/app/data/platformContext';
import {
  AI_SESSION_CLEARED_EVENT,
  forgetKey as kmForgetKey,
  hasKey as kmHasKey,
  isEncrypted as kmIsEncrypted,
  PROVIDER_KEY,
  type Provider,
} from '@/lib/ai/keyManager';
import { getModelLabel } from '@/lib/ai/providers';
import { PROVIDER_LABELS } from '@/lib/ai/providers/meta';
import type { TutorLang } from '@/lib/ai/systemPrompt';
import { useAiTutor, type LessonContext } from '@/lib/ai/useAiTutor';
import { useResolvedModel } from '@/lib/hooks/useResolvedModel';
import type { UserRole } from '@/app/types/database';
import { AI_TUTOR_COPY } from '@/app/i18n/aiTutor';
import { useLocale } from '@/app/i18n/locale';

import { useIsMobile } from '../ui/use-mobile';

import { AiConsentModal } from './AiConsentModal';
import { AiKeySetup } from './AiKeySetup';
import { AiPassphrasePrompt } from './AiPassphrasePrompt';
import { MessageInput } from './parts/MessageInput';
import { MessageList } from './parts/MessageList';
import { RateLimitBadge } from './parts/RateLimitBadge';
import { TutorHeader } from './parts/TutorHeader';
import { DirectModeOffer, ErrorBanner, LeakWarningBanner } from './parts/TutorNotices';
import { TutorSettings } from './parts/TutorSettings';
import { TutorStarters, type StarterSet } from './parts/TutorStarters';

interface Props {
  lang?: TutorLang;
  /** The open lesson. `hasExercise` only picks the suggested questions. */
  lessonContext?: LessonContext & { hasExercise?: boolean };
  /**
   * Current user RBAC role (THI-275 Stage B2). The caller (Layout / page that
   * renders this panel) is expected to resolve via `useUserRole()` and pass
   * the result here. When omitted (anonymous users, tests, or the future
   * landing-page tutor surface), the dispatcher in `getSystemPrompt` falls
   * back to the student prompt — the most restrictive and the safest
   * default. `pending_teacher` is explicitly mapped to student by the
   * dispatcher (defense-in-depth: pending teachers are not yet approved).
   * A lesson page never passes it: there, everyone gets the tutor of the lesson.
   */
  role?: UserRole | null;
  /**
   * When true, the floating trigger (FAB) is raised on coarse-pointer (touch)
   * viewports so it clears the terminal mobile key bar (THI-307) — that bar is
   * only rendered inside the lesson terminal, so pages without it omit this and
   * keep the FAB in the bottom-right corner.
   */
  liftAboveMobileBar?: boolean;
}

/** The tutor (and its floating button) is shown only when the deploy enables it. */
export function isAiTutorEnabled(): boolean {
  return import.meta.env.VITE_AI_TUTOR_ENABLED === 'true';
}

function readStoredProvider(): Provider {
  try {
    const v = localStorage.getItem(PROVIDER_KEY);
    // 'openai' is no longer offered: OpenAI refuses browser calls (CORS), so
    // a learner who picked it earlier lands on the default instead of a
    // provider that can only fail.
    if (v === 'openrouter' || v === 'anthropic' || v === 'gemini') return v;
  } catch {
    /* ignore */
  }
  return 'openrouter';
}

export function AiTutorPanel({ lang = 'fr', lessonContext, role, liftAboveMobileBar = false }: Props) {
  const [enabled] = useState<boolean>(() => isAiTutorEnabled());
  const [open, setOpen] = useState(false);
  const [provider, setProviderState] = useState<Provider>(() => readStoredProvider());
  const [hasStoredKey, setHasStoredKey] = useState(false);
  // THI-263 — encrypted mode awareness:
  //   - `isEncryptedMode` reflects whether the current provider's stored key
  //     is in IndexedDB (AES-GCM/PBKDF2) rather than plain localStorage.
  //   - `passphrase` is the user-supplied secret for the current panel session,
  //     never persisted (no localStorage, no sessionStorage). It lives only in
  //     React state and is cleared when the panel closes, the provider changes,
  //     or the user forgets the key. Fixes A1 finding from llm-security-auditor
  //     audit 2026-05-23: AiTutorPanel previously omitted `passphrase` from the
  //     `useAiTutor` call, making encrypted-mode users hit `no_key` forever.
  const [isEncryptedMode, setIsEncryptedMode] = useState(false);
  const [passphrase, setPassphrase] = useState('');

  const [settingsOpen, setSettingsOpen] = useState(false);

  const locale = useLocale();
  const t = AI_TUTOR_COPY[locale].panel;
  const dialogRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  // Full screen on a phone: a modal, so Tab stays inside. Elsewhere the page
  // stays in use, and the panel only takes the focus when it opens.
  const modal = useIsMobile();
  useFocusTrap(open && modal, dialogRef);
  useEffect(() => {
    if (!open || modal) return;
    const panel = dialogRef.current;
    if (panel && !panel.contains(document.activeElement)) panel.focus({ preventScroll: true });
  }, [open, modal]);

  // A wide page makes room for the panel (theme.css).
  useLayoutEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    root.dataset.tutorOpen = '';
    return () => {
      delete root.dataset.tutorOpen;
    };
  }, [open]);

  // Single source of truth for "which model is actually used" — `resolveModel`
  // reads the learner's choice (Settings page), then the Vercel env override
  // `VITE_AI_TUTOR_<PROVIDER>_MODEL`, then `DEFAULT_MODELS`. Same helper as
  // `AiSettings`, so the two surfaces never disagree. Not memoised on purpose:
  // the choice can change on the Settings page while this panel stays
  // mounted: `useResolvedModel` re-reads it on every render and listens to
  // the `storage` event, so a change made in another tab applies at once.
  const model = useResolvedModel(provider);

  // THI-148 V1.0.1 — static, public-only platform overview injected as
  // <platform_context>. Same trust class as lessonContext (curriculum data,
  // never user input). The curriculum is a module-scope constant, so the
  // string only depends on the language.
  const platformContext = useMemo(() => buildPlatformContext(locale), [locale]);

  const tutor = useAiTutor({
    provider,
    model,
    lang,
    lessonContext,
    platformContext,
    // THI-263 — passphrase only sent when needed. `undefined` for plain mode
    // keeps `keyManager.getKey()` on its happy path (localStorage read).
    passphrase: isEncryptedMode && passphrase.length > 0 ? passphrase : undefined,
    // THI-275 Stage B2 — RBAC role forwarded so `getSystemPrompt` can pick
    // the per-role prompt. `undefined` (anonymous, tests) falls back to the
    // student prompt — the safest default per the dispatcher contract.
    role: role ?? undefined,
  });

  const { abort, clearError } = tutor;
  const setProvider = useCallback((next: Provider) => {
    // The answer in progress belongs to the previous provider: end it, or it
    // would go on being billed with no Stop button in sight.
    abort();
    clearError();
    setProviderState(next);
    // THI-263 — switching provider invalidates the passphrase: the new
    // provider may use a different storage mode (plain vs encrypted), or
    // simply require its own secret. Drop the in-memory value rather than
    // leak it across keys.
    setPassphrase('');
    try {
      localStorage.setItem(PROVIDER_KEY, next);
    } catch {
      /* ignore */
    }
  }, [abort, clearError]);

  // Refresh `hasStoredKey` and `isEncryptedMode` whenever the provider
  // changes or the panel opens. Both flags drive the onboarding ↔ passphrase
  // prompt ↔ conversation switch in the render tree.
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    void Promise.all([kmHasKey(provider), kmIsEncrypted(provider)]).then(
      ([keyPresent, encrypted]) => {
        if (cancelled) return;
        setHasStoredKey(keyPresent);
        setIsEncryptedMode(encrypted);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [provider, open, enabled]);

  // THI-263 — closing the panel must drop the in-memory passphrase so that
  // a re-open forces a fresh unlock. We do this synchronously inside a
  // dedicated `closePanel` callback rather than via a useEffect that watches
  // `open` (that would trigger `react-hooks/set-state-in-effect`). Every
  // existing close path (X button, Escape key) routes
  // through this callback below.
  const closePanel = useCallback(() => {
    // The focus goes back to the button, unless the learner is already
    // elsewhere in the page (typing in the terminal, for instance).
    const active = document.activeElement;
    const focusIsOurs = active === document.body || !!dialogRef.current?.contains(active);
    setOpen(false);
    setSettingsOpen(false);
    setPassphrase('');
    clearError();
    if (focusIsOurs) triggerRef.current?.focus();
  }, [clearError]);

  // Every toggle (FAB, Ctrl+I) closes through `closePanel` so the unlocked
  // passphrase never survives a close, whatever the path.
  const togglePanel = useCallback(() => {
    if (open) closePanel();
    else setOpen(true);
  }, [open, closePanel]);

  // Sign-out (here or in another tab) wipes the stored AI data: close the
  // panel and drop the unlocked passphrase so the next learner cannot use the
  // previous one's encrypted key.
  useEffect(() => {
    window.addEventListener(AI_SESSION_CLEARED_EVENT, closePanel);
    return () => window.removeEventListener(AI_SESSION_CLEARED_EVENT, closePanel);
  }, [closePanel]);

  // Ctrl+I / Cmd+I global shortcut. Skip when the focus is on a form field
  // outside the panel itself, so typing 'i' in another input is unaffected.
  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'i' && e.key !== 'I') return;
      if (!(e.ctrlKey || e.metaKey)) return;
      const target = e.target as HTMLElement | null;
      const inField =
        !!target &&
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) &&
        !dialogRef.current?.contains(target);
      if (inField) return;
      e.preventDefault();
      togglePanel();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [enabled, togglePanel]);

  // Escape closes the panel, but only from the panel (or from nowhere): the
  // terminal and the page's own dialogs have their use for that key.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      const active = document.activeElement;
      if (active !== document.body && !dialogRef.current?.contains(active)) return;
      e.preventDefault();
      closePanel();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, closePanel]);

  if (!enabled) return null;

  const wrongPassphrase = tutor.error?.code === 'wrong_passphrase';
  const locked = isEncryptedMode && (passphrase.length === 0 || wrongPassphrase);
  const inConversation = tutor.consentGiven && hasStoredKey && !locked;
  // Staff prompts always answer directly: the guided mode is a learner's.
  const isStaff = role === 'teacher' || role === 'institution_admin' || role === 'super_admin';
  const starters: StarterSet = lessonContext
    ? lessonContext.hasExercise ? 'lesson' : 'lessonNoExercise'
    : role === 'teacher' ? 'teacher' : 'platform';
  const forgetKey = () => {
    tutor.abort();
    tutor.clearError();
    void tutor.forgetKey();
    setHasStoredKey(false);
    // THI-263 — `forgetKey` removes both plain and encrypted entries, so reset
    // the matching UI state too.
    setIsEncryptedMode(false);
    setPassphrase('');
    setSettingsOpen(false);
  };

  // Inside a lesson, raise the FAB above the bottom chrome: the terminal mobile
  // key bar (~57px, touch only) AND the persistent lesson nav footer (THI-313,
  // shown on every `<lg` viewport). The lift is keyed on the SAME breakpoint as
  // that footer (`lg:hidden`) — NOT on `pointer:coarse` — because the footer
  // also shows on narrow fine-pointer viewports (a resized desktop window),
  // where a coarse-only lift left the FAB overlapping the "Suivant" button.
  // +5rem (80px) clears the footer with a comfortable gap; reset to the corner
  // anchor at `lg` (no footer there). Clearance is invariant to the safe-area
  // inset: the footer's pb and the FAB's bottom both track
  // env(safe-area-inset-bottom) with slope 1, so the gap = 80px − (footer pt
  // 12px + 44px nav button + ~1px border) ≈ 23px for ANY inset value. Verified
  // empirically on prod at 390px: footer 69px tall, FAB bottom edge at 96px,
  // gap +27px (inset 0); iPhone PWA inset ~34px → gap +23px. No overlap possible.
  const fabBottomClass = liftAboveMobileBar
    ? 'bottom-[calc(max(1rem,env(safe-area-inset-bottom))+5rem)] lg:bottom-[max(1rem,env(safe-area-inset-bottom))]'
    : 'bottom-[max(1rem,env(safe-area-inset-bottom))]';

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={togglePanel}
        aria-label={t.openAria}
        // Hover tooltip (desktop) / long-press (touch) — keeps the icon-only FAB
        // discoverable without adding a text pill that would defeat the size
        // reduction. The aria-label remains the screen-reader source of truth.
        title={t.fabTitle}
        aria-expanded={open}
        aria-controls="ai-tutor-panel"
        // Covered by the open panel, which has its own close button.
        tabIndex={open ? -1 : undefined}
        // bottom uses max(1rem, env(safe-area-inset-bottom)) so the FAB sits
        // above the iPhone home indicator in PWA standalone mode (THI-147).
        // The pattern matches MarkdownPage and PrivacyPolicy already-fixed FABs.
        //
        // Position (THI-152 brick 3/9): right-6 (24px) anchors the FAB in the
        // bottom-right corner cleanly. The legacy right-20 (80px) was a
        // V1 (THI-111) precaution against overlapping the Landing
        // scroll-to-top FAB, but the AI tutor is only rendered on
        // Dashboard / LessonPage / CommandReference — none of which carry
        // a scroll-to-top FAB. So the precaution was dead weight that
        // pushed the icon awkwardly off the corner.
        //
        // Sizing (THI-308 UX 2026 recalibration — supersedes THI-152 brick 5/9):
        // mobile 44 px (h-11, exact Apple HIG floor — comfort kept via the
        // 100% opacity + ring + shadow rather than extra surface area),
        // desktop 48 px (md:h-12, Material 3 "default" FAB). The previous
        // 56 px (md:h-14) read as visually heavy on desktop density per
        // @thierry empirical feedback (2026-05-31) — 48 px keeps the FAB a
        // clear primary anchor without dominating the corner.
        //
        // The asymmetry is intentional: a FAB is the only desktop button
        // exempt from the "≤40 px compact density" rule because it is the
        // primary visual anchor of the surface.
        //
        // Always-100% opacity so the Sparkles is unambiguously visible on
        // every background; active:scale-95 gives a tactile press feedback
        // on touch devices that the previous hover-only affordance could
        // not deliver on Safari iOS (no hover state).
        className={`tl-tutor-button fixed ${fabBottomClass} right-6 z-40 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--github-accent)] text-white shadow-lg ring-1 ring-black/30 transition active:scale-95 hover:bg-[var(--github-accent-hover)] outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 focus-visible:ring-offset-0 md:h-12 md:w-12`}
      >
        <Sparkles size={20} strokeWidth={2} aria-hidden="true" />
      </button>

      {open && (
        <div
          ref={dialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal={modal ? true : undefined}
          aria-labelledby="ai-tutor-title"
          id="ai-tutor-panel"
          // Phone: clear of the notch and of the home bar. Reset from `md` up.
          style={{
            paddingTop: 'var(--inset-top)',
            paddingBottom: 'env(safe-area-inset-bottom, 0px)',
          }}
          // `max-w-full overflow-x-hidden` guards the phone layout against a
          // long word widening the panel (THI-152).
          // z: above everything on a phone; elsewhere above the FAB (40) but
          // under the menu drawer (46) and the dialogs.
          className="tl-tutor fixed inset-0 z-[70] flex max-w-full flex-col overflow-x-hidden bg-[var(--github-bg-primary)] outline-none md:inset-auto md:bottom-[max(1rem,env(safe-area-inset-bottom))] md:right-[max(1rem,env(safe-area-inset-right))] md:z-[44] md:h-[min(40rem,calc(100dvh-2rem-env(safe-area-inset-bottom)))] md:w-[420px] md:rounded-xl md:border md:!p-0 md:shadow-2xl 2xl:inset-y-0 2xl:right-0 2xl:h-auto 2xl:rounded-none 2xl:border-y-0 2xl:border-r-0 2xl:shadow-none"
        >
          <TutorHeader
            provider={PROVIDER_LABELS[provider]}
            model={getModelLabel(model)}
            settings={inConversation ? { open: settingsOpen, onToggle: () => setSettingsOpen((v) => !v) } : undefined}
            onClose={closePanel}
          />
          {(!inConversation || settingsOpen) && (
            <TutorSettings
              provider={provider}
              onProvider={setProvider}
              onForgetKey={tutor.consentGiven && hasStoredKey ? forgetKey : undefined}
            />
          )}

          {!tutor.consentGiven ? (
            <AiConsentModal
              onAccept={tutor.giveConsent}
              showKeySteps={provider === 'openrouter'}
              onDismiss={closePanel}
            />
          ) : !hasStoredKey ? (
            <AiKeySetup
              provider={provider}
              onSaved={() => {
                setHasStoredKey(true);
                // THI-263 — recheck encryption status: AiKeySetup may have
                // saved an encrypted record, in which case the next render
                // should route to AiPassphrasePrompt rather than straight
                // to the conversation (the panel still has no passphrase
                // in memory at this point).
                void kmIsEncrypted(provider).then(setIsEncryptedMode);
              }}
            />
          ) : !inConversation ? (
            <>
              {wrongPassphrase && tutor.error && <ErrorBanner code={tutor.error.code} message={tutor.error.safeMessage} />}
              <AiPassphrasePrompt
                onSubmit={(next) => {
                  tutor.clearError();
                  setPassphrase(next);
                }}
              />
            </>
          ) : (
            <>
              {tutor.error && <ErrorBanner code={tutor.error.code} message={tutor.error.safeMessage} />}
              {tutor.leakWarning && <LeakWarningBanner />}
              {tutor.shouldOfferDirectMode && !tutor.isStreaming && !isStaff && (
                <DirectModeOffer onAccept={tutor.acceptDirectModeOnce} onDismiss={tutor.dismissDirectModeOffer} />
              )}
              {tutor.messages.length === 0 ? (
                <TutorStarters set={starters} onAsk={(question) => void tutor.send(question)} />
              ) : (
                <MessageList messages={tutor.messages} isStreaming={tutor.isStreaming} />
              )}
              <MessageInput onSend={tutor.send} streaming={tutor.isStreaming} onStop={tutor.abort}>
                {!isStaff && (
                  <span aria-live="polite">
                    {t.mode(tutor.mode)}
                    {tutor.mode === 'direct' && (
                      <>
                        {' · '}
                        <button
                          type="button"
                          onClick={() => tutor.setMode('socratic')}
                          className="min-h-11 underline outline-none md:min-h-0 hover:text-[var(--github-text-primary)] focus-visible:ring-2 focus-visible:ring-emerald-500/60"
                        >
                          {t.backToSocratic}
                        </button>
                      </>
                    )}
                  </span>
                )}
                <RateLimitBadge remaining={tutor.remainingRequests} onReset={tutor.resetRateCounter} />
              </MessageInput>
            </>
          )}
        </div>
      )}
    </>
  );
}

// Re-export so consumers can call forgetKey from the panel context if needed.
export { kmForgetKey };
