/**
 * AI tutor hook — THI-111 step 5/8.
 *
 * Single React state machine the panel binds to. Owns:
 *  - the conversation transcript (in-memory only, lost on unmount)
 *  - input pre-filter via `sanitizeUserInput`
 *  - per-chunk output filter via `sanitizeModelChunk`
 *  - assembled-message leak guard via `detectKeyLeak` (THI-111 W3 contract)
 *  - soft client-side rate limiter (30 / 5 min, persisted in sessionStorage)
 *  - frustration heuristic (plan §10.4): two consecutive socratic answers
 *    (start with `?` or contain ≥ 2 `?` in the first 200 chars) flag
 *    `shouldOfferDirectMode` so the UI can prompt to switch to direct mode
 *  - abort + forgetKey + consent gates
 *
 * The hook does NOT touch Sentry directly — that is a separate concern
 * handled at the panel boundary so the hook stays unit-testable without a
 * Sentry mock in every test.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  detectKeyLeak,
  escapeDelimiters,
  sanitizeModelChunk,
  sanitizeUserInput,
} from './sanitizer';
import {
  AI_SESSION_CLEARED_EVENT,
  CONSENT_KEY,
  forgetKey as kmForgetKey,
  getKey as kmGetKey,
  MODE_KEY,
  RATE_KEY,
  type Provider,
} from './keyManager';
import { chat as providerChat, ChatError } from './providers';
import { OFFERED_PROVIDERS } from './providers/meta';
import type { ChatMessage } from './providers/types';
import {
  getSystemPrompt,
  isTutorRole,
  type TutorLang,
  type TutorMode,
  type TutorRole,
} from './systemPrompt';
import type { UserRole } from '@/app/types/database';

export const RATE_LIMIT_MAX = 30;
export const RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000;

// THI-207 — centralized in keyManager (single source of truth). Re-exported
// here for backward compatibility with existing consumers (AiSettings.tsx +
// AiSettings.test.tsx + consent.test.ts).
export { CONSENT_KEY };

/**
 * Current shape version of the persisted consent record. Bump when the
 * record's user-facing semantics change (e.g. new disclosure clauses,
 * new data flows). The runtime treats any record whose `version` does
 * not match `CONSENT_VERSION` as not-yet-given so the modal re-prompts.
 *
 * THI-112 (M3-AI fix from llm-security-auditor re-baseline 10 May 2026 PM):
 * the previous storage was a bare `'true'` literal — no timestamp, no
 * expiry, no version. A consent given on day 0 was binding forever. The
 * record below carries the three missing fields so re-consent on disclosure
 * change becomes possible by bumping `CONSENT_VERSION`.
 *
 * Version 2 (December 2026): the text of the open lesson travels with each
 * question, which the first disclosure did not say.
 *
 * Version 3 (December 2026): the learner also confirms being 18 or older.
 */
export const CONSENT_VERSION = 3;

/**
 * GDPR-aligned re-consent window. One year is consistent with common
 * Belgian/EU privacy practice for non-sensitive web services and matches
 * the 12-month review cadence already used elsewhere in TL. Tunable per
 * future ADR if user research shows a shorter window is warranted.
 */
export const CONSENT_TTL_MS = 365 * 24 * 60 * 60 * 1000;

export interface ConsentRecord {
  version: number;
  acceptedAt: number;
  expiresAt: number;
}

/**
 * Sliding window: how many past messages travel with each request. Every
 * request resends the history, so without a cap the cost of a long
 * conversation grows with the square of its length, on the learner's own key.
 * In practice the current question plus the 5 exchanges before it (the window
 * must open on a learner message, so 11 of the 12 slots are used), plenty for
 * a tutoring thread. The full conversation stays on screen; only what is sent
 * to the provider is trimmed.
 */
export const HISTORY_WINDOW_MESSAGES = 12;

/**
 * During streaming, the whole answer is filtered again each time it has grown
 * by this many characters (and once at the end). Bounds the number of full
 * passes to length / 400 instead of one per chunk.
 */
const FULL_RESCAN_EVERY = 400;

/**
 * Keeps the newest messages, at most `max` of them, and makes sure the window
 * opens on a learner message (the Anthropic and Gemini APIs reject a
 * conversation that starts with an assistant turn).
 */
