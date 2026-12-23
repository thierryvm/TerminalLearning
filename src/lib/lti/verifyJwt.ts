/**
 * LTI 1.3 JWT Verification (THI-131 Phase 7c Auth MVP)
 *
 * Verifies an LMS launch JWT against the strict LTI 1.3 spec. Uses `jose@6`
 * for native Web Crypto API support — no `jsonwebtoken` glue, no `crypto`
 * polyfill cost on Vercel Functions cold-start.
 *
 * Security guarantees (10 checks audited by `.claude/agents/lti-auditor.md`):
 *
 *   [C1]  RS256 signature verification ONLY (no HS256, no `alg=none`)
 *   [C2]  `iss` claim must equal the registered platform's issuer (migration
 *         046) BEFORE any network fetch; the JWKS URL comes from the registry
 *   [C3]  `aud` must contain the registered client_id; with several audiences,
 *         `azp` must equal it (LTI Core §5.1.2)
 *   [H4]  Clock tolerance ≤ 30s (jose default validates exp/iat strictly)
 *   [C5]  Replay protection: the `nonce` must be the one of this browser's
 *         signed state cookie (oidc.ts), and is remembered once accepted
 *         (in-memory store, per instance). `jti` is optional in LTI 1.3 and
 *         not required. A server-side single use comes with account linking.
 *   [H6]  Nonce TTL ≥ JWT exp window (10 min default, JWT exp typically 5 min)
 *   [H7]  JWKS resolver via `createRemoteJWKSet` — jose handles `kid` matching
 *         natively + cooldown/timeout caps re-fetch storms
 *   [C8]  `algorithms: ['RS256']` strict allowlist (covers C1 + blocks alg=none)
 *   [H9]  `deployment_id` claim required + non-empty
 *   [C10] `target_link_uri` must be same-origin as ALLOWED_ORIGIN (no open redirect)
 *
 * For test isolation, the JWKS resolver can be injected via `options.jwksResolver`
 * (DI pattern). Production code path fetches the registered platform's `jwksUrl`.
 *
 * V2 backlog (Phase 7c PR #2+):
 *   - AGS grade passback (POST lineitem.url with OAuth 2.0 Bearer token)
 *   - NRPS roster sync
 *   - Deep Linking 2.0
 */

import {
  createRemoteJWKSet,
  jwtVerify,
  errors as joseErrors,
  type JWTPayload,
} from 'jose';

import { allPublic } from './ags';
import { lookup } from 'node:dns/promises';

import {
  getDefaultNonceStore,
  type NonceStore,
} from './nonceStore';

import {
  LtiVerifyException,
  type LtiLaunchClaims,
  type LtiLaunchVerified,
} from './types';

// ─── Configuration ──────────────────────────────────────────────────────────

/**
 * The platform a launch is checked against. Since phase 4 (ADR-011) platforms
 * live in the database (`lti_platforms`, migration 046): each school runs its
 * own Moodle, so its issuer is its own URL and no list in the code can hold
 * them. The caller reads ONE enabled platform (RPC `lti_platform_config`) from
 * the issuer + client_id carried by its signed state cookie, then passes it
 * here. `jwksUrl` therefore never comes from the token. [C2]
 */
export interface LtiPlatform {
  /** lti_platforms.id: what an account link is keyed on (with sub), never the issuer alone. */
  id: string;
  issuer: string;
  clientId: string;
  authLoginUrl: string;
  jwksUrl: string;
  deploymentIds: readonly string[];
}

/** Terminal Learning canonical origin — `target_link_uri` MUST match. */
export const ALLOWED_ORIGIN = 'https://terminallearning.dev';

/** Clock tolerance for `exp` / `iat` claims. LTI 1.3 launch JWTs typically exp in ≤ 5 min. */
const CLOCK_TOLERANCE_SECONDS = 30;

/** JWKS fetch tuning — see jose docs `RemoteJWKSetOptions`. */
const JWKS_COOLDOWN_MS = 30_000;
const JWKS_TIMEOUT_MS = 5_000;
const JWKS_CACHE_MAX_AGE_MS = 600_000;

