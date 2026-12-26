import { applyChange, installPlan, orphans, removePlan, upgradable, type Change } from './aptPlan';
import { isOffline } from './activity';
import { PACKAGES, packageOf, packagesOf } from './packages';
import { sizeText } from './aptPlan';
import type { TextToolResult } from './textTools';
import type { OutputLine, TerminalState } from './types';

/**
 * `apt` and `apt-get`, the package manager of Debian and Ubuntu. Output captured
 * from apt 2.8.3 on Ubuntu 24.04 on 23 December 2026, in a real terminal. The
 * engine runs a line in one go and accepts at « Do you want to continue? »;
 * the screen asks the question for real (`shellDialog.ts`).
 */
type Result = TextToolResult & { state: TerminalState };
const out = (text: string): OutputLine => ({ text, type: 'output' });
const err = (text: string): OutputLine => ({ text, type: 'error' });
export const APT_QUESTION = 'Do you want to continue? [Y/n]';

const NEEDS_ROOT = new Set(['install', 'remove', 'purge', 'autoremove', 'upgrade', 'full-upgrade', 'dist-upgrade', 'reinstall', 'clean', 'autoclean']);
const READS = new Set(['search', 'show', 'list', 'policy']);
const READING = ['Reading package lists... Done', 'Building dependency tree... Done', 'Reading state information... Done'];
const LOCKED = [
  'E: Could not open lock file /var/lib/dpkg/lock-frontend - open (13: Permission denied)',
  'E: Unable to acquire the dpkg frontend lock (/var/lib/dpkg/lock-frontend), are you root?',
];
const FLAGS = new Set(['-y', '--yes', '--assume-yes', '--assume-no', '-q', '-qq', '--quiet', '--purge', '--installed', '--upgradable', '--upgradeable', '--no-install-recommends', '--autoremove', '--auto-remove', '-a', '--all-versions', '-n', '--names-only', '--reinstall', '--only-upgrade']);

const KNOWN_NOTE: OutputLine = {
  text: `Ce terminal d'entraînement ne connaît que quelques paquets : ${['cowsay', 'jq', 'ncdu', 'nginx', 'sl', 'tree'].join(', ')}… Sur votre machine, apt en propose des dizaines de milliers.`,
  type: 'info',
};

/** Names on lines of at most 79 characters, two spaces in front, as apt folds them. */
export function folded(names: string[]): string[] {
  const rows: string[] = [];
  for (const name of names) {
    const last = rows[rows.length - 1];
    if (last && last.length + 1 + name.length < 79) rows[rows.length - 1] = `${last} ${name}`;
    else rows.push(`  ${name}`);
  }
  return rows;
}

const suiteOf = (name: string): string => { const [suite] = PACKAGES[name].from.split('/'); return suite === 'noble-updates' ? 'noble-updates' : suite; };
const archOf = (name: string): string => PACKAGES[name].arch ?? 'amd64';

