/**
 * Épreuve du niveau 2, parcours « Débuter ses études en informatique » : « Le TP à
 * préparer ». Arborescence, chemins, droits, processus, pipes, et le même
 * geste d'un système à l'autre. Notée sur les fichiers de `rendu/`.
 */
import type { SimProcess } from '../../commands/processes';
import { processesOf } from '../../commands/processes';
import { defineExam } from '../exam';
import { Site, drawFrom, mkDir, mkFile, mkTree, sameList, withSite } from '../kit';
import type { TerminalEnv, TerminalState } from '../../commands/types';

interface Scenario {
  site: string;
  groups: string[];
  subject: string;
  resources: Record<string, string>;
  copies: string[];
  open: string;
  editor: SimProcess;
  others: SimProcess[];
  pupils: string[];
  group: string;
  presence: string[];
  absent: string;
  absences: number;
  /** Positions in GESTURES and ANATOMY. */
  gestures: number[];
  anatomy: number;
}

/** The same gesture in bash or zsh, and in PowerShell; other accepted names after the first. */
const GESTURES: ReadonlyArray<{ unix: string; windows: string; aliases: string[] }> = [
  { unix: 'ls', windows: 'Get-ChildItem', aliases: ['gci', 'dir'] },
  { unix: 'cat', windows: 'Get-Content', aliases: ['gc', 'type'] },
  { unix: 'cp', windows: 'Copy-Item', aliases: ['cpi', 'copy'] },
  { unix: 'mv', windows: 'Move-Item', aliases: ['mi', 'move'] },
  { unix: 'rm', windows: 'Remove-Item', aliases: ['ri', 'del'] },
  { unix: 'pwd', windows: 'Get-Location', aliases: ['gl'] },
  { unix: 'cd', windows: 'Set-Location', aliases: ['sl'] },
];
/** Command, option, argument. */
const ANATOMY: Record<'unix' | 'windows', ReadonlyArray<readonly [string, string, string]>> = {
  unix: [['ls', '-l', 'ressources'], ['ls', '-a', 'copies'], ['cp', '-r', 'ressources'], ['rm', '-i', 'eleves.txt']],
  windows: [['Get-ChildItem', '-Recurse', 'ressources'], ['Get-ChildItem', '-Force', 'copies'], ['Get-Content', '-Raw', 'eleves.txt'], ['Remove-Item', '-Confirm', 'eleves.txt']],
};
const NAMES = ['Adam', 'Bilal', 'Chloe', 'Diane', 'Elias', 'Fanny', 'Gilles', 'Hana', 'Ines', 'Jonas', 'Kenza', 'Louis', 'Maya', 'Nora', 'Oscar'];
const TOPICS = ['chimie', 'geographie', 'histoire', 'maths', 'musique', 'physique'];

function draw(seed: string): Scenario {
  const d = drawFrom(seed);
  const groups = ['groupe-a', 'groupe-b', 'groupe-c'];
  const [topic, ...decoys] = d.some(TOPICS, 3);
  const subject = `${topic}/${d.pick(['semaine-1', 'semaine-2', 'semaine-3'])}`;
  const list = d.shuffle(d.some(NAMES, 12).map((n, i) => `${n} ${groups[i % 3]}`));
  const group = d.pick(groups);
  const asked = list.filter((l) => l.endsWith(group));
  // The lines of the group are never in order already: putting them in order has to show.
  const pupils = asked.every((l, i) => i === 0 || asked[i - 1] < l) ? [...list].reverse() : list;
  const copies = d.some(NAMES, 5).map((n) => `copie-${n.toLowerCase()}.txt`);
  const present = d.some(NAMES, 4);
  const presence = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi'].flatMap((day) =>
    present.map((n, i) => `${day} ${n} ${d.int(1, i === 0 ? 2 : 3) === 1 ? 'absence' : 'presence'}`));
  // At least one absence of the pupil asked about, whatever the draw.
  if (!presence.some((l) => l.endsWith(`${present[0]} absence`))) presence[0] = `lundi ${present[0]} absence`;
  // And a day in class: counting the name alone is not the answer.
  if (!presence.some((l) => l.endsWith(`${present[0]} presence`))) presence[4] = `mardi ${present[0]} presence`;
  const [a, b, c] = d.some(Array.from({ length: 700 }, (_, i) => 2100 + i * 4), 3);
  return {
    site: `tp-${d.code()}`,
    groups,
    subject,
    resources: { [`${subject}/sujet.txt`]: `Sujet de ${topic}, ${d.int(3, 9)} questions.`, ...Object.fromEntries(decoys.map((t) => [`${t}/lisezmoi.txt`, `Rien pour ce TP en ${t}.`])) },
    copies,
    open: copies[d.int(0, copies.length - 1)],
    editor: { pid: a, name: 'editeur', owner: 'user' },
    others: [{ pid: b, name: 'navigateur', owner: 'user' }, { pid: c, name: 'lecteur-audio', owner: 'user' }],
    pupils,
    group,
    presence,
    absent: present[0],
    absences: presence.filter((l) => l.endsWith(`${present[0]} absence`)).length,
    gestures: d.some(GESTURES.map((_, i) => i), 3),
    anatomy: d.int(0, 3),
  };
}

