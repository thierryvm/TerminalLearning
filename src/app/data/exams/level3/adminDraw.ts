/**
 * The web server the level 3 Admin épreuve is played on: what is wrong with
 * it, drawn from the seed. The people, the town and the files are made up.
 */
import { withAccounts, accountsOf, groupsOf } from '../../commands/accountFiles';
import { runAccounts } from '../../commands/accounts';
import type { JournalEntry } from '../../commands/activity';
import { heavyContent } from '../../commands/fileBytes';
import { withSystemFile } from '../../commands/fsEdit';
import { withNode } from '../../commands/gitTree';
import { NGINX_FILE, configError } from '../../commands/nginxConfig';
import { withPackages } from '../../commands/packages';
import { linuxService, withUnits } from '../../commands/systemctl';
import type { FSNode, TerminalState } from '../../commands/types';
import { systemDir, withRelease } from '../../lessonSetup';
import { drawFrom, mkDir, mkFile, mkTree } from '../kit';
import { DAY, asRoot, listen, onServer } from './server';

interface Person { first: string; last: string; login: string }
export interface Scenario {
  site: string;
  host: string;
  team: string;
  arrives: Person;
  leaves: Person;
  stays: Person;
  /** What the person who leaves keeps in their folder. */
  work: Record<string, string>;
  /** The team's folder, below /srv/partage. */
  shared: Record<string, string>;
  /** Daily backups, oldest first; `keep` of them stay, with the one of the migration. */
  backups: string[];
  keep: number;
  special: string;
  photos: string;
  conf: { right: string; broken: string };
  /** Megabytes the site accepts today, and the ones asked for. */
  limit: { from: number; to: number };
  tool: string;
  /** When the web server stopped, and another service that came back by itself. */
  down: number;
  journal: JournalEntry[];
  copies: string[];
  list: string[];
  /** `trafic.log`: hour, page, code, bytes sent; the page asked for and its total. */
  traffic: string[];
  page: string;
  sent: number;
  /** A list and files the learner never sees: only the script meets them. */
  later: { files: string[]; whole: string[]; lacking: string[]; missing: string[] };
}

const PEOPLE = [['Samira', 'Lopez'], ['Theo', 'Garnier'], ['Lucie', 'Morel'], ['Adam', 'Petit'], ['Elsa', 'Roche'], ['Hugo', 'Lambert'], ['Nora', 'Colin'], ['Paul', 'Renard']] as const;
const TEAMS = ['urbanisme', 'voirie', 'archives', 'jeunesse', 'culture'];
const FILES = ['plans', 'factures', 'photos', 'courriers', 'agenda', 'contrats', 'inventaire', 'budget', 'horaires', 'annuaire'];
const GB = 1024 ** 3;
const at = (h: number, m: number, sec: number) => new Date(2026, 11, DAY, h, m, sec).getTime();
const two = (n: number) => String(n).padStart(2, '0');

const confOf = (host: string, limit: number): string => [
  'user www-data;', 'worker_processes auto;', 'pid /run/nginx.pid;', '',
  'events {', '    worker_connections 768;', '}', '',
  'http {', '    include /etc/nginx/mime.types;', '    access_log /var/log/nginx/access.log;', '    keepalive_timeout 65;', `    client_max_body_size ${limit}m;`, '',
  '    server {', '        listen 80;', `        server_name ${host}.example;`, '        root /srv/site;', '        index index.html;', '    }', '}',
].join('\n');
/** One mistake each, that nginx names with its line. */
const MISTAKES: ReadonlyArray<(right: string) => string> = [
  (c) => c.replace('keepalive_timeout 65;', 'keepalive_timeout 65'),
  (c) => c.replace('listen 80;', 'lisen 80;'),
  (c) => c.replace('worker_connections 768;', 'worker_connection 768;'),
  (c) => c.replace('worker_processes auto;', 'worker_processes auto'),
  (c) => c.replace('index index.html;\n    }', 'index index.html;'),
];