export function runApt(state: TerminalState, tool: string, args: string[], asRoot: boolean): Result {
  const only = (status: number, ...lines: OutputLine[]): Result => ({ lines, status, state });
  const options = args.filter((a) => a.startsWith('-'));
  const [verb, ...names] = args.filter((a) => !a.startsWith('-'));
  const wrong = options.find((o) => !FLAGS.has(o));
  if (wrong) return only(100, err(`E: Command line option ${wrong.startsWith('--') ? wrong : `'${wrong[1] ?? ''}' [from ${wrong}]`} is not understood in combination with the other options.`));
  if (!verb) return only(0, ...USAGE(tool));
  if (tool === 'apt-get' && READS.has(verb)) return only(100, err(`E: Invalid operation ${verb}`), { text: `apt-get installe et retire. Pour chercher ou lire une fiche : apt ${verb}`, type: 'info' });
  if (verb === 'update') return update(state, tool, asRoot);
  if (verb === 'moo') return only(0, ...['                 (__) ', '                 (oo) ', '           /------\\/ ', '          / |    ||   ', '         *  /\\---/\\ ', '            ~~   ~~   ', '..."Have you mooed today?"...'].map(out));
  if (READS.has(verb)) return read(state, verb, names, options);
  if (!NEEDS_ROOT.has(verb)) return only(100, err(`E: Invalid operation ${verb}`));
  if (!asRoot) return only(100, ...LOCKED.map(err));
  if (verb === 'clean' || verb === 'autoclean') return only(0);

  const unknown = names.filter((n) => !packageOf(n));
  if (unknown.length) return only(100, ...READING.map(out), ...unknown.map((n) => err(`E: Unable to locate package ${n}`)), KNOWN_NOTE);
  const purge = verb === 'purge' || options.includes('--purge');
  const upgrade = ['upgrade', 'full-upgrade', 'dist-upgrade'].includes(verb);
  const change: Change = verb === 'install' || verb === 'reinstall' ? installPlan(state, names)
    : upgrade ? { ...installPlan(state, []), upgraded: upgradable(state) }
      : removePlan(state, verb === 'autoremove' ? [...names, ...orphans(state)] : names, purge);
  const { lines, asks } = announce(state, change, upgrade);
  const got = [...change.fresh, ...change.upgraded];
  const start = [...READING, ...(upgrade ? ['Calculating upgrade... Done'] : [])].map(out);
  if (!change.fresh.length && !change.upgraded.length && !change.gone.length) return { ...applyChange(state, change), lines: [...start, ...lines] };
  const sure = options.some((o) => ['-y', '--yes', '--assume-yes'].includes(o));
  if (options.includes('--assume-no') && asks && !sure) return only(1, ...start, ...lines, out(`${APT_QUESTION} N`), out('Abort.'));
  if (got.length && isOffline(state)) {
    return only(100, ...start, ...lines, ...(asks && !sure ? [out(`${APT_QUESTION} Y`)] : []), ...cutOff(got));
  }
  const done = applyChange(state, change);
  return { ...done, lines: [...start, ...lines, ...(asks && !sure ? [out(`${APT_QUESTION} Y`)] : []), ...done.lines] };
}

/** Without a network, no archive arrives (captured with apt 2.8, 26 December 2026). */
function cutOff(names: string[]): OutputLine[] {
  const failure = `Temporary failure resolving 'archive.ubuntu.com'`;
  return [
    ...names.flatMap((n, i) => [`Err:${i + 1} http://archive.ubuntu.com/ubuntu ${PACKAGES[n].from} amd64 ${n} ${PACKAGES[n].arch ?? 'amd64'} ${PACKAGES[n].version}`, `  ${failure}`]).map(out),
    ...names.map((n) => err(`E: Failed to fetch http://archive.ubuntu.com/ubuntu/pool/${PACKAGES[n].from.split('/').pop()}/${n[0]}/${n}/${n}_${PACKAGES[n].version}_${archOf(n)}.deb  ${failure}`)),
    err('E: Unable to fetch some archives, maybe run apt-get update or try with --fix-missing?'),
  ];
}

/** What apt says before it starts, and whether it asks. */
function announce(state: TerminalState, change: Change, upgrade: boolean): { lines: OutputLine[]; asks: boolean } {
  const { installed } = packagesOf(state);
  const lines = change.already.map((n) => `${n} is already the newest version (${installed[n].version}).`);
  lines.push(...change.absent.map((n) => `Package '${n}' is not installed, so not removed`));
  const block = (title: string, names: string[]) => { if (names.length) lines.push(title, ...folded(names)); };
  // Before the packages asked for: those nobody needs any more.
  const after = orphans(change.gone.length ? applyChange(state, change).state : state).filter((n) => !change.gone.includes(n));
  const stay = after.filter((n) => !change.fresh.includes(n));
  block('The following packages were automatically installed and are no longer required:', stay);
  if (stay.length) lines.push(`Use 'sudo apt autoremove' to remove them.`);
  const extra = [...change.fresh, ...change.upgraded].filter((n) => !change.asked.includes(n)).sort();
  if (!upgrade && change.asked.length) block('The following additional packages will be installed:', extra);
  block('Suggested packages:', change.fresh.flatMap((n) => PACKAGES[n].suggests ?? []).filter((n) => !installed[n]));
  block('The following NEW packages will be installed:', [...change.fresh].sort());
  block('The following packages will be REMOVED:', [...change.gone].sort().map((n) => `${n}${change.purge ? '*' : ''}`));
  block('The following packages will be upgraded:', [...change.upgraded].sort());
  const waiting = upgradable(state).filter((n) => !change.upgraded.includes(n) && !change.gone.includes(n)).length;
  lines.push(`${change.upgraded.length} upgraded, ${change.fresh.length} newly installed, ${change.gone.length} to remove and ${waiting} not upgraded.`);
  const got = [...change.fresh, ...change.upgraded];
  if (got.length) lines.push(`Need to get ${sizeText(got.reduce((sum, n) => sum + PACKAGES[n].size, 0))} of archives.`);
  const disk = (names: string[]) => names.reduce((sum, n) => sum + PACKAGES[n].disk * 1024, 0);
  if (got.length) lines.push(`After this operation, ${sizeText(disk(change.fresh))} of additional disk space will be used.`);
  else if (change.gone.length) lines.push(`After this operation, ${sizeText(disk(change.gone))} disk space will be freed.`);
  return { lines: lines.map(out), asks: Boolean(change.gone.length || change.upgraded.length || extra.length) };
}

