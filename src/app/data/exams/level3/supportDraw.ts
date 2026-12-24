/**
 * The computer the level 3 Support épreuve is played on: what is wrong with
 * it, drawn from the seed. The person, the programs and the files are made up.
 */
import type { MachineActivity } from '../../commands/activity';
import { heavyContent } from '../../commands/fileBytes';
import { macService, withDaemons } from '../../commands/launchctl';
import type { SimProcess } from '../../commands/processes';
import { withServices, type SimService } from '../../commands/services';
import { linuxService, withUnits } from '../../commands/systemctl';
import type { TerminalEnv } from '../../commands/types';
import { drawFrom } from '../kit';

type Fault = 'print' | 'background';
export interface Scenario {
  site: string;
  person: string;
  host: string;
  days: number;
  memory: number;
  boot: number;
  hog: SimProcess;
  processes: SimProcess[];
  /** Backups of `archives/`, each one's part of the space they take, and the note that says which are safe on the server. */
  backups: Record<string, number>;
  note: string;
  copied: string[];
  fault: Fault;
  /** Times the service stopped, in order: the last time, nobody started it again. */
  stops: number[];
  noise: Array<{ time: number; text: string }>;
  /** What a folder of `postes/` must hold. */
  expected: string[];
  desks: Record<string, string>;
  /** A longer list and two folders never shown: only the script meets them. */
  later: { expected: string[]; files: Record<string, string>; missing: string[]; short: string; full: string };
}

const PEOPLE = ['nadia', 'karim', 'julie', 'olivier', 'sofia', 'bruno'];
const ROOMS = ['compta', 'accueil', 'urbanisme', 'direction', 'atelier'];
const HOGS = ['indexeur', 'convertisseur', 'synchro', 'antispam', 'miniatures'];
const BACKUPS = ['clients', 'paie', 'photos', 'plans', 'courriers', 'factures'];
const SHEETS = ['antivirus.txt', 'garantie.txt', 'reseau.txt', 'licences.txt', 'imprimante.txt', 'contacts.txt', 'materiel.txt'];
const GB = 1024 ** 3;
const DAY = 86_400_000;
export const NOW = new Date(2026, 11, 14, 11, 20).getTime();

/** The service at fault, as each system names it, and what the person notices. */
export const FAULTS: Record<Fault, Record<TerminalEnv, { name: string; fr: string; en: string; words: RegExp }>> = (() => {
  const print = { fr: 'plus rien ne s’imprime', en: 'nothing prints any more', words: /imprim|impression|print|spooler|cups/i };
  const sound = { fr: 'il n’y a plus aucun son', en: 'there is no sound any more', words: /(?:\b(?:le|du|plus de|aucun|un) son|(?:^|[.:;,!]\s*)son)\b|audio|sound/im };
  return {
    print: { linux: { name: 'cups', ...print }, macos: { name: 'org.cups.cupsd', ...print }, windows: { name: 'Spooler', ...print } },
    background: {
      linux: { name: 'cron', fr: 'les tâches planifiées de la nuit ne partent plus', en: 'the jobs planned for the night no longer start', words: /planifi|cron|t[âa]ches?|\bjobs?\b|schedul|\bnight\b|\bnuit\b/i },
      macos: { name: 'com.apple.audio.coreaudiod', ...sound },
      windows: { name: 'Audiosrv', ...sound },
    },
  };
})();

export function draw(seed: string): Scenario {
  const d = drawFrom(seed);
  const days = d.int(9, 58);
  const room = d.pick(ROOMS);
  const [pidA, pidB, pidC, pidD] = d.some(Array.from({ length: 700 }, (_, i) => 2100 + i * 4), 4);
  // One draw in two, the memory is eaten and the processor looks quiet.
  const load = d.int(0, 1) ? { cpu: d.int(880, 980) / 10, mem: d.int(30, 60) / 10 } : { cpu: d.int(10, 30) / 10, mem: d.int(640, 720) / 10 };
  const hog: SimProcess = { pid: pidA, name: d.pick(HOGS), owner: 'user', load };
  const names = d.some(BACKUPS, 4).map((n) => `${n}-${d.int(2017, 2024)}.bak`);
  const safe = d.int(1, 2);
  const sizes = d.shuffle([2, 3, 4, 5]);
  const reasons = d.shuffle(['seul exemplaire, a garder', 'recopie en cours, pas encore verifiee', 'encore utilise par le service']);
  const note = d.shuffle(names.map((n, i) => (i < safe ? `${n} : recopie sur le serveur, copie verifiee` : `${n} : ${reasons[i - safe] ?? reasons[0]}`)));
  const clock = () => new Date(2026, 11, 14, 8, d.int(0, 150), d.int(0, 59)).getTime();
  const sheets = d.shuffle(SHEETS);
  const expected = sheets.slice(0, 4);
  const more = d.shuffle(sheets.slice(0, 6));
  const missing = d.some(more, 2);
  const codes = d.some(Array.from({ length: 90 }, (_, i) => i + 10), 4);
  const [first, second, short, full] = codes.map((n, i) => `${ROOMS[i]}-${n}`);
  const folder = (desk: string, list: string[]) => Object.fromEntries(['remarques.txt', ...list].map((n) => [`${desk}/${n}`, `${n.replace('.txt', '')} : vu le ${d.int(1, 28)} novembre`]));
  return {
    site: `poste-${d.code()}`,
    person: d.pick(PEOPLE),
    host: `${room}-0${d.int(1, 9)}`,
    days,
    memory: d.pick([4, 8, 16]),
    boot: NOW - days * DAY - d.int(65, 600) * 60_000,
    hog,
    processes: d.shuffle([
      hog,
      { pid: pidB, name: 'navigateur', owner: 'user', load: { cpu: d.int(20, 60) / 10, mem: d.int(80, 120) / 10 } },
      { pid: pidC, name: 'messagerie', owner: 'user', load: { cpu: d.int(5, 15) / 10, mem: d.int(40, 70) / 10 } },
      { pid: pidD, name: 'tableur', owner: 'user', load: { cpu: d.int(1, 9) / 10, mem: d.int(20, 38) / 10 } },
    ]),
    backups: Object.fromEntries(names.map((n, i) => [n, sizes[i] / 14])),
    note: note.join('\n'),
    copied: names.slice(0, safe),
    fault: d.pick(['print', 'background']),
    stops: Array.from({ length: d.int(2, 3) }, (_, i) => new Date(2026, 11, 14, 8 + i, d.int(2, 50), d.int(0, 59)).getTime()),
    noise: Array.from({ length: d.int(14, 20) }, () => ({ time: clock(), text: d.pick(['session : ouverte', 'reseau : adresse renouvelee', 'navigateur : arret inattendu', 'navigateur : demarre', 'disque : espace faible', 'horloge : reglee']) })),
    expected,
    desks: { ...folder(first, expected), ...folder(second, expected.slice(1)) },
    later: { expected: more, missing, short, full, files: { ...folder(short, more.filter((n) => !missing.includes(n))), ...folder(full, more) } },
  };
}

