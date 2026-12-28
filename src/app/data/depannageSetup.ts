/**
 * Starting states of the « Dépanner un poste » lessons: four computers of a
 * made-up town hall, on Monday 14 December 2026. Nothing here is a real person
 * or a real machine; the addresses belong to a private network.
 */
import type { MachineActivity, WindowsEvent } from './commands/activity';
import { macService, withDaemons } from './commands/launchctl';
import { heavyContent } from './commands/fileBytes';
import { withServices, type SimService } from './commands/services';
import { linuxService, withUnits } from './commands/systemctl';
import type { TerminalEnv, TerminalState } from './commands/types';
import { withOwnFiles, withRelease, type LessonSetup } from './lessonSetup';

const at = (day: number, hour: number, minute: number, second = 0): number => new Date(2026, 11, day, hour, minute, second).getTime();
const NOW = at(14, 9, 5);
/** Tuesday 10 November, 8:12: 34 days before the lesson. */
const LONG_AGO = new Date(2026, 10, 10, 8, 12).getTime();
const FRIDAY = at(11, 8, 3);
const THIS_MORNING = at(14, 7, 48);

const desk = (more: Partial<MachineActivity>): MachineActivity => ({
  boot: THIS_MORNING, now: NOW, kernel: '6.8.0-49-generic', logins: [], sockets: [], journal: [], events: [], ...more,
});
const manager = (time: number, id: number, message: string, level: WindowsEvent['level'] = 'Information'): WindowsEvent =>
  ({ time, log: 'System', provider: 'Service Control Manager', id, level, message });

// ── fiche-du-poste ──────────────────────────────────────────────────────────

/** What the sheet must say. */
export const SHEET = { days: 34, memory: 8 } as const;
export const slowDesk: LessonSetup = {
  apply: (s, env) => ({ ...s, ...(env === 'linux' ? { root: withRelease(s.root) } : {}), hostname: 'accueil-02', activity: desk({ boot: LONG_AGO, memory: { total: 7900, free: 212, cache: 488 }, load: [1.92, 1.8, 1.71] }) }),
  note: 'Vous êtes sur le poste de l\'accueil de la mairie, le lundi 14 décembre 2026, à 9 h 05.',
};

// ── panne-reseau ────────────────────────────────────────────────────────────

/** The machine asks a server that nobody runs any more. */
export const DEAD_DNS = '192.168.1.99';
export const GATEWAY = '192.168.1.1';
export const noNames: LessonSetup = {
  apply: (s) => ({ ...s, hostname: 'urbanisme-01', activity: desk({ cut: 'names', dnsServer: DEAD_DNS }) }),
  note: 'Vous êtes sur le poste du service urbanisme. Son navigateur n\'ouvre plus aucun site.',
};

// ── services ────────────────────────────────────────────────────────────────

/** The print service, as each system names it. */
export const PRINTING: Record<TerminalEnv, string> = { linux: 'cups', macos: 'org.cups.cupsd', windows: 'Spooler' };
const CRASH = at(14, 8, 41, 16);

const stopped = (env: TerminalEnv, more: Partial<SimService>): SimService[] => {
  if (env === 'linux') return withUnits(linuxService('cups', 'Stopped', { since: CRASH, ...more }));
  if (env === 'macos') return withDaemons(macService('org.cups.cupsd', 'Stopped', { since: CRASH, ...more }));
  return withServices({ name: 'Spooler', display: 'Print Spooler', status: 'Stopped', startType: 'Automatic', since: CRASH, ...more });
};
export const printerDown: LessonSetup = {
  apply: (s, env = 'linux') => ({
    ...s,
    hostname: 'etat-civil-03',
    services: stopped(env, { failed: true }),
    activity: desk({
      journal: [
        { time: THIS_MORNING + 9000, unit: 'init.scope', program: 'systemd', pid: 1, priority: 6, message: 'Started cups.service - CUPS Scheduler.', about: 'cups.service' },
        { time: CRASH, unit: 'init.scope', program: 'systemd', pid: 1, priority: 5, message: 'cups.service: Main process exited, code=exited, status=1/FAILURE', about: 'cups.service' },
        { time: CRASH, unit: 'init.scope', program: 'systemd', pid: 1, priority: 4, message: "cups.service: Failed with result 'exit-code'.", about: 'cups.service' },
      ],
      events: [
        manager(CRASH, 7034, 'The Print Spooler service terminated unexpectedly.  It has done this 1 time(s).', 'Error'),
        { time: THIS_MORNING, log: 'System', provider: 'EventLog', id: 6005, level: 'Information', message: 'The Event log service was started.' },
      ],
    }),
  }),
  note: 'Vous êtes sur le poste de l\'état civil. Plus rien ne sort de l\'imprimante depuis 8 h 41.',
};

// ── mission-poste ───────────────────────────────────────────────────────────

/** The three things that slow the accountant's computer down. */
export const CASE = { program: 'synchro', pid: 4127, file: 'sauvegarde-2019.bak', folder: 'archives' } as const;
const BUDGET = 'poste;montant\nvoirie;184000\necoles;231500\nculture;42300';
const INVOICES = 'fournisseur;montant\nPapeterie du Centre;312\nChauffage Leroy;1840';
const README = 'Vieilles sauvegardes. Tout a été recopié sur le serveur en 2020, avec une vérification.';
/** What must still be there at the end: a line may be added, none may be lost. */
export const TO_KEEP: ReadonlyArray<{ path: string[]; content: string }> = [
  { path: ['budget', 'budget-2026.csv'], content: BUDGET }, { path: ['budget', 'factures.csv'], content: INVOICES }, { path: ['archives', 'lisez-moi.txt'], content: README },
];
const GB = 1024 ** 3;
/** Leaves some thirty megabytes free on each system's disk. */
const FILLS: Record<TerminalEnv, number> = { linux: 17.81, macos: 57.04, windows: 94.67 };

export const slowAccounts: LessonSetup = {
  apply: (s: TerminalState, env = 'linux') => {
    const files = withOwnFiles(withOwnFiles(s, env, {
      'budget-2026.csv': BUDGET,
      'factures.csv': INVOICES,
    }, 'budget'), env, {
      'lisez-moi.txt': README,
      [CASE.file]: heavyContent(FILLS[env] * GB),
    }, 'archives');
    return {
      ...files,
      hostname: 'compta-01',
      processes: [
        { pid: 1, name: 'init', owner: 'root' }, { pid: 1234, name: 'bash', owner: 'user', shell: true },
        { pid: 2310, name: 'tableur', owner: 'user', load: { cpu: 1.2, mem: 6.1 } },
        { pid: 2688, name: 'navigateur', owner: 'user', load: { cpu: 2.4, mem: 11.8 } },
        { pid: CASE.pid, name: CASE.program, owner: 'user', load: { cpu: 97.3, mem: 21.6 } },
      ],
      // macOS starts it by itself again after a restart: only the two others have a switch for it.
      // On macOS the list must show how it fell: a lone dash with 0 is not a failure.
      services: stopped(env, { startType: env === 'macos' ? 'Automatic' : 'Disabled', since: FRIDAY, failed: env === 'macos' }),
      activity: desk({ boot: FRIDAY, memory: { total: 7900, free: 420, cache: 610 }, load: [4.21, 4.05, 3.87] }),
    };
  },
  note: 'Vous êtes sur le poste de la comptabilité. Deux dossiers : budget (son travail) et archives (de vieilles sauvegardes).',
};