function update(state: TerminalState, tool: string, asRoot: boolean): Result {
  if (!asRoot) {
    return { state, status: 100, lines: [out(READING[0]), err('E: Could not open lock file /var/lib/apt/lists/lock - open (13: Permission denied)'), err('E: Unable to lock directory /var/lib/apt/lists/')] };
  }
  if (isOffline(state)) {
    const lists = [['security.ubuntu.com', 'noble-security'], ['archive.ubuntu.com', 'noble'], ['archive.ubuntu.com', 'noble-updates']];
    return { state, status: 0, lines: [
      ...lists.flatMap(([host, suite], i) => [`Err:${i + 1} http://${host}/ubuntu ${suite} InRelease`, `  Temporary failure resolving '${host}'`]).map(out),
      ...(tool === 'apt-get' ? [READING[0]] : READING).map(out),
      ...lists.map(([host, suite]) => err(`W: Failed to fetch http://${host}/ubuntu/dists/${suite}/InRelease  Temporary failure resolving '${host}'`)),
      err('W: Some index files failed to download. They have been ignored, or old ones used instead.'),
    ] };
  }
  const before = packagesOf(state);
  const next = { ...state, packages: { ...before, fresh: true } };
  const count = upgradable(next).length;
  const mirror = 'http://archive.ubuntu.com/ubuntu';
  const lists = before.fresh
    ? [`Hit:1 ${mirror} noble InRelease`, 'Hit:2 http://security.ubuntu.com/ubuntu noble-security InRelease', `Hit:3 ${mirror} noble-updates InRelease`]
    : [`Hit:1 ${mirror} noble InRelease`, 'Get:2 http://security.ubuntu.com/ubuntu noble-security InRelease [126 kB]', `Get:3 ${mirror} noble-updates InRelease [126 kB]`, 'Fetched 252 kB in 1s (252 kB/s)'];
  const end = tool === 'apt-get' ? [READING[0]]
    : [...READING, count === 0 ? 'All packages are up to date.' : `${count} ${count === 1 ? 'package' : 'packages'} can be upgraded. Run 'apt list --upgradable' to see ${count === 1 ? 'it' : 'them'}.`];
  return { state: next, status: 0, lines: [...lists, ...end].map(out) };
}

/** `noble-updates,now 1.2-3 amd64 [installed,automatic]`: one line of `apt list`. */
function listLine(state: TerminalState, name: string): string {
  const mine = packagesOf(state).installed[name];
  const here = mine && !mine.left ? mine : undefined;
  if (!here) return `${name}/${suiteOf(name)} ${PACKAGES[name].version} ${archOf(name)}${mine?.left ? ' [residual-config]' : ''}`;
  if (upgradable(state).includes(name)) return `${name}/${suiteOf(name)} ${PACKAGES[name].version} ${archOf(name)} [upgradable from: ${here.version}]`;
  return `${name}/${suiteOf(name)},now ${here.version} ${archOf(name)} [installed${here.auto ? ',automatic' : ''}]`;
}

