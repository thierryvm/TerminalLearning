import type { TextToolResult } from './textTools';
import type { OutputLine, TerminalState } from './types';
import { isOffline } from './activity';

/**
 * Homebrew on macOS and winget on Windows, for a few well-known programs.
 * Written from their documentation: neither runs outside its own system, so
 * the exact versions and sizes are an example.
 */
type Result = TextToolResult & { state: TerminalState };
const out = (text: string): OutputLine => ({ text, type: 'output' });
const err = (text: string): OutputLine => ({ text, type: 'error' });
const says = (text: string): OutputLine => ({ text, type: 'info' });

interface Formula { version: string; about: string; size: string; needs?: string[]; app?: string }
const FORMULAE: Readonly<Record<string, Formula>> = {
  cowsay: { version: '3.8.4', about: 'Apjanke\'s fork of the classic cowsay project', size: '169.2KB' },
  curl: { version: '8.11.1', about: 'Get a file from an HTTP, HTTPS or FTP server', size: '4.2MB' },
  git: { version: '2.47.1', about: 'Distributed revision control system', size: '53.1MB' },
  htop: { version: '3.3.0', about: 'Improved top (interactive process viewer)', size: '429.1KB', needs: ['ncurses'] },
  jq: { version: '1.7.1', about: 'Lightweight and flexible command-line JSON processor', size: '1.4MB', needs: ['oniguruma'] },
  nano: { version: '8.3', about: 'Free (GNU) replacement for the Pico text editor', size: '3.1MB', needs: ['ncurses'] },
  ncdu: { version: '2.6', about: 'NCurses Disk Usage', size: '574.4KB', needs: ['ncurses'] },
  ncurses: { version: '6.5', about: 'Text-based UI library', size: '10.3MB' },
  node: { version: '23.4.0', about: 'Platform built on V8 to build network applications', size: '76.3MB' },
  oniguruma: { version: '6.9.9', about: 'Regular expressions library', size: '1.4MB' },
  python: { version: '3.13.1', about: 'Interpreted, interactive, object-oriented programming language', size: '65.2MB' },
  sl: { version: '5.05', about: 'Prints a steam locomotive if you type sl instead of ls', size: '60.4KB' },
  tree: { version: '2.2.1', about: 'Display directories as trees (with optional color/HTML output)', size: '188.1KB' },
  wget: { version: '1.25.0', about: 'Internet file retriever', size: '4.5MB' },
  firefox: { version: '133.0.3', about: 'Web browser', size: '', app: 'Firefox.app' },
  'visual-studio-code': { version: '1.96.2', about: 'Open-source code editor', size: '', app: 'Visual Studio Code.app' },
  vlc: { version: '3.0.21', about: 'Multimedia player', size: '', app: 'VLC.app' },
};
/** The shops are online. Their exact words without a network were not captured: a plain sentence says it instead. */
const CUT_OFF = says('Le réseau est coupé : rien ne peut être téléchargé.');
const own = <T,>(table: Readonly<Record<string, T>>, key: string): T | undefined => (Object.prototype.hasOwnProperty.call(table, key) ? table[key] : undefined);
/** The version on the machine; an older one than the shop's waits for an update. */
const versionOf = (state: TerminalState, name: string, latest: string): string => state.packages?.installed[name]?.version ?? latest;
const MAC_BASE = ['curl', 'git', 'node', 'python', 'wget'];
const macHas = (state: TerminalState): string[] => (state.packages ? Object.keys(state.packages.installed) : MAC_BASE);