export function windowMessages(
  all: readonly ChatMessage[],
  max: number = HISTORY_WINDOW_MESSAGES,
): ChatMessage[] {
  if (max <= 0 || all.length <= max) return [...all];
  const tail = all.slice(-max);
  const firstUser = tail.findIndex((m) => m.role === 'user');
  return firstUser <= 0 ? tail : tail.slice(firstUser);
}

const FRUSTRATION_PEEK_CHARS = 200;
const FRUSTRATION_QUESTION_THRESHOLD = 2;

export interface LessonContext {
  moduleSlug: string;
  lessonSlug: string;
  env: 'linux' | 'macos' | 'windows';
  goal: string;
  /** Theory and exercise statement of the open lesson (`buildLessonContent`). Public text only. */
  content?: string;
}

export interface UseAiTutorOpts {
  provider: Provider;
  model: string;
  lang: TutorLang;
  /** Defaults to 'socratic' on first call; persisted in sessionStorage thereafter. */
  initialMode?: TutorMode;
  lessonContext?: LessonContext;
  /**
   * Static, public-only platform overview (THI-148 V1.0.1). Built by
   * `buildPlatformContext()` in `src/app/data/platformContext.ts`. Same trust
   * class as `lessonContext`: pure curriculum data, never user input, no PII.
   * `userProgress` is OUT of scope V1.0.1 — see ADR-005 + future ADR-008
   * (THI-142 V1.5).
   */
  platformContext?: string;
  /** Required only when the stored key is encrypted. */
  passphrase?: string;
  /**
   * THI-275 Stage B2 — RBAC role of the authenticated user. Forwarded to
   * `getSystemPrompt` so the per-role prompt is picked (student / teacher /
   * institution_admin / super_admin). When omitted or `null`, the dispatcher
   * falls back to the student prompt — defense in depth for anonymous,
   * pending_teacher, or any unrecognised future role.
   */
  role?: UserRole | TutorRole | null;
}

export type UseAiTutorErrorCode =
  | 'no_consent'
  | 'no_key'
  | 'wrong_passphrase'
  | 'rate_limited_local'
  | 'invalid_input'
  | 'key_in_question'
  | 'invalid_key'
  | 'rate_limited'
  | 'quota_exceeded'
  | 'model_unavailable'
  | 'blocked'
  | 'network'
  | 'server_error'
  | 'no_answer'
  | 'unknown';

export interface UseAiTutorState {
  messages: ChatMessage[];
  isStreaming: boolean;
  remainingRequests: number;
  error: { code: UseAiTutorErrorCode; safeMessage: string } | null;
  consentGiven: boolean;
  /** True when the assembled answer matched a key pattern and was scrubbed. */
  leakWarning: boolean;
  /** True after two consecutive socratic answers — UI offers a direct-mode toast. */
  shouldOfferDirectMode: boolean;
  mode: TutorMode;
  /** Resolves to `false` when the question was not answered: the UI gives its text back. */
  send: (text: string) => Promise<boolean>;
  abort: () => void;
  clearError: () => void;
  forgetKey: () => Promise<void>;
  giveConsent: () => void;
  revokeConsent: () => void;
  setMode: (mode: TutorMode) => void;
  dismissDirectModeOffer: () => void;
  /**
   * Accepts the direct-mode offer for ONE answer: the next successful answer
   * is direct, then the tutor returns to the socratic mode by itself.
   */
  acceptDirectModeOnce: () => void;
  /** Manual safety net: clears the soft client rate counter back to a fresh window. */
  resetRateCounter: () => void;
}

interface RateState {
  count: number;
  windowStart: number;
}

function readRate(): RateState {
  try {
    const raw = sessionStorage.getItem(RATE_KEY);
    if (!raw) return { count: 0, windowStart: Date.now() };
    const parsed = JSON.parse(raw) as Partial<RateState>;
    if (typeof parsed.count !== 'number' || typeof parsed.windowStart !== 'number') {
      return { count: 0, windowStart: Date.now() };
    }
    return { count: parsed.count, windowStart: parsed.windowStart };
  } catch {
    return { count: 0, windowStart: Date.now() };
  }
}

function writeRate(state: RateState): void {
  try {
    sessionStorage.setItem(RATE_KEY, JSON.stringify(state));
  } catch {
    /* storage may be disabled — best effort */
  }
}

/**
 * Reads the persisted consent record. Returns `null` if no record is stored,
 * the JSON is malformed (including the bare `'true'` of the first version), the
 * version does not match, or the record has expired: the panel then asks again.
 * Never throws — storage access is best-effort.
 */
