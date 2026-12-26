import { ErrorBoundary, browserTracingIntegration, captureException, captureMessage, init, type ErrorEvent } from '@sentry/react';

const dsn = import.meta.env.VITE_SENTRY_DSN as string | undefined;

// Exported for testing — these are the scrubber's core patterns and logic.
//
// Provider-specific patterns mirror the ones in src/lib/ai/sanitizer.ts so a
// real OpenRouter / Anthropic / OpenAI key (which contains internal dashes
// and underscores, and varies in length) is caught here too — not only by
// the generic_api_key fallback. Any divergence between the sanitizer and
// the Sentry scrubber would create silent gaps that are hard to audit
// (security-auditor M1, 2026-05-04).
export const SCRUB_PATTERNS = [
  { pattern: /sk-or-v1-[A-Za-z0-9_-]{16,}/gi, label: 'openrouter' },
  { pattern: /sk-ant-(?:api\d{2}-)?[A-Za-z0-9_-]{16,}/gi, label: 'anthropic' },
  // OpenAI modern keys (sub-prefix proj-/svcacct-/admin-) and OpenAI legacy
  // keys (exactly 48 alphanum chars after `sk-`, no dash/underscore) are
  // labelled separately so unrelated providers using `sk-` (Groq `sk-gsk*`,
  // Mistral) fall through to `generic_api_key` instead of being mislabelled.
  { pattern: /sk-(?:proj-|svcacct-|admin-)[A-Za-z0-9_-]{16,}/gi, label: 'openai' },
  { pattern: /sk-[A-Za-z0-9]{48}(?![A-Za-z0-9_-])/g, label: 'openai' },
  { pattern: /AIza[A-Za-z0-9_-]{20,}/gi, label: 'gemini' },
  { pattern: /[a-zA-Z0-9._%+\-]+@(?!localhost|terminallearning\.dev)[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/gi, label: 'email' },
  { pattern: /eyJ[A-Za-z0-9_\-]{50,}/gi, label: 'jwt' },
  // A certificate id is a bearer link (migration 044): it never leaves for a third party.
  { pattern: /(?<=\/attestation\/)[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, label: 'certificate_id' },
  // A Moodle launch ticket (ADR-011) is moved out of the URL before Sentry starts; belt and braces.
  { pattern: /(?<=ticket=)[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g, label: 'lti_ticket' },
  { pattern: /sk-[a-zA-Z0-9_\-]{20,}/gi, label: 'generic_api_key' },
  // A clicked element is described with its label, which can hold a person's name
  // (« Retirer Camille de l'école »): the tag and the classes are enough to find it.
  { pattern: /(?<=\[(?:aria-label|title|alt)=")[\s\S]{0,300}?(?="\](?:$|[\s.>:[]))/g, label: 'element_label' },
];

export function createScrubString(patterns: typeof SCRUB_PATTERNS) {
  return (str: string | undefined): string | undefined => {
    if (!str) return str;
    let scrubbed = str;
    patterns.forEach(({ pattern, label }) => {
      pattern.lastIndex = 0;
      scrubbed = scrubbed.replace(pattern, `[REDACTED:${label}]`);
    });
    return scrubbed;
  };
}

/** Scrubs the name and the text attributes of a performance span. */
export function createScrubSpan(scrubString: ReturnType<typeof createScrubString>) {
  return <T extends { name: string; attributes: Record<string, unknown> }>(span: T): T => ({
    ...span,
    name: scrubString(span.name) ?? span.name,
    attributes: Object.fromEntries(
      Object.entries(span.attributes).map(([k, v]) => [k, typeof v === 'string' ? scrubString(v) : v]),
    ),
  });
}

// Crawler / bot detection for Sentry noise filtering. Bots execute the SPA's JS
// only partially and trip guards that never fire for real users (e.g. Applebot
// resolving the curriculum dynamic import with an incomplete module namespace —
// THI-316 guard). Exported so the pattern is unit-tested.
//
// NB: we match an explicit list of crawler NAMES rather than a bare `bot`
// substring — `bot` would false-positive on real devices like "Cubot" (an
// Android brand). A `\bbot\b` word boundary doesn't work either: in "Googlebot"
// the "bot" suffix has no boundary before it, so it would MISS the real bots.
// Hence the curated name list + generic crawler keywords. (code-reviewer THI-317)
const CRAWLER_UA_RX =
  /applebot|googlebot|bingbot|yandex(?:bot)?|duckduckbot|baiduspider|ahrefsbot|semrushbot|petalbot|bytespider|gptbot|claudebot|ccbot|crawler|crawl|spider|slurp|mediapartners|facebookexternalhit|telegrambot|discordbot|whatsapp/i;
export function isCrawlerUserAgent(ua: string | undefined | null): boolean {
  return !!ua && CRAWLER_UA_RX.test(ua);
}

export function initSentry() {
  if (!dsn) return;

  init({
    dsn,
    tunnel: '/api/sentry-tunnel',
    // Since v11 the SDK asks Sentry to record the sender's IP by default. We do
    // not want visitors' IPs, and behind the tunnel it is our server's anyway.
    // Query strings are dropped from every URL the SDK collects: they can carry
    // a class code, a sign-in code or, on Supabase requests, an account id.
    dataCollection: { userInfo: false, urlQueryParams: false },
    // Performance spans never go through `beforeSend`: same patterns, applied here.
    beforeSendSpan: createScrubSpan(createScrubString(SCRUB_PATTERNS)),
    environment: import.meta.env.MODE,
    integrations: [browserTracingIntegration()],
    // Capture 10% of transactions in production, 100% in dev
    tracesSampleRate: import.meta.env.PROD ? 0.1 : 1.0,
    // Don't send events in development unless DSN is explicitly set
    enabled: import.meta.env.PROD,
    beforeSend(event: ErrorEvent) {
      // Drop events from crawlers / bots (see isCrawlerUserAgent). Verified
      // Applebot-only via Sentry (2 events / 7d, 0 real users) before adding
      // this filter; no real-user telemetry is lost.
      if (typeof navigator !== 'undefined' && isCrawlerUserAgent(navigator.userAgent)) {
        return null;
      }

      // Drop EvalError: CSP correctly blocking eval() calls — not app bugs
      const evalErr = 'Eval' + 'Error';
      if (event.exception?.values?.some((e) => e.type === evalErr)) return null;

      // Drop Supabase navigator lock errors — internal tab coordination, not app bugs
      // Happens when multiple tabs refresh the auth token simultaneously
      const lockPrefix = 'lock:sb-';
      if (
        event.exception?.values?.some(
          (e) =>
            e.value?.includes(lockPrefix) ||
            (e.type === 'AbortError' && e.value?.includes('steal'))
        )
      )
        return null;

      // Drop stale chunk errors — self-healed by the guard in main.tsx (hard reload)
      // Happens when a new deployment invalidates old chunk hashes for users with
      // the previous version still open. Guard reloads automatically, no user impact.
      if (
        event.exception?.values?.some(
          (e) =>
            e.value?.includes('Failed to fetch dynamically imported module') ||
            e.value?.includes('error loading dynamically imported module') ||
            e.value?.includes('Importing a module script failed') ||
            e.value?.includes('is not a valid JavaScript MIME type')
        )
      )
        return null;

      // Drop Chrome extension async message channel errors — content scripts
      // injected by browser extensions (password managers, ad-blockers, Honey,
      // 1Password, LastPass, etc.) register `chrome.runtime.onMessage` listeners
      // that race-condition close before `sendResponse()` is called. The error
      // is generated by the extension's runtime, NOT by app code (verified:
      // grep "chrome.runtime|postMessage|MessageChannel" in src/ returns 0 hits).
      // Not actionable from app side. Noise filter only.
      if (
        event.exception?.values?.some((e) =>
          e.value?.includes(
            'A listener indicated an asynchronous response by returning true'
          )
        )
      )
        return null;

      // ─── THI-120: Defense-in-depth API key scrubbing (beforeSend client-side) ───
      // Scrub API keys, tokens, PII from all event fields (breadcrumbs, extra, contexts, exception, headers, message)
      // Order: most specific patterns first to avoid generic patterns masking specific ones
      const scrubString = createScrubString(SCRUB_PATTERNS);

      // Strip any potential PII from request URLs (query, hash, then bearer ids in the path)
      if (event.request?.url) {
        try {
          const url = new URL(event.request.url);
          event.request.url = scrubString(`${url.origin}${url.pathname}`);
        } catch {
          // ignore invalid URLs
        }
      }

      // Scrub breadcrumbs
      if (event.breadcrumbs) {
        event.breadcrumbs = event.breadcrumbs.map((bc) => ({
          ...bc,
          data: bc.data
            ? Object.fromEntries(
                Object.entries(bc.data).map(([k, v]) => [k, scrubString(String(v))])
              )
            : bc.data,
          message: scrubString(bc.message),
        }));
      }

      // Scrub extra — preserve non-string values
      if (event.extra) {
        event.extra = Object.fromEntries(
          Object.entries(event.extra).map(([k, v]) => [
            k,
            typeof v === 'string' ? scrubString(v) : v,
          ])
        );
      }

      // Scrub exception messages
      if (event.exception?.values) {
        event.exception.values = event.exception.values.map((ex) => ({
          ...ex,
          value: scrubString(ex.value),
        }));
      }

      // Scrub contexts (LTI JWT claims, etc.) — preserve non-string values (objects, numbers) to avoid data loss
      if (event.contexts) {
        for (const ctxKey of Object.keys(event.contexts)) {
          const ctx = event.contexts[ctxKey];
          if (ctx && typeof ctx === 'object') {
            for (const [k, v] of Object.entries(ctx)) {
              (ctx as Record<string, unknown>)[k] = typeof v === 'string' ? scrubString(v) : v;
            }
          }
        }
      }

      // Scrub tags — preserve non-string values
      if (event.tags) {
        event.tags = Object.fromEntries(
          Object.entries(event.tags).map(([k, v]) => [
            k,
            typeof v === 'string' ? scrubString(v) : v,
          ])
        );
      }

      // Scrub request headers (Authorization, X-API-Key, etc.)
      if (event.request?.headers) {
        event.request.headers = Object.fromEntries(
          Object.entries(event.request.headers).map(([k, v]) => {
            const lower = k.toLowerCase();
            if (lower === 'authorization' || lower === 'x-api-key' || lower.includes('token')) {
              return [k, '[REDACTED:header]'];
            }
            return [k, scrubString(String(v)) ?? String(v)];
          })
        );
      }

      // Scrub top-level message
      if (event.message) {
        event.message = scrubString(event.message);
      }

      return event;
    },
  });
}

/**
 * The three functions the app calls, by name: exporting the whole package kept its
 * session replay and feedback form in every page (300 kB of unused code).
 */
export const Sentry = { ErrorBoundary, captureException, captureMessage };
