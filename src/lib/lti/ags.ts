/**
 * LTI Assignment and Grade Services (AGS), phase 4 lot 3 (ADR-011).
 *
 * Sends a learner's score to the Moodle gradebook line of the activity they
 * launched. The tool proves who it is with a JWT signed by its own private key
 * (LTI_TOOL_PRIVATE_KEY, PKCS#8 PEM, RS256), whose public half Moodle reads at
 * /api/lti/jwks. Nothing here reads the database: the caller passes the target
 * (token URL, client id, line item, Moodle user id) and the score.
 *
 * Every URL must be https on the platform's own host: a line item or token URL
 * pointing elsewhere is refused (no SSRF through a forged claim). Still open
 * before lot 3b sends anything: a platform host name that resolves to a
 * private address (same gap as the registry, migration 046).
 *
 * gradingProgress is FullyGraded even while the activity is InProgress: Moodle
 * writes the grade only for FullyGraded, and the teacher should see progress.
 */
import { createPrivateKey, createPublicKey, randomUUID } from 'node:crypto';
import { SignJWT, calculateJwkThumbprint, exportJWK, importPKCS8, type JWK } from 'jose';

export const AGS_SCORE_SCOPE = 'https://purl.imsglobal.org/spec/lti-ags/scope/score';
const TIMEOUT_MS = 4000;

export interface AgsTarget {
  /** The platform's issuer (https://moodle.school.be): every other URL must share its host. */
  issuer: string;
  clientId: string;
  tokenUrl: string;
  lineitemUrl: string;
  /** The Moodle user id (`sub` of the launch). */
  userId: string;
}

export interface AgsScore {
  given: number;
  maximum: number;
  completed: boolean;
}

export type AgsResult = { ok: true } | { ok: false; reason: 'bad_target' | 'bad_key' | 'token_refused' | 'score_refused' | 'network' };

export interface AgsDeps {
  privateKeyPem: string;
  fetchImpl?: typeof fetch;
  now?: number;
}

/** https on the issuer's exact host, no credentials, no port, no fragment. */
export function sameHostHttps(url: string, issuer: string): boolean {
  try {
    const u = new URL(url);
    const i = new URL(issuer);
    return (
      u.protocol === 'https:' && i.protocol === 'https:' && u.hostname === i.hostname &&
      u.port === '' && u.username === '' && u.password === '' && u.hash === '' && url.length <= 2048
    );
  } catch {
    return false;
  }
}

/** `${lineitem}/scores`, keeping the line item's query string (Moodle puts the type id there). */
export function scoresUrl(lineitemUrl: string): string {
  const u = new URL(lineitemUrl);
  u.pathname = `${u.pathname.replace(/\/+$/, '')}/scores`;
  return u.toString();
}

/** The key as stored in an environment variable: one line with literal \n is accepted. */
export function readToolKey(raw: string | undefined): string | null {
  if (!raw) return null;
  return raw.includes('\\n') ? raw.replace(/\\n/g, '\n') : raw;
}

/** The tool's public key set, for /api/lti/jwks. Null when the key is missing or unusable:
 * an RSA key of at least 2048 bits in PKCS#8, the only form the signing step accepts. */
export async function toolJwks(privateKeyPem: string): Promise<{ keys: JWK[] } | null> {
  try {
    const priv = createPrivateKey(privateKeyPem);
    if (priv.asymmetricKeyType !== 'rsa' || (priv.asymmetricKeyDetails?.modulusLength ?? 0) < 2048) return null;
    await importPKCS8(privateKeyPem, 'RS256');
    const jwk = await exportJWK(createPublicKey(priv));
    if (jwk.kty !== 'RSA') return null;
    const kid = await calculateJwkThumbprint(jwk);
    return { keys: [{ kty: 'RSA', n: jwk.n, e: jwk.e, kid, alg: 'RS256', use: 'sig' }] };
  } catch {
    return null;
  }
}

async function clientAssertion(privateKeyPem: string, clientId: string, tokenUrl: string, now: number): Promise<string | null> {
  const jwks = await toolJwks(privateKeyPem);
  if (!jwks) return null;
  try {
    const key = await importPKCS8(privateKeyPem, 'RS256');
    const iat = Math.floor(now / 1000);
    return await new SignJWT({})
      .setProtectedHeader({ alg: 'RS256', kid: jwks.keys[0].kid, typ: 'JWT' })
      .setIssuer(clientId)
      .setSubject(clientId)
      .setAudience(tokenUrl)
      .setIssuedAt(iat)
      .setExpirationTime(iat + 300)
      .setJti(randomUUID())
      .sign(key);
  } catch {
    return null;
  }
}

export async function sendScore(target: AgsTarget, score: AgsScore, deps: AgsDeps): Promise<AgsResult> {
  if (
    !sameHostHttps(target.tokenUrl, target.issuer) || !sameHostHttps(target.lineitemUrl, target.issuer) ||
    !target.clientId || !target.userId || target.userId.length > 255 ||
    !Number.isFinite(score.given) || !Number.isFinite(score.maximum) || score.maximum <= 0 ||
    score.given < 0 || score.given > score.maximum
  ) {
    return { ok: false, reason: 'bad_target' };
  }
  const now = deps.now ?? Date.now();
  const pem = readToolKey(deps.privateKeyPem);
  const assertion = pem ? await clientAssertion(pem, target.clientId, target.tokenUrl, now) : null;
  if (!assertion) return { ok: false, reason: 'bad_key' };
  const fetchImpl = deps.fetchImpl ?? fetch;

  try {
    const tokenRes = await fetchImpl(target.tokenUrl, {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        client_assertion_type: 'urn:ietf:params:oauth:client-assertion-type:jwt-bearer',
        client_assertion: assertion,
        scope: AGS_SCORE_SCOPE,
      }).toString(),
    });
    if (!tokenRes.ok) return { ok: false, reason: 'token_refused' };
    const tokenBody: unknown = await tokenRes.json().catch(() => null);
    const accessToken =
      tokenBody && typeof tokenBody === 'object' ? (tokenBody as { access_token?: unknown }).access_token : undefined;
    if (typeof accessToken !== 'string' || accessToken.length === 0 || accessToken.length > 4096) {
      return { ok: false, reason: 'token_refused' };
    }

    const scoreRes = await fetchImpl(scoresUrl(target.lineitemUrl), {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/vnd.ims.lis.v1.score+json' },
      body: JSON.stringify({
        userId: target.userId,
        scoreGiven: score.given,
        scoreMaximum: score.maximum,
        activityProgress: score.completed ? 'Completed' : 'InProgress',
        gradingProgress: 'FullyGraded',
        timestamp: new Date(now).toISOString(),
      }),
    });
    // Free the connection: the body says nothing we use.
    await scoreRes.body?.cancel().catch(() => undefined);
    return scoreRes.ok ? { ok: true } : { ok: false, reason: 'score_refused' };
  } catch {
    return { ok: false, reason: 'network' };
  }
}