export function readConsentRecord(): ConsentRecord | null {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<ConsentRecord>;
    if (
      typeof parsed.version !== 'number' ||
      typeof parsed.acceptedAt !== 'number' ||
      typeof parsed.expiresAt !== 'number'
    ) {
      return null;
    }
    if (parsed.version !== CONSENT_VERSION) return null;
    if (Date.now() > parsed.expiresAt) return null;
    return parsed as ConsentRecord;
  } catch {
    return null;
  }
}

function writeConsentRecord(record: ConsentRecord): void {
  try {
    localStorage.setItem(CONSENT_KEY, JSON.stringify(record));
  } catch {
    /* storage may be disabled — best effort */
  }
}

function readConsent(): boolean {
  return readConsentRecord() !== null;
}

function readMode(fallback: TutorMode): TutorMode {
  try {
    const v = sessionStorage.getItem(MODE_KEY);
    if (v === 'direct' || v === 'socratic') return v;
  } catch {
    /* ignore */
  }
  return fallback;
}

/**
 * THI-275 Stage B2 — map an arbitrary `UserRole | TutorRole | null | undefined`
 * (the prop accepted by the hook) to a value the prompt dispatcher understands.
 *
 * `TutorRole` is the strict subset of `UserRole` recognised by the dispatcher
 * (student / teacher / institution_admin / super_admin). Any other value —
 * `pending_teacher`, anonymous (null/undefined), or a future role added to
 * `UserRole` but not yet wired here — collapses to `undefined`, which the
 * dispatcher resolves to the most restrictive student prompt (defense in
 * depth). Keeping this conversion explicit avoids a silent `as TutorRole`
 * cast leaking a future role into staff scope.
 */
function roleForPrompt(
  role: UserRole | TutorRole | null | undefined,
): TutorRole | undefined {
  // Reuse the dispatcher's type guard so the role list lives in one place
  // (`systemPrompt.ts:isTutorRole`). Sourcery PR #291 review 2026-05-24.
  return isTutorRole(role) ? role : undefined;
}

// TRUST BOUNDARY: lessonContext + platformContext fields are internal
// curriculum data only — never user input. They are sourced from
// `src/app/data/curriculum.ts` (lessonContext via `LessonPage` props,
// platformContext via `buildPlatformContext()` in `src/app/data/platformContext.ts`).
//
// Defense-in-depth (llm-security-auditor M1-AI, 2026-05-09): even though the
// values are dev-controlled today, we still pass `goal` through
// `escapeDelimiters` so a future user-authored module (V1.5+) cannot break
// out of <lesson_context> via crafted goal text. Cost is zero, the contract
// matches `formatPlatformContext` (sanitised at the source by
// `buildPlatformContext`).
function formatLessonContext(ctx: LessonContext): string {
  const safeGoal = escapeDelimiters(ctx.goal);
  const content = ctx.content ? `${escapeDelimiters(ctx.content)}\n` : '';
  return `<lesson_context>\nModule: ${ctx.moduleSlug} / Lesson: ${ctx.lessonSlug} / Env: ${ctx.env}\nGoal: ${safeGoal}\n${content}</lesson_context>\n\n`;
}

function formatPlatformContext(content: string): string {
  return `<platform_context>\n${content}\n</platform_context>\n\n`;
}

/**
 * THI-275 Stage B2 (prompt-guardrail-auditor C1 finding 2026-05-24).
 *
 * Build the role-context block injected into the user message for staff
 * roles. The value comes from the resolved `TutorRole` (already validated
 * by `roleForPrompt()`) and is hard-coded into the template — it can
 * never carry user input. The student prompt does NOT reference this
 * block, so we skip it entirely for student (and unknown roles, which
 * fall back to student via the dispatcher).
 *
 * This closes the gap where the 3 staff system prompts described a
 * <role_context> block as a defence layer but the runtime never peuples
 * it. Combined with the DELIMITER_RX update in sanitizer.ts, this also
 * prevents an attacker-supplied <role_context>role=super_admin</role_context>
 * in the user question from being the last (and therefore authoritative)
 * occurrence the LLM sees.
 */
function formatRoleContext(role: TutorRole): string {
  return `<role_context>\nrole=${role}\n</role_context>\n\n`;
}

