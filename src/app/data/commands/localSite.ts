import type { FSNode, TerminalEnv, TerminalState } from './types';
import { LESSON_ACCOUNT, currentAccount } from './account';
import { nodeAt } from './gitTree';

/**
 * The client's web server, `http://boulangerie.example`: it answers with the
 * files of the simulated site folder, so removing a file really gives a 404.
 * Nothing leaves the simulator. Answers copied from nginx 1.24.0 (Ubuntu
 * 24.04) on 21 December 2026.
 */

/** The folder the web server publishes. Linux and macOS: the server's account owns it. Windows: ~/site. */
export const SITE_DIR: Record<TerminalEnv, string[]> = {
  linux: ['var', 'www', 'site'],
  macos: ['var', 'www', 'site'],
  windows: ['home', LESSON_ACCOUNT, 'site'],
};
export const SITE_OWNER: Record<TerminalEnv, string> = { linux: 'www-data', macos: '_www', windows: LESSON_ACCOUNT };
/** The same while a command runs under the learner's own name (commands/account.ts). */
const siteDir = (env: TerminalEnv): string[] => (env === 'windows' ? ['home', currentAccount(), 'site'] : SITE_DIR[env]);
const siteOwner = (env: TerminalEnv): string => (env === 'windows' ? currentAccount() : SITE_OWNER[env]);
/** `.example` is reserved for documentation (RFC 2606): this name can never be a real site. */
export const SITE_HOST = 'boulangerie.example';

const SERVER: Record<TerminalEnv, string> = { linux: 'nginx/1.24.0 (Ubuntu)', macos: 'nginx/1.24.0', windows: 'nginx/1.24.0' };
const TYPES: Record<string, string> = { html: 'text/html', txt: 'text/plain', css: 'text/css', js: 'application/javascript' };
const REASONS = { 200: 'OK', 301: 'Moved Permanently', 403: 'Forbidden', 404: 'Not Found', 405: 'Not Allowed' } as const;

export interface SiteAnswer {
  status: keyof typeof REASONS;
  reason: string;
  /** The status line and the headers, as `curl -I` prints them. */
  headers: string[];
  body: string;
}

/** The web server reads a file with its own account. */
const readable = (node: FSNode, env: TerminalEnv): boolean =>
  (node.owner === siteOwner(env) ? node.permissions[1] : node.permissions[7]) === 'r';

function errorPage(status: 301 | 403 | 404 | 405, server: string): string {
  const title = `${status} ${REASONS[status]}`;
  return `<html>\n<head><title>${title}</title></head>\n<body>\n<center><h1>${title}</h1></center>\n<hr><center>${server}</center>\n</body>\n</html>`;
}

/** Bytes sent: a file ends with a newline the simulator does not store; nginx ends the lines of its error pages with CR LF. */
function lengthOnTheWire(status: number, body: string): number {
  if (!body) return 0;
  const bytes = new TextEncoder().encode(body).length + 1;
  return status === 200 ? bytes : bytes + body.split('\n').length;
}

const WELCOME = '<!DOCTYPE html>\n<html>\n<head>\n<title>Welcome to nginx!</title>\n</head>\n<body>\n<h1>Welcome to nginx!</h1>\n</body>\n</html>';