export function runBrew(state: TerminalState, args: string[], asRoot: boolean): Result {
  const only = (status: number, ...lines: OutputLine[]): Result => ({ lines, status, state });
  if (asRoot) {
    return only(1, ...['Error: Running Homebrew as root is extremely dangerous and no longer supported.', 'As Homebrew does not drop privileges on installation you would be giving all', 'build scripts full access to your system.'].map(err));
  }
  const [verb, ...rest] = args;
  const names = rest.filter((a) => !a.startsWith('-'));
  const here = macHas(state);
  const save = (list: string[], ...lines: OutputLine[]): Result => ({ lines, status: 0, state: { ...state, packages: { ...state.packages, installed: Object.fromEntries(list.map((n) => [n, { version: versionOf(state, n, FORMULAE[n].version) }])) } } });
  const cellar = (n: string, version = FORMULAE[n].version) => `/opt/homebrew/Cellar/${n}/${version}`;
  const old = here.filter((n) => versionOf(state, n, FORMULAE[n].version) !== FORMULAE[n].version).sort();
  const jump = (n: string) => `${versionOf(state, n, '')} -> ${FORMULAE[n].version}`;
  if (isOffline(state) && ['update', 'install', 'upgrade', 'search'].includes(verb)) return only(1, CUT_OFF);
  switch (verb) {
    case 'update': {
      const fresh = state.packages ? { ...state, packages: { ...state.packages, fresh: true } } : state;
      if (!old.length || state.packages?.fresh) return { ...only(0, out('Already up-to-date.')), state: fresh };
      const [many, them] = old.length > 1 ? ['formulae', 'them'] : ['formula', 'it'];
      return { ...only(0, ...['==> Updated 1 tap (homebrew/core).', '==> Outdated Formulae', old.join('  '), '', `You have ${old.length} outdated ${many} installed.`, `You can upgrade ${them} with brew upgrade`, `or list ${them} with brew outdated.`].map(out)), state: fresh };
    }
    case 'outdated': return only(old.length ? 1 : 0, ...old.map((n) => out(n)));
    case 'upgrade': {
      const missing = names.find((n) => !here.includes(n));
      if (missing !== undefined) return only(1, err(`Error: ${missing} not installed`));
      const wanted = names.length ? old.filter((n) => names.includes(n)) : old;
      if (!wanted.length) return only(0, ...names.map((n) => says(`Warning: ${n} ${FORMULAE[n].version} already installed`)));
      const installed = { ...state.packages!.installed, ...Object.fromEntries(wanted.map((n) => [n, { version: FORMULAE[n].version }])) };
      return { status: 0, state: { ...state, packages: { ...state.packages!, installed } }, lines: [
        out(`==> Upgrading ${wanted.length} outdated package${wanted.length > 1 ? 's' : ''}:`), ...wanted.map((n) => out(`${n} ${jump(n)}`)),
        ...wanted.flatMap((n) => [`==> Upgrading ${n}`, `  ${jump(n)}`, `==> Pouring ${n}--${FORMULAE[n].version}.arm64_sequoia.bottle.tar.gz`, `🍺  ${cellar(n)}: ${FORMULAE[n].size}`].map(out)),
      ] };
    }
    case 'list': case 'ls': {
      if (rest.includes('--versions')) return only(0, ...here.slice().sort().filter((n) => !names.length || names.includes(n)).map((n) => out(`${n} ${versionOf(state, n, FORMULAE[n].version)}`)));
      const formulae = here.filter((n) => !FORMULAE[n].app).sort();
      const apps = here.filter((n) => FORMULAE[n].app).sort();
      return only(0, ...(apps.length ? [out('==> Formulae')] : []), out(formulae.join('  ')), ...(apps.length ? [out(''), out('==> Casks'), out(apps.join('  '))] : []));
    }
    case 'search': {
      const found = Object.keys(FORMULAE).filter((n) => n.includes((names[0] ?? '').toLowerCase()));
      const mark = (n: string) => `${n}${here.includes(n) ? ' ✔' : ''}`;
      const [formulae, apps] = [found.filter((n) => !FORMULAE[n].app), found.filter((n) => FORMULAE[n].app)];
      if (!found.length) return only(1, err(`Error: No formulae or casks found for "${names[0]}".`), LITTLE_SHOP('brew'));
      return only(0, ...(formulae.length ? [out('==> Formulae'), out(formulae.map(mark).join('  '))] : []), ...(apps.length ? [out('==> Casks'), out(apps.map(mark).join('  '))] : []));
    }
    case 'info': {
      const f = own(FORMULAE, names[0] ?? '');
      if (!f) return only(1, err(`Error: No available formula or cask with the name "${names[0] ?? ''}".`));
      return only(0, ...[`==> ${names[0]}: stable ${f.version}`, f.about, here.includes(names[0]) ? 'Installed' : 'Not installed', ...(f.needs ? ['==> Dependencies', `Required: ${f.needs.join(', ')}`] : [])].map(out));
    }
    case 'install': {
      if (!names.length) return only(1, err('Error: Invalid usage: This command requires at least 1 formula or cask argument.'));
      const lines: OutputLine[] = [];
      let list = here;
      let status = 0;
      for (const n of names) {
        const f = own(FORMULAE, n);
        if (!f) { lines.push(err(`Warning: No available formula or cask with the name "${n}".`), LITTLE_SHOP('brew')); status = 1; continue; }
        if (list.includes(n)) { lines.push(says(`Warning: ${n} ${f.version} is already installed and up-to-date.`)); continue; }
        if (f.app) {
          lines.push(...[`==> Downloading ${n} ${f.version}`, `==> Installing Cask ${n}`, `==> Moving App '${f.app}' to '/Applications/${f.app}'`, `🍺  ${n} was successfully installed!`].map(out));
          list = [...list, n];
          continue;
        }
        const needs = (f.needs ?? []).filter((d) => !list.includes(d));
        if (needs.length) lines.push(out(`==> Fetching dependencies for ${n}: ${needs.join(', ')}`), out(`==> Installing dependencies for ${n}: ${needs.join(', ')}`));
        for (const each of [...needs, n]) lines.push(out(`==> Fetching ${each}`), out(`==> Pouring ${each}--${FORMULAE[each].version}.arm64_sequoia.bottle.tar.gz`), out(`🍺  ${cellar(each)}: ${FORMULAE[each].size}`));
        list = [...list, ...needs, n];
      }
      return { ...save(list, ...lines), status };
    }
    case 'uninstall': case 'remove': case 'rm': {
      const missing = names.find((n) => !here.includes(n));
      if (missing !== undefined || !names.length) return only(1, err(missing === undefined ? 'Error: Invalid usage: This command requires at least 1 installed formula or cask argument.' : `Error: No such keg: /opt/homebrew/Cellar/${missing}`));
      return save(here.filter((n) => !names.includes(n)), ...names.map((n) => out(FORMULAE[n].app ? `==> Uninstalling Cask ${n}` : `Uninstalling ${cellar(n, versionOf(state, n, FORMULAE[n].version))}... (${FORMULAE[n].size})`)));
    }
    default: return only(verb ? 1 : 0, says('Ici, brew connaît update, outdated, upgrade, search, info, install, list et uninstall.'));
  }
}
const LITTLE_SHOP = (tool: string): OutputLine => says(`Ce terminal d'entraînement ne connaît que quelques logiciels. Sur votre machine, ${tool} en propose des milliers.`);