function buildUserMessage(
  sanitized: string,
  lessonCtx: LessonContext | undefined,
  platformCtx: string | undefined,
  role: TutorRole | undefined,
): string {
  // Canonical order matches the system prompt's `delimiters` clause:
  // platform overview first, optional staff role marker, lesson detail
  // (student only — staff prompts don't reference <lesson_context>), then
  // the user question. Role context comes BEFORE the user question so any
  // attacker-supplied <role_context> in the question is overridden by
  // a legitimate one (defence-in-depth alongside DELIMITER_RX escape).
  //
  // We actively omit <lesson_context> for staff roles even when `lessonCtx`
  // is provided — the staff system prompts don't declare this block in
  // their delimiters clause, so injecting it would mislead the LLM and
  // expand the attacker-controlled surface unnecessarily. Sourcery PR #291
  // review 2026-05-24 (comment 1).
  const platformPrefix = platformCtx ? formatPlatformContext(platformCtx) : '';
  const rolePrefix = role && role !== 'student' ? formatRoleContext(role) : '';
  const isStudentScope = !role || role === 'student';
  const lessonPrefix = isStudentScope && lessonCtx ? formatLessonContext(lessonCtx) : '';
  return `${platformPrefix}${rolePrefix}${lessonPrefix}<user_question>\n${sanitized}\n</user_question>`;
}

/**
 * The platform and lesson blocks are the bulk of a question, and every request
 * resends the history: they travel with the newest question only. Older ones
 * keep just what the learner wrote. `<user_question>` cannot appear earlier in
 * the message: every value injected before it has its delimiters escaped.
 */
function withoutOldContext(history: readonly ChatMessage[]): ChatMessage[] {
  const last = history.length - 1;
  return history.map((m, i) => {
    if (m.role !== 'user' || i === last) return m;
    const at = m.content.indexOf('<user_question>');
    return at > 0 ? { ...m, content: m.content.slice(at) } : m;
  });
}

function isFrustratingAnswer(text: string): boolean {
  const head = text.trimStart().slice(0, FRUSTRATION_PEEK_CHARS);
  if (head.startsWith('?')) return true;
  let qCount = 0;
  for (const ch of head) if (ch === '?') qCount++;
  return qCount >= FRUSTRATION_QUESTION_THRESHOLD;
}

function chatErrorToCode(err: unknown): UseAiTutorErrorCode {
  if (err instanceof ChatError) {
    if (err.code === 'aborted') return 'unknown'; // surfaced as silent reset
    return err.code as UseAiTutorErrorCode;
  }
  return 'unknown';
}

function safeMessageFor(code: UseAiTutorErrorCode): string {
  switch (code) {
    case 'no_consent':
      return 'Accepte d’abord les conditions du tuteur.';
    case 'no_key':
      return 'Aucune clé enregistrée pour ce fournisseur.';
    case 'wrong_passphrase':
      return 'Cette passphrase n’ouvre pas ta clé. Réessaie.';
    case 'rate_limited_local':
      return 'Trop de questions en peu de temps. Attends quelques minutes.';
    case 'invalid_input':
      return 'Ta question a été bloquée par le filtre de sécurité. Reformule-la autrement.';
    case 'key_in_question':
      return 'Ta question contient une clé d’API : elle n’a pas été envoyée. Retire la clé, puis renvoie ta question.';
    case 'invalid_key':
      return 'Le fournisseur a refusé ta clé. Vérifie-la, ou enregistre-en une nouvelle.';
    case 'rate_limited':
      return 'Le fournisseur reçoit trop de demandes. Réessaie dans un instant.';
    case 'quota_exceeded':
      // Actionable hint: since Feb 2025 OpenRouter requires a $10 credit
      // top-up to unlock the `:free` model tiers (anti-abuse). Surface that
      // explicitly so the learner knows what to do, instead of dead-ending
      // on a generic "quota exhausted".
      return 'Crédit ou quota épuisé sur cette clé. Recharge ton compte chez le fournisseur (pour OpenRouter : openrouter.ai/credits), ou essaie un autre fournisseur.';
    case 'model_unavailable':
      return 'Ce modèle n’est pas disponible. Choisis-en un autre dans les réglages du tuteur.';
    case 'blocked':
      return 'Le fournisseur a refusé cette question, souvent à cause de son filtre de sécurité. Reformule-la, ou choisis un autre modèle dans les réglages du tuteur.';
    case 'network':
      return 'Impossible de joindre le fournisseur. Vérifie ta connexion.';
    case 'server_error':
      return 'Le fournisseur a un problème de son côté. Réessaie plus tard.';
    case 'no_answer':
      return 'Le tuteur n’a rien répondu. Reformule ta question ou essaie un autre modèle.';
    default:
      return 'Quelque chose s’est mal passé. Réessaie.';
  }
}

