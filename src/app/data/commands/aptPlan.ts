import { withoutNode, withSystemFile } from './fsEdit';
import { PACKAGES, packagesOf, serviceFor, type Installed } from './packages';
import { nowOf } from './machine';
import { unitsOf } from './systemctl';
import type { OutputLine, TerminalState } from './types';

/** What `apt` is about to do to the machine, then the machine once it is done. */
export interface Change {
  asked: string[];
  /** Not on the machine yet, dependencies included, in the order they are set up. */
  fresh: string[];
  upgraded: string[];
  gone: string[];
  purge: boolean;
  already: string[];
  absent: string[];
}
const NOTHING: Change = { asked: [], fresh: [], upgraded: [], gone: [], purge: false, already: [], absent: [] };

const once = (names: string[]): string[] => [...new Set(names)];
const here = (installed: Record<string, Installed>, name: string): boolean => Boolean(installed[name] && !installed[name].left);

/** `47.4 kB`, `1881 kB`, `9358 B`: the way apt rounds. */
export function sizeText(bytes: number): string {
  const units = ['', 'k', 'M', 'G'];
  let size = bytes;
  let unit = 0;
  while (size > 10000 && unit < units.length - 1) { size /= 1000; unit += 1; }
  return `${size < 100 && unit > 0 ? size.toFixed(1) : Math.round(size)} ${units[unit]}B`;
}

/** The packages an update waits for: none is known before `apt update`. */
export function upgradable(state: TerminalState): string[] {
  const { installed, fresh } = packagesOf(state);
  return fresh ? Object.keys(installed).filter((n) => here(installed, n) && installed[n].version !== PACKAGES[n]?.version).sort() : [];
}

const withNeeds = (name: string): string[] => [...(PACKAGES[name].needs ?? []).flatMap(withNeeds), name];

export function installPlan(state: TerminalState, asked: string[]): Change {
  const { installed } = packagesOf(state);
  const late = upgradable(state);
  const all = once(asked.flatMap(withNeeds));
  return {
    ...NOTHING,
    asked,
    fresh: all.filter((n) => !here(installed, n)),
    upgraded: all.filter((n) => late.includes(n)),
    already: asked.filter((n) => here(installed, n) && !late.includes(n)),
  };
}

export function removePlan(state: TerminalState, asked: string[], purge: boolean): Change {
  const { installed } = packagesOf(state);
  const gone = asked.filter((n) => here(installed, n) || (purge && installed[n]?.left));
  // A package goes with everything that cannot work without it.
  for (let i = 0; i < gone.length; i++) {
    gone.push(...Object.keys(installed).filter((n) => here(installed, n) && !gone.includes(n) && PACKAGES[n]?.needs?.includes(gone[i])));
  }
  return { ...NOTHING, asked, gone: once(gone), purge, absent: asked.filter((n) => !gone.includes(n)) };
}

/** Installed for another package that has left since. */
export function orphans(state: TerminalState): string[] {
  const { installed } = packagesOf(state);
  // Those the machine came with (the usual libraries) are never proposed.
  const names = Object.keys(installed).filter((n) => here(installed, n));
  const kept = once(names.filter((n) => !installed[n].auto).flatMap(withNeeds));
  return names.filter((n) => installed[n].auto && !kept.includes(n) && !BASE_LIBRARIES.has(n)).sort();
}
const BASE_LIBRARIES = new Set(['libncurses6', 'libssl3t64', 'libcurl4t64']);

const DATABASE = 71204;
const label = (name: string): string => `${name}${PACKAGES[name].library ? ':amd64' : ''}`;
const fileOf = (name: string): string => `${name}_${PACKAGES[name].version.replace(/:/g, '%3a')}_${PACKAGES[name].arch ?? 'amd64'}.deb`;

/** The work itself: the lines dpkg prints, the packages, their settings in /etc and their services. */
export function applyChange(state: TerminalState, change: Change): { lines: OutputLine[]; status: number; state: TerminalState } {
  const before = packagesOf(state);
  const installed = { ...before.installed };
  for (const name of change.asked) if (here(installed, name) && installed[name].auto && !change.gone.includes(name)) installed[name] = { version: installed[name].version };
  const got = [...change.fresh, ...change.upgraded];
  const lines: string[] = [];
  const database = `(Reading database ... ${DATABASE + Object.keys(installed).length * 11} files and directories currently installed.)`;
  let { root, services } = state;

  if (got.length) {
    const total = got.reduce((sum, n) => sum + PACKAGES[n].size, 0);
    lines.push(...got.map((n, i) => `Get:${i + 1} http://archive.ubuntu.com/ubuntu ${PACKAGES[n].from} amd64 ${n} ${PACKAGES[n].arch ?? 'amd64'} ${PACKAGES[n].version} [${sizeText(PACKAGES[n].size)}]`), `Fetched ${sizeText(total)} in 1s (${sizeText(total)}/s)`);
    got.forEach((n, i) => {
      const old = here(installed, n) ? installed[n].version : undefined;
      if (!old) lines.push(`Selecting previously unselected package ${label(n)}.`);
      if (!i) lines.push(database);
      lines.push(`Preparing to unpack .../${fileOf(n)} ...`, `Unpacking ${label(n)} (${PACKAGES[n].version}) ${old ? `over (${old}) ` : ''}...`);
    });
    for (const n of got) {
      const auto = change.fresh.includes(n) ? !change.asked.includes(n) : installed[n].auto;
      installed[n] = { version: PACKAGES[n].version, ...(auto ? { auto } : {}) };
      lines.push(`Setting up ${label(n)} (${PACKAGES[n].version}) ...`);
      // Settings the administrator changed are kept: only missing ones are written.
      for (const file of PACKAGES[n].settings ?? []) root = withSystemFile(root, file.path, file.content, false);
      const service = change.fresh.includes(n) ? serviceFor(n) : undefined;
      if (service && !(services ?? unitsOf(state)).some((s) => s.name === service.name)) {
        lines.push(`Created symlink /etc/systemd/system/multi-user.target.wants/${service.name}.service → /usr/lib/systemd/system/${service.name}.service.`);
        services = [...(services ?? unitsOf(state)), { ...service, since: nowOf(state) }].sort((a, b) => (a.name < b.name ? -1 : 1));
      }
    }
  }
  if (change.gone.length) {
    const present = change.gone.filter((n) => here(installed, n));
    if (present.length) lines.push(database, ...[...present].reverse().map((n) => `Removing ${label(n)} (${installed[n].version}) ...`));
    for (const n of change.gone) {
      const settings = PACKAGES[n].settings;
      if (settings && !change.purge) installed[n] = { version: installed[n].version, left: true };
      else delete installed[n];
      if (settings && change.purge) {
        lines.push(`Purging configuration files for ${n} (${PACKAGES[n].version}) ...`);
        for (const file of settings) root = withoutNode(root, file.path.slice(0, 2));
      }
      const service = PACKAGES[n].service;
      if (service) services = (services ?? unitsOf(state)).filter((s) => s.name !== service);
    }
  }
  const changed = { ...state, root, packages: { ...before, installed } };
  return { lines: lines.map((text) => ({ text, type: 'output' })), status: 0, state: services ? { ...changed, services } : changed };
}