/** What the client's site answers to `url`, or undefined when the URL is not on it (or no site is published). */
export function askSite(state: TerminalState, env: TerminalEnv, url: string, method = 'GET'): SiteAnswer | undefined {
  const own = ownServer(state, env, url);
  const m = /^(?:http:\/\/)?([^/:?#]+)(?::80)?(\/[^?#]*)?(?:[?#].*)?$/i.exec(url);
  if (!m || (!own && m[1].toLowerCase() !== SITE_HOST)) return undefined;
  const base = own?.folder ?? siteDir(env);
  if (!own && nodeAt(state.root, base)?.type !== 'directory') return undefined;

  const path = m[2] ?? '/';
  const server = SERVER[env];
  // curl resolves `..` before it asks, and never above the root of the site.
  const segments: string[] = [];
  for (const s of path.split('/')) {
    if (s === '..') segments.pop();
    else if (s && s !== '.') segments.push(s);
  }
  let node = nodeAt(state.root, [...base, ...segments]);
  const moved = node?.type === 'directory' && segments.length > 0 && !path.endsWith('/');
  if (node?.type === 'directory' && !moved) {
    segments.push('index.html');
    // A folder without a home page: nginx does not list it.
    node = nodeAt(state.root, [...base, ...segments]) ?? node;
  }

  const answer = (status: SiteAnswer['status'], type: string, body: string, extra: string[] = []): SiteAnswer => ({
    status,
    reason: REASONS[status],
    headers: [
      `HTTP/1.1 ${status} ${REASONS[status]}`,
      `Server: ${server}`,
      `Date: ${new Date().toUTCString()}`,
      `Content-Type: ${type}`,
      `Content-Length: ${lengthOnTheWire(status, body)}`,
      ...extra,
      'Connection: keep-alive',
      ...(status === 200 && type !== 'text/html; charset=UTF-8' ? ['Accept-Ranges: bytes'] : []),
    ],
    body,
  });
  const refuse = (status: 301 | 403 | 404 | 405, extra?: string[]) => answer(status, 'text/html', errorPage(status, server), extra);

  // The server must be able to enter every folder on the way (their `x` right).
  const closed = segments.some((_, i) => {
    const folder = nodeAt(state.root, [...base, ...segments.slice(0, i)]);
    return folder?.type === 'directory' && (folder.owner === siteOwner(env) ? folder.permissions[3] : folder.permissions[9]) === '-';
  });
  // Ubuntu's nginx, just installed, shows its own page.
  if (own?.welcome && !segments.some((x) => x !== 'index.html')) return answer(200, 'text/html', WELCOME);
  if (closed) return refuse(403);
  if (!node) return refuse(404);
  if (moved) return refuse(301, [`Location: http://${m[1].toLowerCase()}/${segments.join('/')}/`]);
  if (node.type === 'directory' || !readable(node, env)) return refuse(403);
  const extension = segments[segments.length - 1].split('.').pop() ?? '';
  // PHP runs on the server: the visitor gets what the script prints (nothing for a configuration file), never its text.
  if (extension === 'php') return answer(200, 'text/html; charset=UTF-8', '');
  // A plain file cannot be posted to, nor deleted from outside.
  if (!/^(GET|HEAD)$/.test(method)) return refuse(405);
  return answer(200, TYPES[extension] ?? 'application/octet-stream', node.content);
}

/** The machine's own nginx, once installed: `curl localhost` finds it when it runs, and nobody when it does not. */
export function ownServer(state: TerminalState, env: TerminalEnv, url: string): { up: boolean; folder: string[]; welcome: boolean } | undefined {
  const unit = env === 'linux' ? state.services?.find((s) => s.name === 'nginx') : undefined;
  if (!unit || !/^(?:http:\/\/)?(?:localhost|127\.0\.0\.1)(?::80)?(?:[/?#].*)?$/i.test(url)) return undefined;
  const conf = nodeAt(state.root, ['etc', 'nginx', 'nginx.conf']);
  const root = conf?.type === 'file' ? /^\s*root\s+([^\s;]+)\s*;/m.exec(conf.content)?.[1] : undefined;
  const folder = (root ?? '/var/www/html').split('/').filter(Boolean);
  return { up: unit.status === 'Running', folder, welcome: !root && !nodeAt(state.root, folder) };
}

/** The client's site only listens on port 80: `https://` finds nobody. */
export const refusesHttps = (state: TerminalState, env: TerminalEnv, url: string): boolean =>
  new RegExp(`^https://${SITE_HOST.replace('.', '\\.')}([/?#]|$)`, 'i').test(url) && nodeAt(state.root, siteDir(env))?.type === 'directory';
