/**
 * Registering a Moodle (phase 4, lot 4, ADR-011): what the super admin types,
 * and what the school pastes into Moodle.
 *
 * Moodle serves its LTI 1.3 endpoints at fixed paths under its own address, so
 * the admin gives only that address, the client id and the deployment id that
 * Moodle shows after the tool is added. The database checks the URLs again
 * (migration 046 and 055 constraints): this is a convenience, not the guard.
 */
export interface PlatformDraft {
  /** The school that owns this Moodle (institutions.id). */
  schoolId: string;
  label: string;
  moodleUrl: string;
  clientId: string;
  deploymentId: string;
}

export interface PlatformRow {
  institution_id: string;
  label: string;
  issuer: string;
  client_id: string;
  auth_login_url: string;
  jwks_url: string;
  auth_token_url: string;
  deployment_ids: string[];
  enabled: boolean;
}

export type DraftError = 'schoolId' | 'label' | 'moodleUrl' | 'clientId' | 'deploymentId';

const HOST_RE = /^[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/;
const ID_RE = /^[\x21-\x7e]{1,255}$/;

/** The Moodle address as an issuer: https, a public host name, no port, query or trailing slash. */
export function moodleIssuer(raw: string): string | null {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' || u.port || u.username || u.password || u.search || u.hash) return null;
  if (!HOST_RE.test(u.hostname) || /^[0-9.]+$/.test(u.hostname) || /(^|\.)(localhost|local|internal)$/i.test(u.hostname)) return null;
  // The issuer is compared character for character with Moodle's wwwroot: a
  // plain path only (a page address such as /course/view.php is refused).
  const path = u.pathname.replace(/\/+$/, '');
  if (!/^(\/[A-Za-z0-9_.~-]+)*$/.test(path) || /\.php$/i.test(path)) return null;
  const issuer = `https://${u.hostname}${path}`;
  return issuer.length <= 255 ? issuer : null;
}

/** Checks a draft and builds the registry row (registered disabled: the admin turns it on). */
export function platformFromDraft(d: PlatformDraft): { row: PlatformRow } | { errors: DraftError[] } {
  const errors: DraftError[] = [];
  const label = d.label.trim();
  const issuer = moodleIssuer(d.moodleUrl);
  const clientId = d.clientId.trim();
  const deploymentId = d.deploymentId.trim();
  if (!d.schoolId) errors.push('schoolId');
  if (label.length < 1 || label.length > 120) errors.push('label');
  if (!issuer) errors.push('moodleUrl');
  if (!ID_RE.test(clientId)) errors.push('clientId');
  if (!ID_RE.test(deploymentId)) errors.push('deploymentId');
  if (errors.length > 0 || !issuer) return { errors };
  return {
    row: {
      institution_id: d.schoolId,
      label,
      issuer,
      client_id: clientId,
      auth_login_url: `${issuer}/mod/lti/auth.php`,
      jwks_url: `${issuer}/mod/lti/certs.php`,
      auth_token_url: `${issuer}/mod/lti/token.php`,
      deployment_ids: [deploymentId],
      enabled: false,
    },
  };
}

/** The values a school pastes into Moodle (Site administration › Plugins › External tool › Manage tools). */
export function toolSettings(origin: string): Array<{ key: 'toolUrl' | 'loginUrl' | 'redirectUri' | 'keysetUrl'; value: string }> {
  return [
    { key: 'toolUrl', value: `${origin}/api/lti/launch` },
    { key: 'loginUrl', value: `${origin}/api/lti/login` },
    { key: 'redirectUri', value: `${origin}/api/lti/launch` },
    { key: 'keysetUrl', value: `${origin}/api/lti/jwks` },
  ];
}