function read(state: TerminalState, verb: string, names: string[], options: string[]): Result {
  const only = (status: number, ...lines: OutputLine[]): Result => ({ lines, status, state });
  const every = Object.keys(PACKAGES).sort();
  if (verb === 'list') {
    const wanted = options.some((o) => o.startsWith('--upgrad')) ? upgradable(state)
      : options.includes('--installed') ? every.filter((n) => { const p = packagesOf(state).installed[n]; return p && !p.left; }) : every;
    const shown = wanted.filter((n) => !names.length || names.some((p) => matches(p, n)));
    return only(0, out('Listing... Done'), ...shown.map((n) => out(listLine(state, n))));
  }
  if (!names.length) return only(100, err(verb === 'search' ? 'E: You must give at least one search pattern' : 'E: No packages found'));
  if (verb === 'search') {
    const words = names.map((n) => n.toLowerCase().replace(/^\^|\$$/g, ''));
    const found = every.filter((n) => words.every((w) => n.includes(w) || (!options.some((o) => o === '-n' || o === '--names-only') && PACKAGES[n].about.toLowerCase().includes(w))));
    return only(0, out('Sorting... Done'), out('Full Text Search... Done'), ...found.flatMap((n) => [out(listLine(state, n).replace(/ \[(installed|residual)/, ' [$1')), out(`  ${PACKAGES[n].about}`), out('')]), ...(found.length ? [] : [KNOWN_NOTE]));
  }
  const missing = names.filter((n) => !packageOf(n));
  if (verb === 'policy') {
    return only(0, ...names.filter((n) => packageOf(n)).flatMap((n) => {
      const mine = packagesOf(state).installed[n];
      return [`${n}:`, `  Installed: ${mine && !mine.left ? mine.version : '(none)'}`, `  Candidate: ${PACKAGES[n].version}`].map(out);
    }));
  }
  const lines = names.filter((n) => packageOf(n)).flatMap((n) => [...record(n), '']).map(out);
  return only(missing.length ? 100 : 0, ...missing.map((n) => err(`E: Unable to locate package ${n}`)), ...lines, ...(lines.length ? [] : [err('E: No packages found')]));
}

function record(name: string): string[] {
  const p = PACKAGES[name];
  return [
    `Package: ${name}`, `Version: ${p.version}`, 'Priority: optional', `Section: ${p.section}`, 'Origin: Ubuntu',
    'Maintainer: Ubuntu Developers <ubuntu-devel-discuss@lists.ubuntu.com>', `Installed-Size: ${sizeText(p.disk * 1024)}`,
    ...(p.needs ? [`Depends: ${p.needs.join(', ')}`] : []), ...(p.suggests ? [`Suggests: ${p.suggests.join(', ')}`] : []), ...(p.homepage ? [`Homepage: ${p.homepage}`] : []),
    `Download-Size: ${sizeText(p.size)}`, `APT-Sources: http://archive.ubuntu.com/ubuntu ${p.from} amd64 Packages`, `Description: ${p.about}`,
  ];
}

/** `lib*`: the wildcards of `apt list`. */
function matches(pattern: string, name: string): boolean {
  if (!pattern.includes('*')) return pattern === name;
  const parts = pattern.split('*');
  if (!name.startsWith(parts[0]) || !name.endsWith(parts[parts.length - 1])) return false;
  let at = 0;
  return parts.every((part) => { const found = name.indexOf(part, at); at = found + part.length; return found >= 0; });
}

const USAGE = (tool: string): OutputLine[] => [
  `${tool} 2.8.3 (amd64)`, `Usage: ${tool} [options] command`, '',
  ...(tool === 'apt'
    ? ['Most used commands:', '  list - list packages based on package names', '  search - search in package descriptions', '  show - show package details', '  install - install packages', '  remove - remove packages', '  autoremove - automatically remove all unused packages', '  update - update list of available packages', '  upgrade - upgrade the system by installing/upgrading packages']
    : ['Most used commands:', '  update - Retrieve new lists of packages', '  upgrade - Perform an upgrade', '  install - Install new packages (pkg is libc6 not libc6.deb)', '  remove - Remove packages', '  purge - Remove packages and config files', '  autoremove - Remove automatically all unused packages']),
].map(out);