/** Leaves about one gigabyte free on each system's disk. */
const FILLS: Record<TerminalEnv, number> = { linux: 17, macos: 56, windows: 93.5 };
export const weightOf = (s: Scenario, names: string[], env: TerminalEnv): number => names.reduce((sum, n) => sum + s.backups[n] * FILLS[env] * GB, 0);
export const archivesFor = (s: Scenario, env: TerminalEnv): Record<string, string> => ({
  ...Object.fromEntries(Object.keys(s.backups).map((n) => [n, heavyContent(weightOf(s, [n], env))])), 'lisez-moi.txt': s.note,
});

/** The services of the system, the faulty one stopped and, where a switch exists, not planned for the next start. */
export function servicesFor(s: Scenario, env: TerminalEnv): SimService[] {
  const { name } = FAULTS[s.fault][env];
  const since = s.stops[s.stops.length - 1];
  if (env === 'linux') return withUnits(linuxService(name, 'Stopped', { since, failed: true, startType: 'Disabled' }));
  if (env === 'macos') return withDaemons(macService(name, 'Stopped', { since, failed: true }));
  return withServices({ name, display: s.fault === 'print' ? 'Print Spooler' : 'Windows Audio', status: 'Stopped', startType: 'Disabled', since });
}

const two = (n: number) => String(n).padStart(2, '0');
export const hour = (time: number): string => `${two(new Date(time).getHours())}:${two(new Date(time).getMinutes())}`;

/** `evenements.log`: every start and stop of the morning, the other programs among them. */
export function eventsFor(s: Scenario, env: TerminalEnv): string {
  const { name } = FAULTS[s.fault][env];
  const own = s.stops.flatMap((time, i) => [
    { time, text: `${name} : arret inattendu` },
    ...(i < s.stops.length - 1 ? [{ time: time + 95_000, text: `${name} : demarre` }] : []),
  ]);
  return [...s.noise, ...own].sort((a, b) => a.time - b.time).map((e) => `${hour(e.time)}:${two(new Date(e.time).getSeconds())} ${e.text}`).join('\n');
}

/** The same morning, for `journalctl` and the Windows logs. */
export function activityFor(s: Scenario, env: TerminalEnv): MachineActivity {
  const { name } = FAULTS[s.fault][env];
  const total = s.memory * 1024 - 292;
  const eaten = (s.hog.load?.mem ?? 0) > 50;
  return {
    boot: s.boot, now: NOW, kernel: '6.8.0-49-generic', logins: [], sockets: [],
    memory: { total, free: Math.round(total * (eaten ? 0.03 : 0.3)), cache: Math.round(total * (eaten ? 0.06 : 0.3)), held: { pid: s.hog.pid, mib: Math.round((total * (s.hog.load?.mem ?? 0)) / 100) } },
    load: eaten ? [0.62, 0.58, 0.55] : [4.12, 4.01, 3.8],
    journal: env !== 'linux' ? [] : s.stops.flatMap((time, i) => {
      const line = (at: number, priority: number, message: string) => ({ time: at, unit: 'init.scope', program: 'systemd', pid: 1, priority, message, about: `${name}.service` });
      const back = `Started ${name}.service - ${linuxService(name).display}.`;
      return [line(time, 4, `${name}.service: Failed with result 'exit-code'.`), ...(i < s.stops.length - 1 ? [line(time + 95_000, 6, back)] : [])];
    }),
    events: env !== 'windows' ? [] : s.stops.map((time, i) => ({ time, log: 'System', provider: 'Service Control Manager', id: 7034, level: 'Error', message: `The ${s.fault === 'print' ? 'Print Spooler' : 'Windows Audio'} service terminated unexpectedly.  It has done this ${i + 1} time(s).` })),
  };
}