interface App { name: string; version: string; moniker: string; publisher: string }
const APPS: Readonly<Record<string, App>> = {
  '7zip.7zip': { name: '7-Zip', version: '24.09', moniker: '7zip', publisher: 'Igor Pavlov' },
  'Git.Git': { name: 'Git', version: '2.47.1', moniker: 'git', publisher: 'The Git Development Community' },
  'GNU.Nano': { name: 'nano', version: '7.2-22.1', moniker: 'nano', publisher: 'GNU' },
  'Microsoft.VisualStudioCode': { name: 'Microsoft Visual Studio Code', version: '1.96.2', moniker: 'vscode', publisher: 'Microsoft Corporation' },
  'Mozilla.Firefox': { name: 'Mozilla Firefox', version: '133.0.3', moniker: 'firefox', publisher: 'Mozilla' },
  'Notepad++.Notepad++': { name: 'Notepad++', version: '8.7.4', moniker: 'notepad++', publisher: 'Notepad++ Team' },
  'OpenJS.NodeJS.LTS': { name: 'Node.js (LTS)', version: '22.12.0', moniker: 'nodejs-lts', publisher: 'Node.js Foundation' },
  'VideoLAN.VLC': { name: 'VLC media player', version: '3.0.21', moniker: 'vlc', publisher: 'VideoLAN' },
  'vim.vim': { name: 'Vim', version: '9.1.0821', moniker: 'vim', publisher: 'Vim' },
};
const WIN_BASE = ['Git.Git', 'OpenJS.NodeJS.LTS'];

