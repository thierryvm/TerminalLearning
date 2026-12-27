/**
 * Épreuve du niveau 3, parcours Support informatique : « Un poste à rendre
 * avant midi ». Plusieurs pannes sur le même poste, un contrôle à écrire et un
 * compte rendu. Notée sur l'état du poste et sur les fichiers de `rendu/`.
 */
import { treeBytes } from '../../commands/diskUsage';
import { processesOf } from '../../commands/processes';
import type { TerminalEnv, TerminalState } from '../../commands/types';
import { withRelease } from '../../lessonSetup';
import { defineExam } from '../exam';
import { Site, mkDir, mkFile, mkTree, quoted, sameSet, withSite } from '../kit';
import { scriptFile, scriptsAllowed, tryScript } from '../trial';
import { entry } from './server';
import { FAULTS, activityFor, archivesFor, draw, eventsFor, hour, servicesFor, weightOf, type Scenario } from './supportDraw';
import { SUPPORT_LEVEL3_HELP } from './supportHelp';

const at = (state: TerminalState, s: Scenario) => new Site(state, s.site);
const cap = (name: string) => name[0].toUpperCase() + name.slice(1);
const SYSTEM: Record<TerminalEnv, RegExp> = { linux: /ubuntu.*\b24\.04/i, macos: /\b14(?:\.\d+)*\b/, windows: /windows\s+11\b/i };
/** The result of a command pasted as it is, which the person could not read. */
const DUMP = /load average|^USER +PID|^Filesystem|NPM\(K\) +PM\(M\)|^PID\tStatus|^ +(?:Loaded|Active):/m;

function sheetFits(lines: string[], s: Scenario, env: TerminalEnv): boolean {
  const memory = Number(/\d+(?:[.,]\d+)?/.exec(entry(lines, 'Memoire'))?.[0].replace(',', '.'));
  return SYSTEM[env].test(entry(lines, 'Systeme')) && Number(/\d+/.exec(entry(lines, 'Jours'))?.[0]) === s.days
    // The system keeps a part of it: 7,7 is what a machine of 8 Go shows.
    && memory > s.memory * 0.92 && memory <= s.memory;
}

/** One missing sheet per line, whatever the learner writes around its name. */
function controlWorks(state: TerminalState, s: Scenario, env: TerminalEnv): boolean {
  const { expected, files, missing, short, full } = s.later;
  const added = { 'attendus.txt': expected.join('\n'), ...Object.fromEntries(Object.entries(files).map(([p, c]) => [`postes/${p}`, c])) };
  const run = (desk: string) => tryScript(state, env, s.site, 'controle', `postes/${desk}`, added);
  const [lacking, whole] = [run(short), run(full)];
  if (!lacking || !whole) return false;
  const named = lacking.lines.map((l) => expected.filter((n) => l.includes(n)).join(' '));
  return sameSet(named, missing) && whole.lines.length === 1 && /^\W*complet\W*$/i.test(whole.lines[0]);
}