/** LTI 1.3 claim URIs (full IMS Global namespaces). */
const CLAIM_DEPLOYMENT_ID = 'https://purl.imsglobal.org/spec/lti/claim/deployment_id';
const CLAIM_TARGET_LINK_URI = 'https://purl.imsglobal.org/spec/lti/claim/target_link_uri';
const CLAIM_ROLES = 'https://purl.imsglobal.org/spec/lti/claim/roles';
const CLAIM_CONTEXT = 'https://purl.imsglobal.org/spec/lti/claim/context';
const CLAIM_MESSAGE_TYPE = 'https://purl.imsglobal.org/spec/lti/claim/message_type';
const CLAIM_VERSION = 'https://purl.imsglobal.org/spec/lti/claim/version';
const CLAIM_RESOURCE_LINK = 'https://purl.imsglobal.org/spec/lti/claim/resource_link';
const CLAIM_AGS_ENDPOINT = 'https://purl.imsglobal.org/spec/lti-ags/claim/endpoint';
const AGS_SCORE_SCOPE = 'https://purl.imsglobal.org/spec/lti-ags/scope/score';

/**
 * SSRF guard for registry URLs: https, no credentials, no explicit port, a
 * dotted host name that is not an IP literal nor localhost. (DNS that resolves
 * to a private address is the remaining gap: only a super_admin writes the
 * registry; to close before institution admins can write it, ADR-011.)
 */
export function isPublicHttpsUrl(url: URL): boolean {
  const host = url.hostname.toLowerCase();
  return (
    url.protocol === 'https:' &&
    !url.username && !url.password && url.port === '' &&
    host.includes('.') &&
    !host.endsWith('.') &&
    !/^[0-9.]+$/.test(host) &&
    !host.startsWith('[') &&
    host !== 'localhost' && !host.endsWith('.localhost') &&
    !host.endsWith('.internal') && !host.endsWith('.local')
  );
}

