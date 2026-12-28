/** What git answers when it is asked for help, apart from the pages themselves (programHelp.ts shows those). */
import { GIT_COMMANDS } from '../manual/index';
import type { OutputLine } from './types';

const VALUED = new Set(['-C', '-c', '--git-dir', '--work-tree', '--namespace', '--config-env']);

/** The words after `git -C folder --no-pager`: the command and what follows. */
function afterGlobals(args: string[]): string[] {
  let at = 0;
  while (/^-/.test(args[at] ?? '') && !/^(?:-h|--help)$/.test(args[at])) at += VALUED.has(args[at]) ? 2 : 1;
  return args.slice(at);
}

/** The page `git commit --help`, `git help commit` or `git commit -h` asks for; null when no help is asked, or only the list. */
export function gitHelpAsked(args: string[]): { command: string; short?: true } | null {
  const [first, ...rest] = afterGlobals(args);
  if (/^(?:help|--help|-h)$/.test(first ?? '')) {
    const name = rest.find((a) => !a.startsWith('-'))?.replace(/^git-/, '');
    return name ? { command: name } : null;
  }
  // git only reads `--help` just after the command; further on, it is an option like another, answered by the short help.
  if (first === undefined) return null;
  if (rest[0] === '--help') return { command: first };
  return rest[0] === '-h' || (rest.includes('--help') && !rest.slice(0, rest.indexOf('--help')).includes('--')) ? { command: first, short: true } : null;
}

const COMMANDS: ReadonlyArray<readonly [title: string, commands: ReadonlyArray<readonly [name: string, text: string]>]> = [
  ['Commencer un projet', [['clone', 'Cloner un dépôt distant'], ['init', 'Initialiser un nouveau dépôt'], ['config', 'Configurer git (user.name, user.email…)']]],
  ['Préparer le prochain commit', [
    ['add', 'Préparer des fichiers pour le prochain commit (dans l\'index)'], ['restore', 'Annuler une modification ou un git add'], ['rm', 'Retirer des fichiers du suivi (et du disque)'],
    ['stash', 'Mettre de côté des modifications temporairement'],
  ]],
  ['Regarder l\'état et l\'historique', [
    ['diff', 'Comparer les modifications'], ['log', 'Afficher l\'historique des commits'], ['show', 'Afficher un commit en détail'], ['status', 'Afficher l\'état du répertoire de travail'],
    ['check-ignore', 'Dire quelle règle du .gitignore ignore un fichier'],
  ]],
  ['Faire avancer l\'historique', [
    ['branch', 'Lister, créer ou supprimer des branches'], ['checkout', 'Changer de branche ou restaurer des fichiers'], ['cherry-pick', 'Ré-appliquer un commit précis sur la branche courante'],
    ['commit', 'Enregistrer les modifications indexées'], ['merge', 'Fusionner une branche dans la branche active'], ['rebase', 'Rejouer des commits sur une autre base (historique linéaire)'],
    ['reset', 'Annuler des modifications'], ['revert', 'Annuler un commit par un commit inverse'], ['switch', 'Changer de branche (commande moderne)'], ['tag', 'Créer un tag sur un commit'],
  ]],
  ['Travailler à plusieurs', [
    ['fetch', 'Récupérer sans intégrer (pull sans merge)'], ['pull', 'Récupérer et intégrer les commits distants'], ['push', 'Envoyer les commits vers le dépôt distant'], ['remote', 'Gérer les dépôts distants'],
  ]],
];

/** `git`, `git help`, `git --help`: the commands by theme, as git groups them. */
export const gitCommandList = (): OutputLine[] => [
  { text: 'usage: git [-v | --version] [-h | --help] [-C <path>] [-c <name>=<value>] <command> [<args>]', type: 'output' },
  ...COMMANDS.flatMap(([title, commands]): OutputLine[] => [
    { text: '', type: 'output' }, { text: `${title} :`, type: 'output' },
    ...commands.map(([name, text]): OutputLine => ({ text: `  ${name.padEnd(12)}  ${text}`, type: 'output' })),
  ]),
  { text: '', type: 'output' },
  { text: 'Le manuel d\'une commande : git help commit. Ses options en plus court : git commit -h', type: 'info' },
];

/** The guides git keeps beside its commands: `git help tutorial`. */
const GUIDES = new Set(['attributes', 'cli', 'credentials', 'cvs-migration', 'diffcore', 'everyday', 'faq', 'glossary', 'hooks', 'ignore', 'mailmap', 'modules', 'namespaces', 'remote-helpers', 'repository-layout', 'revisions', 'submodules', 'tutorial', 'tutorial-2', 'workflows']);

/** A command with no page here, or whose page did not come: where to read it. */
export function gitHelpElsewhere(name: string, real: ReadonlySet<string>): { lines: OutputLine[]; status: number } {
  const guide = GUIDES.has(name);
  if (guide || real.has(name) || GIT_COMMANDS.includes(name)) {
    return { lines: [{ text: `Cette page n'est pas dans ce terminal d'entraînement. La vraie, en anglais : https://git-scm.com/docs/git${guide ? '' : '-'}${name}`, type: 'info' }], status: 0 };
  }
  return { lines: [{ text: `git help : git n'a pas de commande « ${name} ». La liste : git help`, type: 'error' }], status: 1 };
}