export const supportLevel3 = defineExam<Scenario>({
  id: 'support-informatique-n3',
  pathSlug: 'support-informatique',
  level: 'autonome',
  envs: ['linux', 'macos', 'windows'],
  title: { fr: 'Support : un poste à rendre avant midi', en: 'Support: a computer to give back before noon' },
  intro: {
    fr: 'Une personne attend son ordinateur : il rame, le disque est presque plein et un service s’est arrêté. À toi de trouver les causes, de réparer sans rien perdre, puis d’expliquer. Les pannes ont été tirées au hasard pour toi.',
    en: 'Someone is waiting for their computer: it is slow, the disk is almost full and a service has stopped. Find the causes, repair without losing anything, then explain. The faults were drawn at random for you.',
  },
  draw,
  start: (base, s, env) => {
    const site = withSite(base, env, s.site, {
      archives: mkDir(mkTree(archivesFor(s, env))),
      postes: mkDir(mkTree(s.desks)),
      'attendus.txt': mkFile(s.expected.join('\n')),
      'evenements.log': mkFile(eventsFor(s, env)),
      rendu: mkDir({}),
    });
    return scriptsAllowed({
      ...site,
      root: env === 'linux' ? withRelease(site.root) : site.root,
      hostname: s.host,
      services: servicesFor(s, env),
      activity: activityFor(s, env),
      processes: [...processesOf(base).filter((p) => p.shell || p.owner === 'root'), ...s.processes],
    }, env);
  },
  tasks: [
    {
      id: 'fiche',
      competency: 'examiner-un-poste-windows',
      text: {
        fr: () => 'Dresse la fiche du poste dans rendu/fiche.txt, en trois lignes : « Systeme : » avec son nom et sa version, « Jours : » avec le nombre de jours écoulés depuis le dernier démarrage, « Memoire : » avec la mémoire totale en Go.',
        en: () => 'Write the sheet of the computer into rendu/fiche.txt, in three lines: “Systeme :” with its name and version, “Jours :” with the number of days since it last started, “Memoire :” with the total memory in GB.',
      },
      check: (st, s, env) => sheetFits(at(st, s).lines('rendu/fiche.txt'), s, env),
    },
    {
      id: 'ralentit',
      competency: 'mission-pc-de-la-compta',
      text: {
        fr: () => 'Le poste rame : un seul programme prend presque tout le processeur, ou la plus grande part de la mémoire. Trouve-le et arrête-le. Les autres doivent continuer : un programme arrêté par erreur ne revient qu’avec « Nouveau chantier ».',
        en: () => 'The computer is slow: a single program takes almost all the processor, or most of the memory. Find it and stop it. The others must keep running: one stopped by mistake only comes back with “New site”.',
      },
      check: (st, s) => {
        const running = processesOf(st).map((p) => p.pid);
        return !running.includes(s.hog.pid) && s.processes.every((p) => p.pid === s.hog.pid || running.includes(p.pid));
      },
    },
    {
      id: 'disque',
      competency: 'mission-pc-de-la-compta',
      text: {
        fr: () => 'Le disque est presque plein à cause de archives/. Supprime tout ce qui peut l’être sans rien perdre, et rien d’autre : la note du dossier dit où en est chaque sauvegarde. Un fichier supprimé par erreur ne revient qu’avec « Nouveau chantier ».',
        en: () => 'The disk is almost full because of archives/. Delete all that can go without losing anything, and nothing else: the note in the folder says where each backup stands. A file deleted by mistake only comes back with “New site”.',
      },
      check: (st, s, env) => {
        const kept = Object.fromEntries(Object.entries(archivesFor(s, env)).filter(([n]) => n.endsWith('.bak') && !s.copied.includes(n)));
        // Moved or packed elsewhere on the same disk, they weigh as much.
        // A word added to the note, or beside it, is a good habit.
        const left = Object.entries(at(st, s).tree('archives')).filter(([n]) => n.endsWith('.bak'));
        return left.length === Object.keys(kept).length && left.every(([n, c]) => kept[n] === c) && treeBytes(st.root, env) < weightOf(s, Object.keys(s.backups).filter((n) => n in kept), env) + 1024 ** 3;
      },
    },
    {
      id: 'service',
      competency: 'relancer-un-service',
      text: {
        fr: (s, env) => `${cap(s.person)} dit : « ${FAULTS[s.fault][env].fr} ». Un service s’est arrêté. Trouve lequel et remets-le en marche${env === 'macos' ? '' : ', maintenant et pour tous les prochains démarrages'}.`,
        en: (s, env) => `${cap(s.person)} says: “${FAULTS[s.fault][env].en}”. A service has stopped. Find which one and get it running again${env === 'macos' ? '' : ', now and for every start to come'}.`,
      },
      check: (st, s, env) => {
        const service = st.services?.find((x) => x.name === FAULTS[s.fault][env].name);
        return service?.status === 'Running' && service.startType === 'Automatic';
      },
    },
    {
      id: 'panne',
      competency: 'examiner-un-poste-windows',
      text: {
        fr: () => 'Ce service était déjà tombé ce matin, puis reparti seul. À quelle heure s’est-il arrêté la dernière fois, avant ton arrivée ? Cherche dans evenements.log et écris cette heure dans rendu/panne.txt, sans les autres.',
        en: () => 'This service had already gone down this morning, then come back by itself. At what time did it stop for the last time, before you arrived? Look in evenements.log and write that time into rendu/panne.txt, without the others.',
      },
      check: (st, s, env) => {
        // The whole line of the log is an answer too, with the name and the number a search puts in front.
        const said = quoted((at(st, s).text('rendu/panne.txt') ?? '').split('\n'), eventsFor(s, env).split('\n'));
        const times = said.join('\n').match(/\d{1,2}\s?[:h]\s?\d{2}/g) ?? [];
        const [h, m] = hour(s.stops[s.stops.length - 1]).split(':').map(Number);
        const found = times.map((t) => t.split(/\s?[:h]\s?/).map(Number));
        return found.length === 1 && found[0][0] === h && found[0][1] === m;
      },
    },
    {
      id: 'script',
      competency: 'scripter-un-controle',
      text: {
        fr: (_, env) => `Chaque dossier de postes/ doit contenir tous les fichiers cités dans attendus.txt. Écris ${scriptFile('controle', env)}, à côté de postes/ : il reçoit un de ces dossiers, comme postes/exemple, et affiche le nom de chaque fichier qui y manque, un par ligne. S’il ne manque rien, il affiche seulement complet. La liste et les dossiers changeront avant l’essai.`,
        en: (_, env) => `Each folder of postes/ must hold every file named in attendus.txt. Write ${scriptFile('controle', env)}, next to postes/: it receives one of these folders, such as postes/exemple, and prints the name of each file missing from it, one per line. If nothing is missing, it only prints complet. The list and the folders will change before the trial.`,
      },
      check: controlWorks,
    },
    {
      id: 'compte-rendu',
      competency: 'mission-pc-de-la-compta',
      text: {
        fr: (s) => `Écris à ${cap(s.person)}, dans rendu/compte-rendu.txt, ce qui s’est passé, avec tes phrases : le programme arrêté et chaque sauvegarde supprimée, par leur nom, puis ce que tu as réparé.`,
        en: (s) => `Write to ${cap(s.person)}, in rendu/compte-rendu.txt, what happened, in your own sentences: the program you stopped and each backup you deleted, by name, then what you repaired.`,
      },
      check: (st, s, env) => {
        const text = at(st, s).text('rendu/compte-rendu.txt') ?? '';
        const words = text.split(/\s+/).filter((w) => /\p{L}{2}/u.test(w)).length;
        const named = (file: string) => text.toLowerCase().includes(file.replace('.bak', ''));
        return words >= 6 && !DUMP.test(text) && text.toLowerCase().includes(s.hog.name) && s.copied.every(named) && FAULTS[s.fault][env].words.test(text);
      },
    },
  ],
  help: SUPPORT_LEVEL3_HELP,
});
