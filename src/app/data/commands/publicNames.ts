/**
 * Which names answer outside a lesson that carries its own DNS. The terminal has
 * no internet: it cannot know whether `googel.com` exists. It does know what can
 * never exist, so a typo like `nimporte.quoi` fails as it would on a real PC.
 */

/** Placeholders the theory and the help write: `ssh user@serveur`. */
const PLACEHOLDERS = new Set(['serveur', 'server', 'hote', 'host', 'hostname']);

/** Generic endings a learner may try, plus `.example`, where the lessons' own machines live. Every two-letter country code is accepted too. */
const ENDINGS = new Set(
  ('com org net edu gov int info biz pro name mobi app dev xyz tech online site shop store blog cloud art news email ' +
    'live world digital group media agency studio design systems software network page wiki zone guru club space ' +
    'website today life academy school education health bank paris brussels vlaanderen wallonie berlin london swiss quebec example ' +
    // Names of a home or company network (`raspberrypi.local`, `mon-pc.lan`).
    'local lan home internal localdomain').split(' '),
);

const IPV4 = /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)$/;

export const isIPv4 = (name: string): boolean => IPV4.test(name);
/** `::1`, `fe80::a1`: at least two colons and hexadecimal groups only. */
export const isIPv6 = (name: string): boolean => /^(?:[0-9a-f]{0,4}:){2,7}[0-9a-f]{0,4}$/i.test(name);

/** The address a name has outside a lesson; undefined when no such name can exist. */
export function publicAddress(name: string, ownName: string): string | undefined {
  const host = name.toLowerCase().replace(/\.$/, '');
  if (host === 'localhost') return '127.0.0.1';
  if (host === ownName.toLowerCase()) return '127.0.1.1';
  if (PLACEHOLDERS.has(host)) return '93.184.216.34';
  const labels = host.split('.');
  const ending = labels[labels.length - 1];
  const wellFormed = labels.every((l) => /^[\p{L}\p{N}_](?:[\p{L}\p{N}_-]*[\p{L}\p{N}_])?$/u.test(l));
  if (labels.length < 2 || !wellFormed || !(ENDINGS.has(ending) || /^[a-z]{2}$/.test(ending))) return undefined;
  return host === 'google.com' ? '142.250.74.46' : '93.184.216.34';
}

/** The host part of what `curl` and `wget` are given: `https://bob@site.fr:8080/page` → `site.fr`. */
export function hostOfUrl(url: string): string {
  const rest = url.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '');
  const authority = rest.split(/[/?#]/)[0] ?? '';
  const host = authority.slice(authority.lastIndexOf('@') + 1);
  return host.startsWith('[') ? host.slice(1, host.indexOf(']')) : host.split(':')[0];
}

/** `htps` in `htps://site.fr`; undefined without a scheme. */
export const schemeOfUrl = (url: string): string | undefined => /^([a-z][a-z0-9+.-]*):\/\//i.exec(url)?.[1]?.toLowerCase();
