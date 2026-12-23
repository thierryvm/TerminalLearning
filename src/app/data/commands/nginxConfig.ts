import { accountsOf } from './accountFiles';
import { lookUp } from './fsEdit';
import { isInstalled } from './packages';
import type { TextToolResult } from './textTools';
import type { OutputLine, TerminalState } from './types';

/**
 * The settings of the web server, read the way nginx 1.24.0 reads them: one
 * mistake and the service does not start. `nginx -t` names the line. Messages
 * captured on Ubuntu 24.04 on 23 December 2026.
 */
export const NGINX_FILE = ['etc', 'nginx', 'nginx.conf'];
const SHOWN = '/etc/nginx/nginx.conf';

/** Each word nginx knows here, with the fewest and the most values it takes (a block takes them before its `{`). */
const DIRECTIVES: Record<string, [number, number]> = {
  user: [1, 2], worker_processes: [1, 1], pid: [1, 1], error_log: [1, 9], include: [1, 1], worker_connections: [1, 1], multi_accept: [1, 1], sendfile: [1, 1], tcp_nopush: [1, 1], tcp_nodelay: [1, 1],
  types_hash_max_size: [1, 1], server_tokens: [1, 1], default_type: [1, 1], access_log: [1, 9], gzip: [1, 1], listen: [1, 9], root: [1, 1], index: [1, 99], server_name: [1, 99], try_files: [2, 99],
  return: [1, 2], rewrite: [2, 3], proxy_pass: [1, 1], proxy_set_header: [2, 2], error_page: [2, 99], add_header: [2, 3], alias: [1, 1], client_max_body_size: [1, 1], keepalive_timeout: [1, 2], autoindex: [1, 1],
  expires: [1, 2], deny: [1, 1], allow: [1, 1], ssl_certificate: [1, 1], ssl_certificate_key: [1, 1], ssl_protocols: [1, 9], ssl_prefer_server_ciphers: [1, 1], charset: [1, 1], log_format: [2, 99], fastcgi_pass: [1, 1], gzip_types: [1, 99],
};
const BLOCKS: Record<string, [number, number]> = { events: [0, 0], http: [0, 0], server: [0, 0], location: [1, 2], upstream: [1, 1], types: [0, 0], if: [1, 99], map: [2, 2] };
const own = (table: Record<string, [number, number]>, name: string): [number, number] | undefined => (Object.prototype.hasOwnProperty.call(table, name) ? table[name] : undefined);

interface Token { text: string; line: number; quoted?: boolean }
function tokens(text: string): Token[] {
  const found: Token[] = [];
  text.split('\n').forEach((row, i) => {
    let at = 0;
    while (at < row.length) {
      const c = row[at];
      if (/\s/.test(c)) at += 1;
      else if (c === '#') break;
      else if (c === ';' || c === '{' || c === '}') { found.push({ text: c, line: i + 1 }); at += 1; }
      else if (c === '"' || c === "'") {
        const end = row.indexOf(c, at + 1);
        found.push({ text: row.slice(at + 1, end < 0 ? undefined : end), line: i + 1, quoted: true });
        at = end < 0 ? row.length : end + 1;
      } else {
        const start = at;
        while (at < row.length && !/[\s;{}]/.test(row[at])) at += 1;
        found.push({ text: row.slice(start, at), line: i + 1 });
      }
    }
  });
  return found;
}