/** Constant-time string comparison (nonce). */
function sameString(a: string, b: string): boolean {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// ─── JWKS resolver factory (cached per issuer, jose handles re-fetch) ───────

/**
 * The 2nd argument accepted by `jwtVerify()` — both `createRemoteJWKSet()` and
 * `createLocalJWKSet()` return shapes compatible with this type, plus optional
 * metadata (`coolingDown`, `fresh`, `reload`, `jwks`) we don't depend on here.
 * Using the parameter type instead of a concrete return type keeps the DI
 * surface permissive enough for test injection.
 */
type JwksResolver = Parameters<typeof jwtVerify>[1];

const _resolverCache = new Map<string, JwksResolver>();

function getJwksResolver(jwksUrl: string): JwksResolver {
  let resolver = _resolverCache.get(jwksUrl);
  if (resolver) return resolver;

  let url: URL;
  try {
    url = new URL(jwksUrl);
  } catch {
    throw new LtiVerifyException({ code: 'jwks_fetch_failed', message: 'Registered JWKS URL is not a URL.' });
  }
  // The database refuses anything else (migration 046); checked again here.
  if (!isPublicHttpsUrl(url)) {
    throw new LtiVerifyException({ code: 'jwks_fetch_failed', message: 'Registered JWKS URL must be a public https URL.' });
  }

  const remote = createRemoteJWKSet(url, {
    cooldownDuration: JWKS_COOLDOWN_MS,
    timeoutDuration: JWKS_TIMEOUT_MS,
    cacheMaxAge: JWKS_CACHE_MAX_AGE_MS,
  });
  // The host name must not resolve to a private address (same rule as the
  // grade calls, ags.ts). Residual risk: DNS may change between this check and
  // jose's fetch (rebinding); only a super admin registers a platform.
  const host = url.hostname;
  resolver = async (header, token) => {
    let addresses: string[];
    try {
      addresses = (await lookup(host, { all: true, verbatim: true })).map((r) => r.address);
    } catch {
      throw new LtiVerifyException({ code: 'jwks_fetch_failed', message: 'JWKS host does not resolve.' });
    }
    if (!allPublic(addresses)) {
      throw new LtiVerifyException({ code: 'jwks_fetch_failed', message: 'JWKS host resolves to a non-public address.' });
    }
    return remote(header, token);
  };
  _resolverCache.set(jwksUrl, resolver);
  return resolver;
}

/** Test helper — clear the JWKS resolver cache between tests. */
export function _resetJwksResolverCacheForTests(): void {
  _resolverCache.clear();
}

// ─── Public API ──────────────────────────────────────────────────────────────

export interface VerifyJwtOptions {
  /** The registered platform (issuer, client_id = expected `aud`, JWKS, deployments). */
  platform: LtiPlatform;

  /** The nonce Terminal Learning sent at login (kept in the signed state cookie). */
  expectedNonce: string;

  /** Override the canonical origin (tests use ALLOWED_ORIGIN by default). */
  allowedOrigin?: string;

  /**
   * Inject a custom JWKS resolver for tests. Production code path fetches
   * `platform.jwksUrl` through jose's remote JWKS cache.
   */
  jwksResolver?: JwksResolver;

  /** Inject a nonce store for tests. Production uses the default singleton. */
  nonceStore?: NonceStore;

  /** Override current time for deterministic tests (UNIX ms). */
  now?: number;
}

/**
 * Verifies an LMS LTI 1.3 launch JWT. Returns a normalized `LtiLaunchVerified`
 * on success. Throws `LtiVerifyException` with a discriminated `detail.code`
 * for every failure mode — the caller maps these to HTTP responses + Sentry
 * tags without leaking JWT internals to the LMS client.
 */
export async function verifyJwt(
  token: string,
  options: VerifyJwtOptions,
): Promise<LtiLaunchVerified> {
  if (!token || typeof token !== 'string') {
    throw new LtiVerifyException({
      code: 'missing_token',
      message: 'JWT token is missing or not a string.',
    });
  }

  // ── Pre-flight: decode payload WITHOUT verification to extract `iss`. We
  //    must check iss against the registered platform BEFORE fetching any
  //    JWKS, so a forged token never makes us fetch anything. [C2 + C8]
  //
  //    Note: `decodeJwt` is signature-free; it ONLY parses base64url. The
  //    real signature verification happens in `jwtVerify()` below.
  let preflightIss: string;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) {
      throw new LtiVerifyException({
        code: 'malformed_jwt',
        message: 'JWT must have exactly 3 segments.',
      });
    }
    const payloadJson = Buffer.from(parts[1], 'base64url').toString('utf-8');
    const parsed = JSON.parse(payloadJson) as { iss?: unknown };
    if (typeof parsed.iss !== 'string') {
      throw new LtiVerifyException({
        code: 'invalid_issuer',
        message: 'JWT payload is missing the `iss` claim or it is not a string.',
      });
    }
    preflightIss = parsed.iss;
  } catch (err) {
    if (err instanceof LtiVerifyException) throw err;
    throw new LtiVerifyException({
      code: 'malformed_jwt',
      message: `Failed to decode JWT payload: ${(err as Error).message}`,
    });
  }

  const { platform } = options;
  if (preflightIss !== platform.issuer) {
    throw new LtiVerifyException({
      code: 'invalid_issuer',
      message: 'Issuer does not match the registered platform.',
      iss: preflightIss,
    });
  }

  // ── Resolve JWKS for this registered platform (cached). [H7]
  const jwks = options.jwksResolver ?? getJwksResolver(platform.jwksUrl);

  // ── Strict signature + claims verification via jose. [C1, C3, H4, C8]
  let payload: JWTPayload & LtiLaunchClaims;
  try {
    const verified = await jwtVerify(token, jwks, {
      issuer: preflightIss,
      audience: platform.clientId,
      algorithms: ['RS256'], // LTI 1.3 mandate — blocks HS256 and `alg=none`
      clockTolerance: CLOCK_TOLERANCE_SECONDS,
      requiredClaims: ['iat', 'exp', 'sub', 'nonce'],
      currentDate: options.now === undefined ? undefined : new Date(options.now),
    });
    payload = verified.payload as JWTPayload & LtiLaunchClaims;
  } catch (err) {
    throw mapJoseError(err, preflightIss);
  }

  // ── Defense-in-depth: reject `iat` in the future beyond clock tolerance.
  //    jose only validates `exp` and `nbf` by default; a forged iat far in
  //    the future would pass otherwise — and an attacker who controls the
  //    LMS could use it to keep a leaked replay JWT valid indefinitely once
  //    the nonce store cleanup runs. [H4]
  const nowSec = Math.floor((options.now ?? Date.now()) / 1000);
  if (typeof payload.iat === 'number' && payload.iat > nowSec + CLOCK_TOLERANCE_SECONDS) {
    throw new LtiVerifyException({
      code: 'clock_skew',
      message: `JWT \`iat\` claim is more than ${CLOCK_TOLERANCE_SECONDS}s in the future.`,
    });
  }

  // ── azp: required when the token has several audiences, and must be our
  //    client_id whenever it is present (LTI Core §5.1.2).
  const multiAud = Array.isArray(payload.aud) && payload.aud.length > 1;
  if ((multiAud || payload.azp !== undefined) && payload.azp !== platform.clientId) {
    throw new LtiVerifyException({
      code: 'invalid_audience',
      message: 'JWT azp must equal client_id.',
    });
  }

  // ── OIDC nonce: must be the one sent at login (state cookie). An id_token
  //    replayed into another browser carries a nonce that browser never got.
  if (typeof payload.nonce !== 'string' || !sameString(payload.nonce, options.expectedNonce)) {
    throw new LtiVerifyException({
      code: 'invalid_nonce',
      message: 'JWT `nonce` does not match the nonce sent at login.',
    });
  }

  // ── A resource link launch, LTI 1.3.0 only (Deep Linking etc. come later).
  if (payload[CLAIM_MESSAGE_TYPE] !== 'LtiResourceLinkRequest' || payload[CLAIM_VERSION] !== '1.3.0') {
    throw new LtiVerifyException({
      code: 'unsupported_message',
      message: 'Only LtiResourceLinkRequest messages of LTI 1.3.0 are accepted.',
    });
  }

  // ── LTI 1.3 specific claims (deployment_id + target_link_uri).
  const deploymentId = payload[CLAIM_DEPLOYMENT_ID];
  if (typeof deploymentId !== 'string' || deploymentId.length === 0) {
    throw new LtiVerifyException({
      code: 'missing_deployment_id',
      message: 'LTI claim `deployment_id` is missing or empty.',
    });
  }
  if (!platform.deploymentIds.includes(deploymentId)) {
    throw new LtiVerifyException({
      code: 'unknown_deployment',
      message: 'LTI claim `deployment_id` is not registered for this platform.',
    });
  }

  const targetLinkUri = payload[CLAIM_TARGET_LINK_URI];
  if (typeof targetLinkUri !== 'string' || targetLinkUri.length === 0) {
    throw new LtiVerifyException({
      code: 'invalid_target_link_uri',
      message: 'LTI claim `target_link_uri` is missing or empty.',
    });
  }

  const allowedOrigin = options.allowedOrigin ?? ALLOWED_ORIGIN;
  let targetOrigin: string;
  try {
    targetOrigin = new URL(targetLinkUri).origin;
  } catch {
    throw new LtiVerifyException({
      code: 'invalid_target_link_uri',
      message: `LTI claim \`target_link_uri\` is not a valid URL: "${targetLinkUri}"`,
      targetLinkUri,
    });
  }
  if (targetOrigin !== allowedOrigin) {
    throw new LtiVerifyException({
      code: 'invalid_target_link_uri',
      message: `LTI claim \`target_link_uri\` origin "${targetOrigin}" must match "${allowedOrigin}".`,
      targetLinkUri,
    });
  }

  // ── Replay: remember the nonce only now that everything else passed, so a
  //    stolen token sent without the cookie cannot burn the real launch. [C5]
  const nonceStore = options.nonceStore ?? getDefaultNonceStore();
  if (!nonceStore.remember(`${platform.issuer}|${payload.nonce as string}`, options.now)) {
    throw new LtiVerifyException({
      code: 'replay_detected',
      message: 'This launch nonce has already been used.',
    });
  }
  const jti = typeof payload.jti === 'string' && payload.jti.length > 0 ? payload.jti : null;

  // ── Normalize for downstream consumption.
  const audValue = Array.isArray(payload.aud) ? payload.aud[0] : payload.aud;
  const contextClaim = payload[CLAIM_CONTEXT];
  const rolesClaim = payload[CLAIM_ROLES];
  const linkClaim = payload[CLAIM_RESOURCE_LINK];
  const agsClaim = payload[CLAIM_AGS_ENDPOINT];
  // The gradebook line of this activity, only when the platform grants the score scope.
  const agsLineitem =
    agsClaim && typeof agsClaim === 'object' && typeof (agsClaim as { lineitem?: unknown }).lineitem === 'string' &&
    Array.isArray((agsClaim as { scope?: unknown }).scope) &&
    ((agsClaim as { scope: unknown[] }).scope).includes(AGS_SCORE_SCOPE)
      ? (agsClaim as { lineitem: string }).lineitem
      : null;

  return {
    jti,
    iss: preflightIss,
    sub: payload.sub as string, // jose verified type-safety via requiredClaims
    aud: typeof audValue === 'string' ? audValue : platform.clientId,
    deploymentId,
    contextId:
      contextClaim && typeof contextClaim === 'object' && 'id' in contextClaim && typeof contextClaim.id === 'string'
        ? contextClaim.id
        : null,
    contextTitle:
      contextClaim && typeof contextClaim === 'object' && typeof contextClaim.title === 'string'
        ? contextClaim.title
        : null,
    resourceLinkId:
      linkClaim && typeof linkClaim === 'object' && typeof linkClaim.id === 'string' ? linkClaim.id : null,
    agsLineitem: agsLineitem !== null && agsLineitem.length <= 1024 ? agsLineitem : null,
    roles: Array.isArray(rolesClaim) ? rolesClaim.filter((r): r is string => typeof r === 'string') : [],
    targetLinkUri,
    issuedAt: new Date((payload.iat as number) * 1000),
    expiresAt: new Date((payload.exp as number) * 1000),
    email: typeof payload.email === 'string' ? payload.email : null,
    name: typeof payload.name === 'string' ? payload.name : null,
  };
}