const at = (state: TerminalState, s: Scenario) => new Site(state, s.site);
const family = (env: TerminalEnv) => (env === 'windows' ? 'windows' : 'unix');
const anatomyOf = (s: Scenario, env: TerminalEnv) => ANATOMY[family(env)][s.anatomy];
/** The commands of the other system, whose equivalent is asked. */
const foreign = (s: Scenario, env: TerminalEnv) => s.gestures.map((i) => (env === 'windows' ? GESTURES[i].unix : GESTURES[i].windows)).join(', ');

export const enseignantsLevel2 = defineExam<Scenario>({
  id: 'enseignants-etudiants-n2',
  pathSlug: 'enseignants-etudiants',
  level: 'operationnel',
  envs: ['linux', 'macos', 'windows'],
  title: { fr: 'Études en informatique : le TP à préparer', en: 'Computing studies: the lab class to prepare' },
  intro: {
    fr: 'Tu aides ton enseignant à préparer un TP de terminal pour demain : il faut créer les dossiers, vérifier les droits et savoir répondre aux questions de la classe. Les noms et les fichiers ont été tirés au hasard pour toi.',
    en: 'You are helping your teacher get a terminal lab class ready for tomorrow: create the folders, check the rights and be ready for the class’s questions. The names and files were drawn at random for you.',
  },
  draw,
  start: (base, s, env) => ({
    ...withSite(base, env, s.site, {
      ressources: mkDir(mkTree(s.resources)),
      copies: mkDir(Object.fromEntries(s.copies.map((name) => [name, mkFile(`Reponses de ${name.slice(6, -4)}.`, name === s.open ? '-rw-rw-rw-' : '-rw-r--r--')]))),
      'eleves.txt': mkFile(s.pupils.join('\n')),
      'presences.txt': mkFile(s.presence.join('\n')),
      rendu: mkDir({}),
    }),
    processes: [...processesOf(base).filter((p) => p.shell || p.owner === 'root'), ...[s.editor, ...s.others].sort((x, y) => x.pid - y.pid)],
  }),
  tasks: [
    {
      id: 'arborescence',
      competency: 'expliquer-l-arborescence',
      text: {
        fr: () => 'Crée un dossier classe qui contient groupe-a, groupe-b et groupe-c. Chacun des trois contient un dossier travaux.',
        en: () => 'Create a folder classe that holds groupe-a, groupe-b and groupe-c. Each of the three holds a folder travaux.',
      },
      check: (st, s) => s.groups.every((g) => at(st, s).hasDir(`classe/${g}/travaux`)),
    },
    {
      id: 'chemin',
      competency: 'expliquer-l-arborescence',
      text: {
        fr: () => 'sujet.txt se cache quelque part dans ressources/. Écris dans rendu/chemin.txt le chemin absolu du dossier qui le contient, sans abréviation comme ~.',
        en: () => 'sujet.txt is hiding somewhere in ressources/. Write into rendu/chemin.txt the absolute path of the folder that holds it, without a shortcut like ~.',
      },
      check: (st, s, env) => {
        const lines = at(st, s).column('rendu/chemin.txt').map((l) => l.replace(/\\/g, '/').replace(/\/$/, ''));
        const root = env === 'windows' ? '[a-z]:/users' : env === 'macos' ? '/users' : '/home';
        return lines.length === 1 && new RegExp(`^${root}/[a-z0-9-]+/${s.site}/ressources/${s.subject}$`, env === 'linux' ? '' : 'i').test(lines[0]);
      },
    },
    {
      id: 'droits',
      competency: 'expliquer-les-droits',
      text: {
        fr: () => 'Dans copies/, un seul fichier peut être modifié par n’importe quel utilisateur de la machine. Écris son nom, seul, dans rendu/ouvert.txt.',
        en: () => 'In copies/, a single file can be changed by any user of the machine. Write its name, alone, into rendu/ouvert.txt.',
      },
      check: (st, s) => sameList(at(st, s).bare('rendu/ouvert.txt'), [s.open]),
    },
    {
      id: 'processus',
      competency: 'expliquer-un-processus',
      text: {
        fr: () => 'Un programme nommé editeur est en cours. Écris son numéro de processus, seul, dans rendu/pid.txt. Il doit continuer de tourner.',
        en: () => 'A program named editeur is running. Write its process number, alone, into rendu/pid.txt. It must keep running.',
      },
      check: (st, s) => at(st, s).holds('rendu/pid.txt', String(s.editor.pid)) && processesOf(st).some((p) => p.pid === s.editor.pid),
    },
    {
      id: 'groupe',
      competency: 'assembler-de-petites-commandes',
      text: {
        fr: (s) => `Mets dans rendu/liste.txt les lignes de eleves.txt qui parlent de ${s.group}, par ordre alphabétique.`,
        en: (s) => `Put into rendu/liste.txt the lines of eleves.txt about ${s.group}, in alphabetical order.`,
      },
      check: (st, s) => sameList(at(st, s).lines('rendu/liste.txt'), s.pupils.filter((l) => l.endsWith(s.group)).sort()),
    },
    {
      id: 'absences',
      competency: 'assembler-de-petites-commandes',
      text: {
        fr: (s) => `Combien d’absences de ${s.absent} compte presences.txt ? Écris ce nombre, seul, dans rendu/absences.txt.`,
        en: (s) => `How many absences of ${s.absent} does presences.txt hold (word absence)? Write that number, alone, into rendu/absences.txt.`,
      },
      check: (st, s) => at(st, s).holds('rendu/absences.txt', String(s.absences)),
    },
    {
      id: 'equivalents',
      competency: 'passer-d-un-systeme-a-l-autre',
      text: {
        fr: (s, env) => env === 'windows'
          ? `Un élève sous Linux te montre trois commandes : ${foreign(s, env)}. Écris dans rendu/equivalents.txt leur nom dans PowerShell, dans le même ordre, une par ligne (un nom propre à PowerShell, pas le raccourci qui s’écrit comme sous Linux).`
          : `Un élève sous Windows te montre trois commandes : ${foreign(s, env)}. Écris dans rendu/equivalents.txt leur équivalent dans ton terminal, dans le même ordre, une par ligne.`,
        en: (s, env) => env === 'windows'
          ? `A student on Linux shows you three commands: ${foreign(s, env)}. Write into rendu/equivalents.txt their name in PowerShell, in the same order, one per line (a name of PowerShell’s own, not the shortcut spelled as on Linux).`
          : `A student on Windows shows you three commands: ${foreign(s, env)}. Write into rendu/equivalents.txt their equivalent in your terminal, in the same order, one per line.`,
      },
      check: (st, s, env) => {
        const words = at(st, s).lines('rendu/equivalents.txt').map((l) => l.trim().toLowerCase());
        return words.length === s.gestures.length && s.gestures.every((g, i) => {
          const { unix, windows, aliases } = GESTURES[g];
          return env === 'windows' ? [windows.toLowerCase(), ...aliases].includes(words[i]) : words[i] === unix;
        });
      },
    },
    {
      id: 'anatomie',
      competency: 'aborder-un-terminal',
      text: {
        fr: (s, env) => `La classe découvre la ligne « ${anatomyOf(s, env).join(' ')} ». Écris dans rendu/anatomie.txt ses trois parties, une par ligne : le nom de la commande, puis l’option, puis l’argument.`,
        en: (s, env) => `The class discovers the line “${anatomyOf(s, env).join(' ')}”. Write into rendu/anatomie.txt its three parts, one per line: the name of the command, then the option, then the argument.`,
      },
      check: (st, s, env) => sameList(at(st, s).lines('rendu/anatomie.txt').map((l) => l.trim().toLowerCase()), anatomyOf(s, env).map((w) => w.toLowerCase())),
    },
  ],
  help: {
    arborescence: {
      review: ['fichiers/mkdir', 'navigation/cd'],
      hint: {
        fr: 'Une option crée d’un coup un dossier et ceux qui le contiennent. Sinon, avance étage par étage : classe, puis les groupes, puis travaux dans chacun.',
        en: 'One option creates a folder and the ones that hold it in one go. Otherwise go floor by floor: classe, then the groups, then travaux in each one.',
      },
    },
    chemin: {
      review: ['navigation/pwd', 'navigation/cd', 'fichiers/find'],
      hint: {
        fr: 'Un chemin absolu part de la racine du système. Déplace-toi jusque dans le bon dossier : le terminal sait te dire où tu es.',
        en: 'An absolute path starts from the root of the system. Move into the right folder: the terminal can tell you where you are.',
      },
    },
    droits: {
      review: ['permissions/comprendre-permissions'],
      hint: {
        fr: 'Affiche les droits de chaque copie. Le dernier groupe de lettres (ou, sous Windows, la ligne des utilisateurs) dit ce que peuvent faire tous les autres : cherche celle qui autorise la modification.',
        en: 'Show the rights of each copy. The last group of letters (or, on Windows, the line about users) says what everyone else can do: look for the one that allows changes.',
      },
    },
    processus: {
      review: ['processus/ps'],
      hint: {
        fr: 'La liste des programmes en cours donne un numéro à chacun. Repère le bon nom, puis écris seulement son numéro.',
        en: 'The list of running programs gives each one a number. Spot the right name, then write only its number.',
      },
    },
    groupe: {
      review: ['lecture/grep', 'lecture/sort', 'redirection/pipes'],
      hint: {
        fr: 'Deux étapes reliées : ne garder que les lignes du groupe, puis les ranger. Le résultat de la seconde va dans le fichier.',
        en: 'Two linked steps: keep only the lines of the group, then put them in order. The result of the second one goes into the file.',
      },
    },
    absences: {
      review: ['redirection/pipes', 'lecture/grep', 'lecture/wc'],
      hint: {
        fr: 'Filtre une première fois sur le prénom, une seconde fois sur le mot absence, puis compte ce qui reste.',
        en: 'Filter once on the first name, a second time on the word absence, then count what is left.',
      },
    },
    equivalents: {
      review: ['navigation/ls', 'fichiers/cp', 'lecture/cat'],
      hint: {
        fr: 'Les noms de PowerShell se lisent comme une phrase : un verbe, puis un objet. Traduis le verbe, et pense au geste que tu fais toi-même. La Référence donne chaque commande pour les trois systèmes.',
        en: 'PowerShell names read like a sentence: a verb, then an object. Translate the verb, and think of the move you make yourself. The Reference gives each command for the three systems.',
      },
    },
    anatomie: {
      review: ['navigation/command-anatomy'],
      hint: {
        fr: 'Le premier mot dit quoi faire, le mot qui commence par un tiret dit comment, et le dernier dit sur quoi. Une ligne à la fois : la deuxième s’ajoute au fichier sans effacer la première.',
        en: 'The first word says what to do, the word starting with a dash says how, and the last one says on what. One line at a time: the second is added to the file without erasing the first.',
      },
    },
  },
});