/** What nginx refuses, without `nginx: [emerg]`; undefined when the file is right. */
export function configError(text: string, isAccount: (name: string) => boolean): { message: string; syntaxOk?: boolean } | undefined {
  const at = (message: string, line: number) => ({ message: `${message} in ${SHOWN}:${line}` });
  const open: string[] = [];
  const seen = new Set<string>();
  let words: Token[] = [];
  const all = tokens(text);
  for (const t of all) {
    const mark = !t.quoted && /^[;{}]$/.test(t.text) ? t.text : '';
    if (!mark) { words.push(t); continue; }
    if (mark === '}') {
      if (words.length || !open.length) return at('unexpected "}"', t.line);
      open.pop();
      continue;
    }
    if (!words.length) return at(`unexpected "${mark}"`, t.line);
    const [first, ...rest] = words;
    const inTypes = open[open.length - 1] === 'types';
    const block = own(BLOCKS, first.text);
    const limits = own(DIRECTIVES, first.text);
    if (!inTypes) {
      if (!block && !limits) return at(`unknown directive "${first.text}"`, first.line);
      if (mark === ';' && block) return at(`directive "${first.text}" has no opening "{"`, t.line);
      if (mark === '{' && !block) return at(`directive "${first.text}" is not terminated by ";"`, t.line);
      const [least, most] = (block ?? limits)!;
      if (rest.length < least || rest.length > most) return at(`invalid number of arguments in "${first.text}" directive`, first.line);
      if (first.text === 'listen') { const wrong = wrongListen(rest.map((w) => w.text)); if (wrong) return at(wrong, t.line); }
      if (first.text === 'user' && !isAccount(rest[0].text)) return at(`getpwnam("${rest[0].text}") failed`, first.line);
      const place = open[open.length - 1] ?? 'main';
      const where = PLACE[first.text];
      if (where && !where.includes(place)) return at(`"${first.text}" directive is not allowed here`, first.line);
    }
    if (mark === '{') { open.push(first.text); seen.add(first.text); }
    words = [];
  }
  const last = text.split('\n').length;
  if (words.length) return at('unexpected end of file, expecting ";" or "}"', last);
  if (open.length) return at('unexpected end of file, expecting "}"', last);
  return seen.has('events') ? undefined : { message: 'no "events" section in configuration', syntaxOk: true };
}
const PLACE: Record<string, string[]> = { listen: ['server'], server_name: ['server'], server: ['http', 'upstream'], location: ['server', 'location'], http: ['main'], events: ['main'], user: ['main'], worker_connections: ['events'], root: ['http', 'server', 'location', 'if'] };

function wrongListen([address, ...more]: string[]): string | undefined {
  const port = /^(?:\[[0-9a-f:]*\]:|[\w.*-]+:)?(.+)$/i.exec(address)?.[1] ?? address;
  const known = /^(default_server|ssl|http2|reuseport|deferred|bind|proxy_protocol|backlog=\d+|ipv6only=(on|off))$/;
  if (/^\d+$/.test(port) && (Number(port) < 1 || Number(port) > 65535)) return `invalid port in "${address}" of the "listen" directive`;
  if (!/^\d+$/.test(port) && !/^[\d.]+$/.test(address) && !address.includes('.')) return `host not found in "${address}" of the "listen" directive`;
  const odd = more.find((w) => !known.test(w));
  return odd === undefined ? undefined : `invalid parameter "${odd}"`;
}

/** Why the web server of this machine cannot start; undefined when it can, or when it is not there. */
export function nginxError(state: TerminalState): { message: string; syntaxOk?: boolean } | undefined {
  const file = lookUp(state.root, NGINX_FILE);
  if (file?.type === 'file') return configError(file.content, (name) => accountsOf(state).some((a) => a.name === name));
  return isInstalled(state, 'nginx') ? { message: `open() "${SHOWN}" failed (2: No such file or directory)` } : undefined;
}

const err = (text: string): OutputLine => ({ text, type: 'error' });
export function runNginx(state: TerminalState, args: string[], asRoot: boolean): TextToolResult {
  if (args[0] === '-v') return { lines: [{ text: 'nginx version: nginx/1.24.0 (Ubuntu)', type: 'output' }], status: 0 };
  if (args[0] !== '-t') return { lines: [{ text: 'Ici, nginx sait vérifier ses réglages : sudo nginx -t. Pour le lancer ou l\'arrêter : systemctl.', type: 'info' }], status: 0 };
  const ok = err(`nginx: the configuration file ${SHOWN} syntax is ok`);
  const failed = err(`nginx: configuration file ${SHOWN} test failed`);
  const wrong = nginxError(state);
  // Both lines are written beside the output, even when all is well.
  if (wrong) return { lines: [...(wrong.syntaxOk ? [{ ...ok, type: 'info' as const }] : []), err(`nginx: [emerg] ${wrong.message}`), failed], status: 1 };
  if (!asRoot) return { lines: [{ ...ok, type: 'info' }, err('nginx: [emerg] open() "/run/nginx.pid" failed (13: Permission denied)'), failed], status: 1 };
  return { lines: [ok.text, `nginx: configuration file ${SHOWN} test is successful`].map((text) => ({ text, type: 'info' as const })), status: 0 };
}