// ─── Error mapping (jose → LtiVerifyException) ──────────────────────────────

function mapJoseError(err: unknown, iss: string): LtiVerifyException {
  // Our own refusal from the key resolver (private JWKS host): keep its code.
  if (err instanceof LtiVerifyException) return err;
  if (err instanceof joseErrors.JWTExpired) {
    return new LtiVerifyException({
      code: 'expired',
      message: 'JWT has expired.',
    });
  }
  if (err instanceof joseErrors.JOSEAlgNotAllowed) {
    return new LtiVerifyException({
      code: 'algorithm_not_allowed',
      message: 'JWT alg is not in the allowed list (RS256 only).',
    });
  }
  if (err instanceof joseErrors.JWTClaimValidationFailed) {
    const claim = (err as { claim?: string }).claim;
    if (claim === 'aud') {
      return new LtiVerifyException({
        code: 'invalid_audience',
        message: `JWT audience claim validation failed: ${err.message}`,
      });
    }
    if (claim === 'nonce') {
      return new LtiVerifyException({ code: 'invalid_nonce', message: 'JWT `nonce` claim is missing.' });
    }
    if (claim === 'iat') {
      return new LtiVerifyException({
        code: 'clock_skew',
        message: `JWT \`iat\` claim is outside the clock tolerance window: ${err.message}`,
      });
    }
    return new LtiVerifyException({
      code: 'invalid_audience',
      message: `JWT claim validation failed (${claim ?? 'unknown'}): ${err.message}`,
    });
  }
  if (err instanceof joseErrors.JWSSignatureVerificationFailed) {
    return new LtiVerifyException({
      code: 'invalid_signature',
      message: 'JWT signature verification failed.',
    });
  }
  if (err instanceof joseErrors.JWKSNoMatchingKey) {
    return new LtiVerifyException({
      code: 'invalid_signature',
      message: 'No JWKS key matches the JWT `kid`.',
    });
  }
  if (err instanceof joseErrors.JWKSTimeout) {
    return new LtiVerifyException({
      code: 'jwks_fetch_failed',
      message: 'JWKS fetch timed out.',
      iss,
    });
  }
  if (err instanceof joseErrors.JWTInvalid) {
    return new LtiVerifyException({
      code: 'malformed_jwt',
      message: `JWT is malformed: ${err.message}`,
    });
  }
  // Catch-all — preserves the jose error message for Sentry while never
  // exposing internals to the LMS client (caller never returns this string).
  return new LtiVerifyException({
    code: 'invalid_signature',
    message: `Unhandled jose error: ${(err as Error).message}`,
  });
}