export function draw(seed: string): Scenario {
  const d = drawFrom(seed);
  const [arrives, leaves, stays] = d.some(PEOPLE, 3).map(([first, last]): Person => ({ first, last, login: `${first[0]}${last}`.toLowerCase() }));
  const host = d.pick(['mairie', 'mediatheque', 'piscine', 'musee']);
  const team = d.pick(TEAMS);
  const from = d.pick([1, 2, 5]);
  const right = confOf(host, from);
  const broken = d.pick(MISTAKES)(right);
  const [hour, minute] = [d.int(1, 5), d.int(3, 56)];
  const down = at(hour, minute, d.int(5, 50));
  const other = d.pick(['cups', 'cron']);
  // Before or after the web server: the first failure of the night is not always the one asked for.
  const blink = at(d.int(0, 1) ? 0 : 6, d.int(3, 56), d.int(5, 40));
  const systemd = (time: number, name: string, message: string, priority: number): JournalEntry => ({ time, unit: 'init.scope', program: 'systemd', pid: 1, priority, message, about: `${name}.service` });
  const nginx = (message: string): JournalEntry => ({ time: down, unit: 'nginx.service', program: 'nginx', pid: 2210, priority: 3, message });
  const title = (name: string) => linuxService(name).display;
  const journal = [
    systemd(blink, other, `${other}.service: Failed with result 'signal'.`, 4),
    systemd(blink + 4000, other, `Started ${other}.service - ${title(other)}.`, 6),
    systemd(down - 1000, 'nginx', `Stopped nginx.service - ${title('nginx')}.`, 6),
    nginx(`nginx: [emerg] ${configError(broken, () => true)?.message ?? ''}`), nginx('nginx: configuration file /etc/nginx/nginx.conf test failed'),
    systemd(down, 'nginx', 'nginx.service: Control process exited, code=exited, status=1/FAILURE', 5),
    systemd(down, 'nginx', "nginx.service: Failed with result 'exit-code'.", 4),
    systemd(down, 'nginx', `Failed to start nginx.service - ${title('nginx')}.`, 3),
  ].sort((a, b) => a.time - b.time);

  const pages = d.some(['/plans.pdf', '/horaires.html', '/bulletin.pdf', '/inscription.html', '/carte.png'], 4);
  const traffic = Array.from({ length: d.int(36, 48) }, (_, i) => ({ page: d.pick(pages), code: d.int(0, 4) ? 200 : 404, bytes: d.int(400, 90000), time: `0${Math.floor(i / 12)}:${two((i % 12) * 5 + d.int(0, 4))}` }))
    // The page asked for is there several times, refused at least once.
    .map((l, i) => (i % 9 === 4 ? { ...l, page: pages[0], code: i === 4 ? 404 : 200 } : l));
  const days = d.some(Array.from({ length: DAY - 1 }, (_, i) => i + 1), 6).concat(DAY).sort((a, b) => a - b);
  const names = d.shuffle(FILES);
  const copies = names.slice(0, 4).map((n) => `${n}.zip`);
  const files = d.shuffle(names).slice(0, 6).map((n) => `${n}-${d.int(10, 99)}.zip`);
  const missing = d.some(FILES, 2).map((n) => `${n}-de-la-nuit.zip`);
  return {
    site: `astreinte-${d.code()}`, host, team, arrives, leaves, stays,
    work: { 'dossier-en-cours.txt': `Reste a relire : ${d.int(3, 19)} pages`, 'contacts.txt': `Service technique : poste ${d.int(100, 999)}` },
    shared: { 'planning.txt': `Reunion le ${d.int(15, 28)} decembre`, 'budget.csv': `poste;montant\nmateriel;${d.int(200, 900)}` },
    backups: days.map((n) => `base-2026-12-${two(n)}.sql.gz`), keep: d.int(2, 4), special: 'base-2026-10-05-avant-migration.sql.gz', photos: 'fete-2025.tar',
    conf: { right, broken }, limit: { from, to: d.pick([10, 15, 20, 25]) },
    tool: d.pick(['tree', 'jq', 'ncdu']), down, journal,
    traffic: traffic.map((l) => `${l.time} ${l.page} ${l.code} ${l.bytes}`), page: pages[0], sent: traffic.filter((l) => l.page === pages[0] && l.code === 200).reduce((sum, l) => sum + l.bytes, 0),
    copies, list: d.shuffle([...copies, `${names[4]}.zip`]),
    later: { files, whole: d.shuffle(files.slice(1)), lacking: d.shuffle([...files.slice(2), ...missing]), missing },
  };
}

/** The disk of the machine holds 20 GB: about one is left. */
const SHARE = { photos: 3, special: 2, daily: 12 };
export const bytesLeft = (s: Scenario): number => (SHARE.photos + SHARE.special + (SHARE.daily * s.keep) / s.backups.length) * GB;
export const backupsOf = (s: Scenario): Record<string, string> => ({
  ...Object.fromEntries(s.backups.map((n) => [n, heavyContent((SHARE.daily / s.backups.length) * GB)])),
  [s.special]: heavyContent(SHARE.special * GB),
});
export const pageOf = (s: Scenario): string => `<h1>${s.host}</h1>`;
export const photosOf = (): string => heavyContent(SHARE.photos * GB);

const rooted = (node: FSNode): FSNode => (node.type === 'file' ? asRoot(node) : { ...node, owner: 'root', group: 'root', children: Object.fromEntries(Object.entries(node.children).map(([n, c]) => [n, rooted(c)])) });

/** The server at 9 in the morning. */
export function serverOf(base: TerminalState, s: Scenario): TerminalState {
  const machine = { host: `${s.host}-web`, sockets: [listen(22, 'sshd', 812, 'root')], processes: [] };
  let state = onServer({ ...base, services: withUnits(linuxService('nginx', 'Stopped', { since: s.down, failed: true, startType: 'Disabled' })), packages: withPackages(['nginx', 'nginx-common']) }, machine);
  state = { ...state, activity: { ...state.activity!, journal: s.journal } };
  state = withAccounts(state, accountsOf(state), groupsOf(state));
  state = runAccounts(state, 'groupadd', [s.team], true).state;
  for (const p of [s.leaves, s.stays]) {
    state = runAccounts(state, 'adduser', [p.login, '--gecos', `${p.first} ${p.last}`, '--disabled-password'], true).state;
    state = runAccounts(state, 'usermod', ['-aG', s.team, p.login], true).state;
  }
  state = { ...state, passwords: { ...state.passwords, ...Object.fromEntries([s.leaves, s.stays].map((p) => [p.login, { set: true, locked: false }])) } };
  let root = withSystemFile(withRelease(state.root), NGINX_FILE, s.conf.broken);
  root = withNode(systemDir(root, ['srv']), ['srv'], rooted(mkDir({
    photos: mkDir(mkTree({ [s.photos]: photosOf() })),
    sauvegardes: mkDir(mkTree(backupsOf(s))),
    site: mkDir(mkTree({ 'index.html': pageOf(s) })),
    partage: mkDir({ [s.team]: mkDir(mkTree(s.shared)) }),
  })));
  for (const [name, content] of Object.entries(s.work)) root = withNode(root, ['home', s.leaves.login, name], { ...mkFile(content), owner: s.leaves.login, group: s.leaves.login });
  return { ...state, root };
}