/** `state`: the versions on the machine, with the update that waits when there is one. */
function appTable(ids: string[], source: boolean, state?: TerminalState): OutputLine[] {
  const here = (id: string) => (state ? versionOf(state, id, APPS[id].version) : APPS[id].version);
  const waits = ids.some((id) => here(id) !== APPS[id].version);
  const rows = [['Name', 'Id', 'Version', ...(waits ? ['Available'] : []), ...(source ? ['Source'] : [])],
    ...ids.map((id) => [APPS[id].name, id, here(id), ...(waits ? [here(id) === APPS[id].version ? '' : APPS[id].version] : []), ...(source ? ['winget'] : [])])];
  const wide = rows[0].map((_, c) => Math.max(...rows.map((r) => r[c].length)));
  const lines = rows.map((r) => r.map((cell, c) => (c === r.length - 1 ? cell : cell.padEnd(wide[c]))).join(' '));
  return [lines[0], '-'.repeat(wide.reduce((a, b) => a + b + 1, -1)), ...lines.slice(1)].map(out);
}

export function runWinget(state: TerminalState, args: string[]): Result {
  const only = (status: number, ...lines: OutputLine[]): Result => ({ lines, status, state });
  const [verb, ...rest] = args;
  let exact = false;
  let id: string | undefined;
  const words: string[] = [];
  for (let i = 0; i < rest.length; i++) {
    if (rest[i] === '--id') id = rest[++i];
    else if (rest[i] === '-e' || rest[i] === '--exact') exact = true;
    else if (rest[i] === '--source' || rest[i] === '-s' || rest[i] === '--name' || rest[i] === '--scope') { const v = rest[++i]; if (rest[i - 1] === '--name') words.push(v ?? ''); }
    else if (!rest[i].startsWith('-')) words.push(rest[i]);
  }
  const query = (id ?? words.join(' ')).toLowerCase();
  const here = state.packages ? Object.keys(state.packages.installed) : WIN_BASE;
  const save = (list: string[], ...lines: OutputLine[]): Result => ({ lines, status: 0, state: { ...state, packages: { ...state.packages, installed: Object.fromEntries(list.map((n) => [n, { version: versionOf(state, n, APPS[n].version) }])) } } });
  const old = here.filter((n) => versionOf(state, n, APPS[n].version) !== APPS[n].version).sort();
  const like = (from: string[]) => from.filter((n) => (exact ? n.toLowerCase() === query : [n, APPS[n].name, APPS[n].moniker].some((t) => t.toLowerCase().includes(query))));
  const one = (from: string[]) => from.filter((n) => [n, APPS[n].name, APPS[n].moniker].some((t) => t.toLowerCase() === query));
  const pick = (from: string[]) => (one(from).length ? one(from) : like(from));
  const several = (found: string[]) => [out('Multiple packages found matching input criteria. Please refine the input.'), ...appTable(found, true)];
  if (isOffline(state) && ['search', 'find', 'show', 'install', 'add', 'upgrade', 'update'].includes(verb)) return only(1, CUT_OFF);
  switch (verb) {
    case 'search': case 'find': {
      if (!query) return only(1, err('Required argument not provided: \'query\''));
      const found = like(Object.keys(APPS));
      return found.length ? only(0, ...appTable(found, true)) : only(1, out('No package found matching input criteria.'), LITTLE_SHOP('winget'));
    }
    case 'list': case 'ls': {
      const found = query ? like(here) : here;
      return found.length ? only(0, ...appTable([...found].sort(), false, state)) : only(1, out('No installed package found matching input criteria.'));
    }
    case 'show': {
      const found = pick(Object.keys(APPS));
      if (found.length !== 1) return only(1, ...(found.length ? several(found) : [out('No package found matching input criteria.'), LITTLE_SHOP('winget')]));
      const a = APPS[found[0]];
      return only(0, ...[`Found ${a.name} [${found[0]}]`, `Version: ${a.version}`, `Publisher: ${a.publisher}`, `Moniker: ${a.moniker}`].map(out));
    }
    case 'install': case 'add': {
      if (!query) return only(1, err('Required argument not provided: \'query\''));
      const found = pick(Object.keys(APPS));
      if (found.length !== 1) return only(1, ...(found.length ? several(found) : [out('No package found matching input criteria.'), LITTLE_SHOP('winget')]));
      const a = APPS[found[0]];
      if (here.includes(found[0])) return only(1, ...['Found an existing package already installed. Trying to upgrade the installed package...', 'No available upgrade found.', 'No newer package versions are available from the configured sources.'].map(out));
      return save([...here, found[0]], ...[`Found ${a.name} [${found[0]}] Version ${a.version}`, 'This application is licensed to you by its owner.', 'Microsoft is not responsible for, nor does it grant any licenses to, third-party packages.', 'Successfully verified installer hash', 'Starting package install...', 'Successfully installed'].map(out));
    }
    case 'uninstall': case 'remove': case 'rm': {
      const found = pick(here);
      if (!query || found.length !== 1) return only(1, ...(query && found.length ? several(found) : [out('No installed package found matching input criteria.')]));
      return save(here.filter((n) => n !== found[0]), ...[`Found ${APPS[found[0]].name} [${found[0]}]`, 'Starting package uninstall...', 'Successfully uninstalled'].map(out));
    }
    case 'upgrade': case 'update': {
      const all = rest.some((a) => a === '--all' || a === '-r' || a === '--recurse');
      if (!query && !all) return old.length ? only(0, ...appTable(old, true, state), out(`${old.length} upgrades available.`)) : only(0, out('No installed package found matching input criteria.'));
      const found = all ? old : pick(here);
      if (!found.length) return only(all ? 0 : 1, out('No installed package found matching input criteria.'));
      if (found.length > 1 && !all) return only(1, ...several(found));
      const wanted = found.filter((n) => old.includes(n));
      if (!wanted.length) return only(1, ...['No available upgrade found.', 'No newer package versions are available from the configured sources.'].map(out));
      const installed = { ...state.packages!.installed, ...Object.fromEntries(wanted.map((n) => [n, { version: APPS[n].version }])) };
      return { status: 0, state: { ...state, packages: { ...state.packages!, installed } }, lines: wanted.flatMap((n, i) => [
        ...(all ? [`(${i + 1}/${wanted.length}) Found ${APPS[n].name} [${n}] Version ${APPS[n].version}`] : [`Found ${APPS[n].name} [${n}] Version ${APPS[n].version}`]),
        'This application is licensed to you by its owner.', 'Microsoft is not responsible for, nor does it grant any licenses to, third-party packages.', 'Successfully verified installer hash', 'Starting package install...', 'Successfully installed',
      ].map(out)) };
    }
    default: return only(verb ? 1 : 0, says('Ici, winget connaît search, show, install, upgrade, list et uninstall.'));
  }
}