export function useAiTutor(opts: UseAiTutorOpts): UseAiTutorState {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<UseAiTutorState['error']>(null);
  const [consentGiven, setConsentGiven] = useState<boolean>(() => readConsent());
  const [rate, setRate] = useState<RateState>(() => readRate());
  const [mode, setModeState] = useState<TutorMode>(() => readMode(opts.initialMode ?? 'socratic'));
  const [leakWarning, setLeakWarning] = useState(false);
  const [shouldOfferDirectMode, setShouldOfferDirectMode] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  // Bumped on sign-out. A request started before it must not write anything
  // back (conversation, rate slot) once the stored AI data has been wiped.
  const sessionGenRef = useRef(0);
  // The request being prepared or answered. Set synchronously, before the key
  // is decrypted: a double tap would otherwise send two paid requests, and the
  // first could no longer be stopped.
  const inFlightRef = useRef<symbol | null>(null);

  // Leaving the page ends the request: nobody will read (but someone pays for) the rest.
  useEffect(
    () => () => {
      sessionGenRef.current += 1;
      abortRef.current?.abort();
    },
    [],
  );

  // Sign-out (in this tab or another one) clears the stored AI data; drop the
  // in-memory copy too, so the next learner on a shared computer neither sees
  // the previous conversation nor skips the consent step.
  useEffect(() => {
    const onCleared = () => {
      sessionGenRef.current += 1;
      abortRef.current?.abort();
      inFlightRef.current = null;
      setMessages([]);
      setIsStreaming(false);
      setError(null);
      setConsentGiven(false);
      setRate(readRate());
      setModeState(readMode(opts.initialMode ?? 'socratic'));
      setLeakWarning(false);
      setShouldOfferDirectMode(false);
    };
    window.addEventListener(AI_SESSION_CLEARED_EVENT, onCleared);
    return () => window.removeEventListener(AI_SESSION_CLEARED_EVENT, onCleared);
  }, [opts.initialMode]);

  // Destructure once per render so each callback only depends on the
  // primitives it actually reads, not the whole opts object identity.
  const { provider, model, lang, lessonContext, platformContext, passphrase } = opts;

  // Snapshot view of remaining requests for badges. The window-expiry check
  // lives in `send()` because reading `Date.now()` here would make the memo
  // impure (react-hooks/purity). The badge therefore lags behind a window
  // rollover until the next send fires; acceptable trade-off for V1.
  const remainingRequests = useMemo(
    () => Math.max(0, RATE_LIMIT_MAX - rate.count),
    [rate.count],
  );

  const giveConsent = useCallback(() => {
    const now = Date.now();
    writeConsentRecord({
      version: CONSENT_VERSION,
      acceptedAt: now,
      expiresAt: now + CONSENT_TTL_MS,
    });
    setConsentGiven(true);
  }, []);

  const revokeConsent = useCallback(() => {
    try {
      localStorage.removeItem(CONSENT_KEY);
    } catch {
      /* ignore */
    }
    setConsentGiven(false);
  }, []);

  // Armed by "Oui, juste cette fois". Any explicit mode choice disarms it.
  const directOnceRef = useRef(false);

  const setMode = useCallback((next: TutorMode) => {
    directOnceRef.current = false;
    try {
      sessionStorage.setItem(MODE_KEY, next);
    } catch {
      /* ignore */
    }
    setModeState(next);
    setShouldOfferDirectMode(false);
  }, []);

  const dismissDirectModeOffer = useCallback(() => {
    setShouldOfferDirectMode(false);
  }, []);

  // "Oui, juste cette fois" must mean what it says: the button used to switch
  // the whole session to direct mode, with no way back in the panel. The
  // one-shot is deliberately NOT written to sessionStorage: a reload or a page
  // change before the answer arrives lands back on the stored (socratic) mode
  // instead of a direct mode that would stick for the whole session.
  const acceptDirectModeOnce = useCallback(() => {
    directOnceRef.current = true;
    setModeState('direct');
    setShouldOfferDirectMode(false);
  }, []);

  // Manual safety net (THI-111 follow-up after a "compteur 30/30 ambigu"
  // misreading): the user can reset the soft counter to a fresh window
  // without clearing localStorage by hand.
  const resetRateCounter = useCallback(() => {
    const fresh: RateState = { count: 0, windowStart: Date.now() };
    setRate(fresh);
    writeRate(fresh);
  }, []);

  const abort = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const forgetKey = useCallback(async () => {
    await kmForgetKey(provider);
  }, [provider]);

  const send = useCallback(
    async (text: string): Promise<boolean> => {
      // Captured before any await: a sign-out during the key decryption
      // (PBKDF2, a few hundred ms) must also cancel this request.
      const sessionGen = sessionGenRef.current;
      const isStale = () => sessionGenRef.current !== sessionGen;
      if (!consentGiven) {
        setError({ code: 'no_consent', safeMessage: safeMessageFor('no_consent') });
        return false;
      }

      // Refresh rate window if expired.
      const now = Date.now();
      const currentRate =
        now - rate.windowStart > RATE_LIMIT_WINDOW_MS ? { count: 0, windowStart: now } : rate;
      if (currentRate.count >= RATE_LIMIT_MAX) {
        setError({
          code: 'rate_limited_local',
          safeMessage: safeMessageFor('rate_limited_local'),
        });
        return false;
      }

      const checked = sanitizeUserInput(text);
      if (!checked.ok) {
        const code = checked.reason === 'api_key' ? 'key_in_question' : 'invalid_input';
        setError({ code, safeMessage: safeMessageFor(code) });
        return false;
      }

      // A withdrawn provider (`OFFERED_PROVIDERS`) never gets a question, even if
      // a caller still passes it: its key is not even read.
      if (!OFFERED_PROVIDERS.includes(provider)) {
        setError({ code: 'no_key', safeMessage: safeMessageFor('no_key') });
        return false;
      }

      if (inFlightRef.current) return false;
      const ticket = Symbol('request');
      inFlightRef.current = ticket;
      const release = () => {
        if (inFlightRef.current === ticket) inFlightRef.current = null;
      };

      // Pre-fetch the key BEFORE committing messages so a missing key leaves
      // the conversation untouched (no orphan user bubble in the UI).
      let apiKey: string | null;
      try {
        apiKey = await kmGetKey(provider, passphrase);
      } catch {
        apiKey = null;
      }
      if (isStale()) {
        release();
        return false;
      }
      if (!apiKey) {
        release();
        // A passphrase was given: the key exists, but it did not open.
        const code = passphrase === undefined ? 'no_key' : 'wrong_passphrase';
        setError({ code, safeMessage: safeMessageFor(code) });
        return false;
      }

      setError(null);
      setLeakWarning(false);

      const prevMessages = messages;
      const userMsg: ChatMessage = {
        role: 'user',
        content: buildUserMessage(
          checked.clean,
          lessonContext,
          platformContext,
          roleForPrompt(opts.role),
        ),
      };
      const conversationBeforeAssistant = [...prevMessages, userMsg];
      const assistantPlaceholder: ChatMessage = { role: 'assistant', content: '' };
      setMessages([...conversationBeforeAssistant, assistantPlaceholder]);

      const nextRate: RateState = {
        count: currentRate.count + 1,
        windowStart: currentRate.windowStart,
      };
      setRate(nextRate);
      writeRate(nextRate);

      const ac = new AbortController();
      abortRef.current = ac;
      setIsStreaming(true);

      // Raw text as received. New chunks are filtered on their own (cheap),
      // and the FULL text is filtered again every FULL_RESCAN_EVERY characters
      // and once at the end, so a pattern split across two chunks
      // (`rm -rf` + ` /`, `javascript` + `:`) never survives in the final
      // answer. Re-scanning on every chunk would be quadratic: some output
      // regexes backtrack on hostile text such as a long run of `[`.
      let rawAssembled = '';
      let assembled = '';
      let lastFullScan = 0;
      try {
        const stream = await providerChat(provider, {
          apiKey,
          model,
          systemPrompt: getSystemPrompt({ lang, mode, role: roleForPrompt(opts.role) }),
          messages: withoutOldContext(windowMessages(conversationBeforeAssistant)),
          signal: ac.signal,
        });

        for await (const rawChunk of stream) {
          if (ac.signal.aborted || isStale()) break;
          rawAssembled += rawChunk;
          if (rawAssembled.length - lastFullScan >= FULL_RESCAN_EVERY) {
            assembled = sanitizeModelChunk(rawAssembled);
            lastFullScan = rawAssembled.length;
          } else {
            assembled += sanitizeModelChunk(rawChunk);
          }
          setMessages([
            ...conversationBeforeAssistant,
            { role: 'assistant', content: assembled },
          ]);
        }

        if (isStale()) return false;

        // A provider that declines (or spends its whole budget thinking) ends
        // the stream normally, with no text: say so instead of an empty bubble.
        // The filtered text is what counts: an answer made only of a link shows nothing.
        const answer = sanitizeModelChunk(rawAssembled);
        if (!answer.trim()) {
          setMessages(prevMessages);
          setRate(currentRate);
          writeRate(currentRate);
          if (!ac.signal.aborted) {
            setError({ code: 'no_answer', safeMessage: safeMessageFor('no_answer') });
          }
          return false;
        }

        assembled = answer;
        setMessages([
          ...conversationBeforeAssistant,
          { role: 'assistant', content: assembled },
        ]);

        // `assembled` is now the full-text scrub; the raw text tells
        // whether a key was there to scrub (prompt-guardrail-auditor W3
        // contract pinned in src/test/ai/sanitizer.test.ts).
        if (detectKeyLeak(rawAssembled)) {
          setLeakWarning(true);
        }

        // One-shot direct answer delivered: back to the socratic mode. An
        // aborted stream throws nothing, so only a complete answer counts.
        // `mode` is the mode THIS request was sent with: a socratic answer that
        // was already streaming when the learner accepted must not spend it.
        if (mode === 'direct' && directOnceRef.current && !ac.signal.aborted) {
          setMode('socratic');
        }

        // Frustration heuristic: look at the last two assistant answers.
        if (mode === 'socratic') {
          const finalAssembled = assembled;
          const priorAssistantTexts = prevMessages
            .filter((m) => m.role === 'assistant')
            .map((m) => m.content);
          const allAssistantTexts = [...priorAssistantTexts, finalAssembled];
          const lastTwo = allAssistantTexts.slice(-2);
          if (lastTwo.length === 2 && lastTwo.every((t) => isFrustratingAnswer(t))) {
            setShouldOfferDirectMode(true);
          }
        }
        return true;
      } catch (err) {
        // Signed out meanwhile: the wiped state must stay wiped.
        if (isStale()) return false;
        // Stopped by the learner after a first part arrived: that part stays,
        // filtered in full. The signal is the proof, not the error: once the
        // stream has started, the reader rejects with a bare DOMException.
        if (ac.signal.aborted && rawAssembled.trim()) {
          setMessages([
            ...conversationBeforeAssistant,
            { role: 'assistant', content: sanitizeModelChunk(rawAssembled) },
          ]);
          if (detectKeyLeak(rawAssembled)) setLeakWarning(true);
          return true;
        }
        // On any other failure (including an abort before the first word), roll back the conversation to its
        // pre-send state so the user's input is not stranded next to an empty
        // assistant bubble.
        setMessages(prevMessages);
        // Refund the soft rate-limit slot since the request did not actually
        // consume a successful turn — without this the badge would degrade
        // (e.g. 28/30) on consecutive provider rate_limited / invalid_key
        // errors that the user can fix and retry.
        setRate(currentRate);
        writeRate(currentRate);
        if (!ac.signal.aborted) {
          const code = chatErrorToCode(err);
          setError({ code, safeMessage: safeMessageFor(code) });
        }
        return false;
      } finally {
        release();
        // A sign-out may have let a newer request start: leave its state alone.
        if (!isStale()) setIsStreaming(false);
        if (abortRef.current === ac) abortRef.current = null;
      }
    },
    [
      consentGiven,
      messages,
      mode,
      rate,
      provider,
      model,
      lang,
      lessonContext,
      platformContext,
      passphrase,
      opts.role,
      setMode,
    ],
  );

  // (Mode change resets shouldOfferDirectMode inside `setMode` itself —
  // no separate effect needed.)

  return {
    messages,
    isStreaming,
    remainingRequests,
    error,
    consentGiven,
    leakWarning,
    shouldOfferDirectMode,
    mode,
    send,
    abort,
    clearError,
    forgetKey,
    giveConsent,
    revokeConsent,
    setMode,
    dismissDirectModeOffer,
    acceptDirectModeOnce,
    resetRateCounter,
  };
}
