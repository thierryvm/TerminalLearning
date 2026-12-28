import {
  validatePwd, validateLs, validateLsLa, validateCommandAnatomy, validateCd,
  validateMkdir, validateTouch, validateCp, validateMv, validateRm,
  validateCat, validateHeadTail, validateGrep, validateWc,
  validateComprendrePermissions, validateChmod, validateSudo, validateSuidAudit, validateSecurityPermissions,
  validatePs, validateTop, validateBackground,
  validateRedirectionSortie, validatePipes, validateStderr, validateTee,
  validateEnvVars, validatePathVariable, validateShellConfig, validateDotenv, validateScripts, validateOwnScript, validateCron,
  validatePing, validateCurl, validateWget, validateDns, validateSsh, validateScp,
} from './validators';
import {
  gitRepoEmpty, gitRepoWithChange, gitRepoWithCommit, gitRepoWithBranch, gitRepoWithConflict, gitRepoBehindRemote, gitRepoPushed, gitRepoWithWorkflow, powershellProfile, sshDirectoryOpenKey, rootOwnedReport, messyDownloads, MESSY_FILES, emptyFolder, colleagueFolder, suidAudit, scriptNotExecutable, stuckServer, STUCK_SERVER, exposedShellHistory, SHELL_HISTORY_FILE,
  type LessonSetup,
} from './lessonSetup';
import type { FSNode, OutputLine, TerminalState } from './commands/types';
import { nodeAt } from './commands/gitTree';
import { aclEntries } from './commands/icacls';
import {
  branchContains, hasConflictMarkers, homeDirExists, homeFileContent, homeFileMode, homeFileOwner, inHomeDir, onServer, printed, printedError, pushed, repoFile, repoInHomeDir, stepAccepts, systemFile,
} from './exerciseSteps';
import {
  countsReportLines, skipsBlankLines, listsDocumentsAsAsked, listsAnotherFolder, notesCopied, onlyNotesDeleted, reportRenamed, showsFirstLines, showsImportantLines, showsPathVariable, countsCurrentDirectory, listShownAndSaved, listsHereInFull, notesSent, readsRights, showsErrorFile, zipDownloaded, showsShellConfig, showsWholeFile,
} from './exerciseResults';
import {
  colleagueErased, hasColleagueCommit, inTeamRepo, madeElsewhere, originIsProject, pageCommitted, pageStaged, pageWritten, showsColleagueCommit, versionOf,
} from './gitChecks';
import { processRunning } from './commands/processes';
import { tar, zip } from './modules/archives';
import { invite, raccourcis } from './modules/personnaliser';
import { themes } from './modules/themes';
import { themePerso } from './modules/themePerso';
import { espaceDisque } from './modules/espaceDisque';
import { journaux } from './modules/journaux';
import { scripts } from './modules/scripts';
import { depannage } from './modules/depannage';
import { systeme } from './modules/systeme';
import { donnees } from './modules/donnees';
import { securiteReseau } from './modules/securiteReseau';
import { droitsDossiers } from './modules/droitsDossiers';
import { missionLecture } from './modules/missionLecture';
import { missionNavigation, missionPermissions, missionProcessus } from './modules/missionsBase';
import { missionGit, missionGithub } from './modules/missionsGit';
import { missionRedirection, missionVariables } from './modules/missionsOutils';
import { missionReseau } from './modules/missionsReseau';
import { iaPratiquer } from './modules/iaPratiquer';
import { iaVerifier } from './modules/iaVerifier';
import { securiteOffensive } from './modules/securiteOffensive';
import { comparer, decouper } from './modules/texteDecouper';
import { lireLong } from './modules/lireLong';
import { compter, trier } from './modules/texteTrier';

/** push-pull and fetch: the learner cloned or created another repository, the simulator no longer holds the first one. */
/** The file was committed on main: a branch created from there already has it. */
const mainHasFile = (state: TerminalState, path: string): boolean => {
  const git = state.git;
  const tip = git?.refs?.main;
  return tip !== undefined && git?.objects?.[tip]?.tree?.[path] !== undefined;
};

const OTHER_REPO = 'Vous travaillez dans un autre dépôt que celui de l\'exercice, où attend le commit de la collègue. Revenez dans son dossier avec `cd`.';

/**
 * Linux tells `Test` from `test`: a creating command that used the name in
 * another case did not make what the exercise asks for.
 */
const wrongCase = (name: string) => ({ command, env }: ExerciseCheckContext): string | undefined => {
  if (env !== 'linux' || !/^(mkdir|touch|cp|mv)\s/.test(command.trim())) return undefined;
  if (command.split(/[\s/"']+/).includes(name)) return undefined;
  const at = command.toLowerCase().lastIndexOf(name.toLowerCase());
  if (at < 0) return undefined;
  const typed = command.slice(at, at + name.length);
  return typed === name ? undefined : `Sous Linux, les majuscules comptent : \`${typed}\` et \`${name}\` sont deux noms différents, et c'est \`${name}\` qui est demandé.`;
};

/** chmod: the script must not end up writable by every account (777, 666 + x…). */
const openedToAll = ({ env, state }: ExerciseCheckContext): string | undefined =>
  env !== 'windows' && homeFileMode(state, 'projets', 'script.sh')?.[8] === 'w'
    ? 'Tous les comptes de la machine peuvent maintenant modifier `script.sh` : c\'est ce que la leçon déconseille. Gardez le droit d\'exécution, mais retirez aux autres le droit d\'écriture.'
    : undefined;

/** chown: `sudo chown -R … /` (or `/home`) hands system folders over, far beyond the report. */
const systemGivenAway = ({ env, state }: Pick<ExerciseCheckContext, 'env' | 'state'>): boolean =>
  env !== 'windows' && [[], ['home'], ['etc']].some((path) => {
    const node = nodeAt(state.root, path);
    return Boolean(node && node.owner !== 'root');
  });

const SYSTEM_GIVEN_AWAY = 'Tout le système appartient maintenant à votre compte : sur une vraie machine, `sudo` et `ssh` cesseraient de fonctionner. Cliquez sur « Réinitialiser », puis ne visez que le fichier demandé.';

const STASH_LOST = 'La sauvegarde a été supprimée sans être réappliquée : la modification est perdue. Cliquez sur « Réinitialiser » pour recommencer.';

/** A page created without its word: a redirection from a mistyped command leaves an empty file. */
const pageWithout = (state: TerminalState, file: string, word: string): string | undefined =>
  (repoFile(state, file) === null ? undefined : `${file} existe, mais le mot ${word} n'y est pas. Recommencez la redirection avec la commande qui affiche un texte : le fichier sera remplacé.`);

/** chown: who owns ~/Documents/rapport.txt (undefined once the file is gone). */
const reportOwner = (state: TerminalState): string | undefined => homeFileOwner(state, 'Documents', 'rapport.txt');

/** chown: the report belongs to the learner again, and it is still a report (not an empty file recreated with touch). */
const reportTakenBack = (state: TerminalState): boolean =>
  reportOwner(state) === state.user && Boolean(homeFileContent(state, 'Documents', 'rapport.txt'));

const REPORT_GONE = 'Le fichier `Documents/rapport.txt` n\'existe plus à cet endroit. Cliquez sur « Réinitialiser » pour retrouver le dossier de départ.';

/** security-permissions: the private key keeps rights for its owner only (600 or 400). */
const sshKeyClosed = (state: TerminalState): boolean => /^-r[w-]-------$/.test(homeFileMode(state, '.ssh', 'id_ed25519') ?? '');

/** `~/.ssh` keeps its `x`: without it (`chmod -R 600 ~/.ssh`) ssh cannot reach the key at all. */
const sshDirOpens = (state: TerminalState): boolean => {
  const dir = nodeAt(state.root, ['home', 'user', '.ssh']);
  return dir?.type === 'directory' && dir.permissions[3] === 'x';
};

const SSH_DIR_CLOSED = 'Le dossier `~/.ssh` a perdu le droit d\'entrer (`x`) : `ssh` ne peut plus atteindre vos clés. Un dossier privé se règle en `700`.';

/** security-permissions on Windows: the ACL of the private key was read (and the key is still there). */
const sshKeyAclRead = (ctx: ExerciseCheckContext): boolean =>
  readsRights('.ssh/id_ed25519')(ctx) && homeFileMode(ctx.state, '.ssh', 'id_ed25519') !== undefined;

const KEY_PATH = ['home', 'user', '.ssh', 'id_ed25519'];
const sshKeyEntries = (state: TerminalState): string[] => {
  const key = nodeAt(state.root, KEY_PATH);
  return key ? aclEntries(state, key, KEY_PATH) : [];
};
/** The learner can still read the key: a grant with reading in it, and no refusal. */
const readsOwnKey = (state: TerminalState): boolean => {
  const mine = sshKeyEntries(state).filter((e) => e.startsWith('TERMINAL-LAB\\user:'));
  return mine.some((e) => /\((?:F|M|RX?)(?:,[A-Z]+)*\)$/.test(e)) && !mine.some((e) => e.includes('(DENY)'));
};
/** The account keeps its own line, and nobody else but Windows and the administrators has one. */
const sshKeyPrivate = (state: TerminalState): boolean => {
  const entries = sshKeyEntries(state);
  return readsOwnKey(state) &&
    entries.every((e) => /^(?:TERMINAL-LAB\\user|NT AUTHORITY\\SYSTEM|BUILTIN\\Administrators):/.test(e));
};
const windowsKeyAdvice = (state: TerminalState, command: string, lines: OutputLine[]): string | undefined => {
  if (sshKeyPrivate(state) || !/\bicacls\b/i.test(command)) return undefined;
  if (!readsOwnKey(state)) return 'Vous ne pouvez plus lire votre propre clé. Annulez vos réglages : une action d\'`icacls` revient aux droits du dossier parent.';
  if (printedError(lines)) return 'La commande a échoué : vérifiez le chemin de la clé, `$HOME\\.ssh\\id_ed25519`, et le nom du groupe.';
  return /\/deny/i.test(command) ? 'Refuser ne suffit pas : le groupe reste dans la liste. Retirez-le plutôt.' : undefined;
};

/** suid-sgid-sticky: the home-made tool an administrator made setuid root by mistake. */
const BACKUP_TOOL = ['usr', 'local', 'bin', 'sauvegarde'];
const BACKUP_TOOL_GONE = '`/usr/local/bin/sauvegarde` n\'existe plus : supprimer l\'outil n\'est pas la correction demandée. Cliquez sur « Réinitialiser » pour retrouver le système de départ.';
/** The setuid programs the system needs: removing their bit breaks them. */
const SYSTEM_SUID = ['passwd', 'su', 'sudo', 'mount', 'umount'];
const hasSuid = (node: { permissions: string } | undefined): boolean => node !== undefined && /^...[sS]/.test(node.permissions);
const AUDIT_WHERE = 'Pour cet audit, lancez la recherche sur tout `/usr` : `find /usr -perm -4000`.';
/** What stops the audit whatever the learner types next: the tool is gone, no longer root's, or a system program lost its bit. */
function auditBroken(state: TerminalState): string | undefined {
  const tool = systemFile(state, ...BACKUP_TOOL);
  if (!tool) return BACKUP_TOOL_GONE;
  if (tool.owner !== 'root') return `\`/usr/local/bin/sauvegarde\` appartient maintenant à \`${tool.owner}\` : rendez-le à root avec \`sudo chown root /usr/local/bin/sauvegarde\`. La correction attendue ne touche que son bit SUID.`;
  const lost = SYSTEM_SUID.find((name) => !hasSuid(systemFile(state, 'usr', 'bin', name)));
  if (lost) return `\`/usr/bin/${lost}\` a besoin de son bit SUID pour fonctionner : rendez-le-lui avec \`sudo chmod u+s /usr/bin/${lost}\`.`;
  return undefined;
}
/** The tool is still there, still root's, and no longer setuid. */
const backupToolFixed = (state: TerminalState): boolean => {
  const tool = systemFile(state, ...BACKUP_TOOL);
  return tool !== undefined && tool.owner === 'root' && !hasSuid(tool);
};

/** shell-history: the planted history file (alice's on Linux and macOS, the learner's own on Windows). */
const HISTORY_PATH: Record<EnvId, string> = {
  linux: '/home/alice/.bash_history',
  macos: '/Users/alice/.zsh_history',
  windows: 'AppData\\Roaming\\Microsoft\\Windows\\PowerShell\\PSReadLine\\ConsoleHost_history.txt',
};
const historyFile = (state: TerminalState, env: EnvId): FSNode | undefined => systemFile(state, ...SHELL_HISTORY_FILE[env]);
/** Linux/macOS: still alice's, and the learner can no longer read it (others bit; on macOS also the group, `staff`). */
const historyLocked = (state: TerminalState, env: EnvId): boolean => {
  const node = historyFile(state, env);
  if (!node || node.owner !== 'alice') return false;
  return node.permissions[7] !== 'r' && (env !== 'macos' || node.permissions[4] !== 'r');
};
/** The fix asked for: only alice reads and writes it (600). `000` locks her out too. */
const historyClosed = (state: TerminalState, env: EnvId): boolean =>
  historyLocked(state, env) && historyFile(state, env)?.permissions === '-rw-------';
const HISTORY_MODE = 'Le fichier doit rester lisible et modifiable par alice, et par elle seule : le mode attendu est `-rw-------`.';
const HISTORY_GONE = (env: EnvId): string => `\`${HISTORY_PATH[env]}\` n'existe plus : la correction demandée garde le fichier et change ses droits. Cliquez sur « Réinitialiser » pour retrouver le serveur de départ.`;
/** What blocks the Linux/macOS exercise whatever comes next: the file is gone or no longer alice's. */
function historyBroken(state: TerminalState, env: EnvId): string | undefined {
  const node = historyFile(state, env);
  if (!node) return HISTORY_GONE(env);
  if (node.owner !== 'alice') return `\`${HISTORY_PATH[env]}\` appartient maintenant à \`${node.owner}\` : rendez-le à alice avec \`sudo chown alice ${HISTORY_PATH[env]}\`.`;
  return undefined;
}

/** scripts: the script the learner writes in ~/projets. */
const OWN_SCRIPT: Record<EnvId, string> = { linux: 'mon-script.sh', macos: 'mon-script.sh', windows: 'mon-script.ps1' };
/** Their script is gone, or empty: nothing left to run. */
const ownScriptMissing = ({ env, state }: ExerciseCheckContext): string | undefined =>
  homeFileContent(state, 'projets', OWN_SCRIPT[env])?.trim()
    ? undefined
    : `\`${OWN_SCRIPT[env]}\` n'est plus là, ou il est vide : écrivez-le de nouveau dans le dossier \`projets\`.`;

/** A line of the script runs `date` (`Get-Date` in PowerShell): `echo date` only prints the word. */
const runsDate = ({ env, state }: ExerciseCheckContext): boolean => {
  const code = (homeFileContent(state, 'projets', OWN_SCRIPT[env]) ?? '').split('\n').filter((l) => !l.trim().startsWith('#')).join('\n');
  const command = env === 'windows' ? /(^|[\n;|(=])\s*&?\s*(get-date|date)(?![\w-])/i : /(^|[\n;&|]|\$\(|`)\s*(\/bin\/|\/usr\/bin\/)?date(?![\w-])/;
  return command.test(code);
};
const notADate = (ctx: ExerciseCheckContext): string | undefined => {
  if (!homeFileContent(ctx.state, 'projets', OWN_SCRIPT[ctx.env])?.trim() || runsDate(ctx)) return undefined;
  if (ctx.env !== 'windows' && !/\b(echo|printf)\s+["']?date\b/.test(homeFileContent(ctx.state, 'projets', OWN_SCRIPT[ctx.env]) ?? '')) {
    return '`mon-script.sh` ne lance pas encore la commande `date` : il lui faut une ligne avec ce seul mot.';
  }
  return ctx.env === 'windows'
    ? '`mon-script.ps1` existe, mais aucune de ses lignes ne demande la date : un texte affiché n\'est pas une date. La ligne doit lancer `Get-Date`.'
    : '`mon-script.sh` existe, mais aucune de ses lignes ne lance `date` : avec `echo` devant, le script affiche le mot, pas la date.';
};

/** arborescence: the learner's ~/Documents is gone (moved or deleted), so the copy cannot be checked. */
const DOCUMENTS_GONE = 'Le dossier `Documents` n\'est plus à sa place (déplacé ou supprimé). Cliquez sur « Réinitialiser » pour retrouver le dossier de départ.';

/** The command printed the path `a/b` (bash), `a\b` (PowerShell), or `b` under the heading of the folder `a` (`ls -R`, PowerShell's table). */
const foundPath = (lines: OutputLine[], ...segments: string[]): boolean => {
  const text = printed(lines);
  if (text.includes(segments.join('/')) || text.includes(segments.join('\\'))) return true;
  const name = segments[segments.length - 1];
  const parent = `\\${segments.slice(0, -1).join('\\')}`;
  let directory = '';
  let listed = '';
  const folder = segments.slice(0, -1).join('/');
  return text.split('\n').some((line) => {
    directory = /^\s+Directory: (.*)$/.exec(line)?.[1] ?? directory;
    listed = /^(\S.*):$/.exec(line)?.[1] ?? listed;
    if (listed.endsWith(folder) && line.split(/\s+/).includes(name)) return true;
    return directory.endsWith(parent) && line.endsWith(` ${name}`);
  });
};

/** mission-fichiers: where each file of the messy ~/Downloads belongs. */
const MISSION_SORT: Record<string, string> = {
  'facture-janvier.pdf': 'factures', 'facture-fevrier.pdf': 'factures', 'photo-plage.jpg': 'photos', 'photo-chat.jpg': 'photos',
};

/** A file called `name` somewhere under ~ (a file renamed by mistake is no longer there). */
function homeHolds(state: TerminalState, name: string): boolean {
  const walk = (node: FSNode | null | undefined): boolean =>
    node?.type === 'directory' && Object.entries(node.children).some(([n, child]) => (child.type === 'file' ? n === name : walk(child)));
  return walk(nodeAt(state.root, ['home', 'user']));
}

/** Every file that belongs in `dir` (factures or photos) is there, and no longer on the heap. */
const sortedInto = (state: TerminalState, dir: string): boolean =>
  Object.entries(MISSION_SORT).filter(([, d]) => d === dir)
    .every(([name]) => homeFileContent(state, 'Downloads', dir, name) !== undefined && homeFileContent(state, 'Downloads', name) === undefined);

/** Copied instead of moved: the files are in `dir`, and still on the heap. */
const copiedInto = (state: TerminalState, dir: string): boolean => {
  const names = Object.entries(MISSION_SORT).filter(([, d]) => d === dir).map(([name]) => name);
  return names.every((name) => homeFileContent(state, 'Downloads', dir, name) !== undefined) &&
    names.some((name) => homeFileContent(state, 'Downloads', name) !== undefined);
};

const MISSION_COPIED = 'Les originaux sont encore à la racine de `Downloads` : vous avez copié au lieu de déplacer. Supprimez les originaux, ou déplacez-les la prochaine fois.';

/** Where under ~ a file holding exactly `content` is, as a path from ~. */
function homePathOf(state: TerminalState, content: string): string | undefined {
  const walk = (node: FSNode | null | undefined, path: string[]): string | undefined => {
    if (node?.type !== 'directory') return undefined;
    for (const [name, child] of Object.entries(node.children)) {
      if (child.type === 'file' && child.content === content) return [...path, name].join('/');
      const below = walk(child, [...path, name]);
      if (below) return below;
    }
    return undefined;
  };
  return walk(nodeAt(state.root, ['home', 'user']), []);
}

/**
 * A file of the mission is missing under its name. Renamed (`mv x.pdf factures`
 * before the folder existed, `mv notes Documents` from Downloads), it can be
 * renamed back; deleted or overwritten, no command brings it back.
 */
function missionLost(state: TerminalState): string | undefined {
  const gone = [...Object.keys(MISSION_SORT), 'notes-reunion.txt'].find((name) => !homeHolds(state, name));
  const renamed = gone ? homePathOf(state, MESSY_FILES[gone]) : undefined;
  if (renamed) {
    return `\`${gone}\` n\'est pas perdu : il s\'appelle maintenant \`${renamed}\`. \`mv\` renomme quand la destination n\'est pas un dossier qui existe à cet endroit. Redonnez-lui son nom avec la même commande, puis visez le bon dossier : \`..\` remonte d\'un niveau.`;
  }
  return gone
    ? `\`${gone}\` a disparu (supprimé, ou renommé en déplaçant vers un dossier qui n'existait pas encore). Cliquez sur « Réinitialiser » pour retrouver le dossier de départ.`
    : undefined;
}

export type BlockType = 'text' | 'code' | 'tip' | 'warning' | 'info';

export interface ContentBlock {
  type: BlockType;
  content: string;
  /** Per-environment content override — falls back to `content` if absent. */
  contentByEnv?: Partial<Record<EnvId, string>>;
  label?: string;
  /** Per-environment label override — falls back to `label` if absent. */
  labelByEnv?: Partial<Record<EnvId, string>>;
}

export type EnvId = 'linux' | 'macos' | 'windows';

/** What a step sees after each command: the command, what it printed, and the terminal before and after. */
export interface ExerciseCheckContext {
  command: string;
  env: EnvId;
  state: TerminalState;
  prevState: TerminalState;
  lines: OutputLine[];
}

/** One step of a multi-step exercise. See exerciseSteps.ts. */
export interface ExerciseStep {
  instruction: string;
  instructionByEnv?: Partial<Record<EnvId, string>>;
  hint: string;
  hintByEnv?: Partial<Record<EnvId, string>>;
  /** Done when the terminal shows the step's result: read the state, not only the command typed. */
  check: (ctx: ExerciseCheckContext) => boolean;
  /** A known mistake at this step, and the advice the terminal prints for it. */
  warn?: (ctx: ExerciseCheckContext) => string | undefined;
}

interface ExerciseBase {
  instruction: string;
  /** Per-environment instruction override — falls back to `instruction` if absent. */
  instructionByEnv?: Partial<Record<EnvId, string>>;
  hint: string;
  /** Per-environment hint override. */
  hintByEnv?: Partial<Record<EnvId, string>>;
  successMessage: string;
  /** Per-environment success message — falls back to `successMessage` if absent. */
  successMessageByEnv?: Partial<Record<EnvId, string>>;
  /**
   * Terminal state the exercise starts from (e.g. an initialised Git repository).
   * Absent = the default filesystem. See lessonSetup.ts.
   */
  setup?: LessonSetup;
  /**
   * A mission: each step states a goal and a lead, never the command. Every
   * command of the solution was taught in an earlier lesson (lessonFidelity
   * checks it). The last lesson of a module.
   */
  mission?: boolean;
  /** It runs a program only the browser has (Python): the server cannot replay it, and is not asked to. */
  browserOnly?: boolean;
}

/**
 * Either one command, accepted by `validate`, or several `steps`, each checked
 * on the terminal state (a merge in progress, a file without conflict markers).
 */
export type Exercise = ExerciseBase & (
  | {
      /** env is passed by LessonPage from EnvironmentContext. */
      validate: (command: string, env?: EnvId) => boolean;
      /**
       * The result itself, read on the terminal (exerciseResults.ts): accepts the
       * ways of reaching it that `validate` does not list, such as
       * `cd Documents` then `cat notes.txt`.
       */
      reached?: (ctx: ExerciseCheckContext) => boolean;
      /**
       * The result looks right but is not (a mode open to everyone, a name in the
       * wrong case): the exercise does not pass, and the terminal prints why.
       */
      refuse?: (ctx: ExerciseCheckContext) => string | undefined;
      steps?: never;
      restart?: never;
    }
  | {
      steps: ExerciseStep[];
      validate?: never;
      reached?: never;
      refuse?: never;
      /** The learner undid the work (`git merge --abort`): why the exercise starts over. */
      restart?: (ctx: ExerciseCheckContext) => string | undefined;
    }
);

export interface Lesson {
  id: string;
  title: string;
  description: string;
  blocks: ContentBlock[];
  exercise?: Exercise;
  /**
   * Added to a module that learners may already have finished. It shows as to
   * do, and never locks the next modules again (`isModuleEarned`).
   */
  addedLater?: true;
}

export interface Module {
  id: string;
  title: string;
  description: string;
  iconName: string;
  color: string;
  lessons: Lesson[];
  /** Pedagogical level (1-5). Populated from commandCatalogue. */
  level?: 1 | 2 | 3 | 4 | 5;
  /** Module IDs that must be completed before this one unlocks. */
  prerequisites?: string[];
  /** Module IDs that this module unlocks upon completion. */
  unlocks?: string[];
}

/**
 * The GitHub Actions lesson's workflow is neither at the root nor in
 * .github/workflows/ (renamed by `mv ci.yml .github/workflows` before the
 * folder existed, or deleted): no command brings it back.
 */
function workflowLost(state: TerminalState): string | undefined {
  const somewhere = ['ci.yml', '.github/workflows/ci.yml'].some((p) => repoFile(state, p) !== null || state.git?.head?.[p] !== undefined);
  return somewhere
    ? undefined
    : 'ci.yml n\'est plus à la racine ni dans .github/workflows/ (renommé ou supprimé). Cliquez sur « Réinitialiser » pour recommencer.';
}

export const curriculum: Module[] = [
  {
    id: 'navigation',
    title: 'Navigation',
    description: 'Maîtrise tes déplacements dans le système de fichiers',
    iconName: 'Compass',
    color: '#22c55e',
    level: 1,
    prerequisites: [],
    unlocks: ['fichiers', 'lecture', 'search'],
    lessons: [
      {
        id: 'orientation',
        title: "Comment demander de l'aide",
        description: "Apprenez à vous repérer dans n'importe quel terminal inconnu",
        blocks: [
          {
            type: 'text',
            content:
              "La première compétence du terminal n'est pas de mémoriser des commandes — c'est de savoir **comment trouver de l'aide** quand on est bloqué. Cette leçon vous donne les outils pour vous débrouiller seul dans n'importe quel environnement.",
          },
          {
            type: 'tip',
            content:
              'Pour taper une commande : cliquez (ou touchez l\'écran) dans le terminal (sur téléphone, ouvrez-le avec le bouton «\u00a0Terminal\u00a0»), écrivez-la, puis appuyez sur la touche **Entrée**. La réponse s\'affiche juste en dessous. Dans ce cours, `<commande>` veut dire « mettez ici le nom d\'une commande », sans les signes `<` et `>`.\n\nDans ce simulateur, tapez `help` à tout moment pour voir la liste des commandes disponibles. Tapez `help <commande>` pour obtenir les détails d\'une commande spécifique.',
          },
          {
            type: 'code',
            content: '$ help\nCommandes disponibles — Linux / bash:\n  pwd   ls   cd   mkdir ...\n\n$ help ls\nLS — ls [-la] [chemin]\nListe le contenu d\'un répertoire.',
            label: 'Dans ce simulateur',
            labelByEnv: {
              windows: 'Dans ce simulateur (PowerShell)',
              macos: 'Dans ce simulateur (zsh)',
            },
            contentByEnv: {
              windows:
                'PS> help\nCommandes disponibles — PowerShell / Windows:\n  Get-Location   Set-Location   Get-ChildItem ...\n\nPS> help Get-ChildItem\nNAME\n    Get-ChildItem\n\nSYNOPSIS\n    Liste ce que contient un dossier.',
              macos:
                '% help\nCommandes disponibles — macOS / zsh:\n  pwd   ls   cd   mkdir ...\n\n% help ls\nLS — ls [-la] [chemin]\nListe le contenu d\'un répertoire.',
            },
          },
          {
            type: 'info',
            content:
              'Dans un **vrai terminal Linux/macOS**, les outils d\'aide natifs sont :\n- `man <commande>` — manuel complet (q pour quitter)\n- `<commande> --help` — aide rapide\n- `whatis <commande>` — description en une ligne\n- `apropos <mot-clé>` — trouver une commande par description',
            contentByEnv: {
              macos:
                'Dans un **vrai terminal macOS**, les outils d\'aide natifs sont :\n- `man <commande>` — manuel complet (q pour quitter)\n- `<commande> --help` — souvent la syntaxe seulement : pour le détail, prenez `man`\n- `whatis <commande>` — description en une ligne\n- `apropos <mot-clé>` — trouver une commande par description',
              windows:
                'Dans un **vrai PowerShell**, les outils d\'aide natifs sont :\n- `Get-Help <commande>` — aide complète\n- `<commande> -?` — aide rapide\n- `Get-Command` — lister toutes les commandes disponibles\n- `Get-Member` — explorer les propriétés d\'un objet',
            },
          },
          {
            type: 'warning',
            content:
              "Mémoriser toutes les commandes n'est **pas** l'objectif. Les pros du terminal utilisent `man` et `--help` en permanence. L'important est de savoir où chercher.",
            contentByEnv: {
              windows:
                "Mémoriser toutes les commandes n'est **pas** l'objectif. Les pros du terminal utilisent `Get-Help` en permanence. L'important est de savoir où chercher.",
            },
          },
        ],
        exercise: {
          instruction: 'Vous arrivez devant un terminal inconnu. Trouvez, sans rien savoir par cœur, comment on y crée un dossier.',
          hint: 'Chaque étape dit le résultat à obtenir. La théorie montre la commande d\'aide avec un autre exemple.',
          steps: [
            {
              instruction: 'Affichez la liste de toutes les commandes que ce simulateur connaît.',
              hint: 'Un seul mot, le premier que montre la théorie : « aide », en anglais.',
              check: ({ command, env, lines }) => (env === 'windows' ? /^(help|get-command|gcm)$/i : /^help$/i).test(command.trim()) && !printedError(lines),
              warn: ({ command, lines }) =>
                /^(help|man|get-help)\s+\S/i.test(command.trim()) && !printedError(lines)
                  ? 'C\'est la fiche d\'une seule commande. Pour voir la liste, tapez le mot tout seul.'
                  : undefined,
            },
            {
              instruction: 'Dans cette liste, repérez la commande qui crée un répertoire, c\'est-à-dire un dossier. Affichez sa fiche d\'aide.',
              hint: 'Remontez dans la liste et cherchez « Crée un ou plusieurs répertoires ». Puis le même mot qu\'à l\'étape 1, un espace, et le nom trouvé.',
              check: ({ command, lines }) =>
                !printedError(lines) && /^((help|man|get-help)\s+(mkdir|md)|get-help\s+new-item|(mkdir|md)\s+(--help|-\?))$/i.test(command.trim()),
              warn: ({ command, lines }) =>
                /^(mkdir|md)\b/i.test(command.trim())
                  ? 'C\'est la bonne commande, mais vous venez de l\'essayer. Ici, demandez d\'abord son aide.'
                  : /^(help|man|get-help)\s+\S/i.test(command.trim()) && !printedError(lines)
                    ? 'Cette fiche parle d\'une autre commande. Relisez la liste : laquelle crée un répertoire ?'
                    : undefined,
            },
          ],
          successMessage:
            "Bravo ! Vous avez trouvé une commande que personne ne vous avait donnée. C'est ainsi que travaillent les pros : ils cherchent, ils ne récitent pas.",
        },
      },
      {
        id: 'pwd',
        title: 'pwd — Où suis-je ?',
        description: 'Affichez votre position exacte dans le système de fichiers',
        blocks: [
          {
            type: 'text',
            content:
              'La commande `pwd` (Print Working Directory) affiche le chemin absolu (l\'adresse complète) du répertoire dans lequel vous vous trouvez. C\'est votre boussole dans le terminal.',
            contentByEnv: {
              windows: 'La commande `pwd` (Print Working Directory) affiche le chemin absolu (l\'adresse complète) du répertoire dans lequel vous vous trouvez. C\'est votre boussole dans le terminal. Sous PowerShell, son vrai nom est `Get-Location` ; `pwd` et `gl` en sont des raccourcis.',
            },
          },
          {
            type: 'info',
            content:
              'Dans un système Unix/Linux, les fichiers sont organisés en arborescence. Chaque répertoire peut contenir des fichiers et d\'autres sous-répertoires.',
            contentByEnv: {
              windows: 'Sous Windows, les fichiers sont organisés en arborescence. Chaque répertoire peut contenir des fichiers et d\'autres sous-répertoires.',
            },
          },
          {
            type: 'code',
            content: '$ pwd\n/home/user',
            contentByEnv: {
              macos: '$ pwd\n/Users/user',
              windows: 'PS> cd projets\nPS> Get-Location\n\nPath\n----\nC:\\Users\\user\\projets',
            },
            label: 'Exemple',
          },
          {
            type: 'text',
            content:
              'Le chemin commence toujours par `/` (la racine du système), suivi des répertoires imbriqués séparés par des slashes. `/home/user` signifie : racine → home → user.',
            contentByEnv: {
              macos: 'Le chemin commence toujours par `/` (la racine du système), suivi des répertoires imbriqués séparés par des slashes. `/Users/user` signifie : racine → Users → user.',
              windows: 'Le chemin commence par la lettre du disque, suivie des répertoires imbriqués séparés par des barres inverses. PowerShell le range dans un petit tableau : `Path` (chemin) est le titre de la colonne. `C:\\Users\\user` signifie : disque C: → Users → user.',
            },
          },
          {
            type: 'tip',
            content: 'Utilisez `pwd` chaque fois que vous êtes perdu. C\'est votre repère absolu !',
          },
        ],
        exercise: {
          instruction: 'Vous venez d\'ouvrir un terminal. Où êtes-vous ? Faites-lui afficher le chemin de votre répertoire courant.',
          hint: 'Trois lettres : les initiales de Print Working Directory.',
          hintByEnv: { windows: 'PowerShell nomme ses commandes avec un verbe et un nom : ici, obtenir (Get) et l\'emplacement (Location), reliés par un tiret.' },
          validate: validatePwd,
          successMessage: 'Parfait ! Vous savez maintenant afficher votre répertoire courant.',
        },
      },
      {
        id: 'ls',
        title: 'ls — Lister les fichiers',
        description: 'Affichez le contenu d\'un répertoire',
        blocks: [
          {
            type: 'text',
            content:
              'La commande `ls` (list) affiche les fichiers et dossiers présents dans le répertoire courant. C\'est probablement la commande que vous utiliserez le plus souvent.',
          },
          {
            type: 'code',
            content: '$ ls\nDocuments  Downloads  projets',
            contentByEnv: {
              macos: '$ ls\nDesktop  Documents  Downloads  Library  Movies  Music  Pictures  Public  projets',
              windows: 'PS> Get-ChildItem\n\n    Directory: C:\\Users\\user\n\nMode                 LastWriteTime         Length Name\n----                 -------------         ------ ----\nd-r--           3/30/2026 10:00 AM                Contacts\nd-r--           3/30/2026 10:00 AM                Desktop\nd-r--           3/30/2026 10:00 AM                Documents\nd-r--           3/30/2026 10:00 AM                Downloads\nd-r--           3/30/2026 10:00 AM                Favorites\nd-r--           3/30/2026 10:00 AM                Links\nd-r--           3/30/2026 10:00 AM                Music\nd-r--           3/30/2026 10:00 AM                Pictures\nd----           3/30/2026 10:00 AM                projets\nd-r--           3/30/2026 10:00 AM                Saved Games\nd-r--           3/30/2026 10:00 AM                Searches\nd-r--           3/30/2026 10:00 AM                Videos',
            },
            label: 'ls simple',
            labelByEnv: { windows: 'Get-ChildItem (alias : ls, dir)' },
          },
          {
            type: 'text',
            content: 'Vous pouvez aussi lister le contenu d\'un autre répertoire en écrivant son chemin après la commande (on appelle cela un argument) :',
          },
          {
            type: 'code',
            content: '$ ls Documents\nnotes.txt  rapport.md',
            contentByEnv: {
              windows: 'PS> Get-ChildItem Documents\n\n    Directory: C:\\Users\\user\\Documents\n\nMode                 LastWriteTime         Length Name\n----                 -------------         ------ ----\n-a---           3/30/2026 10:00 AM            142 notes.txt\n-a---           3/30/2026 10:00 AM            179 rapport.md',
            },
            label: 'ls avec chemin',
            labelByEnv: { windows: 'Get-ChildItem avec chemin' },
          },
          {
            type: 'tip',
            content:
              'Sur la plupart des systèmes, `ls` colore les répertoires en bleu et les fichiers exécutables en vert pour les distinguer visuellement. Ce terminal fait pareil : un nom en bleu gras est un dossier. Sans couleur, `ls -F` ajoute un `/` après chaque dossier.',
            contentByEnv: {
              windows: 'PowerShell affiche un tableau : le mode (`d` pour un dossier, `a` pour un fichier), la date de modification, la taille en octets (`Length`) et le nom. Les dossiers viennent d\'abord, leur nom sur fond bleu. `ls` et `dir` sont des alias de `Get-ChildItem` : ils affichent le même tableau.',
            },
          },
        ],
        exercise: {
          instruction: 'Qu\'y a-t-il ici ? Listez le contenu du répertoire courant.',
          hint: 'La commande de la leçon, seule : sans chemin, elle regarde là où vous êtes.',
          hintByEnv: { windows: 'Le verbe Get, un tiret, puis ChildItem (« élément enfant »). Ses raccourcis marchent aussi.' },
          validate: validateLs,
          successMessage: 'Excellent ! Vous voyez maintenant le contenu de votre répertoire.',
        },
      },
      {
        id: 'ls-la',
        title: 'ls -la — Détails et fichiers cachés',
        description: 'Affichez tous les détails d\'un répertoire, y compris les fichiers cachés',
        blocks: [
          {
            type: 'text',
            content:
              '`ls` accepte des options (ou "flags") qui modifient son comportement. Les deux plus importantes sont `-l` (format long) et `-a` (afficher les cachés).',
            contentByEnv: {
              windows: '`Get-ChildItem` accepte des paramètres qui modifient son comportement. Il montre déjà les détails (un tableau) ; le paramètre important ici est `-Force`, qui affiche aussi les éléments cachés.',
            },
          },
          {
            type: 'code',
            content: '$ ls -l\ntotal 12\ndrwxr-xr-x 2 user user   4096 Mar 30 10:00 Documents\ndrwxr-xr-x 2 user user   4096 Mar 30 10:00 Downloads\ndrwxr-xr-x 3 user user   4096 Mar 30 10:00 projets',
            contentByEnv: {
              macos: '$ ls -l\ntotal 0\ndrwx------ 2 user staff     64 Mar 30 10:00 Desktop\ndrwx------ 4 user staff    128 Mar 30 10:00 Documents\ndrwx------ 2 user staff     64 Mar 30 10:00 Downloads\ndrwx------ 2 user staff     64 Mar 30 10:00 Library\ndrwx------ 2 user staff     64 Mar 30 10:00 Movies\ndrwx------ 2 user staff     64 Mar 30 10:00 Music\ndrwx------ 2 user staff     64 Mar 30 10:00 Pictures\ndrwxr-xr-x 2 user staff     64 Mar 30 10:00 Public\ndrwxr-xr-x 6 user staff    192 Mar 30 10:00 projets',
              windows: 'PS> Get-ChildItem\n\n    Directory: C:\\Users\\user\n\nMode                 LastWriteTime         Length Name\n----                 -------------         ------ ----\nd-r--           3/30/2026 10:00 AM                Contacts\nd-r--           3/30/2026 10:00 AM                Desktop\nd-r--           3/30/2026 10:00 AM                Documents\nd-r--           3/30/2026 10:00 AM                Downloads\nd-r--           3/30/2026 10:00 AM                Favorites\nd-r--           3/30/2026 10:00 AM                Links\nd-r--           3/30/2026 10:00 AM                Music\nd-r--           3/30/2026 10:00 AM                Pictures\nd----           3/30/2026 10:00 AM                projets\nd-r--           3/30/2026 10:00 AM                Saved Games\nd-r--           3/30/2026 10:00 AM                Searches\nd-r--           3/30/2026 10:00 AM                Videos',
            },
            label: 'ls -l (format long)',
            labelByEnv: { windows: 'Get-ChildItem (déjà détaillé)' },
          },
          {
            type: 'info',
            content:
              'Le format long montre : les permissions, le nombre de liens, le propriétaire, le groupe, la taille, la date de modification et le nom.',
            contentByEnv: {
              windows: 'Le tableau montre : le mode (`d` dossier, `a` fichier, `h` caché), la date de modification, la taille en octets (`Length`) et le nom.',
            },
          },
          {
            type: 'code',
            content: '$ ls -a\n.  ..  .bashrc  Documents  Downloads  .profile  projets  .zshrc',
            contentByEnv: {
              macos: '$ ls -a\n.  ..  .bashrc  .profile  .zshrc  Desktop  Documents  Downloads  Library  Movies  Music  Pictures  Public  projets',
              windows: 'PS> cd projets\n# Sans -Force, le dossier .git n\'apparaît pas\nPS> Get-ChildItem -Name\n.env\nREADME.md\nscript.sh\n\n# Avec -Force, il apparaît : h (caché) dans la colonne Mode\nPS> Get-ChildItem -Force\n\n    Directory: C:\\Users\\user\\projets\n\nMode                 LastWriteTime         Length Name\n----                 -------------         ------ ----\nd--h-           3/30/2026 10:00 AM                .git\n-a---           3/30/2026 10:00 AM            223 .env\n-a---           3/30/2026 10:00 AM            116 README.md\n-a---           3/30/2026 10:00 AM             67 script.sh',
            },
            label: 'ls -a (fichiers cachés)',
            labelByEnv: { windows: 'Get-ChildItem -Force (éléments cachés)' },
          },
          {
            type: 'text',
            content:
              'Les fichiers commençant par un `.` sont cachés. Vous pouvez combiner les flags : `ls -la` ou `ls -al` — les deux sont équivalents. Un dossier se nomme après les options : `ls -l Documents`.',
            contentByEnv: {
              windows: 'Sous Windows, un nom qui commence par un `.` n\'est pas caché : `.gitconfig` ou `.env` apparaissent sans `-Force`. Est caché ce qui porte l\'attribut « caché » (le `h` de la colonne Mode), comme le dossier `.git` que Git crée. Un dossier se nomme avant ou après le paramètre : `Get-ChildItem Documents -Force`.',
            },
          },
          {
            type: 'warning',
            content:
              'Les répertoires `.` (répertoire courant) et `..` (répertoire parent) apparaissent toujours avec `ls -a`. C\'est normal !',
            contentByEnv: {
              windows: '`ls -la` n\'existe pas en PowerShell : `ls` y est un alias de `Get-ChildItem`, qui répond « A parameter cannot be found that matches parameter name \'la\' ». Tapez `Get-ChildItem -Force`.',
            },
          },
        ],
        exercise: {
          instruction: 'Un collègue vous transmet son dossier `projets`. Avant de l\'envoyer plus loin, regardez tout ce qu\'il contient vraiment, en une seule commande : les détails de chaque fichier, et ce qui est caché.',
          instructionByEnv: { windows: 'Un collègue vous transmet son dossier `projets`. Avant de l\'envoyer plus loin, affichez tout ce qu\'il contient vraiment, éléments cachés compris.' },
          hint: 'Nommez le dossier après les options. Une option donne le format long, une autre montre les cachés. Un seul tiret suffit pour les deux lettres.',
          hintByEnv: { windows: 'Nommez le dossier, puis ajoutez un paramètre à la commande qui liste : le mot anglais pour « forcer ».' },
          setup: colleagueFolder,
          validate: validateLsLa,
          refuse: listsAnotherFolder,
          successMessage: 'Bravo ! Le dossier caché `.git` garde tout l\'historique d\'un projet, et `.env` contient souvent des mots de passe : à vérifier avant d\'envoyer un dossier à quelqu\'un.',
        },
      },
      {
        id: 'command-anatomy',
        title: 'Anatomie d\'une commande',
        description: 'Le modèle universel : commande, options et arguments',
        blocks: [
          {
            type: 'text',
            content:
              'Vous venez d\'utiliser `ls -la`. Derrière, il y a un modèle universel que partagent presque toutes les commandes du terminal. Le comprendre une fois, c\'est savoir lire n\'importe quelle commande.',
            contentByEnv: {
              windows: 'Vous venez d\'utiliser `Get-ChildItem -Force`. Derrière, il y a un modèle universel que partagent presque toutes les commandes du terminal. Le comprendre une fois, c\'est savoir lire n\'importe quelle commande.',
            },
          },
          {
            type: 'code',
            content: 'ls        -la           Documents\n│          │                │\ncommande   options       argument (sur quoi agir)',
            label: 'commande [options] [arguments]',
            contentByEnv: {
              windows: 'Get-ChildItem   -Force        Documents\n│                 │              │\ncommande          paramètre     argument (sur quoi agir)',
            },
          },
          {
            type: 'text',
            content:
              'Les options modifient le comportement de la commande. Il en existe deux écritures : la forme courte — un tiret + une lettre, comme `-l` ou `-a` — et la forme longue — deux tirets + un mot, comme `--all` ou `--format=long`. Beaucoup d\'outils acceptent les deux : `-a` et `--all` font la même chose. La forme longue est plus lisible (utile dans les scripts), la courte plus rapide à taper.',
            contentByEnv: {
              windows: 'En PowerShell, les options s\'appellent des paramètres et s\'écrivent en toutes lettres avec un seul tiret : `-Force`, `-Recurse`, `-Name`. Il n\'y a pas de forme courte d\'une seule lettre comme `-l` sous Linux/macOS.',
            },
          },
          {
            type: 'text',
            content:
              'Combiner les options courtes : `-la` est un raccourci pour `-l -a`. L\'ordre n\'a pas d\'importance — `-la` et `-al` sont identiques. La majuscule, elle, compte : avec `ls`, `-s` affiche la place occupée sur le disque, alors que `-S` classe du plus gros au plus petit (ajoutez `-l` pour voir les tailles).',
            contentByEnv: {
              windows: 'En PowerShell, on ne combine pas les paramètres en une seule lettre : on les liste séparément, par ex. `Get-ChildItem -Force -Recurse`.',
            },
          },
          {
            type: 'info',
            content:
              'Une option peut attendre une valeur. Exemples : `--sort=size` (trier par taille) ou `-u alice` (préciser un utilisateur). Ce n\'est plus un simple oui/non : la valeur fait partie de l\'option.',
            contentByEnv: {
              windows: 'Un paramètre peut attendre une valeur, écrite après lui : `-Filter *.txt` (seulement les fichiers texte) ou `-Path Documents` (quel dossier). Ce n\'est plus un simple oui/non : la valeur fait partie du paramètre.',
            },
          },
          {
            type: 'tip',
            content:
              'Pour découvrir les options d\'un outil, deux réflexes : `man <commande>` (le manuel complet) ou `<commande> --help` (l\'aide rapide) — comme vu dans la leçon « Comment demander de l\'aide ».',
            contentByEnv: {
              macos: 'Pour découvrir les options d\'un outil sur un Mac, le réflexe est `man <commande>` (le manuel complet), comme vu dans la leçon « Comment demander de l\'aide ». `<commande> --help` n\'y donne souvent que la syntaxe.',
              windows: 'En PowerShell, le réflexe est `Get-Help <commande>` (ex. `Get-Help Get-ChildItem`). L\'équivalent rapide est `<commande> -?`.',
            },
          },
          {
            type: 'code',
            content: '# Le manuel de la commande qui copie\nman cp',
            label: 'Ouvrir un manuel',
            contentByEnv: { windows: '# L\'aide de la commande qui copie\nGet-Help Copy-Item' },
          },
          {
            type: 'info',
            content:
              'Note de pro — le séparateur `--`. Tout ce qui suit `--` est traité comme un argument, et non plus comme une option. Pratique pour un nom qui commence par un tiret : `ls -- -photos` liste le dossier nommé `-photos` au lieu de lire `-photos` comme des options.',
            contentByEnv: {
              windows: 'Note de pro — un fichier dont le nom commence par un tiret serait pris pour un paramètre. Écrivez `.\\` devant : `Remove-Item .\\-brouillon.txt` supprime le fichier nommé `-brouillon.txt`.',
            },
          },
        ],
        exercise: {
          instruction: 'Votre disque se remplit : ouvrez le manuel qu\'il faut, puis classez des fichiers par taille.',
          instructionByEnv: { windows: 'Un collègue veut une simple liste de noms : trouvez dans l\'aide comment l\'obtenir, puis faites-le.' },
          hint: 'Chaque étape dit le résultat à obtenir. La théorie montre la commande d\'aide avec un autre exemple.',
          steps: [
            {
              instruction: 'Ouvrez le manuel de la commande qui liste un répertoire : c\'est là que sont décrites toutes ses options, dont le classement par taille.',
              instructionByEnv: { windows: 'Ouvrez l\'aide de la commande qui liste un dossier, pour y chercher le paramètre qui n\'affiche que les noms.' },
              hint: 'La théorie montre la commande qui ouvre un manuel. Ajoutez un espace, puis le nom de la commande à étudier.',
              hintByEnv: { windows: 'La théorie montre la commande qui ouvre une aide. Ajoutez un espace, puis le nom complet de la commande à étudier.' },
              check: (ctx) => stepAccepts(validateCommandAnatomy, ctx),
            },
            {
              instruction: 'Affichez le contenu de `Documents`, du plus gros fichier au plus petit.',
              instructionByEnv: { windows: 'Affichez les noms des fichiers de `Documents`, sans dates ni tailles.' },
              hint: 'Dans le manuel, cherchez ce qui parle de taille (size) : attention à la majuscule. Donnez aussi le nom du dossier.',
              hintByEnv: { windows: 'Dans l\'aide, parcourez les paramètres et cherchez celui qui parle des noms. Donnez aussi le nom du dossier.' },
              check: listsDocumentsAsAsked,
            },
          ],
          successMessage: 'Parfait ! Vous avez cherché une option dans le manuel parce que vous en aviez besoin : c\'est comme cela qu\'on lit n\'importe quelle commande.',
          successMessageByEnv: { windows: 'Parfait ! Vous avez cherché un paramètre dans l\'aide parce que vous en aviez besoin : c\'est comme cela qu\'on lit n\'importe quelle commande.' },
        },
      },
      {
        id: 'cd',
        title: 'cd — Se déplacer',
        description: 'Naviguez entre les répertoires du système de fichiers',
        blocks: [
          {
            type: 'text',
            content:
              'La commande `cd` (Change Directory) permet de changer de répertoire courant. C\'est le moyen de vous déplacer dans l\'arborescence du système.',
            contentByEnv: {
              windows: 'La commande `cd` (Change Directory) permet de changer de répertoire courant. C\'est le moyen de vous déplacer dans l\'arborescence du système. Sous PowerShell, `cd` est un raccourci de `Set-Location`.',
            },
          },
          {
            type: 'code',
            content: '$ cd Downloads\n$ pwd\n/home/user/Downloads',
            contentByEnv: {
              macos: '$ cd Downloads\n$ pwd\n/Users/user/Downloads',
              windows: 'PS> cd Downloads\nPS> Get-Location\n\nPath\n----\nC:\\Users\\user\\Downloads',
            },
            label: 'Chemin relatif',
          },
          {
            type: 'code',
            content: '$ cd /home/user/projets\n$ pwd\n/home/user/projets',
            contentByEnv: {
              macos: '$ cd /Users/user/projets\n$ pwd\n/Users/user/projets',
              windows: 'PS> cd C:\\Users\\user\\projets\nPS> Get-Location\n\nPath\n----\nC:\\Users\\user\\projets',
            },
            label: 'Chemin absolu',
          },
          {
            type: 'info',
            content:
              'Chemin relatif : relatif à votre position actuelle. Chemin absolu : commence par `/`, depuis la racine du système.',
            contentByEnv: {
              windows: 'Chemin relatif : relatif à votre position actuelle. Chemin absolu : commence par la lettre du disque, comme `C:\\`.',
            },
          },
          {
            type: 'warning',
            content:
              'Les majuscules comptent sous Linux. `cd Downloads` fonctionne, `cd downloads` répond `No such file or directory` : pour Linux, ce sont deux noms différents.',
            contentByEnv: {
              macos: 'Sur un Mac, `cd downloads` ouvre aussi `Downloads` : le disque ne tient pas compte des majuscules. Écrivez quand même le nom exact, car un serveur Linux, lui, répondrait `No such file or directory`.',
              windows: 'Windows ne tient pas compte des majuscules : `cd downloads` ouvre aussi `Downloads`. Écrivez quand même le nom exact, car un serveur Linux, lui, répondrait `No such file or directory`.',
            },
          },
          {
            type: 'code',
            content: '$ cd ..\n$ pwd\n/home\n\n$ cd ~\n$ pwd\n/home/user\n\n# cd - affiche le dossier où il vous ramène\n$ cd -\n/home\n$ pwd\n/home',
            contentByEnv: {
              macos: '$ cd ..\n$ pwd\n/Users\n\n$ cd ~\n$ pwd\n/Users/user\n\n# cd - affiche le dossier où il vous ramène\n$ cd -\n/Users\n$ pwd\n/Users',
              windows: 'PS> cd ..\nPS> Get-Location\n\nPath\n----\nC:\\Users\n\nPS> cd ~\nPS> Get-Location\n\nPath\n----\nC:\\Users\\user\n\n# cd - revient au répertoire précédent, sans rien afficher\nPS> cd -\nPS> Get-Location\n\nPath\n----\nC:\\Users',
            },
            label: 'Raccourcis utiles',
          },
          {
            type: 'tip',
            content:
              '`cd ..` remonte d\'un niveau. `cd ~` va dans votre dossier personnel. `cd -` revient au répertoire précédent.',
          },
          {
            type: 'info',
            content:
              'Deux touches pour taper moins, et sans faute :\n• `Tab` finit le nom à votre place. Tapez `cd Dow`, puis `Tab` : le terminal écrit `cd Downloads/`. Si plusieurs noms commencent pareil, il les montre (sur une vraie machine, appuyez deux fois) : ajoutez une lettre, puis `Tab`.\n• `↑` rappelle la commande d\'avant. Corrigez-la, puis `Entrée`.\nSi `Tab` n\'écrit rien et ne montre aucun nom, c\'est un indice : aucun nom d\'ici ne commence ainsi. Sur téléphone, `⇥` et `↑` sont dans la barre du terminal.',
            contentByEnv: {
              macos: 'Deux touches pour taper moins, et sans faute :\n• `Tab` finit le nom à votre place. Tapez `cd Dow`, puis `Tab` : le terminal écrit `cd Downloads/`. Si plusieurs noms commencent pareil, il les montre : ajoutez une lettre, puis `Tab`.\n• `↑` rappelle la commande d\'avant. Corrigez-la, puis `Entrée`.\nSi `Tab` n\'écrit rien et ne montre aucun nom, c\'est un indice : aucun nom d\'ici ne commence ainsi. Sur téléphone, `⇥` et `↑` sont dans la barre du terminal.',
              windows: 'Deux touches pour taper moins, et sans faute :\n• `Tab` finit le nom à votre place. Tapez `cd Dow`, puis `Tab` : le terminal écrit le nom entier, `Downloads`. Si plusieurs noms commencent pareil, une vraie machine les propose l\'un après l\'autre, à chaque `Tab` ; ici, le terminal les montre tous.\n• `↑` rappelle la commande d\'avant. Corrigez-la, puis `Entrée`.\nSi `Tab` n\'écrit rien et ne montre aucun nom, c\'est un indice : aucun nom d\'ici ne commence ainsi. Sur téléphone, `⇥` et `↑` sont dans la barre du terminal.',
            },
          },
        ],
        exercise: {
          instruction: 'Entrez dans le répertoire `Documents`.',
          hint: 'La commande de la leçon, une espace, puis le nom du répertoire où aller. Pas besoin du chemin complet : il est juste là.',
          validate: validateCd,
          reached: ({ state }) => inHomeDir(state, 'Documents'),
          successMessage: 'Parfait ! Vous savez maintenant vous déplacer dans le système de fichiers.',
        },
      },
      missionNavigation,
    ],
  },
  {
    id: 'fichiers',
    title: 'Fichiers & Dossiers',
    description: 'Crée, copie, déplace et supprime fichiers et répertoires',
    iconName: 'FolderOpen',
    color: '#3b82f6',
    level: 1,
    prerequisites: ['navigation'],
    unlocks: ['permissions', 'git', 'docker'],
    lessons: [
      {
        id: 'mkdir',
        title: 'mkdir — Créer des répertoires',
        description: 'Créez de nouveaux dossiers dans le système de fichiers',
        blocks: [
          {
            type: 'text',
            content:
              'La commande `mkdir` (Make Directory) crée un nouveau répertoire. Vous pouvez créer un ou plusieurs répertoires à la fois.',
            contentByEnv: {
              windows: 'La commande `mkdir` (Make Directory) crée un nouveau répertoire. Vous pouvez créer un ou plusieurs répertoires à la fois. Sous PowerShell, `mkdir` est une forme courte de `New-Item -ItemType Directory`.',
            },
          },
          {
            type: 'code',
            content: '$ mkdir mon-dossier\n$ ls\nDocuments  Downloads  mon-dossier  projets',
            contentByEnv: {
              macos: '$ mkdir mon-dossier\n$ ls\nDesktop  Documents  Downloads  Library  Movies  Music  Pictures  Public  mon-dossier  projets',
              windows: 'PS> mkdir mon-dossier\n# PowerShell affiche les détails du dossier créé\nPS> Get-ChildItem -Directory -Name\nContacts\nDesktop\nDocuments\nDownloads\nFavorites\nLinks\nmon-dossier\nMusic\nPictures\nprojets\nSaved Games\nSearches\nVideos',
            },
            label: 'Créer un répertoire',
          },
          {
            type: 'code',
            content: '$ mkdir -p projets/web/css\n$ ls projets/web\ncss',
            contentByEnv: {
              windows: 'PS> mkdir projets\\web\\css\n# PowerShell affiche les détails du dossier créé\nPS> Get-ChildItem projets\\web -Name\ncss',
            },
            label: 'Créer des répertoires imbriqués (-p)',
            labelByEnv: {
              windows: 'Créer des répertoires imbriqués',
            },
          },
          {
            type: 'info',
            content:
              'L\'option `-p` (parents) crée automatiquement tous les répertoires intermédiaires s\'ils n\'existent pas encore.',
            contentByEnv: {
              windows: 'Sous PowerShell, `mkdir` crée de lui-même tous les répertoires intermédiaires s\'ils n\'existent pas encore : aucune option à ajouter.',
            },
          },
          {
            type: 'tip',
            content:
              'Évitez les espaces dans les noms de fichiers et dossiers. Préférez les tirets `-` ou underscores `_`.',
          },
        ],
        exercise: {
          instruction: 'Créez un nouveau répertoire nommé `test`.',
          hint: 'La forme courte de « Make Directory », puis le nom à donner.',
          validate: validateMkdir,
          refuse: wrongCase('test'),
          reached: ({ state }) => homeDirExists(state, 'test'),
          successMessage: 'Super ! Vous avez créé votre premier répertoire.',
        },
      },
      {
        id: 'touch',
        title: 'touch — Créer des fichiers',
        description: 'Créez de nouveaux fichiers vides',
        blocks: [
          {
            type: 'text',
            content:
              'La commande `touch` crée un fichier vide s\'il n\'existe pas. Si le fichier existe déjà, elle met à jour sa date de modification.',
            contentByEnv: {
              windows: 'Sous PowerShell, `New-Item` (alias `ni`) crée un fichier vide. Si le fichier existe déjà, la commande affiche une erreur au lieu de l\'écraser. C\'est l\'équivalent de `touch` sous Linux et macOS.',
            },
          },
          {
            type: 'code',
            content: '$ touch fichier.txt\n$ ls\nDocuments  Downloads  fichier.txt  projets',
            contentByEnv: {
              macos: '$ touch fichier.txt\n$ ls\nDesktop  Documents  Downloads  Library  Movies  Music  Pictures  Public  fichier.txt  projets',
              windows: 'PS> New-Item fichier.txt\nPS> Get-ChildItem -Name -Filter *.txt\nfichier.txt',
            },
            label: 'Créer un fichier',
          },
          {
            type: 'code',
            content: '$ touch a.txt b.txt c.txt\n$ ls\na.txt  b.txt  c.txt  Documents  Downloads  projets',
            contentByEnv: {
              macos: '$ touch a.txt b.txt c.txt\n$ ls\nDesktop  Documents  Downloads  Library  Movies  Music  Pictures  Public  a.txt  b.txt  c.txt  projets',
              windows: 'PS> New-Item a.txt, b.txt, c.txt\nPS> Get-ChildItem -Name -Filter *.txt\na.txt\nb.txt\nc.txt',
            },
            label: 'Créer plusieurs fichiers',
          },
          {
            type: 'tip',
            content:
              'Pour créer un fichier avec du contenu, utilisez `echo "contenu" > fichier.txt` ou un éditeur de texte comme `nano`.',
            contentByEnv: {
              windows:
                'Pour créer un fichier avec du contenu, utilisez `echo "contenu" > fichier.txt`  ou un éditeur de texte comme le Bloc-notes : `notepad fichier.txt`. Sur un vrai PC, il s\'ouvre dans sa propre fenêtre ; ici, le fichier s\'ouvre dans l\'éditeur du terminal.',
            },
          },
        ],
        exercise: {
          instruction: 'Créez un fichier vide nommé `memo.txt`.',
          hint: 'La commande de la leçon, puis le nom du fichier à créer.',
          hintByEnv: { windows: 'Un verbe (New) et un nom (Item), reliés par un tiret, puis le nom du fichier à créer.' },
          validate: validateTouch,
          refuse: wrongCase('memo.txt'),
          reached: ({ state }) => homeFileContent(state, 'memo.txt')?.trim() === '',
          successMessage: 'Parfait ! Vous savez créer des fichiers depuis le terminal.',
        },
      },
      {
        id: 'cp',
        title: 'cp — Copier',
        description: 'Copiez des fichiers et des répertoires',
        blocks: [
          {
            type: 'text',
            content:
              'La commande `cp` (copy) copie un fichier vers une nouvelle destination. Le fichier source n\'est pas modifié.',
            contentByEnv: {
              windows: 'La commande `Copy-Item` (raccourcis : `cp`, `copy`) copie un fichier vers une nouvelle destination. Le fichier source n\'est pas modifié.',
            },
          },
          {
            type: 'code',
            content: '$ cp Documents/rapport.md Documents/rapport-backup.md\n$ ls Documents\nnotes.txt  rapport-backup.md  rapport.md',
            contentByEnv: {
              windows: 'PS> Copy-Item Documents\\rapport.md Documents\\rapport-backup.md\nPS> Get-ChildItem Documents -Name\nnotes.txt\nrapport-backup.md\nrapport.md',
            },
            label: 'Copier un fichier',
          },
          {
            type: 'code',
            content: '$ cp -r Documents documents-backup\n$ ls\nDocuments  documents-backup  Downloads  projets',
            contentByEnv: {
              macos: '$ cp -r Documents documents-backup\n$ ls\nDesktop  Documents  Downloads  Library  Movies  Music  Pictures  Public  documents-backup  projets',
              windows: 'PS> Copy-Item -Recurse Documents documents-backup\nPS> Get-ChildItem -Directory -Name\nContacts\nDesktop\nDocuments\ndocuments-backup\nDownloads\nFavorites\nLinks\nMusic\nPictures\nprojets\nSaved Games\nSearches\nVideos',
            },
            label: 'Copier un répertoire (-r)',
            labelByEnv: {
              windows: 'Copier un répertoire (-Recurse)',
            },
          },
          {
            type: 'warning',
            content:
              'Pour copier un répertoire, vous devez utiliser l\'option `-r` (récursif). Sans elle, `cp` échouera avec un message d\'erreur.',
            contentByEnv: {
              windows: 'Pour copier un répertoire avec son contenu, ajoutez `-Recurse`. Sans lui, `Copy-Item` crée un répertoire vide, sans rien dire.',
            },
          },
          {
            type: 'tip',
            content:
              'Vous pouvez aussi copier un fichier vers un répertoire : `cp fichier.txt dossier/` copiera le fichier dans ce dossier en conservant son nom.',
            contentByEnv: {
              windows: 'Vous pouvez aussi copier un fichier vers un répertoire : `Copy-Item fichier.txt dossier` copiera le fichier dans ce dossier en conservant son nom.',
            },
          },
        ],
        exercise: {
          instruction: 'Faites une copie de `Documents/notes.txt`. Elle doit s\'appeler `notes-copy.txt` et rester dans `Documents`.',
          hint: 'Deux chemins à donner : d\'abord le fichier à copier, ensuite celui de la copie, répertoire et nom compris.',
          validate: validateCp,
          refuse: wrongCase('notes-copy.txt'),
          reached: notesCopied,
          successMessage: 'Excellent ! Vous maîtrisez la copie de fichiers.',
        },
      },
      {
        id: 'mv',
        title: 'mv — Déplacer & Renommer',
        description: 'Déplacez ou renommez des fichiers et répertoires',
        blocks: [
          {
            type: 'text',
            content:
              'La commande `mv` (move) déplace un fichier ou un répertoire. Elle est aussi utilisée pour renommer des fichiers.',
            contentByEnv: {
              windows: 'La commande `Move-Item` (raccourcis : `mv`, `move`) déplace un fichier ou un répertoire. Elle est aussi utilisée pour renommer des fichiers.',
            },
          },
          {
            type: 'code',
            content: '$ mv Documents/notes.txt .\n$ ls\nDocuments  Downloads  notes.txt  projets',
            label: 'Déplacer un fichier',
            contentByEnv: {
              macos: '$ mv Documents/notes.txt .\n$ ls\nDesktop  Documents  Downloads  Library  Movies  Music  Pictures  Public  notes.txt  projets',
              windows: 'PS> Move-Item Documents\\notes.txt .\n# notes.txt est maintenant dans C:\\Users\\user (le point « . » = ici)',
            },
          },
          {
            type: 'code',
            content: '$ mv Documents/notes.txt Documents/mes-notes.txt\n$ ls Documents\nmes-notes.txt  rapport.md',
            label: 'Renommer un fichier',
            contentByEnv: {
              windows: 'PS> Move-Item Documents\\notes.txt Documents\\mes-notes.txt\n# Même dossier, nouveau nom : le fichier est renommé',
            },
          },
          {
            type: 'info',
            content:
              '`mv` déplace sans copier : le fichier original n\'existe plus à son emplacement d\'origine. Contrairement à `cp`, pas besoin de `-r` pour les répertoires.\n\nSi la destination est un dossier qui existe, le fichier y est rangé sous le même nom. Sinon, il prend ce nom : il est renommé. Depuis un dossier voisin, `..` remonte d\'un niveau : `../Documents` désigne le `Documents` d\'à côté.',
          },
          {
            type: 'warning',
            content:
              'Si le fichier de destination existe déjà, `mv` l\'écrasera sans avertissement. Faites attention !',
            contentByEnv: {
              windows: 'Si le fichier de destination existe déjà, `Move-Item` refuse et affiche une erreur. Le paramètre `-Force` le remplace, sans avertissement ni retour possible : vérifiez avant de l\'ajouter.',
            },
          },
        ],
        exercise: {
          instruction: 'Renommez `Documents/rapport.md` : il doit s\'appeler `rapport-final.md` et rester dans `Documents`.',
          hint: 'Renommer, c\'est déplacer vers un nouveau nom. Donnez l\'ancien chemin, puis le nouveau, répertoire compris.',
          validate: validateMv,
          refuse: wrongCase('rapport-final.md'),
          reached: reportRenamed,
          successMessage: 'Bravo ! Vous savez maintenant déplacer et renommer des fichiers.',
        },
      },
      {
        id: 'rm',
        title: 'rm — Supprimer',
        description: 'Supprimez des fichiers et des répertoires',
        blocks: [
          {
            type: 'text',
            content:
              'La commande `rm` (remove) supprime des fichiers. Attention : la suppression est définitive, il n\'y a pas de corbeille !',
            contentByEnv: {
              windows: 'La commande `Remove-Item` (raccourcis : `rm`, `del`) supprime des fichiers. Attention : la suppression est définitive, il n\'y a pas de corbeille !',
            },
          },
          {
            type: 'code',
            content: '$ touch brouillon.txt\n$ rm brouillon.txt\n$ ls\nDocuments  Downloads  projets',
            label: 'Supprimer un fichier',
            contentByEnv: {
              macos: '$ touch brouillon.txt\n$ rm brouillon.txt\n$ ls\nDesktop  Documents  Downloads  Library  Movies  Music  Pictures  Public  projets',
              windows: 'PS> New-Item brouillon.txt\n# PowerShell affiche les détails du fichier créé\nPS> Remove-Item brouillon.txt\n# Aucun message : le fichier est supprimé, sans passer par la corbeille',
            },
          },
          {
            type: 'code',
            content: '$ mkdir -p archives/2025\n$ rm -r archives\n$ ls\nDocuments  Downloads  projets',
            label: 'Supprimer un répertoire (-r)',
            labelByEnv: {
              windows: 'Supprimer un dossier (-Recurse)',
            },
            contentByEnv: {
              macos: '$ mkdir -p archives/2025\n$ rm -r archives\n$ ls\nDesktop  Documents  Downloads  Library  Movies  Music  Pictures  Public  projets',
              windows: 'PS> mkdir archives\\2025\n# PowerShell affiche les détails du dossier créé\nPS> Remove-Item -Recurse archives\n# Le dossier et tout son contenu sont supprimés',
            },
          },
          {
            type: 'warning',
            content:
              'La commande `rm -rf /` ou `rm -rf *` peut détruire votre système entier ! Ne l\'utilisez jamais sans être absolument certain de ce que vous faites.',
            contentByEnv: {
              windows:
                '`Remove-Item -Recurse -Force *` supprime tout le dossier courant, sans confirmation ni corbeille. Lancé depuis `C:\\` avec des droits d\'administrateur, il peut rendre Windows inutilisable. Ne l\'utilisez jamais sans être absolument certain de ce que vous faites.',
            },
          },
          {
            type: 'tip',
            content:
              'Utilisez `rm -i` pour demander une confirmation avant chaque suppression. C\'est une bonne habitude de sécurité.',
            contentByEnv: {
              windows:
                'Ajoutez `-Confirm` (`Remove-Item brouillon.txt -Confirm`) pour que PowerShell demande une confirmation avant de supprimer. C\'est une bonne habitude de sécurité.',
            },
          },
        ],
        exercise: {
          instruction: 'Supprimez `Documents/notes.txt`, et rien d\'autre.',
          hint: 'La commande qui supprime, puis le chemin du fichier. Pas d\'option : c\'est pour supprimer un dossier qu\'il en faut une.',
          hintByEnv: { windows: 'Un verbe (Remove) et un nom (Item), reliés par un tiret, puis le chemin du fichier.' },
          validate: validateRm,
          reached: onlyNotesDeleted,
          successMessage: 'Parfait ! Vous savez supprimer des fichiers. Utilisez cette commande avec précaution !',
        },
      },
      {
        id: 'arborescence',
        title: 'mkdir -p, cp -r, rmdir — Organiser ses dossiers',
        description: 'Créez une arborescence d\'un coup, copiez un dossier entier et supprimez sans risque les dossiers vides',
        blocks: [
          {
            type: 'text',
            content:
              'Ranger son ordinateur, c\'est surtout manipuler des dossiers entiers : créer `archives/2026` d\'un seul coup, copier tout un dossier pour le sauvegarder, puis supprimer les dossiers devenus vides. Trois commandes suffisent : `mkdir -p`, `cp -r` et `rmdir`.',
            contentByEnv: {
              windows:
                'Ranger son ordinateur, c\'est surtout manipuler des dossiers entiers : créer `archives\\2026` d\'un seul coup, copier tout un dossier pour le sauvegarder, puis supprimer les dossiers devenus vides. Sous PowerShell : `mkdir`, `Copy-Item -Recurse` et `Remove-Item`.',
            },
          },
          {
            type: 'code',
            content: '$ mkdir -p photos/2024 photos/2025\n$ ls photos\n2024  2025',
            label: 'Créer plusieurs dossiers imbriqués (-p)',
            contentByEnv: {
              windows: '# mkdir crée aussi les dossiers parents qui manquent ; la virgule sépare plusieurs chemins\nPS> mkdir photos\\2024, photos\\2025\n# PowerShell affiche les détails des dossiers créés\nPS> Get-ChildItem photos -Name\n2024\n2025',
            },
          },
          {
            type: 'code',
            content: '$ mkdir sauvegarde\n$ cp -r projets sauvegarde\n$ ls sauvegarde/projets\nREADME.md  script.sh',
            label: 'Copier un dossier avec tout son contenu (-r)',
            labelByEnv: { windows: 'Copier un dossier avec tout son contenu (-Recurse)' },
            contentByEnv: {
              windows: 'PS> mkdir sauvegarde\n# PowerShell affiche les détails du dossier créé\nPS> Copy-Item -Recurse projets sauvegarde\nPS> Get-ChildItem sauvegarde\\projets -Name\n.env\nREADME.md\nscript.sh',
            },
          },
          {
            type: 'code',
            content: '$ mkdir brouillons\n$ rmdir brouillons\n$ rmdir Documents\nrmdir: failed to remove \'Documents\': Directory not empty',
            label: 'rmdir — supprimer un dossier vide, et seulement vide',
            labelByEnv: { windows: 'Remove-Item — un dossier vide part sans question' },
            contentByEnv: {
              macos: '$ mkdir brouillons\n$ rmdir brouillons\n$ rmdir Documents\nrmdir: Documents: Directory not empty',
              windows: 'PS> mkdir brouillons\nPS> Remove-Item brouillons\n# brouillons était vide : supprimé sans question\nPS> Remove-Item Documents\n# Documents contient des fichiers : PowerShell demande d\'abord une confirmation',
            },
          },
          {
            type: 'info',
            content:
              '`rmdir` refuse de supprimer un dossier qui contient encore quelque chose. C\'est voulu : c\'est le filet de sécurité de la commande. Pour un dossier plein, il faut `rm -r`, qui supprime tout, sans corbeille.',
            contentByEnv: {
              windows:
                'Un dossier vide part sans question. Pour un dossier plein, PowerShell demande une confirmation, sauf avec `-Recurse`, qui supprime tout, sans corbeille. Prenez l\'habitude de regarder le contenu avec `Get-ChildItem` avant.',
            },
          },
          {
            type: 'warning',
            content:
              'Sans `-r`, `cp` refuse de copier un dossier : il affiche une erreur et ne copie rien. Avec `-r`, il copie le dossier ET tout ce qu\'il contient, sous-dossiers compris.',
            contentByEnv: {
              windows:
                'Sans `-Recurse`, `Copy-Item` copie le dossier… vide, sans rien dire. Vérifiez toujours le résultat avec `Get-ChildItem`.',
            },
          },
          {
            type: 'tip',
            content:
              'Avant de supprimer un dossier, listez-le : `ls dossier`. Si vous comptiez le trouver vide, `rmdir` vous protège ; si vous savez qu\'il est plein, relisez deux fois votre `rm -r`.',
            contentByEnv: {
              windows:
                'Avant de supprimer un dossier, listez-le : `Get-ChildItem dossier`. Ajoutez `-WhatIf` à `Remove-Item` pour voir ce qui serait supprimé, sans rien supprimer.',
            },
          },
        ],
        exercise: {
          instruction: 'Préparez une sauvegarde : créez `archives/2026`, copiez-y tout le dossier `Documents`, puis supprimez le dossier vide `temporaire`.',
          instructionByEnv: { windows: 'Préparez une sauvegarde : créez `archives\\2026`, copiez-y tout le dossier `Documents`, puis supprimez le dossier vide `temporaire`.' },
          hint: 'Chaque étape dit le résultat à obtenir. La théorie montre la commande avec un autre exemple : à vous de l\'adapter.',
          setup: emptyFolder,
          steps: [
            {
              instruction: 'Créez `archives/2026` en une seule commande. Attention : `archives` n\'existe pas encore.',
              instructionByEnv: { windows: 'Créez `archives\\2026` en une seule commande. Attention : `archives` n\'existe pas encore.' },
              hint: 'Une option de `mkdir` crée aussi les parents qui manquent.',
              hintByEnv: { windows: 'PowerShell crée tout seul les parents qui manquent : donnez le chemin complet à la commande qui crée un dossier.' },
              check: ({ state }) => homeDirExists(state, 'archives', '2026'),
            },
            {
              instruction: 'Copiez tout le dossier `Documents` dans `archives/2026`, avec ses fichiers.',
              instructionByEnv: { windows: 'Copiez tout le dossier `Documents` dans `archives\\2026`, avec ses fichiers.' },
              hint: 'Pour un dossier, la copie demande une option. Ensuite, ce que vous copiez, puis l\'endroit où le mettre.',
              check: ({ state }) => homeFileContent(state, 'archives', '2026', 'Documents', 'notes.txt') !== undefined && homeFileContent(state, 'Documents', 'notes.txt') !== undefined,
              warn: ({ state }) => {
                if (!homeDirExists(state, 'Documents')) return DOCUMENTS_GONE;
                if (homeDirExists(state, 'archives', '2026', 'Documents') && homeFileContent(state, 'archives', '2026', 'Documents', 'notes.txt') === undefined) {
                  return 'Le dossier copié est vide : il manque l\'option de copie récursive (`-r`, ou `-Recurse` sous PowerShell). Relancez la copie avec elle.';
                }
                return undefined;
              },
            },
            {
              instruction: 'Le dossier `temporaire` est vide : supprimez-le.',
              hint: 'Une commande ne supprime que les dossiers vides : c\'est la plus sûre ici.',
              hintByEnv: { windows: 'La commande qui supprime un fichier supprime aussi un dossier vide, sans option.' },
              check: ({ state }) => !homeDirExists(state, 'temporaire') && homeFileContent(state, 'Documents', 'notes.txt') !== undefined,
              warn: ({ state }) => (homeFileContent(state, 'Documents', 'notes.txt') === undefined ? DOCUMENTS_GONE : undefined),
            },
          ],
          successMessage: 'Vous savez organiser une arborescence : créer d\'un coup, copier un dossier entier et supprimer prudemment les dossiers vides.',
        },
      },
      espaceDisque,
      tar,
      zip,
      {
        id: 'find',
        title: 'find — Retrouver un fichier',
        description: 'Fouillez un dossier et tous ses sous-dossiers par nom, par type ou par taille',
        blocks: [
          {
            type: 'text',
            content:
              '`ls` montre un seul dossier. `find` descend dans tous les sous-dossiers et affiche chaque chemin qui correspond à vos critères. La forme est toujours la même : d\'abord l\'endroit où chercher, puis les critères. Le point `.` veut dire « ici, et tout ce qu\'il y a dessous ».',
            contentByEnv: {
              windows:
                '`Get-ChildItem` seul montre un seul dossier. Avec `-Recurse`, il descend dans tous les sous-dossiers ; `-Filter` garde les noms qui correspondent, et `-Name` affiche les chemins seuls, sans le tableau. Sur Linux et macOS, la même recherche s\'écrit `find`.',
            },
          },
          {
            type: 'code',
            content: '$ find . -name \'*.txt\' | sort\n./Documents/notes.txt\n$ find . -iname \'readme*\'\n./projets/README.md',
            label: 'Chercher par nom (-name, -iname)',
            labelByEnv: { windows: 'Chercher par nom (-Filter)' },
            contentByEnv: {
              windows: 'PS> Get-ChildItem -Recurse -Filter *.txt -Name\nDocuments\\notes.txt\n# Sous Windows, les majuscules ne comptent pas\nPS> Get-ChildItem -Recurse -Filter readme* -Name\nprojets\\README.md',
            },
          },
          {
            type: 'code',
            content: '$ find projets -type d\nprojets\n$ find projets -type f | sort\nprojets/.env\nprojets/README.md\nprojets/script.sh',
            label: 'Chercher par type : d = dossier, f = fichier',
            labelByEnv: { windows: 'Seulement les dossiers (-Directory) ou les fichiers (-File)' },
            contentByEnv: {
              windows: 'PS> mkdir projets\\web\\css\nPS> Get-ChildItem projets -Recurse -Directory -Name\nweb\nweb\\css\nPS> Get-ChildItem projets -Recurse -File -Name\n.env\nREADME.md\nscript.sh',
            },
          },
          {
            type: 'info',
            content:
              'Les critères se combinent : `find . -type f -name \'*.txt\'` ne garde que les fichiers texte. Autres critères utiles : `-size +1M` (plus d\'un mégaoctet), `-maxdepth 1` (ne pas descendre), `-empty` (vide). `find` affiche les chemins dans l\'ordre du disque : ajoutez `| sort` pour une liste triée.',
            contentByEnv: {
              windows:
                'Les paramètres se combinent : `Get-ChildItem -Recurse -File -Filter *.txt` ne garde que les fichiers texte. `-Depth 1` limite la descente. Sans `-Name`, vous obtenez le tableau complet, avec la taille (`Length`) et la date de chaque fichier.',
            },
          },
          {
            type: 'warning',
            content:
              'Mettez le motif entre apostrophes : `find . -name \'*.txt\'`. Sans elles, le shell remplace `*.txt` par les fichiers `.txt` du dossier courant AVANT de lancer `find`, et la recherche ne porte plus sur le bon motif.',
            contentByEnv: {
              windows:
                'PowerShell ne remplace pas `*.md` avant de lancer la commande : c\'est `-Filter` qui l\'interprète. Les apostrophes restent utiles dès qu\'un nom contient une espace : `-Filter \'mes notes*\'`.',
            },
          },
          {
            type: 'tip',
            content:
              'Pour chercher dans tout le système, partez de `/` et cachez les erreurs des dossiers interdits : `find / -name \'sshd_config\' 2>/dev/null`. C\'est aussi le premier réflexe d\'un audit de sécurité : retrouver les fichiers `.env` ou les clés oubliés.',
            contentByEnv: {
              windows:
                'Pour fouiller un disque entier sans être noyé sous les erreurs d\'accès : `Get-ChildItem C:\\ -Recurse -Filter hosts -ErrorAction SilentlyContinue`. C\'est aussi le premier réflexe d\'un audit de sécurité : retrouver les fichiers `.env` ou les clés oubliés.',
            },
          },
        ],
        exercise: {
          instruction: 'Fouillez votre dossier personnel : retrouvez les fichiers Markdown, listez les dossiers, puis débusquez un fichier `.env` oublié.',
          hint: 'Chaque étape dit le résultat à obtenir. La théorie montre la commande avec un autre exemple : à vous de l\'adapter.',
          steps: [
            {
              instruction: 'Retrouvez tous les fichiers `.md`, ici et dans tous les sous-dossiers.',
              hint: 'D\'abord l\'endroit où chercher (le point), puis le critère du nom. L\'étoile remplace le début du nom.',
              hintByEnv: { windows: 'Trois paramètres : un pour descendre dans les sous-dossiers, un pour filtrer les noms, un pour n\'afficher que les chemins.' },
              check: ({ lines }) => foundPath(lines, 'Documents', 'rapport.md') && foundPath(lines, 'projets', 'README.md') && !printed(lines).includes('notes.txt'),
            },
            {
              instruction: 'Listez maintenant tous les dossiers, et rien que les dossiers.',
              hint: 'Cherchez par type au lieu du nom : une lettre désigne les dossiers.',
              hintByEnv: { windows: 'Un paramètre ne garde que les dossiers. Continuez à descendre partout.' },
              check: ({ command, lines }) => /-type\s+d\b|-directory\b/i.test(command) && !printedError(lines) && printed(lines).includes('Downloads'),
            },
            {
              instruction: 'Un fichier `.env` (des mots de passe, en vrai) traîne quelque part : retrouvez-le.',
              hint: 'Comme à la première étape, avec le nom exact du fichier.',
              check: ({ lines }) => foundPath(lines, 'projets', '.env') && !printed(lines).includes('README.md'),
            },
          ],
          successMessage: 'Vous savez retrouver n\'importe quel fichier, même enfoui trois dossiers plus bas. Gardez le réflexe : un `.env` qui traîne, c\'est la première chose qu\'un attaquant cherche.',
        },
      },
      {
        id: 'mission-fichiers',
        title: 'Mission — Ranger le dossier Téléchargements',
        description: 'Sans commande donnée : triez factures, photos et notes, puis faites le ménage',
        blocks: [
          {
            type: 'text',
            content:
              'Dernière leçon du module, et cette fois personne ne vous donne la commande. Le dossier `Downloads` est en vrac : deux factures, deux photos, des notes de réunion et un vieux dossier vide. Vous avez tout vu dans ce module : à vous de jouer.',
          },
          {
            type: 'code',
            content: '$ ls Downloads\nancien  facture-fevrier.pdf  facture-janvier.pdf  notes-reunion.txt  photo-chat.jpg  photo-plage.jpg',
            label: 'Le point de départ',
            contentByEnv: {
              windows: 'PS> Get-ChildItem Downloads -Name\nancien\nfacture-fevrier.pdf\nfacture-janvier.pdf\nnotes-reunion.txt\nphoto-chat.jpg\nphoto-plage.jpg',
            },
          },
          {
            type: 'info',
            content:
              'Le joker `*` remplace n\'importe quelle suite de caractères : `*.pdf` désigne tous les fichiers qui finissent par `.pdf`. Une seule commande peut donc déplacer plusieurs fichiers d\'un coup, à condition que la destination soit un dossier.',
          },
          {
            type: 'tip',
            content:
              'Avancez par petites vérifications : après chaque commande, un `ls` montre où vous en êtes. Les erreurs ne cassent rien : si un fichier disparaît pour de bon, « Réinitialiser » remet le dossier de départ.',
            contentByEnv: {
              windows:
                'Avancez par petites vérifications : après chaque commande, un `Get-ChildItem` montre où vous en êtes. Les erreurs ne cassent rien : si un fichier disparaît pour de bon, « Réinitialiser » remet le dossier de départ.',
            },
          },
        ],
        exercise: {
          instruction: 'Rangez `Downloads` : un dossier `factures` pour les PDF, un dossier `photos` pour les JPG, les notes dans `Documents`, et plus de dossier vide. Aucune commande n\'est donnée.',
          hint: 'Chaque étape donne une piste, pas la commande.',
          mission: true,
          setup: messyDownloads,
          steps: [
            {
              instruction: 'Dans `Downloads`, créez deux dossiers : `factures` et `photos`.',
              hint: 'Une seule commande de création de dossier accepte plusieurs noms à la suite.',
              hintByEnv: { windows: 'mkdir accepte plusieurs chemins séparés par une virgule.' },
              check: ({ state }) => homeDirExists(state, 'Downloads', 'factures') && homeDirExists(state, 'Downloads', 'photos'),
              warn: ({ state }) => missionLost(state),
            },
            {
              instruction: 'Déplacez les deux factures (`.pdf`) dans `factures`, en une seule commande.',
              hint: 'Le joker `*.pdf` désigne tous les PDF du dossier, et la commande qui déplace sert aussi à renommer.',
              hintByEnv: { windows: 'Le joker `*.pdf` désigne tous les PDF du dossier ; l\'équivalent de mv s\'appelle Move-Item.' },
              check: ({ state }) => sortedInto(state, 'factures'),
              warn: ({ state }) => missionLost(state) ?? (copiedInto(state, 'factures') ? MISSION_COPIED : undefined),
            },
            {
              instruction: 'Au tour des photos : les deux `.jpg` vont dans `photos`.',
              hint: 'Même commande, autre joker.',
              check: ({ state }) => sortedInto(state, 'photos'),
              warn: ({ state }) => missionLost(state) ?? (copiedInto(state, 'photos') ? MISSION_COPIED : undefined),
            },
            {
              instruction: 'Rangez `notes-reunion.txt` dans le dossier `Documents`.',
              hint: 'Même verbe que pour les factures, vers un autre dossier. Depuis `Downloads`, `..` remonte d\'un niveau.',
              check: ({ state }) => homeFileContent(state, 'Documents', 'notes-reunion.txt') !== undefined && homeFileContent(state, 'Downloads', 'notes-reunion.txt') === undefined,
              warn: ({ state }) => missionLost(state),
            },
            {
              instruction: 'Supprimez le dossier vide `ancien`, sans toucher au reste.',
              hint: 'Une commande ne supprime QUE les dossiers vides : c\'est la plus sûre ici.',
              hintByEnv: { windows: 'Un dossier vide part sans question avec la commande qui supprime.' },
              check: ({ state }) => !homeDirExists(state, 'Downloads', 'ancien') && sortedInto(state, 'factures') && sortedInto(state, 'photos'),
              warn: ({ state }) => missionLost(state),
            },
            {
              instruction: 'Vérifiez le résultat : affichez en une commande tous les fichiers de `Downloads`, sous-dossiers compris.',
              hint: 'La commande de la leçon précédente fouille un dossier et tout ce qu\'il y a dessous.',
              hintByEnv: { windows: 'Get-ChildItem sait descendre dans les sous-dossiers, et -Name garde les chemins seuls.' },
              check: ({ lines }) => foundPath(lines, 'factures', 'facture-janvier.pdf') && foundPath(lines, 'photos', 'photo-chat.jpg'),
              warn: ({ state }) => missionLost(state),
            },
          ],
          successMessage: 'Mission accomplie : un dossier rangé, rien de perdu, et tout vérifié. C\'est exactement ce qu\'on fait au travail avec un serveur en désordre.',
        },
      },
    ],
  },
  {
    id: 'lecture',
    title: 'Lecture de fichiers',
    description: 'Affiche, recherche et analyse le contenu des fichiers',
    iconName: 'FileText',
    color: '#a855f7',
    level: 1,
    prerequisites: ['navigation', 'fichiers'],
    unlocks: ['search', 'logs', 'ssh_vps'],
    lessons: [
      {
        id: 'cat',
        title: 'cat — Afficher le contenu',
        description: 'Lisez et affichez le contenu d\'un fichier',
        blocks: [
          {
            type: 'text',
            content:
              'La commande `cat` (concatenate) affiche le contenu d\'un ou plusieurs fichiers dans le terminal. C\'est la façon la plus simple de lire un fichier.',
            contentByEnv: {
              windows: 'La commande `Get-Content` (raccourcis : `gc`, `cat`) affiche le contenu d\'un ou plusieurs fichiers dans le terminal. C\'est la façon la plus simple de lire un fichier.',
            },
          },
          {
            type: 'code',
            content: '$ cat Documents/rapport.md\n# Rapport Mensuel\n\n## Introduction\nCe rapport résume les activités du mois.\n\n## Section 1\nLes objectifs ont été atteints à 95%.\n\n## Conclusion\nExcellent travail de l\'équipe.',
            contentByEnv: {
              windows: 'PS> Get-Content Documents\\rapport.md\n# Rapport Mensuel\n\n## Introduction\nCe rapport résume les activités du mois.\n\n## Section 1\nLes objectifs ont été atteints à 95%.\n\n## Conclusion\nExcellent travail de l\'équipe.',
            },
            label: 'Afficher un fichier',
          },
          {
            type: 'code',
            content: '$ cat Documents/rapport.md projets/README.md\n# Affiche rapport.md, puis README.md juste en dessous, sans séparation',
            contentByEnv: {
              windows: 'PS> Get-Content Documents\\rapport.md, projets\\README.md\n# Affiche rapport.md, puis README.md juste en dessous, sans séparation',
            },
            label: 'Concaténer plusieurs fichiers',
          },
          {
            type: 'tip',
            content:
              '`cat` est idéal pour les petits fichiers. Un long fichier défile d\'un coup : la leçon suivante montre `less`, qui le lit page par page.',
            contentByEnv: {
              windows: '`Get-Content` est idéal pour les petits fichiers. Un long fichier défile d\'un coup : la leçon suivante montre `more`, qui le lit écran par écran.',
            },
          },
        ],
        exercise: {
          instruction: 'Que contient `Documents/notes.txt` ? Affichez tout le fichier.',
          hint: 'La commande de la leçon, puis le chemin du fichier, répertoire compris.',
          hintByEnv: { windows: 'Un verbe (Get) et un nom (Content), reliés par un tiret, puis le chemin du fichier.' },
          validate: validateCat,
          reached: showsWholeFile('Documents', 'notes.txt'),
          successMessage: 'Parfait ! Vous pouvez maintenant lire le contenu des fichiers.',
        },
      },
      lireLong,
      {
        id: 'head-tail',
        title: 'head & tail — Début et fin',
        description: 'Affichez le début ou la fin d\'un fichier',
        blocks: [
          {
            type: 'text',
            content:
              '`head` affiche les premières lignes d\'un fichier et `tail` affiche les dernières. Très utile pour les gros fichiers de logs.',
            contentByEnv: {
              windows: 'Sous PowerShell, `Get-Content` lit un fichier, et deux options choisissent la partie à afficher : `-TotalCount` pour les premières lignes, `-Tail` pour les dernières. Ce sont les équivalents de `head` et `tail`, très utiles pour les gros fichiers de logs.',
            },
          },
          {
            type: 'code',
            content: '$ head Documents/rapport.md\n# Rapport Mensuel\n\n## Introduction\nCe rapport résume les activités du mois.\n\n## Section 1\nLes objectifs ont été atteints à 95%.\n\n## Conclusion\nExcellent travail de l\'équipe.',
            contentByEnv: {
              windows: 'PS> Get-Content Documents/rapport.md -TotalCount 4\n# Rapport Mensuel\n\n## Introduction\nCe rapport résume les activités du mois.',
            },
            labelByEnv: { windows: '-TotalCount (premières lignes)' },
            label: 'head (10 premières lignes par défaut)',
          },
          {
            type: 'code',
            content: '$ head -n 2 Documents/notes.txt\nMes notes importantes\nTâches du jour:',
            contentByEnv: {
              windows: 'PS> Get-Content Documents/notes.txt | Select-Object -First 2\nMes notes importantes\nTâches du jour:',
            },
            labelByEnv: { windows: 'Select-Object -First (la même chose avec un pipe)' },
            label: 'head -n (nombre de lignes)',
          },
          {
            type: 'code',
            content: '$ tail -n 2 Documents/rapport.md\n## Conclusion\nExcellent travail de l\'équipe.',
            contentByEnv: {
              windows: 'PS> Get-Content Documents/rapport.md -Tail 2\n## Conclusion\nExcellent travail de l\'équipe.',
            },
            labelByEnv: { windows: '-Tail (dernières lignes)' },
            label: 'tail -n (dernières lignes)',
          },
          {
            type: 'info',
            content:
              '`tail -f fichier.log` suit un fichier en temps réel — très utile pour surveiller des logs de serveur.',
            contentByEnv: {
              windows: '`Get-Content fichier.log -Wait` suit un fichier en temps réel : très utile pour surveiller des logs de serveur. `Ctrl+C` arrête le suivi.',
            },
          },
        ],
        exercise: {
          instruction: 'Affichez seulement les 3 premières lignes de `Documents/rapport.md`.',
          hint: 'Sans option, la commande du début de fichier montre 10 lignes. Une option suivie d\'un nombre change ça.',
          hintByEnv: { windows: 'Deux chemins possibles : l\'option de `Get-Content` pour les premières lignes, ou un pipe vers `Select-Object`.' },
          validate: validateHeadTail,
          reached: showsFirstLines(3, 'Documents', 'rapport.md'),
          successMessage: 'Excellent ! Vous maîtrisez la lecture partielle de fichiers.',
        },
      },
      {
        id: 'grep',
        title: 'grep — Rechercher dans les fichiers',
        description: 'Trouvez des mots et patterns dans vos fichiers',
        blocks: [
          {
            type: 'text',
            content:
              '`grep` (Global Regular Expression Print) recherche un motif (pattern) dans un fichier et affiche toutes les lignes contenant ce motif.',
            contentByEnv: {
              windows: 'Sous PowerShell, `Select-String` (alias `sls`) recherche un motif (pattern) dans un fichier et affiche toutes les lignes contenant ce motif. C\'est l\'équivalent de `grep`.',
            },
          },
          {
            type: 'code',
            content: '$ grep "notes" Documents/notes.txt\nMes notes importantes',
            contentByEnv: {
              windows: 'PS> Select-String "notes" Documents/notes.txt\nDocuments\\notes.txt:1:Mes notes importantes',
            },
            label: 'Recherche simple',
          },
          {
            type: 'code',
            content: '$ grep -n "Section" Documents/rapport.md\n6:## Section 1',
            contentByEnv: {
              windows: 'PS> Select-String "Section" Documents/rapport.md\nDocuments\\rapport.md:6:## Section 1',
            },
            labelByEnv: { windows: 'Le résultat donne le fichier et le numéro de ligne' },
            label: 'grep -n (avec numéros de lignes)',
          },
          {
            type: 'code',
            content: '$ grep -i "rapport" Documents/rapport.md\n# Rapport Mensuel\nCe rapport résume les activités du mois.',
            contentByEnv: {
              windows: 'PS> Select-String "mensuel" Documents/rapport.md\nDocuments\\rapport.md:1:# Rapport Mensuel\n\nPS> Select-String "Mensuel" Documents/rapport.md -CaseSensitive\nDocuments\\rapport.md:1:# Rapport Mensuel',
            },
            labelByEnv: { windows: 'Majuscules ignorées par défaut, sauf avec -CaseSensitive' },
            label: 'grep -i (insensible à la casse)',
          },
          {
            type: 'tip',
            content:
              'Vous pouvez utiliser des expressions régulières avec grep pour des recherches très puissantes : `grep "^#" fichier.md` trouve toutes les lignes commençant par #.',
            contentByEnv: {
              windows: 'Vous pouvez utiliser des expressions régulières avec `Select-String` pour des recherches très puissantes : `Select-String "^#" fichier.md` trouve toutes les lignes commençant par #.',
            },
          },
        ],
        exercise: {
          instruction: 'Dans `Documents/notes.txt`, n\'affichez que les lignes qui contiennent le mot `important`.',
          hint: 'Le mot cherché vient d\'abord, le fichier ensuite.',
          validate: validateGrep,
          reached: showsImportantLines,
          successMessage: 'Bravo ! La recherche dans les fichiers est l\'un des outils les plus puissants du terminal.',
        },
      },
      {
        id: 'wc',
        title: 'wc — Compter le contenu',
        description: 'Comptez les lignes, mots et caractères d\'un fichier',
        blocks: [
          {
            type: 'text',
            content:
              '`wc` (Word Count) compte les lignes, les mots et les octets d\'un fichier. Très utile pour analyser la taille du contenu.',
            contentByEnv: {
              windows: 'Sous PowerShell, `Measure-Object` compte les lignes, les mots et les caractères de ce qu\'il reçoit par le pipe. C\'est l\'équivalent de `wc` (Word Count).',
            },
          },
          {
            type: 'code',
            content: '$ wc Documents/notes.txt\n  6  22 143 Documents/notes.txt',
            contentByEnv: {
              windows: 'PS> Get-Content Documents/notes.txt | Measure-Object -Line -Word -Character\n\nLines Words Characters Property\n----- ----- ---------- --------\n    6    22        135',
            },
            labelByEnv: { windows: 'Measure-Object (lignes, mots, caractères)' },
            label: 'wc complet (lignes mots octets)',
          },
          {
            type: 'code',
            content: '$ wc -l Documents/notes.txt\n6 Documents/notes.txt\n\n$ wc -w Documents/notes.txt\n22 Documents/notes.txt\n\n$ wc -c Documents/notes.txt\n143 Documents/notes.txt',
            contentByEnv: {
              windows: 'PS> (Get-Content Documents/notes.txt).Count\n6',
            },
            labelByEnv: { windows: '(…).Count (seulement le nombre de lignes)' },
            label: 'Options -l (lignes) -w (mots) -c (octets)',
          },
          {
            type: 'tip',
            content:
              'Combinez `wc` avec un pipe : `ls | wc -l` compte le nombre de fichiers dans un répertoire.',
            contentByEnv: {
              windows: '`(Get-ChildItem).Count` compte le nombre d\'éléments dans un répertoire, comme `ls | wc -l` sous Linux et macOS. Attention : `Measure-Object -Line` saute les lignes vides, `.Count` les compte.',
            },
          },
        ],
        exercise: {
          instruction: 'Combien de lignes contient `Documents/rapport.md` ? Faites-les compter par le terminal, et rien que les lignes.',
          instructionByEnv: { windows: 'Combien de lignes contient `Documents/rapport.md`, lignes vides comprises ? Faites-les compter par le terminal, et rien que les lignes.' },
          hint: 'La commande compte trois choses. Une option d\'une lettre ne garde que les lignes (lines, en anglais).',
          hintByEnv: { windows: 'Lisez le fichier entre parenthèses, puis demandez combien il y a d\'éléments.' },
          validate: validateWc,
          reached: countsReportLines,
          refuse: skipsBlankLines,
          successMessage: 'Parfait ! Vous savez analyser la taille d\'un fichier.',
        },
      },
      trier,
      compter,
      decouper,
      comparer,
      missionLecture,
    ],
  },
  {
    id: 'permissions',
    title: 'Permissions',
    description: 'Contrôle l\'accès aux fichiers et répertoires',
    iconName: 'Shield',
    color: '#f59e0b',
    level: 2,
    prerequisites: ['navigation', 'fichiers', 'lecture'],
    unlocks: ['shell_scripts', 'ssh_vps', 'docker', 'security_basics'],
    lessons: [
      {
        id: 'comprendre-permissions',
        title: 'Comprendre les permissions',
        description: 'Décryptez le système de permissions Unix',
        blocks: [
          {
            type: 'text',
            content:
              'Une même machine sert à plusieurs comptes : vous, un collègue, un serveur web… Les **permissions** disent, pour chaque fichier, qui peut le lire, le modifier ou le lancer. On les voit avec `ls -l`.',
            contentByEnv: {
              windows: 'Un même PC sert à plusieurs comptes. Sous Windows, chaque fichier porte une liste de contrôle d\'accès (ACL, Access Control List) : elle dit qui peut le lire, le modifier ou le lancer. On la lit avec `icacls`.',
            },
          },
          {
            type: 'code',
            content: '$ ls -l\ntotal 12\ndrwxr-xr-x 2 user user   4096 Mar 30 10:00 Documents\ndrwxr-xr-x 2 user user   4096 Mar 30 10:00 Downloads\ndrwxr-xr-x 2 user user   4096 Mar 30 10:00 projets\n\n$ ls -l Documents/notes.txt\n-rw-r--r-- 1 user user    143 Mar 30 10:00 Documents/notes.txt',
            contentByEnv: {
              macos: '$ ls -l\ntotal 0\ndrwx------ 2 user staff     64 Mar 30 10:00 Desktop\ndrwx------ 4 user staff    128 Mar 30 10:00 Documents\ndrwx------ 2 user staff     64 Mar 30 10:00 Downloads\ndrwx------ 2 user staff     64 Mar 30 10:00 Library\ndrwx------ 2 user staff     64 Mar 30 10:00 Movies\ndrwx------ 2 user staff     64 Mar 30 10:00 Music\ndrwx------ 2 user staff     64 Mar 30 10:00 Pictures\ndrwxr-xr-x 2 user staff     64 Mar 30 10:00 Public\ndrwxr-xr-x 5 user staff    160 Mar 30 10:00 projets\n\n$ ls -l Documents/notes.txt\n-rw-r--r-- 1 user staff    143 Mar 30 10:00 Documents/notes.txt',
              windows: 'PS> icacls projets/script.sh\nprojets/script.sh NT AUTHORITY\\SYSTEM:(I)(F)\n                  BUILTIN\\Administrators:(I)(F)\n                  TERMINAL-LAB\\user:(I)(F)\n\nSuccessfully processed 1 files; Failed processing 0 files',
            },
            label: 'Affichage des permissions',
          },
          {
            type: 'info',
            content:
              'Le premier caractère dit ce que c\'est : `-` un fichier, `d` un dossier. Ensuite viennent trois groupes de trois lettres : le propriétaire, le groupe, les autres. Sur un fichier :\n• `r` (read) : le lire.\n• `w` (write) : modifier son contenu.\n• `x` (execute) : le lancer, si c\'est un programme ou un script.\n• `-` : ce droit est refusé.\nSur un dossier, ces lettres ont un autre sens : `x`, par exemple, permet d\'y entrer. C\'est le sujet de la leçon « Les droits sur un dossier ».',
            contentByEnv: {
              windows: 'Chaque ligne donne un compte ou un groupe, puis ses droits :\n• `(R)` : lire. `(RX)` : lire et lancer.\n• `(M)` : en plus, modifier et supprimer.\n• `(F)` : contrôle total, y compris changer les droits.\n• `(I)` : droit reçu du dossier parent.\nQui sont ces comptes ? `SYSTEM` est Windows lui-même, `Administrators` les administrateurs, `Users` tous les comptes du PC.',
            },
          },
          {
            type: 'code',
            content: '-  rw-  r--  r--\n│   │    │    └── Autres : lecture seule\n│   │    └─────── Groupe : lecture seule  \n│   └──────────── Propriétaire : lecture + écriture\n└──────────────── Type : fichier',
            contentByEnv: {
              windows: 'TERMINAL-LAB\\user:(I)(F)\n│            │     │  └── Droit : contrôle total (F)\n│            │     └───── Hérité (I) du dossier parent\n│            └─────────── Compte : user\n└──────────────────────── Nom du PC : TERMINAL-LAB',
            },
            label: 'Décomposition',
          },
          {
            type: 'text',
            content:
              '**Quelles lettres vous concernent ?** Le système se pose ces questions dans l\'ordre, et s\'arrête au premier oui :\n1. Êtes-vous le propriétaire du fichier ? Alors les trois premières lettres.\n2. Sinon, faites-vous partie de son groupe ? Alors les trois du milieu.\n3. Sinon, vous êtes « les autres » : les trois dernières.\nUn seul groupe de lettres compte, jamais deux à la fois. Le compte `root`, l\'administrateur, peut tout lire et tout modifier.',
            contentByEnv: {
              windows: '**Quelles lignes vous concernent ?** Votre compte a ses droits, plus ceux de tous les groupes dont il fait partie. Ils s\'additionnent : avec `(R)` à votre nom et `(M)` pour votre groupe, vous pouvez modifier. Aucune ligne ne vous concerne ? Vous n\'avez aucun droit. Une exception : un refus posé sur le fichier (`DENY`) passe avant les autorisations.',
            },
          },
          {
            type: 'code',
            content:
              '$ ls -l /etc/shadow\n-rw-r----- 1 root shadow    164 Mar 30 10:00 /etc/shadow\n\n$ groups\nuser sudo\n\n$ cat /etc/shadow\ncat: /etc/shadow: Permission denied\n# Vous n\'êtes ni root, ni membre du groupe shadow : pour vous, c\'est ---',
            contentByEnv: {
              macos: '$ ls -l Documents/notes.txt\n-rw-r--r-- 1 user staff    143 Mar 30 10:00 Documents/notes.txt\n\n$ whoami\nuser\n# Le propriétaire est user, et c\'est vous : pour vous, c\'est rw-\n\n$ groups\nstaff admin\n# r-- vaut pour les autres comptes du groupe staff, s\'ils peuvent entrer dans Documents',
              windows: 'PS> whoami\nterminal-lab\\user\n\nPS> icacls Documents/notes.txt\nDocuments/notes.txt NT AUTHORITY\\SYSTEM:(I)(F)\n                    BUILTIN\\Administrators:(I)(F)\n                    TERMINAL-LAB\\user:(I)(F)\n\nSuccessfully processed 1 files; Failed processing 0 files\n# Une ligne à votre nom, avec (F) : vous pouvez tout faire\n# Aucune ligne pour un autre compte du PC : il ne peut pas ouvrir ce fichier',
            },
            label: 'Exemple : qui suis-je pour ce fichier ?',
          },
          {
            type: 'tip',
            content:
              'Vous verrez aussi ces droits écrits avec trois chiffres, comme `644` ou `755` : un chiffre par groupe de lettres. La leçon suivante montre le calcul.',
            contentByEnv: {
              windows: 'Linux et macOS notent les droits autrement, avec trois groupes de lettres : `rwxr-xr-x`. Vous croiserez cette écriture sur les serveurs.',
            },
          },
        ],
        exercise: {
          instruction: 'Qui a le droit de lire et de modifier ce qui se trouve ici ? Affichez les permissions de tout le contenu du répertoire courant.',
          instructionByEnv: { windows: 'Qui a accès au fichier `Documents/notes.txt` ? Affichez la liste de ses droits.' },
          hint: 'La commande qui liste un répertoire, avec l\'option du format long.',
          hintByEnv: { windows: 'La commande de la théorie, suivie du chemin d\'un autre fichier.' },
          validate: validateComprendrePermissions,
          reached: (ctx) => listsHereInFull(ctx) || readsRights('Documents/notes.txt')(ctx),
          successMessage: 'Vous voyez maintenant les permissions de chaque fichier !',
        },
      },
      {
        id: 'chmod',
        title: 'chmod — Modifier les permissions',
        description: 'Changez les droits d\'accès sur vos fichiers',
        blocks: [
          {
            type: 'text',
            content:
              '`chmod` (change mode) modifie les droits d\'un fichier qui vous appartient. Il y a deux façons de les écrire : avec des **lettres**, pour changer un seul droit, ou avec des **chiffres**, pour les fixer tous d\'un coup.',
            contentByEnv: {
              windows: 'Deux réglages de Windows se confondent souvent :\n• Les **droits d\'un fichier**, avec `icacls` : qui peut le lire, le modifier, le supprimer.\n• La **politique d\'exécution**, avec `Set-ExecutionPolicy` : PowerShell accepte-t-il de lancer des scripts ? Ce n\'est pas un droit sur un fichier. C\'est un garde-fou contre le script lancé par erreur.',
            },
          },
          {
            type: 'code',
            content:
              '$ chmod +x outil.sh    # ajouter exécution à tous\n$ chmod u+x outil.sh   # ajouter exécution au propriétaire\n$ chmod o-r Documents/notes.txt # retirer lecture aux autres',
            contentByEnv: {
              windows: 'PS> icacls Documents\\notes.txt /grant "user:(R)"\n# Accorder la lecture à un compte\nPS> icacls Documents\\notes.txt /deny "Guests:(W)"\n# Refuser l\'écriture au groupe des invités\nPS> icacls Documents\\notes.txt /reset\n# Revenir aux droits reçus du dossier parent',
            },
            label: 'Avec des lettres (Linux/macOS)',
            labelByEnv: {
              windows: 'icacls — modifier les droits d\'accès',
            },
          },
          {
            type: 'info',
            content:
              'Une écriture avec des lettres se lit de gauche à droite, « qui, quoi faire, quel droit » :\n• Qui : `u` le propriétaire (user), `g` le groupe, `o` les autres (others), `a` tout le monde (all).\n• Quoi faire : `+` ajouter, `-` retirer, `=` fixer exactement.\n• Quel droit : `r`, `w` ou `x`.\nSans la première lettre, `+x` vaut en général pour tout le monde ; `a+x` le garantit.',
            contentByEnv: {
              windows: 'Une commande `icacls` se lit de gauche à droite : le fichier, l\'action, puis le compte et son droit, entre guillemets.\n• `/grant` accorde. Le droit s\'**ajoute** à ceux que le compte a déjà : pour en donner moins, retirez d\'abord le compte.\n• `/remove` retire le compte de la liste. Une ligne marquée `(I)` ne part pas ainsi : elle vient du dossier parent, et c\'est là qu\'on la retire.\n• `/deny` refuse.\n• `/reset` efface vos réglages et revient aux droits du dossier parent.\nUn refus passe avant une autorisation : préférez retirer un droit plutôt que refuser.',
            },
          },
          {
            type: 'text',
            content:
              '**Avec des chiffres**, chaque droit a une valeur : `r` vaut **4**, `w` vaut **2**, `x` vaut **1**, et un droit absent vaut **0**. On additionne pour chaque groupe de lettres. Trois groupes donnent trois chiffres, toujours dans le même ordre : vous, le groupe, les autres.',
            contentByEnv: {
              windows: 'La politique d\'exécution a plusieurs valeurs :\n• `Restricted` : aucun script. C\'est le réglage d\'un Windows neuf.\n• `RemoteSigned` : vos scripts passent. Un script téléchargé doit porter la signature d\'un éditeur de confiance. C\'est le bon choix pour la plupart des gens.\n• `Bypass` : tout passe, sans question. À éviter.',
            },
          },
          {
            type: 'code',
            content:
              'rw-          r--          ---\n4+2+0 = 6    4+0+0 = 4    0+0+0 = 0\n\nrw-r-----  =  640\n\n# Dans l\'autre sens :\n# 5, c\'est 4+1, donc r-x\n# Il n\'y a qu\'une façon d\'y arriver',
            contentByEnv: {
              windows: 'PS> Get-ExecutionPolicy\nRestricted\n\nPS> Set-ExecutionPolicy -Scope Process RemoteSigned\n# -Scope : pour qui ?\n# Process : cette fenêtre, jusqu\'à sa fermeture\n# CurrentUser : votre compte, même après un redémarrage\n# LocalMachine : tout le PC, réservé à l\'administrateur',
            },
            label: 'Le calcul, pas à pas',
            labelByEnv: {
              windows: 'Autoriser les scripts, et pour qui',
            },
          },
          {
            type: 'code',
            content:
              '# 644  rw-r--r--  fichier ordinaire\n# 600  rw-------  secret, pour vous seul\n# 755  rwxr-xr-x  script pour tous\n# 700  rwx------  script pour vous seul\n\n$ chmod 600 Documents/notes.txt\n$ ls -l Documents/notes.txt\n-rw------- 1 user user    143 Mar 30 10:00 Documents/notes.txt',
            contentByEnv: {
              macos: '# 644  rw-r--r--  fichier ordinaire\n# 600  rw-------  secret, pour vous seul\n# 755  rwxr-xr-x  script pour tous\n# 700  rwx------  script pour vous seul\n\n$ chmod 600 Documents/notes.txt\n$ ls -l Documents/notes.txt\n-rw------- 1 user staff    143 Mar 30 10:00 Documents/notes.txt',
              windows: 'PS> icacls Documents\\notes.txt /grant "Guests:(R)"\nprocessed file: Documents\\notes.txt\nSuccessfully processed 1 files; Failed processing 0 files\n\nPS> icacls Documents\\notes.txt\nDocuments\\notes.txt BUILTIN\\Guests:(R)\n                    NT AUTHORITY\\SYSTEM:(I)(F)\n                    BUILTIN\\Administrators:(I)(F)\n                    TERMINAL-LAB\\user:(I)(F)\n\nSuccessfully processed 1 files; Failed processing 0 files\n# La nouvelle ligne n\'a pas de (I) : ce droit est posé ici, il n\'est pas hérité',
            },
            label: 'Les quatre modes à connaître, et un essai',
            labelByEnv: {
              windows: 'Accorder un droit, puis vérifier',
            },
          },
          {
            type: 'warning',
            content:
              'Donnez le droit qui manque, à celui à qui il manque, et rien de plus. Un fichier qui contient un mot de passe se règle en `600` : vous seul pouvez le lire.',
            contentByEnv: {
              windows: 'Donnez le droit qui manque, à celui à qui il manque, et rien de plus. Ne donnez jamais le contrôle total `(F)` à `Everyone`, c\'est-à-dire à tout le monde. Un fichier `.env`, qui contient des mots de passe, ne doit être lisible que par votre compte.',
            },
          },
        ],
        exercise: {
          instruction: 'Le script `projets/script.sh` refuse de se lancer : il lui manque le droit d\'exécution. Donnez-le-lui.',
          instructionByEnv: { windows: 'Un PC neuf refuse tous les scripts PowerShell. Autorisez les vôtres, pour votre compte seulement, sans ouvrir la porte aux scripts téléchargés et non signés.' },
          hint: 'La commande de la leçon, un plus suivi de la lettre du droit d\'exécuter, puis le chemin du script.',
          hintByEnv: { windows: 'La théorie le fait pour une seule fenêtre. Gardez la même politique, et changez la portée.' },
          validate: validateChmod,
          refuse: openedToAll,
          reached: ({ env, state }) => env !== 'windows' && homeFileMode(state, 'projets', 'script.sh')?.[3] === 'x',
          setup: scriptNotExecutable,
          successMessage: 'Super ! Vous maîtrisez les permissions d\'exécution.',
        },
      },
      droitsDossiers,
      {
        id: 'sudo',
        title: 'sudo — Élévation de privilèges',
        description: 'Exécutez des commandes avec les droits administrateur',
        blocks: [
          {
            type: 'text',
            content:
              '`sudo` (Super User Do) permet d\'exécuter une commande avec les droits root (administrateur système). C\'est le mécanisme de principe du moindre privilège : vous travaillez normalement en utilisateur, et n\'élevez vos droits que quand c\'est nécessaire. Pour savoir quel compte exécute vos commandes, demandez-le à `whoami` (« qui suis-je ? »).',
            contentByEnv: {
              windows:
                'Sur Windows, l\'équivalent est "Exécuter en tant qu\'administrateur". En PowerShell, on utilise `Start-Process` avec `-Verb RunAs`, ou on ouvre directement un terminal administrateur. Pour savoir quel compte exécute vos commandes, demandez-le à `whoami` (« qui suis-je ? »).',
            },
          },
          {
            type: 'code',
            content: '$ sudo apt update\n[sudo] password for user: ****\nHit:1 http://archive.ubuntu.com/ubuntu noble InRelease\n...\n\n$ sudo -i          # ouvrir un shell root\n$ sudo -l          # lister les commandes autorisées\n$ sudo !!          # relancer la dernière commande en sudo',
            label: 'sudo — exemples courants (Linux)',
            labelByEnv: { macos: 'sudo — exemples courants', windows: 'Ouvrir un programme en administrateur' },
            contentByEnv: {
              macos: '$ sudo launchctl kickstart -k system/com.openssh.sshd\nPassword:\n\n$ sudo -i          # ouvrir un shell root\n$ sudo dscacheutil -flushcache  # vider le cache DNS\n$ sudo -l          # lister les commandes autorisées',
              windows: 'PS> Start-Process powershell -Verb RunAs\n# Ouvre une nouvelle fenêtre PowerShell administrateur\n\nPS> Start-Process notepad -ArgumentList "C:\\Windows\\System32\\drivers\\etc\\hosts" -Verb RunAs\n# Ouvrir un fichier système avec droits admin',
            },
          },
          {
            type: 'tip',
            content:
              '`sudo` demande d\'abord votre mot de passe : tapez-le, puis Entrée. Pendant la frappe, l\'écran reste muet, ou n\'affiche que des étoiles sur les Ubuntu les plus récents. Ce n\'est pas un blocage.',
            contentByEnv: {
              macos:
                '`sudo` demande d\'abord votre mot de passe : tapez-le, puis Entrée. Pendant la frappe, l\'écran reste muet. Ce n\'est pas un blocage.',
              windows:
                'Windows ne demande rien dans le terminal : il ouvre une fenêtre à part. Depuis un compte sans droits d\'administrateur, il faut y saisir le mot de passe d\'un administrateur.',
            },
          },
          {
            type: 'warning',
            content:
              'Ne faites jamais `sudo rm -rf /` ou toute commande `sudo` venant d\'internet sans comprendre exactement ce qu\'elle fait. Avec les droits root, une erreur peut détruire votre système.',
            contentByEnv: {
              windows:
                'En mode administrateur Windows, soyez prudent avec les commandes modifiant le registre ou les fichiers système. Créez un point de restauration avant toute opération risquée.',
            },
          },
          {
            type: 'info',
            content:
              'La configuration de sudo se trouve dans `/etc/sudoers` (éditable avec `visudo`). Elle définit qui peut exécuter quoi avec sudo. Sur Ubuntu, les membres du groupe `sudo` ont accès complet.',
            contentByEnv: {
              macos:
                'La configuration de sudo se trouve dans `/etc/sudoers` (éditable avec `visudo`). Elle définit qui peut exécuter quoi avec sudo. Sur un Mac, les comptes administrateurs y ont un accès complet : ce sont les membres du groupe `admin`.',
              windows:
                'Un compte **administrateur** ne travaille pas avec tous ses droits : Windows demande une confirmation avant chaque action sensible. C\'est le **contrôle de compte d\'utilisateur** (UAC). Lisez toujours le nom du programme avant de répondre « Oui ».',
            },
          },
          {
            type: 'code',
            content: '$ sudo -l\n[sudo] password for user: ****\nMatching Defaults entries for user on terminal-lab:\n    env_reset, mail_badpass,\n    secure_path=/usr/local/sbin\\:/usr/local/bin\\:/usr/sbin\\:/usr/bin\\:/sbin\\:/bin\\:/snap/bin,\n    use_pty\n\nUser user may run the following commands on terminal-lab:\n    (ALL : ALL) ALL',
            label: 'sudo -l — ce que votre compte a le droit de faire',
            contentByEnv: {
              macos: '$ sudo -l\nPassword:\n# Les « Defaults » affichés diffèrent sur un Mac ; la fin se lit pareil :\nUser user may run the following commands on terminal-lab:\n    (ALL : ALL) ALL',
              windows: '# Windows n\'a pas de sudo -l. Pour voir ce que votre compte peut faire :\n#   whoami /groups   montre si vous êtes membre de Administrators\n#   whoami /priv     liste les privilèges de votre session',
            },
            labelByEnv: {
              windows: 'Les droits de votre compte (Windows)',
            },
          },
          {
            type: 'text',
            content:
              'Lisez la dernière ligne de `sudo -l` de gauche à droite : `(ALL : ALL)` signifie « en tant que n\'importe quel utilisateur et n\'importe quel groupe », et le dernier `ALL` « n\'importe quelle commande ». Votre compte est donc administrateur complet. Sur un serveur bien réglé, un compte de service n\'a qu\'une ou deux commandes précises, par exemple `(root) /usr/bin/systemctl restart nginx`.',
            contentByEnv: {
              windows:
                'Sous Windows, un compte membre du groupe `Administrators` peut tout faire après la confirmation de l\'UAC. Un compte de service bien réglé n\'a que les privilèges dont il a besoin.',
            },
          },
          {
            type: 'warning',
            content:
              '**Le regard de l\'attaquant.** `sudo -l` est l\'une des premières commandes d\'un testeur d\'intrusion qui vient d\'obtenir un compte. Une ligne comme `(root) NOPASSWD: /usr/bin/find` est une faille : `find` sait lancer d\'autres commandes, donc ce compte peut lancer n\'importe quoi en root, sans mot de passe. Côté défense, on n\'autorise en `sudo` que des commandes qui ne savent ni ouvrir un shell, ni lancer un autre programme, ni écrire un fichier choisi par l\'utilisateur.',
            contentByEnv: {
              windows:
                '**Le regard de l\'attaquant.** Sur un compte qu\'il vient d\'obtenir, un testeur d\'intrusion regarde d\'abord `whoami /priv` : certains privilèges, comme `SeImpersonatePrivilege`, suffisent souvent à devenir `SYSTEM`. Côté défense, on ne donne à un compte de service que les privilèges dont il a besoin.',
            },
          },
          {
            type: 'tip',
            content:
              'Principe de sécurité fondamental : **Moindre privilège**. N\'accordez que les droits strictement nécessaires. Un processus compromis avec les droits d\'administrateur peut tout détruire, un processus utilisateur est limité à vos fichiers.',
          },
        ],
        exercise: {
          instruction: 'Quel compte exécute vos commandes ? Affichez-le, puis recommencez avec les droits d\'administrateur. La réponse change : c\'est la deuxième commande qui valide l\'exercice.',
          instructionByEnv: { windows: 'Quel compte exécute vos commandes dans cette fenêtre ? Affichez son nom.' },
          hint: 'La commande qui répond à « qui suis-je ? ». La deuxième fois, mettez devant elle celle de la leçon.',
          hintByEnv: { windows: 'Trois mots anglais collés, sans espace : « qui suis-je ? ».' },
          validate: validateSudo,
          successMessage: 'Bien ! Vous comprenez maintenant le principe d\'élévation de privilèges.',
        },
      },
      {
        id: 'chown',
        title: 'chown — Propriété des fichiers',
        description: 'Modifiez le propriétaire et le groupe d\'un fichier',
        blocks: [
          {
            type: 'text',
            content:
              'Chaque fichier Unix appartient à un utilisateur et un groupe. `chown` (Change Owner) permet de modifier cette propriété. Seul root (ou `sudo`) peut changer le propriétaire d\'un fichier.',
            contentByEnv: {
              windows:
                'Sur Windows, la propriété d\'un fichier est gérée par le système NTFS. `icacls` gère les permissions mais `takeown` permet de prendre possession d\'un fichier.',
            },
          },
          {
            type: 'code',
            content: '$ ls -l Documents/notes.txt\n-rw-r--r-- 1 user user    143 Mar 30 10:00 Documents/notes.txt\n#             ↑    ↑\n#          proprio  groupe\n\n$ chown alice Documents/notes.txt\nchown: changing ownership of \'Documents/notes.txt\': Operation not permitted\n# Sans sudo, impossible de donner un fichier à quelqu\'un d\'autre\n\n$ sudo chown alice Documents/notes.txt\n$ sudo chown alice:devs Documents/notes.txt\n$ sudo chown :devs Documents/notes.txt   # changer seulement le groupe\n\n$ ls -l Documents/notes.txt\n-rw-r--r-- 1 alice devs    143 Mar 30 10:00 Documents/notes.txt',
            label: 'chown — changer propriétaire (Linux/macOS)',
            contentByEnv: {
              macos: '$ ls -l Documents/notes.txt\n-rw-r--r-- 1 user staff    143 Mar 30 10:00 Documents/notes.txt\n#             ↑    ↑\n#          proprio  groupe\n\n$ chown alice Documents/notes.txt\nchown: Documents/notes.txt: Operation not permitted\n# Sans sudo, impossible de donner un fichier à quelqu\'un d\'autre\n\n$ sudo chown alice Documents/notes.txt\n$ sudo chown alice:devs Documents/notes.txt\n$ sudo chown :devs Documents/notes.txt   # changer seulement le groupe\n\n$ ls -l Documents/notes.txt\n-rw-r--r-- 1 alice devs    143 Mar 30 10:00 Documents/notes.txt',
              windows: 'PS> Get-Acl Documents\\notes.txt | Select-Object Owner\nOwner\n-----\nDESKTOP-ABC\\user\n\nPS> takeown /f Documents\\notes.txt\n# Prendre possession du fichier\n\nPS> icacls Documents\\notes.txt /setowner "BUILTIN\\Administrators"',
            },
            labelByEnv: {
              windows: 'Propriété sous Windows (takeown / icacls)',
            },
          },
          {
            type: 'code',
            content: '$ sudo chown -R user:user /home/user/projets\n# -R : récursif sur tout un dossier',
            label: 'chown récursif',
            contentByEnv: {
              macos: '$ sudo chown -R user:staff /Users/user/projets\n# -R : récursif sur tout un dossier',
              windows: 'PS> takeown /f projets /r /d y\n# /r : récursif, /d y : répondre oui\nPS> icacls projets /grant "user:(OI)(CI)F" /t\n# (OI)(CI) : hériter, F : Full Control, /t : récursif\n# Les guillemets sont obligatoires : sans eux, PowerShell exécute ce qui est entre parenthèses',
            },
            labelByEnv: {
              windows: 'Prise de possession récursive',
            },
          },
          {
            type: 'info',
            content:
              '`chgrp` est l\'équivalent de `chown :groupe` — il ne change que le groupe. Dans la pratique, `chown user:groupe` est plus pratique car il fait les deux en une commande.',
            contentByEnv: {
              windows:
                'Un fichier a un seul propriétaire, mais plusieurs comptes peuvent avoir des droits dessus. Changer de propriétaire ne change pas ces droits : `icacls` les montre, un compte par ligne.',
            },
          },
          {
            type: 'warning',
            content:
              'Changer le propriétaire d\'un fichier système peut briser votre installation. Utilisez `sudo chown` avec précaution et vérifiez toujours avant d\'appliquer récursivement.',
            contentByEnv: {
              windows:
                'Modifier les permissions de fichiers système Windows (System32, etc.) peut rendre le système instable. N\'utilisez `takeown` ou `icacls` que sur vos propres fichiers.',
            },
          },
        ],
        exercise: {
          instruction: 'Le fichier `Documents/rapport.txt` a été créé avec `sudo` : il appartient à root et vous ne pouvez plus le modifier. Repérez son propriétaire, puis reprenez-le.',
          instructionByEnv: { windows: 'Listez le dossier `Documents`, puis affichez les droits et les comptes du fichier `Documents/rapport.md`.' },
          hint: 'Chaque étape dit le résultat à obtenir. La théorie montre la commande avec un autre exemple : à vous de l\'adapter.',
          steps: [
            {
              instruction: 'À qui appartient chaque fichier du dossier `Documents` ? Affichez-le.',
              instructionByEnv: { windows: 'Listez le contenu du dossier `Documents`.' },
              hint: 'Le format long de la commande qui liste : le propriétaire est dans la troisième colonne.',
              hintByEnv: { windows: 'Le verbe Get, un tiret, ChildItem, puis le nom du dossier.' },
              // Observation step, checked on what the terminal shows: any long listing
              // that displays the owner of rapport.txt. Also done once the file is back.
              check: (ctx) => {
                if (printedError(ctx.lines)) return false;
                const shown = printed(ctx.lines);
                if (ctx.env === 'windows') {
                  return (/^(get-childitem|gci|dir|ls)\b/i.test(ctx.command.trim()) && /\bnotes\.txt\b/.test(shown)) || readsRights('Documents/rapport.md')(ctx);
                }
                return !systemGivenAway(ctx) && (/^-[rwx-]{9}\s+\d+\s+\S+\s+\S+\s.*\brapport\.txt$/m.test(shown) || reportTakenBack(ctx.state));
              },
              warn: ({ env, state }) => {
                if (systemGivenAway({ env, state })) return SYSTEM_GIVEN_AWAY;
                return env !== 'windows' && reportOwner(state) === undefined ? REPORT_GONE : undefined;
              },
            },
            {
              instruction: '`rapport.txt` appartient à `root`. Rendez-le à votre compte, `user`.',
              instructionByEnv: { windows: 'Affichez maintenant la liste des droits du fichier `Documents/rapport.md`.' },
              hint: 'Seul l\'administrateur peut le faire : mettez `sudo` devant. Ensuite la commande de la leçon, le nouveau propriétaire, puis le chemin du fichier.',
              hintByEnv: { windows: 'La commande de la théorie qui lit une ACL, sans la partie après le pipe.' },
              check: (ctx) => (ctx.env === 'windows' ? readsRights('Documents/rapport.md')(ctx) : reportTakenBack(ctx.state) && !systemGivenAway(ctx)),
              warn: ({ command, env, state, lines }) => {
                if (systemGivenAway({ env, state })) return SYSTEM_GIVEN_AWAY;
                if (env === 'windows') return undefined;
                const owner = reportOwner(state);
                if (owner === undefined) return REPORT_GONE;
                // Deleted then recreated: the learner owns an empty file, the report is lost.
                if (owner === state.user) return 'Ce `rapport.txt` est un nouveau fichier vide : le rapport d\'origine a été supprimé. Cliquez sur « Réinitialiser », puis reprenez le fichier avec `sudo chown`.';
                if (!/\b(chown|chgrp)\b/.test(command)) return undefined;
                if (/Operation not permitted/.test(printed(lines))) return 'Refusé : seul root peut changer le propriétaire d\'un fichier. Relancez la commande avec `sudo` devant.';
                if (printedError(lines)) return 'La commande a échoué : vérifiez le nom du compte (`user`) et le chemin `Documents/rapport.txt`.';
                if (owner !== 'root') return `Le fichier appartient maintenant à \`${owner}\`, pas à vous. Reprenez-le avec \`sudo chown user Documents/rapport.txt\`.`;
                return 'Le propriétaire de `Documents/rapport.txt` est toujours `root` : la cible est ce fichier, et le nouveau propriétaire `user`.';
              },
            },
          ],
          setup: rootOwnedReport,
          successMessage: 'Parfait ! Vous savez maintenant lire le propriétaire d\'un fichier, et vous savez que le changer est réservé à l\'administrateur.',
          successMessageByEnv: { windows: 'Parfait ! Vous savez voir qui a des droits sur un fichier. Son propriétaire, un seul compte, se lit avec `Get-Acl`.' },
        },
      },
      {
        id: 'suid-sgid-sticky',
        title: 'SUID, SGID et sticky bit — Les droits spéciaux',
        description: 'Repérez les programmes qui tournent avec les droits de root',
        blocks: [
          {
            type: 'text',
            content:
              'En plus de `rwx`, Unix connaît trois **bits spéciaux**. Le plus important pour la sécurité est le **SUID** (set user ID) : un programme SUID s\'exécute avec les droits de son **propriétaire**, et non avec ceux de la personne qui le lance. C\'est ce qui permet à `passwd`, qui appartient à root, de modifier le fichier des mots de passe quand vous changez le vôtre.',
            contentByEnv: {
              windows:
                'Windows n\'a pas de bits spéciaux : un programme tourne toujours avec le compte qui le lance, ou avec celui d\'un service. Le risque équivalent existe pourtant : un **service** lancé par `SYSTEM` dont le fichier `.exe` est modifiable par les utilisateurs. Celui qui remplace ce fichier fait exécuter son propre programme par `SYSTEM`. On le repère en lisant les droits du fichier avec `icacls`.',
            },
          },
          {
            type: 'code',
            content: '$ ls -l /usr/bin/passwd\n-rwsr-xr-x 1 root root     11 Mar 30 10:00 /usr/bin/passwd\n#  ↑ s à la place du x : passwd tourne avec les droits de root',
            label: 'Un programme SUID : un s à la place du x',
            contentByEnv: {
              macos: '$ ls -l /usr/bin/passwd\n-rwsr-xr-x 1 root wheel     11 Mar 30 10:00 /usr/bin/passwd\n#  ↑ s à la place du x : passwd tourne avec les droits de root',
              windows: 'PS> icacls projets/script.sh\nprojets/script.sh NT AUTHORITY\\SYSTEM:(I)(F)\n                  BUILTIN\\Administrators:(I)(F)\n                  TERMINAL-LAB\\user:(I)(F)\n\nSuccessfully processed 1 files; Failed processing 0 files\n# (F) contrôle total · (M) modification · (RX) lecture et exécution · (I) hérité',
            },
            labelByEnv: {
              windows: 'Lire les droits d\'un fichier avec icacls',
            },
          },
          {
            type: 'info',
            content:
              'Les trois bits spéciaux s\'écrivent avec une lettre, ou avec un chiffre placé **devant** les trois autres : `4755`, c\'est `755` plus le SUID.\n• **SUID** (`4000`, `u+s`) : un `s` à la place du `x` du propriétaire. Le programme tourne avec les droits du propriétaire.\n• **SGID** (`2000`, `g+s`) : un `s` à la place du `x` du groupe. Un programme tourne avec les droits du groupe (`chage`, groupe `shadow`) ; dans un dossier, les nouveaux fichiers prennent le groupe du dossier.\n• **Sticky bit** (`1000`, `+t`) : un `t` à la place du dernier `x`. Dans un dossier partagé comme `/tmp`, chacun ne peut supprimer que ses propres fichiers.\nUne majuscule (`S`, `T`) signale le bit spécial sans le droit d\'exécution : c\'est presque toujours une erreur.',
            contentByEnv: {
              windows:
                'Lire une liste `icacls` :\n• `(F)` contrôle total, `(M)` modification, `(RX)` lecture et exécution, `(R)` lecture seule.\n• `(I)` : droit hérité du dossier parent.\n• Un programme exécuté par `SYSTEM` ne doit donner que `(RX)` à `BUILTIN\\Users`. Un `(F)` ou un `(M)` pour `Users` ou `Everyone` permet de le remplacer.',
            },
          },
          {
            type: 'code',
            content: '$ ls -ld /tmp\ndrwxrwxrwt 2 root root   4096 Mar 30 10:00 /tmp\n$ touch outil\n$ chmod 4755 outil\n$ ls -l outil\n-rwsr-xr-x 1 user user      0 Mar 30 10:00 outil\n$ chmod u-s outil\n$ ls -l outil\n-rwxr-xr-x 1 user user      0 Mar 30 10:00 outil',
            label: 'Poser et retirer un bit spécial',
            contentByEnv: {
              macos: '$ ls -ld /tmp\ndrwxrwxrwt 2 root wheel     64 Mar 30 10:00 /tmp\n$ touch outil\n$ chmod 4755 outil\n$ ls -l outil\n-rwsr-xr-x 1 user staff      0 Mar 30 10:00 outil\n$ chmod u-s outil\n$ ls -l outil\n-rwxr-xr-x 1 user staff      0 Mar 30 10:00 outil',
              windows: '# Windows n\'a pas de bits spéciaux : rien à poser ni à retirer.\n# Pour corriger un service vulnérable, un administrateur retire le droit accordé\n# en trop, puis rend aux utilisateurs la lecture et l\'exécution seulement :\n#   icacls outil.exe /remove:g Users       (retire le droit accordé)\n#   icacls outil.exe /grant "Users:(RX)"   (lecture et exécution)',
            },
            labelByEnv: {
              windows: 'Corriger les droits d\'un programme (Windows)',
            },
          },
          {
            type: 'text',
            content:
              '`find` cherche par droits avec `-perm` : `-perm -4000` garde les fichiers qui ont **tous** les bits demandés (ici le SUID), `-perm /6000` ceux qui en ont **au moins un** (SUID ou SGID), et `-perm 4755` ceux qui ont **exactement** ce mode. `-user root` ne garde que les fichiers de root.',
            contentByEnv: {
              windows:
                'PowerShell lit les mêmes droits avec `Get-Acl projets/script.sh`. Un audit Windows passe en revue les services (`Get-Service`) et les droits de leurs fichiers ; les droits des fichiers de ces services ne sont pas simulés dans ce terminal d\'entraînement.',
            },
          },
          {
            type: 'warning',
            content:
              '**Le regard de l\'attaquant.** Sur un serveur, un programme SUID root inhabituel est une porte d\'entrée classique : si ce programme sait lancer une commande, lire ou écrire un fichier, il le fait avec les droits de root. Le site GTFOBins recense les programmes détournables de cette façon. C\'est pourquoi un audit commence par `find / -perm -4000 2>/dev/null` : la liste ne doit contenir que les programmes du système (`passwd`, `su`, `sudo`, `mount`…).',
            contentByEnv: {
              windows:
                '**Le regard de l\'attaquant.** Sous Windows, on cherche les services dont le fichier est modifiable par un compte ordinaire. Remplacer ce fichier, c\'est faire exécuter son code par `SYSTEM` au prochain démarrage du service.',
            },
          },
          {
            type: 'tip',
            content:
              '**Réparer.** Retirer le bit (`sudo chmod u-s /opt/mon-outil`) suffit quand le programme n\'en a pas besoin. Ne touchez pas à celui de `passwd` ni de `sudo` : sans lui, plus personne ne pourrait changer son mot de passe ni élever ses droits. Et n\'ajoutez jamais `+s` à un script : Linux ignore le SUID des scripts.',
            contentByEnv: {
              windows:
                '**Réparer.** Seul un compte administrateur modifie les droits d\'un fichier système. La règle : les comptes ordinaires lisent et exécutent `(RX)`, jamais plus.',
            },
          },
        ],
        exercise: {
          instruction: 'Auditez ce serveur comme un testeur d\'intrusion : observez un programme SUID, listez-les tous, repérez celui qui n\'a rien à faire là, retirez-lui ce bit, puis vérifiez.',
          instructionByEnv: { windows: 'Affichez les services de ce PC, lisez les droits de `Documents/notes.txt` avec les deux outils de Windows, repérez ce que le groupe `BUILTIN\\Users` a le droit de faire, puis affichez votre compte.' },
          hint: 'Chaque étape dit le résultat à obtenir. La théorie montre la commande avec un autre exemple : à vous de l\'adapter.',
          steps: [
            {
              instruction: 'Commencez par voir à quoi ça ressemble : affichez les droits détaillés de `/usr/bin/sudo`.',
              instructionByEnv: { windows: 'Sous Windows, le risque vient des services, ces programmes lancés tout seuls. Affichez la liste des services de ce PC.' },
              hint: 'La liste longue, sur ce seul fichier. Cherchez le `s` dans les droits du propriétaire.',
              hintByEnv: { windows: 'Un verbe (Get), un tiret, puis le nom anglais d\'un service.' },
              check: (ctx) => {
                if (ctx.env === 'windows') return (/^(get-service|gsv)\b/i.test(ctx.command.trim()) && !printedError(ctx.lines)) || readsRights('Documents/notes.txt')(ctx);
                if (printedError(ctx.lines)) return false;
                return /^-rws.* (\/usr\/bin\/)?sudo$|^\/usr\/local\/bin\/sauvegarde$/m.test(printed(ctx.lines)) || backupToolFixed(ctx.state);
              },
              warn: ({ env, state }) => (env !== 'windows' && !systemFile(state, ...BACKUP_TOOL) ? BACKUP_TOOL_GONE : undefined),
            },
            {
              instruction: 'Listez tous les programmes SUID rangés sous `/usr`.',
              instructionByEnv: { windows: 'Lisez les droits du fichier `Documents/notes.txt` avec l\'outil classique de Windows, celui qui marche aussi hors de PowerShell.' },
              hint: 'La commande qui cherche des fichiers, l\'endroit où chercher, puis le critère des droits. Le SUID vaut `4000`, et un tiret devant ce nombre veut dire « tous ces bits ».',
              hintByEnv: { windows: 'Son nom finit par « acls ». Il suffit de lui donner le chemin du fichier.' },
              // Observation step: any find that shows the intruder (`find / -perm -4000 2>/dev/null`,
              // `-perm /4000`, `-perm -u=s`…). Also done once the intruder is fixed.
              check: (ctx) => {
                if (ctx.env === 'windows') return readsRights('Documents/notes.txt')(ctx);
                if (printedError(ctx.lines)) return false;
                return (stepAccepts(validateSuidAudit, ctx) && /^\/usr\/local\/bin\/sauvegarde$/m.test(printed(ctx.lines))) || backupToolFixed(ctx.state);
              },
              warn: ({ command, env, state, lines }) => {
                if (env === 'windows') return undefined;
                if (!systemFile(state, ...BACKUP_TOOL)) return BACKUP_TOOL_GONE;
                if (/^find\b.*-perm\b/.test(command.trim()) && !printedError(lines)) return AUDIT_WHERE;
                return undefined;
              },
            },
            {
              instruction: '`passwd`, `su`, `sudo`, `mount` et `umount` sont des programmes du système. `/usr/local/bin/sauvegarde`, un outil maison, n\'a aucune raison de tourner en root : retirez-lui son bit SUID.',
              instructionByEnv: { windows: 'Relisez les droits du même fichier, cette fois avec la commande de PowerShell.' },
              hint: 'La commande qui change les droits, lancée en administrateur. Le mode s\'écrit : u pour le propriétaire, un moins pour retirer, s pour le bit.',
              hintByEnv: { windows: 'Un verbe (Get) et les trois initiales d\'Access Control List, puis le chemin du fichier.' },
              check: (ctx) => (ctx.env === 'windows' ? readsRights('Documents/notes.txt', 'get-acl')(ctx) : backupToolFixed(ctx.state)),
              warn: ({ command, env, state, lines }) => {
                if (env === 'windows') return undefined;
                const broken = auditBroken(state);
                if (broken) return broken;
                if (!/\bchmod\b/.test(command)) return undefined;
                if (/Operation not permitted/.test(printed(lines))) return 'Refusé : le programme appartient à root. Relancez la commande avec `sudo` devant.';
                if (printedError(lines)) return 'La commande a échoué : vérifiez le mode (`u-s`) et le chemin `/usr/local/bin/sauvegarde`.';
                return 'Le bit SUID de `/usr/local/bin/sauvegarde` est toujours là : la cible est ce fichier, et le mode `u-s`.';
              },
            },
            {
              instruction: 'Vérifiez votre correction : `sauvegarde` ne doit plus figurer dans la liste des programmes SUID.',
              instructionByEnv: { windows: 'Les droits de `BUILTIN\\Users` s\'appliquent aussi à votre compte : affichez son nom.' },
              hint: 'La même recherche que celle qui a trouvé l\'intrus.',
              hintByEnv: { windows: 'La commande de la leçon sur l\'élévation de privilèges, celle qui répond à « qui suis-je ? ».' },
              // Observation step: the audit now lists the system programs only.
              check: (ctx) => {
                if (ctx.env === 'windows') return /^whoami$/i.test(ctx.command.trim());
                if (printedError(ctx.lines) || !backupToolFixed(ctx.state)) return false;
                const shown = printed(ctx.lines);
                return stepAccepts(validateSuidAudit, ctx) && /^\/usr\/bin\/passwd$/m.test(shown) && !/sauvegarde/.test(shown);
              },
              warn: ({ command, env, state, lines }) => {
                if (env === 'windows') return undefined;
                const broken = auditBroken(state);
                if (broken) return broken;
                if (hasSuid(systemFile(state, ...BACKUP_TOOL))) return 'Le bit SUID est revenu sur `/usr/local/bin/sauvegarde` : retirez-le à nouveau avec `sudo chmod u-s /usr/local/bin/sauvegarde`.';
                if (/^find\b.*-perm\b/.test(command.trim()) && !printedError(lines)) return AUDIT_WHERE;
                return undefined;
              },
            },
          ],
          setup: suidAudit,
          successMessage: 'Bravo ! Vous avez trouvé la faille comme un attaquant, puis vous l\'avez refermée comme un administrateur.',
          successMessageByEnv: { windows: 'Bravo ! Vous avez lu qui a des droits sur le fichier, puis sous quel compte vous agissez : les deux premières questions d\'un audit de droits.' },
        },
      },
      {
        id: 'security-permissions',
        title: 'Sécurité — Bonnes pratiques',
        description: 'Appliquez le principe du moindre privilège à vos fichiers',
        blocks: [
          {
            type: 'text',
            content:
              'Les permissions sont la première ligne de défense de votre système. Une mauvaise configuration peut exposer des données sensibles ou permettre l\'exécution de code malveillant.',
          },
          {
            type: 'code',
            content: '# Permissions recommandées :\n# 600 (rw-------)  Fichiers privés (.ssh/id_ed25519, .env, configs)\n# 644 (rw-r--r--)  Fichiers que les autres lisent (pages web)\n# 700 (rwx------)  Répertoires privés (.ssh/)\n# 755 (rwxr-xr-x)  Scripts exécutables publics, répertoires normaux\n# 777 (rwxrwxrwx)  DANGER — tout le monde peut tout faire',
            label: 'Référence des permissions',
            contentByEnv: {
              windows: '# Droits Windows recommandés :\n# FullControl (F)  — Administrateur uniquement pour fichiers système\n# Modify (M)       — Votre compte pour vos fichiers de travail\n# ReadAndExecute   — Utilisateurs normaux sur les scripts/exécutables\n# Read (R)         — Lecture seule sur les configs partagées\n# Évitez "Everyone: Full Control" sur tout fichier sensible',
            },
            labelByEnv: {
              windows: 'Référence des droits Windows',
            },
          },
          {
            type: 'warning',
            content:
              '**Pourquoi jamais `777` ?** Le dernier 7 donne tout aux « autres » : chaque compte de la machine, y compris celui du serveur web. Si un attaquant prend ce serveur par une faille du site, il peut réécrire vos fichiers. Et si l\'un d\'eux est un script que vous lancez, son code tourne alors avec **vos** droits. `777` fait disparaître l\'erreur, et la protection avec. Cherchez plutôt à qui il manque quel droit.',
            contentByEnv: {
              windows:
                '**Pourquoi jamais `(F)` à `Everyone` ?** Ce groupe réunit tous les comptes : chacun pourrait lire, modifier ou effacer vos fichiers, et même vous en retirer l\'accès. Un programme malveillant lancé par un autre compte aussi. L\'erreur disparaît, et la protection avec. Cherchez plutôt à qui il manque quel droit.',
            },
          },
          {
            type: 'text',
            content:
              '**D\'où viennent les droits d\'un fichier neuf ?** Le système part de `666` pour un fichier et de `777` pour un dossier, puis retire ce que dit le masque, `umask`. Avec le masque `022`, on retire l\'écriture (2) au groupe et aux autres : il reste `644` et `755`. Certains systèmes choisissent `002`, qui laisse l\'écriture au groupe.',
            contentByEnv: {
              windows: '**D\'où viennent les droits d\'un fichier neuf ?** De son dossier, par héritage. Rangez donc un fichier privé dans un dossier privé : il le sera dès sa création.',
            },
          },
          {
            type: 'code',
            content:
              '$ umask\n0022\n$ touch public.txt\n$ umask 077     # jusqu\'à la fermeture du terminal\n$ touch prive.txt\n$ ls -l public.txt prive.txt\n-rw------- 1 user user      0 Mar 30 10:00 prive.txt\n-rw-r--r-- 1 user user      0 Mar 30 10:00 public.txt',
            contentByEnv: {
              macos: '$ umask\n022\n$ touch public.txt\n$ umask 077     # jusqu\'à la fermeture du terminal\n$ touch prive.txt\n$ ls -l public.txt prive.txt\n-rw------- 1 user staff      0 Mar 30 10:00 prive.txt\n-rw-r--r-- 1 user staff      0 Mar 30 10:00 public.txt',
              windows: 'PS> icacls Documents /grant "Guests:(OI)(CI)(R)"\nprocessed file: Documents\nSuccessfully processed 1 files; Failed processing 0 files\n\nPS> Set-Content Documents\\essai.txt "bonjour"\nPS> icacls Documents\\essai.txt\nDocuments\\essai.txt BUILTIN\\Guests:(I)(R)\n                    NT AUTHORITY\\SYSTEM:(I)(F)\n                    BUILTIN\\Administrators:(I)(F)\n                    TERMINAL-LAB\\user:(I)(F)\n\nSuccessfully processed 1 files; Failed processing 0 files\n# Tout juste créé, il a déjà reçu le droit donné à son dossier',
            },
            label: 'umask : les droits de départ',
            labelByEnv: {
              windows: 'Un fichier neuf reçoit les droits de son dossier',
            },
          },
          {
            type: 'info',
            content:
              'Commandes utiles pour l\'audit :\n• `find / -perm -4000 2>/dev/null` — trouver les fichiers SUID, vus à la leçon précédente (`2>/dev/null` cache les messages de refus)\n• `ls -la /etc` — vérifier un dossier entier, fichiers cachés compris\n• `umask` — vérifier les droits de départ des nouveaux fichiers',
            contentByEnv: {
              windows:
                'Audit de sécurité Windows :\n• `icacls C:\\Users\\user\\.ssh` — vérifier les droits SSH\n• `Get-Acl C:\\path | Format-List` — audit détaillé des permissions\n• `auditpol /get /category:*` — voir la politique d\'audit active',
            },
          },
          {
            type: 'tip',
            content:
              'Le dossier `.ssh` garde les clés qui vous ouvrent un serveur à distance. La **clé privée**, ici `id_ed25519`, remplace un mot de passe : qui la lit peut se connecter à votre place. Elle doit être en `600`, le répertoire `.ssh` en `700`. Si d\'autres comptes peuvent lire la clé, c\'est votre propre client `ssh` qui refuse de s\'en servir (`UNPROTECTED PRIVATE KEY FILE`).',
            contentByEnv: {
              windows:
                'Le dossier `.ssh` garde les clés qui vous ouvrent un serveur à distance. La **clé privée**, ici `id_ed25519`, remplace un mot de passe : qui la lit peut se connecter à votre place. Seuls votre compte, `SYSTEM` et `Administrators` doivent y figurer. Sinon, votre propre client `ssh` refuse de s\'en servir (`UNPROTECTED PRIVATE KEY FILE`).',
            },
          },
        ],
        exercise: {
          instruction: 'Votre dossier `~/.ssh` (simulé) contient une clé privée mal protégée. Inspectez-le, trouvez le fichier trop ouvert, puis réservez-le à vous seul.',
          instructionByEnv: { windows: 'Votre dossier `$HOME/.ssh` (simulé) contient une clé privée mal protégée. Trouvez qui peut la lire, puis fermez-lui la porte.' },
          hint: 'Chaque étape dit le résultat à obtenir. La théorie montre la commande avec un autre exemple : à vous de l\'adapter.',
          steps: [
            {
              instruction: 'Affichez le contenu de votre dossier `~/.ssh`, avec les droits de chaque fichier.',
              instructionByEnv: { windows: 'Qui peut accéder à la clé privée `$HOME/.ssh/id_ed25519` ? Affichez la liste de ses droits.' },
              hint: 'La commande qui liste, l\'option du format long, puis le chemin du dossier.',
              hintByEnv: { windows: 'L\'outil de Windows qui lit et change les droits, puis le chemin complet de la clé.' },
              // Observation step, checked on what the terminal shows: any listing
              // that displays the key counts (`cd ~/.ssh` then `ls -l`, `ls -lah`…).
              // Also done when the learner goes straight to the second step.
              check: (ctx) => {
                if (printedError(ctx.lines)) return false;
                const shown = printed(ctx.lines);
                if (ctx.env === 'windows') {
                  return sshKeyAclRead(ctx) || sshKeyPrivate(ctx.state);
                }
                return (stepAccepts(validateSecurityPermissions, ctx) && /^-[rwx-]{9}\s.*\bid_ed25519$/m.test(shown)) || sshKeyClosed(ctx.state);
              },
              // `chmod -R 600 ~/.ssh` closes the folder before it reaches the key.
              warn: ({ env, state }) => (env !== 'windows' && !sshDirOpens(state) ? SSH_DIR_CLOSED : undefined),
            },
            {
              instruction: 'La clé privée `id_ed25519` est lisible par tout le monde (`-rw-r--r--`). Réservez-la à vous seul : le groupe et les autres ne doivent plus avoir aucun droit.',
              instructionByEnv: { windows: 'Un groupe est de trop : `Users`, c\'est-à-dire tous les comptes du PC. Retirez-le de la liste de la clé.' },
              hint: 'La commande qui change les droits, un nombre de trois chiffres (lecture 4 + écriture 2 pour vous, 0 pour le groupe, 0 pour les autres), puis le chemin de la clé.',
              hintByEnv: { windows: 'Le même outil : le chemin de la clé, l\'action qui retire un compte, puis le nom du groupe entre guillemets.' },
              check: (ctx) => (ctx.env === 'windows' ? sshKeyPrivate(ctx.state) : sshKeyClosed(ctx.state) && sshDirOpens(ctx.state)),
              warn: ({ command, env, state, lines }) => {
                const mode = homeFileMode(state, '.ssh', 'id_ed25519');
                if (mode === undefined) return 'La clé `~/.ssh/id_ed25519` n\'existe plus à cet endroit. Cliquez sur « Réinitialiser » pour retrouver le dossier de départ.';
                if (env === 'windows') return windowsKeyAdvice(state, command, lines);
                if (!sshDirOpens(state)) return SSH_DIR_CLOSED;
                if (!/\bchmod\b/.test(command)) return undefined;
                if (printedError(lines)) return 'La commande a échoué : vérifiez le chemin de la clé, `~/.ssh/id_ed25519`.';
                if (mode[1] !== 'r') return 'Vous ne pouvez plus lire votre propre clé. Rendez-vous la lecture et l\'écriture avec `chmod 600 ~/.ssh/id_ed25519`.';
                if (mode[3] === 'x' && mode.slice(4) === '------') return 'Une clé n\'est pas un programme : retirez le droit d\'exécution avec `chmod 600 ~/.ssh/id_ed25519`.';
                return 'La clé privée reste accessible à d\'autres que vous : seul le propriétaire doit garder des droits (`chmod 600 ~/.ssh/id_ed25519`).';
              },
            },
          ],
          setup: sshDirectoryOpenKey,
          successMessage: 'Excellent ! Une clé privée ne doit être accessible qu\'à vous : vous savez maintenant le vérifier.',
          successMessageByEnv: {
            windows: 'Excellent ! Tous les comptes de ce PC pouvaient lire votre clé privée. Il ne reste que Windows, les administrateurs et vous : `ssh` l\'acceptera.',
          },
        },
      },
      missionPermissions,
    ],
  },
  {
    id: 'processus',
    title: 'Processus',
    description: 'Gère les programmes en cours d\'exécution',
    iconName: 'Cpu',
    color: '#ef4444',
    level: 2,
    prerequisites: ['navigation', 'fichiers', 'lecture'],
    unlocks: ['ssh_vps', 'docker', 'sysadmin'],
    lessons: [
      {
        id: 'ps',
        title: 'ps — Lister les processus',
        description: 'Affichez les processus en cours d\'exécution',
        blocks: [
          {
            type: 'text',
            content:
              'Un processus est un programme en cours d\'exécution. La commande `ps` affiche la liste des processus actifs avec leur identifiant (PID).',
            contentByEnv: {
              windows: 'Un processus est un programme en cours d\'exécution. La commande `Get-Process` (raccourcis : `ps`, `gps`) affiche la liste des processus actifs avec leur identifiant (Id).',
            },
          },
          {
            type: 'code',
            content: '$ ps\n  PID TTY          TIME CMD\n 1234 pts/0    00:00:00 bash\n 5678 pts/0    00:00:00 ps',
            contentByEnv: {
              windows: 'PS> Get-Process node\n\n NPM(K)    PM(M)      WS(M)     CPU(s)      Id  SI ProcessName\n ------    -----      -----     ------      --  -- -----------\n      8     2.00       4.00       0.02    2048   1 node',
            },
            label: 'ps simple',
            labelByEnv: {
              windows: 'Get-Process avec un nom (un seul programme)',
            },
          },
          {
            type: 'code',
            content: '$ ps aux\nUSER       PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND\nroot         1  0.0  0.1  22544  1024 ?        Ss   10:00   0:01 /sbin/init\nuser      1234  0.0  0.2  15000  2048 pts/0    Ss   10:01   0:00 bash\nuser      5678  0.0  0.1   8000  1024 pts/0    R+   10:05   0:00 ps aux',
            contentByEnv: {
              windows: 'PS> Get-Process | Sort-Object CPU -Descending\n# Sans nom : tous les processus, ici triés par temps de processeur\n\nPS> tasklist\n# L\'ancienne commande de CMD donne une liste proche',
            },
            label: 'ps aux (tous les processus)',
            labelByEnv: {
              windows: 'Tous les processus, triés',
            },
          },
          {
            type: 'info',
            content:
              'PID = Process ID (identifiant unique). TTY = terminal associé. %CPU et %MEM = utilisation des ressources. STAT = état du processus (S=sleeping, R=running).',
            contentByEnv: {
              windows: 'Id = identifiant unique du processus. CPU(s) = temps de processeur consommé. WS(M) = mémoire occupée, en mégaoctets. ProcessName = nom du programme, sans `.exe`.',
            },
          },
        ],
        exercise: {
          instruction: 'Quels programmes tournent en ce moment dans votre terminal ? Affichez leur liste.',
          instructionByEnv: { windows: 'Quels programmes tournent en ce moment sur ce PC ? Affichez la liste complète des processus.' },
          hint: 'Deux lettres seulement : les initiales de « process status ».',
          hintByEnv: { windows: 'Un verbe (Get) et un nom (Process), reliés par un tiret. Sans nom de programme, la liste est complète.' },
          validate: validatePs,
          successMessage: 'Parfait ! Vous voyez maintenant les processus en cours.',
        },
      },
      {
        id: 'kill',
        title: 'kill — Arrêter un processus',
        description: 'Terminez des processus par leur identifiant',
        blocks: [
          {
            type: 'text',
            content:
              '`kill` envoie un signal à un processus. Par défaut, il envoie SIGTERM (signal 15) pour demander l\'arrêt propre du processus.',
            contentByEnv: {
              windows:
                '`Stop-Process` (alias `spps` et `kill`) arrête un processus par son numéro (Id) ou par son nom. `taskkill` est l\'ancienne commande de CMD, un programme à part qui fonctionne aussi dans PowerShell.',
            },
          },
          {
            type: 'code',
            content: '$ ps\n  PID TTY          TIME CMD\n 1234 pts/0    00:00:00 bash\n 2048 pts/0    00:00:02 node\n 3107 pts/0    00:00:00 python3\n 5678 pts/0    00:00:00 ps\n\n$ kill 2048\n# Aucun message : le signal est parti\n\n$ ps\n  PID TTY          TIME CMD\n 1234 pts/0    00:00:00 bash\n 3107 pts/0    00:00:00 python3\n 5678 pts/0    00:00:00 ps',
            label: 'Arrêter un processus (Linux/macOS)',
            contentByEnv: {
              windows: 'PS> Get-Process node\n\n NPM(K)    PM(M)      WS(M)     CPU(s)      Id  SI ProcessName\n ------    -----      -----     ------      --  -- -----------\n      8     2.00       4.00       0.02    2048   1 node\n\nPS> Stop-Process -Id 2048\n# Aucun message : le processus est arrêté\n\n# Par nom :        Stop-Process -Name node\n# Arrêt forcé :    Stop-Process -Name node -Force',
            },
            labelByEnv: {
              windows: 'Stop-Process — arrêter un processus (PowerShell)',
            },
          },
          {
            type: 'code',
            content: '$ kill -l          # lister les signaux\n$ kill -15 2048    # SIGTERM : arrêt propre (c\'est le défaut)\n\n# Si le processus ne répond pas :\n#   kill -9 2048   SIGKILL, arrêt forcé immédiat\n# Par nom plutôt que par PID :\n#   killall node   tous les processus "node"\n\n$ kill 2048\nbash: kill: (2048) - No such process\n# Le processus est déjà arrêté : son PID n\'existe plus',
            label: 'Signaux disponibles (Linux/macOS)',
            contentByEnv: {
              macos: '$ kill -l          # lister les signaux\n$ kill -15 2048    # SIGTERM : arrêt propre (c\'est le défaut)\n\n# Si le processus ne répond pas :\n#   kill -9 2048   SIGKILL, arrêt forcé immédiat\n# Par nom plutôt que par PID :\n#   killall node   tous les processus "node"\n\n$ kill 2048\nkill: kill 2048 failed: no such process\n# Le processus est déjà arrêté : son PID n\'existe plus',
              windows: 'PS> Get-Process node | Stop-Process  # pipeline PowerShell\n\n# Avec l\'ancienne commande de CMD :\n#   taskkill /PID 2048 /F       par numéro, forcé\n#   taskkill /IM node.exe /F    par nom, forcé\n\nPS> Stop-Process -Id 2048\nStop-Process: Cannot find a process with the process identifier 2048.\n# Le processus est déjà arrêté : son numéro n\'existe plus',
            },
            labelByEnv: {
              windows: 'taskkill et pipeline PowerShell',
            },
          },
          {
            type: 'warning',
            content:
              '`kill -9` (SIGKILL) force l\'arrêt immédiat sans laisser le processus nettoyer. À utiliser seulement si le processus ne répond plus à SIGTERM.',
            contentByEnv: {
              windows:
                '`Stop-Process` arrête le processus tout de suite, sans lui laisser le temps de sauvegarder : c\'est déjà l\'équivalent de `kill -9`. `-Force` sert seulement à ne pas demander de confirmation pour un processus qui n\'est pas le vôtre. Un processus arrêté brutalement peut laisser des fichiers temporaires ou des connexions ouvertes.',
            },
          },
          {
            type: 'tip',
            content:
              '`killall nom-processus` arrête tous les processus avec ce nom. `pkill` offre encore plus d\'options de sélection. Utile pour redémarrer un serveur de développement bloqué.',
            contentByEnv: {
              windows:
                'En développement, `taskkill /IM node.exe /F` est utile pour libérer un port bloqué par un processus Node.js zombie. `netstat -ano | findstr :3000` trouve le PID utilisant un port.',
            },
          },
        ],
        exercise: {
          instruction: 'Un vieux serveur `python3` est resté ouvert et bloque votre port. Trouvez son numéro de processus, puis arrêtez-le.',
          hint: 'Chaque étape dit le résultat à obtenir. La théorie montre la commande avec un autre exemple : à vous de l\'adapter.',
          steps: [
            {
              instruction: 'Listez les processus et repérez la ligne `python3`.',
              hint: 'La commande de la leçon précédente.',
              // Observation step: also done when the learner already knows the PID and stops the process.
              check: (ctx) => stepAccepts(validatePs, ctx) || !processRunning(ctx.state, STUCK_SERVER.name),
            },
            {
              instruction: 'Arrêtez le processus `python3`.',
              hint: 'La commande de la leçon, une espace, puis le PID lu dans la première colonne.',
              hintByEnv: { windows: 'Un verbe (Stop) et un nom (Process), reliés par un tiret, puis le paramètre `-Id` et le numéro lu dans la colonne Id.' },
              // Checked on the machine, not on the typing: the step is done once `node` no longer runs,
              // whatever stopped it (kill, killall, a pipeline into Stop-Process, taskkill…).
              check: (ctx) => !processRunning(ctx.state, STUCK_SERVER.name),
              warn: ({ command }) => {
                if (!/\b(kill|killall|pkill|stop-process|spps|taskkill)\b/i.test(command)) return undefined;
                // Reading the help or the list of signals stops nothing: no reproach.
                if (/\s(--help|-\?)(\s|$)/.test(command) || /^\s*kill\s+-[lL](?!.*\b3107\b)/.test(command) || /^\s*(man|help|get-help)\b/i.test(command)) return undefined;
                if (/\b3107\b|\bpython3\b/i.test(command)) return 'Vous visez bien `python3`, mais il tourne toujours : cette forme ne l\'arrête pas. Essayez sans option, avec son numéro seul.';
                return 'Ce n\'est pas le processus `python3`. Relisez la liste : arrêter le mauvais processus peut fermer votre terminal.';
              },
            },
          ],
          setup: stuckServer,
          successMessage: 'Bien ! Vous savez trouver un processus et l\'arrêter. Vérifiez toujours son numéro avant : les autres programmes doivent continuer à tourner.',
        },
      },
      {
        id: 'top',
        title: 'top — Monitoring en temps réel',
        description: 'Surveillez la consommation CPU et mémoire en direct',
        blocks: [
          {
            type: 'text',
            content:
              '`top` affiche une vue dynamique des processus actualisée en temps réel. Contrairement à `ps`, il se met à jour automatiquement et permet de voir qui consomme vos ressources. Pour une photo instantanée, `ps` sait aussi trier : `ps aux --sort=-%cpu | head -3` garde la ligne de titres et les deux processus qui utilisent le plus le processeur. Le moins devant `%cpu` met les plus gros en premier ; `%mem` trie par mémoire.',
            contentByEnv: {
              macos: '`top` affiche une vue dynamique des processus actualisée en temps réel. Contrairement à `ps`, il se met à jour automatiquement et permet de voir qui consomme vos ressources. Pour une photo instantanée, triez la sortie de `ps` : `ps aux | sort -k4rn | head -3` garde les trois processus qui utilisent le plus de mémoire. `-k4` désigne la colonne 4 (la mémoire ; la 3 est le processeur), `r` met les plus gros en premier et `n` compare des nombres. La ligne de titres est triée avec les autres : elle se retrouve vers le bas, avec les processus à 0.0.',
              windows:
                '`Get-Process | Sort-Object CPU -Descending` prend une photo des programmes : les processus qui ont pris le plus de temps de processeur depuis leur lancement viennent en premier. La propriété `WorkingSet`, elle, donne la mémoire occupée. Pour une vue dynamique, utilisez le Gestionnaire des tâches (`taskmgr`).',
            },
          },
          {
            type: 'code',
            content: '$ top\ntop - 17:00:00 up 2 days,  4:00,  1 user,  load average: 0.15, 0.10, 0.08\nTasks:  95 total,   1 running,  94 sleeping\n%Cpu(s):  2.3 us,  0.7 sy,  0.0 ni, 96.8 id\nMiB Mem :   7900.0 total,   3200.0 free,   2400.0 used\n\n  PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND\n 2048 user      20   0  450000  25000  10000 S   2.3   0.3   0:05.23 node\n    1 root      20   0   22000   1500   1000 S   0.0   0.0   0:01.00 systemd',
            label: 'Sortie de top (Linux)',
            labelByEnv: { macos: 'Sortie de top', windows: 'Les dix qui ont pris le plus de temps de processeur' },
            contentByEnv: {
              macos: '$ top\nProcesses: 250 total, 2 running\nLoad Avg: 1.45, 1.30, 1.20\nCPU usage: 8.33% user, 4.16% sys, 87.50% idle\nPhysMem: 7300M used (1500M wired), 892M unused.\n\n  PID COMMAND      %CPU TIME     #TH   #WQ  #POR MEM   PURG CMPR\n 2048 node         2.5  00:05.23 10    2    50   25M   0    0',
              windows: 'PS> Get-Process | Sort-Object CPU -Descending | Select-Object -First 10 Name,CPU,WorkingSet\nName          CPU WorkingSet\n----          --- ----------\nChrome     124.5  350000000\nVSCode      45.2   80000000\nnode        12.3   45000000\n...\n# Pour une vue dynamique : ouvrez le Gestionnaire des tâches\n# ou tapez "taskmgr" dans la barre de recherche',
            },
          },
          {
            type: 'code',
            content: '$ ps aux --sort=-%cpu | head -3\nUSER       PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND\nuser      2048  0.1  1.2 450000 12288 pts/0    Sl   10:02   0:02 node\nroot         1  0.0  0.1  22544  1024 ?        Ss   10:00   0:01 /sbin/init\n\n# --sort=-%cpu : par processeur, le plus gourmand en premier\n# --sort=-%mem : par mémoire',
            label: 'Une photo triée des processus',
            contentByEnv: {
              macos: '$ ps aux | sort -k4rn | head -3\nuser      2048  0.1  1.2 450000 12288 pts/0    Sl   10:02   0:02 node\nuser      1234  0.0  0.2  15000  2048 pts/0    Ss   10:01   0:00 bash\nroot         1  0.0  0.1  22544  1024 ?        Ss   10:00   0:01 /sbin/init\n\n# sort -k4rn : par mémoire (colonne 4), la plus grosse en premier\n# sort -k3rn : par processeur (colonne 3)',
              windows: 'PS> Get-Process | Sort-Object CPU -Descending | Select-Object -First 3\n\n# Sort-Object CPU : par temps de processeur\n# Sort-Object WorkingSet : par mémoire occupée',
            },
          },
          {
            type: 'info',
            content:
              'Raccourcis dans `top` : `q` pour quitter, `k` pour tuer un processus (entrez le PID), `M` pour trier par mémoire, `P` pour trier par CPU, `h` pour l\'aide. Ici, le terminal simulé ne montre qu\'une image fixe : ces touches s\'essaient sur une vraie machine.',
            contentByEnv: {
              windows:
                'Pour voir la liste bouger en direct, ouvrez le Gestionnaire des tâches (`taskmgr`), onglet « Processus ». Un clic sur « Processeur » ou « Mémoire » trie la colonne.',
            },
          },
          {
            type: 'tip',
            content:
              '`htop` est une version améliorée de `top` avec interface colorée, navigation au clavier, et possibilité de tuer des processus visuellement. Installez-le avec `sudo apt install htop` (Ubuntu/Debian).',
            contentByEnv: {
              windows:
                'Un programme en tête de liste n\'est pas forcément fautif : un navigateur ouvert depuis ce matin a eu le temps d\'accumuler. Regardez s\'il **continue** de monter avant de l\'arrêter.',
              macos: '`htop` est disponible via Homebrew : `brew install htop`. Il améliore largement l\'expérience vs le `top` macOS natif. Activity Monitor offre une interface graphique équivalente.',
            },
          },
        ],
        exercise: {
          instruction: 'Quels processus occupent le plus de mémoire ? Affichez-les du plus gros au plus petit, et ne gardez que les 5 premières lignes.',
          instructionByEnv: {
            macos: 'Quels processus utilisent le plus le processeur ? Affichez-les du plus gros au plus petit, et ne gardez que les 5 premières lignes.',
            windows: 'Quels processus occupent le plus de mémoire ? Affichez les 5 premiers, du plus gros au plus petit.',
          },
          hint: 'La théorie trie par processeur et garde 3 lignes : changez la colonne de tri et le nombre de lignes.',
          hintByEnv: {
            macos: 'La théorie trie par mémoire et garde 3 lignes : changez le numéro de la colonne et le nombre de lignes.',
            windows: 'La théorie trie par processeur et garde les 3 premiers : changez la propriété de tri et le nombre.',
          },
          validate: validateTop,
          successMessage: 'Excellent ! Vous savez maintenant identifier les processus les plus gourmands.',
        },
      },
      {
        id: 'background',
        title: 'Processus en arrière-plan',
        description: 'Gérez plusieurs tâches simultanément avec bg, fg et &',
        blocks: [
          {
            type: 'text',
            content:
              'Unix permet de lancer des processus en arrière-plan pour continuer à utiliser le terminal pendant qu\'ils s\'exécutent. C\'est essentiel pour les tâches longues (compilation, téléchargements, serveurs de dev).',
            contentByEnv: {
              windows:
                'PowerShell offre des **jobs** pour l\'exécution en arrière-plan : `Start-Job`, `Get-Job`, `Receive-Job`. C\'est plus puissant que le `&` Unix mais la syntaxe est différente.',
            },
          },
          {
            type: 'code',
            content: '$ long-task &            # lancer en arrière-plan\n[1] 1234               # [numéro] PID\n\n$ jobs                  # lister les jobs\n[1]+  Running    long-task &\n\n$ fg %1                 # ramener au premier plan\n$ bg %1                 # reprendre en arrière-plan\n\n# Ctrl+Z : suspendre le processus actuel\n# Ctrl+C : arrêter le processus actuel',
            label: 'Gestion des processus (Linux/macOS)',
            contentByEnv: {
              windows: 'PS> $job = Start-Job -ScriptBlock { Start-Sleep 30; "Terminé!" }\nPS> Get-Job\nId Name    State\n-- ----    -----\n 1 Job1    Running\n\nPS> Receive-Job -Id 1    # lire la sortie\nPS> Stop-Job -Id 1       # arrêter le job\nPS> Remove-Job -Id 1     # nettoyer',
            },
            labelByEnv: {
              windows: 'Jobs PowerShell (Start-Job / Get-Job)',
            },
          },
          {
            type: 'code',
            content: '# Exemple pratique : serveur dev en arrière-plan\n$ npm run dev &\n[1] 5678\n$ # Vous pouvez continuer à travailler ici\n$ echo "Serveur lancé !"\nServeur lancé !\n$ jobs\n[1]+  Running    npm run dev &\n# Pour l\'arrêter : kill %1   (ou kill $(lsof -t -i:3000))',
            label: 'Serveur de développement en arrière-plan',
            contentByEnv: {
              windows: 'PS> $devServer = Start-Job -ScriptBlock { npm run dev }\nPS> # Continuez à travailler dans ce terminal\nPS> Get-Job\nPS> Stop-Job $devServer\n\n# Alternative : ouvrir un deuxième terminal PowerShell\n# (Windows Terminal avec onglets est idéal pour ça)',
            },
            labelByEnv: {
              windows: 'Serveur de dev en background (PowerShell)',
            },
          },
          {
            type: 'tip',
            content:
              'En développement quotidien, il est plus clair d\'utiliser plusieurs onglets de terminal (Windows Terminal, iTerm2, tmux) plutôt que `&`. Les jobs en arrière-plan peuvent s\'oublier et consommer des ressources.',
          },
        ],
        exercise: {
          instruction: 'Avez-vous laissé une tâche tourner en arrière-plan ? Affichez la liste. Elle sera sans doute vide ici, et c\'est normal.',
          instructionByEnv: { windows: 'Avez-vous laissé une tâche PowerShell tourner en arrière-plan ? Affichez la liste. Elle sera sans doute vide ici, et c\'est normal.' },
          hint: 'Quatre lettres, sans option : un mot anglais au pluriel, que la théorie utilise après avoir lancé une tâche avec `&`.',
          hintByEnv: { windows: 'Le verbe Get et le nom des tâches PowerShell, au singulier, reliés par un tiret.' },
          validate: validateBackground,
          successMessage: 'Bien ! Vous connaissez maintenant les mécanismes de gestion des processus en arrière-plan.',
        },
      },
      missionProcessus,
    ],
  },
  {
    id: 'redirection',
    title: 'Redirection & Pipes',
    description: 'Chaîne les commandes et redirige les flux de données',
    iconName: 'GitMerge',
    color: '#06b6d4',
    level: 2,
    prerequisites: ['navigation', 'fichiers', 'lecture'],
    unlocks: ['shell_scripts', 'logs_observability'],
    lessons: [
      {
        id: 'redirection-sortie',
        title: '> et >> — Redirection de sortie',
        description: 'Redirigez la sortie d\'une commande vers un fichier',
        blocks: [
          {
            type: 'text',
            content:
              'Par défaut, les commandes affichent leur résultat dans le terminal. Vous pouvez rediriger cette sortie vers un fichier avec `>` (écraser) ou `>>` (ajouter).',
            contentByEnv: {
              windows: 'Par défaut, les commandes affichent leur résultat dans le terminal. Vous pouvez rediriger cette sortie vers un fichier avec `>` (écraser) ou `>>` (ajouter).\n\nAvec `Write-Output`, mettez une phrase entre guillemets : sans eux, chaque mot part sur sa propre ligne.',
            },
          },
          {
            type: 'code',
            content: '$ echo "Bonjour" > salutation.txt\n$ cat salutation.txt\nBonjour',
            contentByEnv: {
              windows: 'PS> Write-Output "Bonjour" > salutation.txt\nPS> Get-Content salutation.txt\nBonjour',
            },
            label: '> Écrire dans un fichier',
          },
          {
            type: 'code',
            content: '$ echo "Première ligne" > fichier.txt\n$ echo "Deuxième ligne" >> fichier.txt\n$ cat fichier.txt\nPremière ligne\nDeuxième ligne',
            contentByEnv: {
              windows: 'PS> Write-Output "Première ligne" > fichier.txt\nPS> Write-Output "Deuxième ligne" >> fichier.txt\nPS> Get-Content fichier.txt\nPremière ligne\nDeuxième ligne',
            },
            label: '>> Ajouter à un fichier',
          },
          {
            type: 'warning',
            content:
              '`>` écrase le fichier existant ! Utilisez `>>` pour ajouter du contenu sans perdre ce qui existe déjà.',
          },
          {
            type: 'code',
            content: '$ ls -la > liste-fichiers.txt\n$ cat liste-fichiers.txt\n[liste de tous les fichiers]',
            contentByEnv: {
              windows: 'PS> Get-ChildItem -Name > liste-fichiers.txt\nPS> Get-Content liste-fichiers.txt\nContacts\nDesktop\nDocuments\nDownloads\nFavorites\nLinks\nMusic\nPictures\nprojets\nSaved Games\nSearches\nVideos',
            },
            label: 'Sauvegarder le résultat d\'une commande',
          },
        ],
        exercise: {
          instruction: 'Créez un fichier `bonjour.txt` qui contient la phrase `Bonjour le monde!`.',
          hint: 'Faites afficher la phrase, entre guillemets, puis envoyez-la dans le fichier au lieu de l\'écran.',
          validate: validateRedirectionSortie,
          reached: ({ state }) => /^Bonjour le monde ?!$/.test(homeFileContent(state, 'bonjour.txt')?.trim() ?? ''),
          successMessage: 'Excellent ! Vous savez créer des fichiers par redirection.',
        },
      },
      {
        id: 'pipes',
        title: '| — Les pipes',
        description: 'Chaînez plusieurs commandes pour créer des pipelines puissants',
        blocks: [
          {
            type: 'text',
            content:
              'Le pipe `|` connecte la sortie d\'une commande à l\'entrée de la suivante. C\'est l\'une des fonctionnalités les plus puissantes du terminal Unix.',
          },
          {
            type: 'code',
            content: '$ ls Documents | wc -l\n2',
            contentByEnv: {
              windows: 'PS> Get-ChildItem Documents | Measure-Object\n\nCount             : 2\nAverage           : \nSum               : \nMaximum           : \nMinimum           : \nStandardDeviation : \nProperty          : \n',
            },
            labelByEnv: { windows: 'Compter les fichiers' },
            label: 'Compter les fichiers',
          },
          {
            type: 'code',
            content: '$ cat Documents/notes.txt | grep "Tâche"\nTâches du jour:',
            contentByEnv: {
              windows: 'PS> Get-Content Documents/notes.txt | Select-String "Tâche"\nTâches du jour:',
            },
            label: 'Filtrer le contenu',
          },
          {
            type: 'code',
            content: '$ ls -la | grep "^d"\ndrwxr-xr-x 5 user user   4096 Mar 30 10:00 .\ndrwxr-xr-x 5 user user   4096 Mar 30 10:00 ..\ndrwxr-xr-x 2 user user   4096 Mar 30 10:00 Documents\ndrwxr-xr-x 2 user user   4096 Mar 30 10:00 Downloads\ndrwxr-xr-x 2 user user   4096 Mar 30 10:00 projets',
            contentByEnv: {
              macos: '$ ls -la | grep "^d"\ndrwxr-xr-x 14 user staff    448 Mar 30 10:00 .\ndrwxr-xr-x 14 user staff    448 Mar 30 10:00 ..\ndrwx------ 2 user staff     64 Mar 30 10:00 Desktop\ndrwx------ 4 user staff    128 Mar 30 10:00 Documents\ndrwx------ 2 user staff     64 Mar 30 10:00 Downloads\ndrwx------ 2 user staff     64 Mar 30 10:00 Library\ndrwx------ 2 user staff     64 Mar 30 10:00 Movies\ndrwx------ 2 user staff     64 Mar 30 10:00 Music\ndrwx------ 2 user staff     64 Mar 30 10:00 Pictures\ndrwxr-xr-x 2 user staff     64 Mar 30 10:00 Public\ndrwxr-xr-x 5 user staff    160 Mar 30 10:00 projets',
              windows: 'PS> Get-ChildItem -Name | Select-String "^d"\nDesktop\nDocuments\nDownloads',
            },
            labelByEnv: { windows: 'Filtrer les noms qui commencent par d' },
            label: 'Filtrer les répertoires',
          },
          {
            type: 'info',
            content:
              'Vous pouvez chaîner autant de pipes que vous voulez : `cat fichier | grep motif | wc -l` compte les lignes contenant un motif.',
            contentByEnv: {
              windows: 'Vous pouvez chaîner autant de pipes que vous voulez : `Get-Content fichier | Select-String motif | Measure-Object` compte les lignes contenant un motif.',
            },
          },
          {
            type: 'tip',
            content:
              'La philosophie Unix : faire une chose, la faire bien, et s\'interfacer avec d\'autres programmes. Les pipes permettent de composer des outils simples en pipelines puissants.',
          },
        ],
        exercise: {
          instruction: 'Combien d\'éléments y a-t-il dans le répertoire courant ? Faites-les compter par le terminal, en une seule ligne.',
          hint: 'Listez le répertoire, puis envoyez la liste, avec un pipe, à la commande qui compte les lignes.',
          hintByEnv: { windows: 'Listez le répertoire, puis envoyez la liste, avec un pipe, à la commande qui mesure (Measure).' },
          validate: validatePipes,
          reached: countsCurrentDirectory,
          successMessage: 'Bravo ! Vous maîtrisez maintenant les pipes — l\'essence de la ligne de commande.',
        },
      },
      {
        id: 'stderr',
        title: 'Redirection des erreurs',
        description: 'Gérez stdout et stderr séparément pour des logs propres',
        blocks: [
          {
            type: 'text',
            content:
              'Chaque commande Unix a deux canaux de sortie : **stdout** (sortie standard, fd=1) et **stderr** (sortie d\'erreur, fd=2). Par défaut, les deux s\'affichent dans le terminal, mais on peut les rediriger séparément.',
            contentByEnv: {
              windows:
                'PowerShell utilise le même concept : stdout est le flux de succès (stream 1), stderr est le flux d\'erreur (stream 2). La syntaxe est légèrement différente de bash.',
            },
          },
          {
            type: 'code',
            content: '$ ls absent.pdf\nls: cannot access \'absent.pdf\': No such file or directory\n\n$ ls absent.pdf 2> erreurs.log\n# L\'erreur va dans le fichier, rien ne s\'affiche\n\n$ ls Documents/ 2> erreurs.log\nnotes.txt  rapport.md\n# stdout s\'affiche, stderr va dans le fichier',
            label: '2> — rediriger stderr seul',
            contentByEnv: {
              macos: '$ ls absent.pdf\nls: absent.pdf: No such file or directory\n\n$ ls absent.pdf 2> erreurs.log\n# L\'erreur va dans le fichier, rien ne s\'affiche\n\n$ ls Documents/ 2> erreurs.log\nnotes.txt  rapport.md\n# stdout s\'affiche, stderr va dans le fichier',
              windows: 'PS> Get-Item absent.pdf 2> erreurs.log\n# L\'erreur va dans le fichier, rien ne s\'affiche\n\nPS> Get-ChildItem Documents -Name 2> erreurs.log\nnotes.txt\nrapport.md\n# Le résultat s\'affiche, les erreurs vont dans le fichier',
            },
            labelByEnv: {
              windows: '2> — rediriger les erreurs (PowerShell)',
            },
          },
          {
            type: 'code',
            content: '$ command > output.log 2>&1\n# stdout ET stderr → output.log\n\n$ command > output.log 2>/dev/null\n# stdout → output.log, stderr → poubelle\n\n$ command 2>&1 | grep "Error"\n# Chercher "Error" dans stdout + stderr',
            label: '2>&1 et /dev/null',
            contentByEnv: {
              windows: 'PS> command > output.log 2>&1\n# Même syntaxe — fonctionne en PowerShell !\n\nPS> command > output.log 2>$null\n# stderr → poubelle ($null = /dev/null Windows)\n\nPS> command *>&1 | Select-String "Error"\n# Tous les flux → stdout → grep',
            },
            labelByEnv: {
              windows: '2>&1 et $null (PowerShell)',
            },
          },
          {
            type: 'info',
            content:
              '`/dev/null` est un fichier spécial Unix qui absorbe tout ce qu\'on y écrit. C\'est la "poubelle" du terminal. `2>/dev/null` est très courant dans les scripts pour ignorer les erreurs non critiques.',
            contentByEnv: {
              windows:
                '`$null` est l\'équivalent PowerShell de `/dev/null`. `Out-Null` est aussi utilisé : `command | Out-Null` supprime toute la sortie. `2>$null` supprime uniquement stderr.',
            },
          },
          {
            type: 'warning',
            content:
              'Ne redirigez pas `2>/dev/null` systématiquement pour "éviter les messages d\'erreur". Vous masquez des problèmes réels. Utilisez-le uniquement pour les erreurs que vous avez analysées et décidé d\'ignorer.',
            contentByEnv: {
              windows: 'Ne redirigez pas `2>$null` systématiquement pour "éviter les messages d\'erreur". Vous masquez des problèmes réels. Utilisez-le uniquement pour les erreurs que vous avez analysées et décidé d\'ignorer.',
            },
          },
        ],
        exercise: {
          instruction: 'Demandez un fichier qui n\'existe pas, mais gardez le message d\'erreur dans un fichier au lieu de l\'afficher. Puis relisez ce que ce fichier a capturé.',
          hint: 'Chaque étape dit le résultat à obtenir. La théorie montre la commande avec un autre exemple : à vous de l\'adapter.',
          steps: [
            {
              instruction: 'Listez `fichier-inexistant`, qui n\'existe pas, et envoyez l\'erreur dans `erreurs.txt`. Rien ne doit s\'afficher.',
              instructionByEnv: { windows: 'Demandez l\'élément `fichier-inexistant`, qui n\'existe pas, et envoyez l\'erreur dans `erreurs.txt`. Rien ne doit s\'afficher.' },
              hint: 'Le canal des erreurs porte un numéro : collez-le devant le symbole de redirection.',
              // Done when the file really holds an error message, not when the command merely contains `2>`.
              check: (ctx) => stepAccepts(validateStderr, ctx) && Boolean(repoFile(ctx.state, 'erreurs.txt')),
              warn: (ctx) =>
                stepAccepts(validateStderr, ctx)
                  ? 'Cette commande n\'a produit aucune erreur : `erreurs.txt` est vide. Demandez un fichier qui n\'existe pas.'
                  : undefined,
            },
            {
              instruction: 'Rien ne s\'est affiché : l\'erreur est dans `erreurs.txt`. Lisez-la.',
              hint: 'La commande qui affiche le contenu d\'un fichier, vue dans le module Lecture.',
              check: (ctx) =>
                showsErrorFile(ctx) ||
                (/^(cat|less|more|head|tail|get-content|gc|type)\s+(\.[\\/])?erreurs\.txt$/i.test(ctx.command.trim()) && !printedError(ctx.lines) && printed(ctx.lines).trim() !== ''),
            },
          ],
          successMessage: 'Parfait ! Vous gérez maintenant stdout et stderr séparément.',
        },
      },
      {
        id: 'tee',
        title: 'tee — Afficher ET sauvegarder',
        description: 'Divisez la sortie pour l\'afficher et la sauvegarder simultanément',
        blocks: [
          {
            type: 'text',
            content:
              '`tee` reçoit ce que lui envoie le pipe, l\'affiche à l\'écran ET l\'écrit dans un fichier. Son nom vient du raccord en T de plomberie. Très utile pour les longues opérations qu\'on veut suivre ET garder.',
            contentByEnv: {
              windows:
                '`Tee-Object` est l\'équivalent PowerShell de `tee`. Il peut envoyer la sortie vers un fichier ou une variable tout en la laissant continuer dans le pipeline.',
            },
          },
          {
            type: 'code',
            content: '$ ls -la | tee liste.txt\n[affiche la liste dans le terminal]\n[et sauvegarde dans liste.txt]\n\n$ npm run build 2>&1 | tee build.log\n# Voir le build en direct + garder le log (2>&1 : les erreurs aussi)\n\n$ tee -a fichier.txt\n# -a : ajouter au lieu d\'écraser',
            label: 'tee — exemples',
            contentByEnv: {
              windows: 'PS> Get-ChildItem | Tee-Object -FilePath liste.txt\n[affiche la liste]\n[sauvegarde dans liste.txt]\n\nPS> npm run build 2>&1 | Tee-Object -FilePath build.log\n# Build visible + log sauvegardé\n\nPS> Get-Process | Tee-Object -Variable procs\n# Affiche ET stocke dans $procs',
            },
            labelByEnv: {
              windows: 'Tee-Object — exemples PowerShell',
            },
          },
          {
            type: 'info',
            content:
              'Cas d\'usage typiques de `tee` :\n• `df -h | tee disque.txt` : voir la place libre et en garder une trace\n• `ping -c 4 example.com | tee reseau.txt` : suivre un essai réseau, puis l\'envoyer au support\n• `make install | tee install.log` : garder le journal d\'une installation',
            contentByEnv: {
              windows:
                'Cas d\'usage typiques de `Tee-Object` :\n• `Get-Process | Tee-Object -FilePath processus.txt` : voir ce qui tourne et en garder une trace\n• `ping example.com | Tee-Object -FilePath reseau.txt` : suivre un essai réseau, puis l\'envoyer au support',
            },
          },
          {
            type: 'tip',
            content:
              'Combiné avec `2>&1`, `tee` capture toute la sortie d\'une commande longue sans bloquer l\'affichage en temps réel. C\'est bien plus pratique que de rediriger vers un fichier et attendre la fin pour lire le log.',
            contentByEnv: {
              windows:
                'Dans un pipeline PowerShell, `Tee-Object` peut aussi stocker dans une variable : `Get-Process | Tee-Object -Variable result | Where-Object CPU -gt 10`. Vous avez la sortie filtrée ET tous les processus dans `$result`.',
            },
          },
        ],
        exercise: {
          instruction: 'Affichez la liste de vos fichiers et gardez-en une copie dans `ma-liste.txt`, en une seule commande.',
          hint: 'La commande qui liste, un pipe, puis celle de la leçon et le nom du fichier.',
          hintByEnv: { windows: 'La commande qui liste, un pipe, puis celle de la leçon avec son paramètre `-FilePath` et le nom du fichier.' },
          validate: validateTee,
          reached: listShownAndSaved,
          successMessage: 'Excellent ! tee est un outil indispensable pour les scripts de déploiement et les logs.',
        },
      },
      missionRedirection,
    ],
  },
  {
    id: 'variables',
    title: 'Variables & Scripts',
    description: 'Maîtrise les variables d\'environnement, les fichiers de config et l\'automatisation',
    iconName: 'Code2',
    color: '#f59e0b',
    level: 3,
    prerequisites: ['navigation', 'fichiers', 'lecture', 'permissions', 'redirection'],
    unlocks: ['reseau', 'git'],
    lessons: [
      {
        id: 'env-vars',
        title: 'Variables d\'environnement',
        description: 'Stockez et accédez à des valeurs globales dans votre shell',
        blocks: [
          {
            type: 'text',
            content:
              'Une variable d\'environnement est une paire clé/valeur stockée dans votre shell. Elle peut être lue par n\'importe quel programme. Par exemple, `PATH` contient la liste des répertoires où le shell cherche les commandes.',
          },
          {
            type: 'info',
            content:
              'Le mot `export` transmet la variable aux programmes que vous lancez ensuite, vos scripts compris. Sans lui, `VILLE=Namur` reste dans ce terminal : un script ne la verrait pas.',
            contentByEnv: {
              windows:
                'Le préfixe `$env:` transmet la variable aux programmes que vous lancez ensuite, vos scripts compris. Sans lui, `$ville = "Namur"` reste dans cette fenêtre : un autre programme ne la verrait pas.',
            },
          },
          {
            type: 'code',
            content: '$ export VILLE=Namur\n$ echo $VILLE\nNamur',
            contentByEnv: {
              windows: 'PS> $env:VILLE = "Namur"\nPS> echo $env:VILLE\nNamur',
            },
            label: 'Créer et lire une variable',
          },
          {
            type: 'info',
            content:
              'La commande `env` liste toutes les variables d\'environnement actives.',
            contentByEnv: {
              windows:
                '`Get-ChildItem Env:` liste toutes les variables d\'environnement actives. Les deux-points font partie du nom.',
            },
          },
          {
            type: 'tip',
            content:
              'Convention : les noms de variables d\'environnement sont en MAJUSCULES. Les noms en minuscules sont réservés aux variables locales au script.',
          },
        ],
        exercise: {
          instruction: 'Créez une variable d\'environnement nommée `GREETING`, qui contient `Hello`.',
          hint: 'Un mot-clé rend la variable visible des programmes. Suivent le nom, le signe égal et la valeur, sans espace entre eux.',
          hintByEnv: { windows: 'Le nom de la variable est précédé de `$env:`. La valeur vient après le signe égal, entre guillemets.' },
          validate: validateEnvVars,
          // `envVars` holds the exported variables only: `GREETING=Hello` alone stays in this shell.
          reached: ({ state }) => state.envVars.GREETING === 'Hello',
          successMessage: 'Parfait ! Vous avez créé votre première variable d\'environnement.',
        },
      },
      {
        id: 'path-variable',
        title: '$PATH — Le chemin des commandes',
        description: 'Comprenez comment le shell trouve vos commandes',
        blocks: [
          {
            type: 'text',
            content:
              '`$PATH` est la variable d\'environnement la plus importante. Elle contient une liste de répertoires, séparés par `:`. Quand vous tapez une commande, le shell cherche dans chacun de ces répertoires.',
            contentByEnv: {
              windows:
                '`$env:PATH` est la variable d\'environnement la plus importante. Elle contient une liste de dossiers, séparés par `;`. Quand vous tapez une commande, PowerShell cherche dans chacun de ces dossiers.',
            },
          },
          {
            type: 'code',
            content: '$ echo $PATH\n/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin',
            label: 'Afficher le PATH',
            contentByEnv: {
              windows: 'PS> echo $env:PATH\nC:\\Windows\\System32;C:\\Windows;C:\\Program Files\\Git\\bin',
            },
          },
          {
            type: 'code',
            content: '$ export PATH=$PATH:/opt/myapp/bin\n$ echo $PATH\n/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin:/opt/myapp/bin',
            label: 'Ajouter un répertoire au PATH',
            contentByEnv: {
              windows: 'PS> $env:PATH = "$env:PATH;C:\\outils"\nPS> $env:PATH\nC:\\Windows\\System32;C:\\Windows;C:\\Program Files\\Git\\bin;C:\\outils',
            },
          },
          {
            type: 'warning',
            content:
              'Modifier le PATH avec `export` dans le terminal est temporaire (jusqu\'à la fermeture). Pour le rendre permanent, ajoutez la même ligne au fichier de configuration de votre shell, `~/.bashrc`.',
            contentByEnv: {
              macos:
                'Modifier le PATH avec `export` dans le terminal est temporaire (jusqu\'à la fermeture). Pour le rendre permanent, ajoutez la même ligne au fichier de configuration de votre shell, `~/.zshrc`.',
              windows:
                'Modifier `$env:PATH` dans PowerShell est temporaire (jusqu\'à la fermeture de la fenêtre). Pour le rendre permanent, ajoutez la même ligne à votre profil PowerShell (le fichier `$PROFILE`).',
            },
          },
        ],
        exercise: {
          instruction: 'Dans quels répertoires le shell cherche-t-il vos commandes ? Affichez la variable qui en contient la liste.',
          hint: 'La commande qui affiche un texte affiche aussi une variable, à condition de mettre un `$` devant son nom.',
          hintByEnv: { windows: 'La commande qui affiche un texte affiche aussi une variable, à condition de mettre `$env:` devant son nom.' },
          validate: validatePathVariable,
          reached: showsPathVariable,
          successMessage: 'Excellent ! Vous voyez maintenant les répertoires où le shell cherche vos commandes.',
        },
      },
      {
        id: 'shell-config',
        title: 'Fichiers de configuration shell',
        description: 'Personnalisez votre shell au démarrage avec .bashrc et .zshrc',
        blocks: [
          {
            type: 'text',
            content:
              'Chaque shell charge automatiquement des fichiers de configuration au démarrage. C\'est là que vous définissez vos variables permanentes, alias et fonctions.',
          },
          {
            type: 'info',
            content:
              'Votre shell est bash. Il lit deux fichiers, rangés dans votre dossier personnel (`~`) :\n• `~/.bashrc`, à chaque terminal ouvert : c\'est là que vont vos réglages.\n• `~/.profile`, quand vous ouvrez votre session.',
            contentByEnv: {
              macos:
                'Votre shell est zsh. Il lit deux fichiers, rangés dans votre dossier personnel (`~`) :\n• `~/.zshrc`, à chaque terminal ouvert : c\'est là que vont vos réglages.\n• `~/.zprofile`, juste avant, une fois par fenêtre ou onglet ouvert.\nVous croiserez aussi `~/.bashrc` et `~/.profile`, les fichiers de bash, l\'ancien shell des Mac.',
              windows:
                'PowerShell lit un fichier à chaque ouverture : votre **profil**. Son chemin est long, alors une variable le garde pour vous : `$PROFILE`.',
            },
          },
          {
            type: 'code',
            content: '# Dans ~/.bashrc :\nexport EDITOR=nano\nexport NODE_ENV=development\nalias ll="ls -la"\nalias gs="git status"',
            contentByEnv: {
              macos: '# Dans ~/.zshrc :\nexport EDITOR=nano\nexport NODE_ENV=development\nalias ll="ls -la"\nalias gs="git status"',
              windows: '# Dans $PROFILE :\n$env:EDITOR = "code"\n$env:NODE_ENV = "development"\nSet-Alias ll Get-ChildItem\nfunction gs { git status }',
            },
            labelByEnv: { macos: 'Contenu typique de .zshrc', windows: 'Contenu typique de $PROFILE' },
            label: 'Contenu typique de .bashrc',
          },
          {
            type: 'code',
            content: '$ cat ~/.profile\n# ~/.profile\n# Chargé lors de la connexion\nif [ -f ~/.bashrc ]; then\n  . ~/.bashrc\nfi',
            contentByEnv: {
              windows: '# Le chemin de votre profil\n$PROFILE\n\n# Son contenu (sur un PC neuf, une erreur : ce fichier n\'existe pas encore)\nGet-Content $PROFILE',
            },
            labelByEnv: { macos: 'Afficher un de ces fichiers : ici, un ancien de bash', windows: 'Afficher votre profil' },
            label: 'Afficher l\'un de ces fichiers',
          },
          {
            type: 'code',
            content: '$ echo \'alias c="clear"\' >> ~/.bashrc\n# >> ajoute la ligne à la fin. Un seul > remplacerait tout le fichier.\n$ tail -n 1 ~/.bashrc\nalias c="clear"',
            contentByEnv: {
              macos: '$ echo \'alias c="clear"\' >> ~/.zshrc\n# >> ajoute la ligne à la fin. Un seul > remplacerait tout le fichier.\n$ tail -n 1 ~/.zshrc\nalias c="clear"',
              windows: '# Sur un PC neuf, d\'abord, une seule fois : New-Item $PROFILE -Force crée le profil\n# (jamais s\'il existe : il le vide), et Set-ExecutionPolicy -Scope CurrentUser RemoteSigned\n# permet à PowerShell de le lire.\nPS> Add-Content $PROFILE \'Set-Alias notes notepad\'\n# Add-Content ajoute la ligne à la fin. Set-Content remplacerait tout le fichier.\nPS> Get-Content $PROFILE -Tail 1\nSet-Alias notes notepad',
            },
            label: 'Ajouter une ligne à ce fichier',
          },
          {
            type: 'tip',
            content:
              'Après avoir modifié votre fichier de config, rechargez-le sans relancer le terminal : `source ~/.bashrc`. Un point fait la même chose : `. ~/.bashrc`.',
            contentByEnv: {
              macos: 'Après avoir modifié votre fichier de config, rechargez-le sans relancer le terminal : `source ~/.zshrc`. Un point fait la même chose : `. ~/.zshrc`.',
              windows: 'Après avoir modifié votre profil, rechargez-le sans relancer le terminal : `. $PROFILE` (un point, une espace, puis le chemin). Pas encore de profil ? `New-Item $PROFILE -Force` le crée, avec son dossier. Attention : sur un profil existant, `-Force` le vide.',
            },
          },
        ],
        exercise: {
          instruction: 'Affichez le contenu du fichier de configuration de bash, votre shell.',
          instructionByEnv: {
            macos: 'Affichez le contenu du fichier que zsh, votre shell, lit à chaque terminal ouvert : celui de vos réglages.',
            windows: 'Affichez le contenu de votre profil, le fichier de configuration de PowerShell.',
          },
          hint: 'C\'est un fichier caché de votre répertoire personnel (`~`). La commande qui affiche un fichier, vous la connaissez déjà.',
          hintByEnv: { windows: 'Une variable contient déjà le chemin de ce fichier : donnez-la à la commande qui lit un fichier.' },
          validate: validateShellConfig,
          reached: showsShellConfig,
          setup: powershellProfile,
          successMessage: 'Bien joué ! Voici votre configuration shell actuelle.',
        },
      },
      {
        id: 'shell-history',
        title: 'L\'historique du shell — Ce que vos commandes racontent',
        description: 'Relisez vos commandes et protégez les secrets qui y traînent',
        blocks: [
          {
            type: 'text',
            content:
              'Le shell garde la liste des commandes que vous tapez. La flèche ↑ rappelle la précédente, et `history` affiche toute la liste, numérotée. Bash la garde en mémoire pendant la session, puis l\'écrit dans le fichier `~/.bash_history` quand vous fermez le terminal.',
            contentByEnv: {
              macos:
                'Le shell garde la liste des commandes que vous tapez. La flèche ↑ rappelle la précédente, et `history` affiche la liste, numérotée (zsh montre les 16 dernières). zsh l\'enregistre dans le fichier `~/.zsh_history`. Avec Oh My Zsh, chaque ligne y commence par son heure : `: 1766217600:0;commande`.',
              windows:
                'PowerShell garde deux listes. `Get-History` affiche les commandes de la session en cours. Le module PSReadLine (celui de la flèche ↑) écrit aussi chaque ligne dans un fichier, `ConsoleHost_history.txt`, qui survit à la fermeture de la fenêtre.',
            },
          },
          {
            type: 'code',
            content: '$ echo bonjour\nbonjour\n$ whoami\nuser\n$ history\n    1  echo bonjour\n    2  whoami\n    3  history',
            contentByEnv: {
              macos: '$ echo bonjour\nbonjour\n$ whoami\nuser\n$ history\n    1  echo bonjour\n    2  whoami',
              windows: '# Les commandes de la session en cours\nGet-History\n\n# Le fichier écrit par PSReadLine\nGet-Content (Get-PSReadLineOption).HistorySavePath',
            },
            label: 'Afficher l\'historique',
          },
          {
            type: 'tip',
            content: 'Retrouvez une ancienne commande avec `history | grep ssh`, ou n\'affichez que les 20 dernières avec `history 20`.',
            contentByEnv: {
              macos: 'Retrouvez une ancienne commande avec `history | grep ssh`, ou n\'affichez que les 20 dernières avec `history -20`.',
              windows: 'Retrouvez une ancienne commande avec `Get-History | Select-String ssh`, ou n\'affichez que les 20 dernières avec `Get-History -Count 20`.',
            },
          },
          {
            type: 'warning',
            content:
              '**Côté attaquant.** Un mot de passe tapé dans une commande, comme `mysql -u admin -pSoleil2026`, reste écrit en clair dans l\'historique. Lire les fichiers d\'historique est un des premiers réflexes d\'un testeur d\'intrusion qui arrive sur une machine (technique T1552.003 du référentiel MITRE ATT&CK). Bash crée `~/.bash_history` en `-rw-------` : si une copie ou un script le rend lisible par tous, n\'importe quel compte du serveur peut le lire.',
            contentByEnv: {
              macos:
                '**Côté attaquant.** Un mot de passe tapé dans une commande, comme `mysql -u admin -pSoleil2026`, reste écrit en clair dans l\'historique. Lire les fichiers d\'historique est un des premiers réflexes d\'un testeur d\'intrusion qui arrive sur une machine (technique T1552.003 du référentiel MITRE ATT&CK). zsh crée `~/.zsh_history` en `-rw-------` : si une copie ou un script le rend lisible par tous, n\'importe quel compte de la machine peut le lire.',
              windows:
                '**Côté attaquant.** Un mot de passe tapé dans une commande, comme `mysql -u admin -pSoleil2026`, reste écrit en clair dans l\'historique. Lire les fichiers d\'historique est un des premiers réflexes d\'un testeur d\'intrusion qui arrive sur une machine (technique T1552.003 du référentiel MITRE ATT&CK). PSReadLine n\'écrit pas dans son fichier les lignes qui contiennent `password`, `token`, `apikey`, `secret` ou `asplaintext`. Mais `-pSoleil2026` ne contient aucun de ces mots : la ligne reste.',
            },
          },
          {
            type: 'text',
            content:
              '**Côté défense.**\n• Ne mettez jamais un secret dans la commande. Avec `mysql -u admin -p` sans valeur, le programme demande le mot de passe sans l\'afficher.\n• Une commande qui commence par une espace n\'entre pas dans l\'historique : le `~/.bashrc` d\'Ubuntu règle `HISTCONTROL=ignoreboth`.\n• `history -d 12` efface la ligne 12, `history -c` vide la liste de la session. Le fichier garde ce qui y est déjà écrit : `history -w` le remplace par la liste de la session. Après un `history -c`, il devient donc vide.\n• Un secret qui a fuité se change. Effacer la ligne ne suffit pas.',
            contentByEnv: {
              macos:
                '**Côté défense.**\n• Ne mettez jamais un secret dans la commande. Avec `mysql -u admin -p` sans valeur, le programme demande le mot de passe sans l\'afficher.\n• Une commande qui commence par une espace n\'entre pas dans l\'historique si l\'option `setopt hist_ignore_space` est active. Oh My Zsh l\'active ; le zsh d\'origine de macOS, non : ajoutez-la à votre `~/.zshrc`.\n• zsh n\'a pas d\'option pour effacer une ligne : supprimez-la dans `~/.zsh_history` avec un éditeur, puis ouvrez un nouveau terminal.\n• Un secret qui a fuité se change. Effacer la ligne ne suffit pas.',
              windows:
                '**Côté défense.**\n• Ne mettez jamais un secret dans la commande : laissez le programme vous le demander.\n• `Clear-History` vide la liste de la session, pas le fichier de PSReadLine.\n• Pour effacer ce fichier : `Remove-Item (Get-PSReadLineOption).HistorySavePath`.\n• Un secret qui a fuité se change. Effacer la ligne ne suffit pas.',
            },
          },
          {
            type: 'code',
            content: '$  export JETON=abc123\n$ echo $JETON\nabc123\n$ history\n    1  echo $JETON\n    2  history',
            contentByEnv: {
              macos: '$  export JETON=abc123\n$ echo $JETON\nabc123\n$ history\n    1  echo $JETON',
              windows: '# PowerShell garde aussi les lignes qui commencent par une espace\n# Vider la liste de la session\nClear-History',
            },
            label: 'Une espace devant : la commande n\'est pas gardée',
          },
        ],
        exercise: {
          instruction: 'Mettez-vous dans la peau d\'un testeur d\'intrusion : trouvez le mot de passe qui traîne dans l\'historique d\'alice, fermez ce fichier aux autres comptes, puis vérifiez ses nouveaux droits.',
          instructionByEnv: { windows: 'Trouvez le mot de passe qui traîne dans votre propre historique PSReadLine, supprimez ce fichier, puis affichez la liste de la session.' },
          hint: 'Chaque étape dit le résultat à obtenir. La théorie montre la commande avec un autre exemple : à vous de l\'adapter.',
          steps: [
            {
              instruction: 'Lisez le fichier d\'historique d\'alice, dans `/home/alice`. Une ligne contient un mot de passe.',
              instructionByEnv: { macos: 'Lisez le fichier d\'historique d\'alice, dans `/Users/alice`. Une ligne contient un mot de passe.', windows: 'Lisez le fichier où PSReadLine garde votre historique : `AppData\\Roaming\\Microsoft\\Windows\\PowerShell\\PSReadLine\\ConsoleHost_history.txt`. Une ligne contient un mot de passe.' },
              hint: 'Il porte le même nom que votre propre fichier d\'historique, donné dans la théorie. Le point du début compte.',
              hintByEnv: { windows: 'La commande qui lit un fichier, puis ce chemin. La théorie montre aussi une forme plus courte, avec des parenthèses.' },
              // Observation step: any command that shows the leaked line (cat, grep, tail…). Also done once the file is protected (or removed on Windows).
              check: (ctx) => {
                if (ctx.env === 'windows' && !historyFile(ctx.state, ctx.env)) return true;
                if (ctx.env !== 'windows' && historyLocked(ctx.state, ctx.env)) return true;
                return printed(ctx.lines).includes('-pSoleil2026');
              },
              warn: ({ env, state }) => {
                if (env === 'windows') return undefined;
                return historyFile(state, env) ? undefined : HISTORY_GONE(env);
              },
            },
            {
              instruction: 'Le fichier est lisible par tous (`-rw-r--r--`). Fermez-le aux autres comptes : seule alice doit pouvoir le lire et l\'écrire.',
              instructionByEnv: { windows: 'Supprimez ce fichier. PSReadLine en recréera un propre.' },
              hint: 'Le mode a trois chiffres : lire (4) et écrire (2) s\'additionnent pour alice, zéro pour les autres. Et ce fichier n\'est pas à vous : il faut les droits d\'administrateur.',
              hintByEnv: { windows: 'La commande qui supprime, avec le même chemin. La flèche ↑ rappelle la commande précédente.' },
              check: (ctx) => (ctx.env === 'windows' ? !historyFile(ctx.state, ctx.env) : historyClosed(ctx.state, ctx.env)),
              warn: ({ command, env, state, lines }) => {
                if (env === 'windows') {
                  if (/^(remove-item|ri|rm|del|erase)\b/i.test(command.trim()) && printedError(lines)) return 'La suppression a échoué : vérifiez le chemin, il commence par `AppData\\Roaming`.';
                  return undefined;
                }
                const broken = historyBroken(state, env);
                if (broken) return broken;
                if (!/\bchmod\b/.test(command)) return undefined;
                if (/Operation not permitted/.test(printed(lines))) return 'Refusé : le fichier appartient à alice. Relancez la commande avec `sudo` devant.';
                if (printedError(lines)) return `La commande a échoué : vérifiez le mode (\`600\`) et le chemin \`${HISTORY_PATH[env]}\`.`;
                if (historyLocked(state, env)) return HISTORY_MODE;
                return 'Les autres comptes peuvent encore lire le fichier : le mode `600` ne laisse lire et écrire que sa propriétaire.';
              },
            },
            {
              instruction: 'Vérifiez les droits du fichier. Le mode doit être `-rw-------` : seule alice lit et écrit ce fichier. Relisez-le ensuite sans `sudo` : le shell répond `Permission denied`.',
              instructionByEnv: { windows: 'Le fichier a disparu, mais la session garde sa propre liste jusqu\'à la fermeture de PowerShell : affichez-la.' },
              hint: 'Le format long d\'une liste montre les droits. Donnez-lui le chemin du fichier.',
              hintByEnv: { windows: 'Un verbe (Get) et un nom (History), reliés par un tiret.' },
              // Observation step: the new mode, or the attacker's read now refused (`cat` without sudo).
              check: (ctx) => {
                if (ctx.env === 'windows') return /^(get-history|ghy|h|history)(\s.*)?$/i.test(ctx.command.trim()) && !historyFile(ctx.state, ctx.env);
                if (!historyClosed(ctx.state, ctx.env)) return false;
                const shown = printed(ctx.lines);
                return /^-\S{9}.*_history$/m.test(shown) || (/_history/.test(ctx.command) && /Permission denied/i.test(shown));
              },
              warn: ({ command, env, state, lines }) => {
                if (env === 'windows') return historyFile(state, env) ? 'Le fichier est revenu : supprimez-le à nouveau avec `Remove-Item`.' : undefined;
                const broken = historyBroken(state, env);
                if (broken) return broken;
                if (!historyLocked(state, env)) return `Le fichier est de nouveau lisible par tous : refermez-le avec \`sudo chmod 600 ${HISTORY_PATH[env]}\`.`;
                if (!historyClosed(state, env)) return HISTORY_MODE;
                if (/^sudo\b/.test(command.trim()) && printed(lines).includes('-pSoleil2026')) return 'Avec `sudo`, vous lisez tout : un attaquant n\'a pas ce droit. Relancez la commande sans `sudo`.';
                return undefined;
              },
            },
          ],
          setup: exposedShellHistory,
          successMessage: 'Bravo ! Vous avez trouvé le secret comme un attaquant, puis vous l\'avez mis à l\'abri comme un administrateur. Dans la vraie vie, ce mot de passe se change aussi : il a fuité.'
        },
      },
      {
        id: 'dotenv',
        title: 'Fichiers .env — Secrets et configuration',
        description: 'Gérez les variables sensibles de vos projets sans les committer',
        blocks: [
          {
            type: 'text',
            content:
              'Dans les projets de développement, les secrets (clés API, mots de passe de base de données) ne doivent **jamais** être dans le code source. La convention est de les stocker dans un fichier `.env` à la racine du projet.',
          },
          {
            type: 'code',
            content: '# .env — NE PAS COMMITTER\nDB_HOST=localhost\nDB_PORT=5432\nDB_NAME=myapp\nDB_USER=admin\nDB_PASSWORD=EXAMPLE_PASSWORD_NOT_REAL\nAPI_KEY=EXAMPLE_API_KEY_NOT_REAL\nNODE_ENV=development',
            label: 'Exemple de fichier .env',
          },
          {
            type: 'warning',
            content:
              'Ajoutez TOUJOURS `.env` à votre `.gitignore` ! Si vous commitez un fichier `.env` avec de vrais secrets, changez immédiatement tous les mots de passe et clés concernés.',
          },
          {
            type: 'info',
            content:
              'En développement Node.js, `dotenv` charge automatiquement les variables du fichier `.env` dans `process.env`. En Python, utilisez `python-dotenv`. Votre framework fait souvent ça automatiquement (Next.js, Vite, etc.).',
          },
          {
            type: 'tip',
            content:
              'Bonne pratique : fournissez un fichier `.env.example` avec des valeurs fictives dans le repo. Chaque développeur crée son `.env` local à partir de ce modèle.',
          },
        ],
        exercise: {
          instruction: 'Le répertoire `projets` contient un fichier caché, `.env`. Allez-y, puis affichez-le.',
          hint: 'Deux commandes que vous connaissez : une du module Navigation, une du module Lecture de fichiers.',
          steps: [
            {
              instruction: 'Entrez dans le dossier `projets`.',
              hint: 'La commande du module Navigation qui change de répertoire, suivie du nom du dossier.',
              check: ({ state }) => inHomeDir(state, 'projets'),
            },
            {
              instruction: 'Affichez le contenu du fichier caché `.env`.',
              hint: 'La commande qui affiche un fichier entier. Le point fait partie du nom.',
              check: (ctx) => stepAccepts(validateDotenv, ctx) || showsWholeFile('projets', '.env')(ctx),
            },
          ],
          successMessage: 'Parfait ! Vous voyez les variables d\'environnement du projet. Ne commitez jamais ce fichier !',
        },
      },
      {
        id: 'scripts',
        title: 'Scripts bash — Automatisez vos tâches',
        description: 'Créez vos premiers scripts exécutables',
        blocks: [
          {
            type: 'text',
            content:
              'Un script bash est simplement un fichier texte contenant des commandes. Sa première ligne, `#!/bin/bash` (le "shebang"), indique quel programme doit le lire. Écrivez-la toujours : sans elle, le résultat dépend du terminal qui lance le script.',
            contentByEnv: {
              windows:
                'Un script est simplement un fichier texte contenant des commandes, une par ligne. PowerShell les exécute de haut en bas, comme si vous les tapiez. Son nom finit par `.ps1`.',
            },
          },
          {
            type: 'code',
            content: '#!/bin/bash\n# Mon premier script\necho "Bonjour $USER !"\ndate\necho "Répertoire courant : $(pwd)"',
            label: 'Structure d\'un script bash',
            contentByEnv: { windows: '# Mon premier script\nWrite-Output "Bonjour $env:USERNAME !"\nGet-Date\nWrite-Output "Dossier courant : $(Get-Location)"' },
            labelByEnv: { windows: 'Structure d\'un script PowerShell' },
          },
          {
            type: 'code',
            content: '# 1. Créer le script : > écrit la première ligne, >> en ajoute une\n$ echo \'#!/bin/bash\' > bonjour.sh\n$ echo \'echo "Bonjour $USER !"\' >> bonjour.sh\n\n# 2. Le rendre exécutable\n$ chmod +x bonjour.sh\n\n# 3. L\'exécuter\n$ ./bonjour.sh\nBonjour user !',
            label: 'Créer et exécuter un script',
            contentByEnv: {
              windows: '# PowerShell a ses propres scripts : des fichiers .ps1\n# 1. Créer le script\nPS> Set-Content bonjour.ps1 \'Write-Output "Bonjour"\'\n\n# 2. Lui ajouter une ligne\nPS> Add-Content bonjour.ps1 \'Get-Date\'\n\n# 3. Autoriser vos scripts (une seule fois)\nPS> Set-ExecutionPolicy -Scope CurrentUser RemoteSigned\n\n# 4. L\'exécuter\nPS> .\\bonjour.ps1',
            },
          },
          {
            type: 'info',
            content:
              'Le `./` est obligatoire pour exécuter un script dans le répertoire courant — le shell ne cherche pas dans `.` par sécurité. Le script doit avoir le bit exécutable (`chmod +x`).',
            contentByEnv: {
              windows:
                'Le `.\\` est obligatoire pour exécuter un script du dossier courant. Sur un PC neuf, Windows refuse les scripts : autorisez les vôtres une fois pour toutes avec `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.',
            },
          },
          {
            type: 'tip',
            content:
              'Avant de lancer un script que vous n\'avez pas écrit, lisez-le avec `cat`. Un script exécute tout ce qu\'il contient, avec vos droits.',
            contentByEnv: {
              windows: 'PowerShell n\'exécute pas lui-même un script bash (`.sh`) : il faut donner le fichier à `bash`, celui de WSL ou de Git Bash. Exemple : `bash bonjour.sh`. Et avant de lancer un script que vous n\'avez pas écrit, lisez-le avec `Get-Content`.',
            },
          },
        ],
        exercise: {
          instruction: 'Dans le répertoire `projets`, lancez le script qui s\'y trouve déjà, puis écrivez et lancez le vôtre, `mon-script.sh`.',
          instructionByEnv: { windows: 'Dans le répertoire `projets`, lancez le script bash qui s\'y trouve déjà, puis écrivez et lancez votre propre script PowerShell, `mon-script.ps1`.' },
          hint: 'Chaque étape dit le résultat à obtenir. La théorie montre la commande avec un autre exemple : à vous de l\'adapter.',
          steps: [
            {
              instruction: 'Entrez dans le dossier `projets`.',
              hint: 'La commande du module Navigation qui change de répertoire, suivie du nom du dossier.',
              check: ({ state }) => inHomeDir(state, 'projets'),
            },
            {
              instruction: 'Lancez le script `script.sh`. Il est déjà exécutable.',
              instructionByEnv: { windows: 'Lancez `script.sh`. C\'est un script bash : PowerShell ne l\'exécute pas lui-même.' },
              hint: 'Le shell ne cherche pas dans le répertoire courant. Dites-lui que le script est ici, avec le point et la barre oblique.',
              hintByEnv: { windows: 'Le programme qui sait le lire d\'abord, le fichier ensuite.' },
              // The step says PowerShell does not run a .sh itself: only `bash script.sh` counts there.
              check: (ctx) => stepAccepts(validateScripts, ctx) && (ctx.env !== 'windows' || /^bash\s/i.test(ctx.command.trim())),
              warn: (ctx) => (ctx.env === 'windows' && /^\.[\\/]script\.sh$/i.test(ctx.command.trim())
                ? 'Sur un vrai PC, PowerShell ne lit pas ce fichier lui-même : donnez-le au programme qui comprend bash, avant son nom.'
                : undefined),
            },
            {
              instruction: 'À vous d\'écrire un script : créez `mon-script.sh`, qui lance une seule commande, `date`. La ligne `#!/bin/bash` n\'est pas une commande : vous pouvez la mettre devant.',
              instructionByEnv: { windows: 'À vous d\'écrire un script PowerShell : créez `mon-script.ps1`, qui contient une seule commande, `Get-Date`.' },
              hint: 'Affichez le texte `date`, mais envoyez-le dans le fichier au lieu de l\'écran.',
              hintByEnv: { windows: 'Un verbe (Set) et un nom (Content), reliés par un tiret, puis le fichier, puis le texte entre apostrophes.' },
              check: runsDate,
              warn: (ctx) => notADate(ctx) ?? (inHomeDir(ctx.state, 'projets') ? undefined : 'Le script doit être dans le dossier `projets` : revenez-y avec `cd ~/projets`.'),
            },
            {
              instruction: 'Votre script n\'est pas encore exécutable : donnez-lui ce droit.',
              instructionByEnv: { windows: 'Un PC neuf refuse les scripts. Autorisez les vôtres, pour votre compte seulement.' },
              hint: 'La commande qui change les droits, un plus, la lettre du droit d\'exécuter, puis le fichier.',
              hintByEnv: { windows: 'La théorie donne la commande : elle choisit la portée (votre compte), puis une politique qui n\'exige une signature que pour les scripts téléchargés.' },
              check: ({ env, state }) =>
                env === 'windows' ? state.executionPolicy === 'RemoteSigned' : homeFileMode(state, 'projets', OWN_SCRIPT[env])?.[3] === 'x',
              warn: ownScriptMissing,
            },
            {
              instruction: 'Lancez votre script : il doit afficher la date.',
              hint: 'Comme pour `script.sh`, avec le nom du vôtre.',
              hintByEnv: { windows: 'Le point, la barre inverse, puis le nom du fichier.' },
              check: (ctx) => stepAccepts(validateOwnScript, ctx) && ctx.lines.length > 0,
              warn: ownScriptMissing,
            },
          ],
          successMessage: 'Bravo ! Vous venez d\'écrire et de lancer votre premier script.',
        },
      },
      {
        id: 'cron',
        title: 'cron — Planifier des tâches',
        description: 'Automatisez l\'exécution de scripts à intervalles réguliers',
        blocks: [
          {
            type: 'text',
            content:
              '`cron` est le planificateur de tâches d\'Unix/Linux. Il permet d\'exécuter des scripts automatiquement selon un calendrier défini dans un fichier appelé "crontab".',
            contentByEnv: {
              windows:
                'Le **Planificateur de tâches** lance vos scripts tout seul, à l\'heure que vous choisissez : une sauvegarde chaque matin, un ménage chaque lundi. PowerShell le règle avec quelques commandes, sans ouvrir une seule fenêtre.',
            },
          },
          {
            type: 'code',
            content: '# Format d\'une ligne crontab :\n# minute   heure   jour   mois   jour_semaine   commande\n#   *         *      *      *          *          commande\n\n# Exemples :\n0 9 * * 1-5   /home/user/backup.sh      # Lundi-vendredi à 9h\n*/15 * * * *   /usr/bin/check-disk.sh    # Toutes les 15 minutes\n0 0 1 * *      /home/user/monthly.sh     # 1er du mois à minuit',
            contentByEnv: {
              macos: '# Format d\'une ligne crontab :\n# minute   heure   jour   mois   jour_semaine   commande\n#   *         *      *      *          *          commande\n\n# Exemples :\n0 9 * * 1-5   /Users/user/backup.sh      # Lundi-vendredi à 9h\n*/15 * * * *   /usr/bin/check-disk.sh    # Toutes les 15 minutes\n0 0 1 * *      /Users/user/monthly.sh     # 1er du mois à minuit',
              windows: '# Chaque jour à 8 h\n$trigger = New-ScheduledTaskTrigger -Daily -At 8am\n\n# Chaque lundi à 9 h\n$trigger = New-ScheduledTaskTrigger -Weekly -DaysOfWeek Monday -At 9am\n\n# Au démarrage de la machine\n$trigger = New-ScheduledTaskTrigger -AtStartup',
            },
            label: 'Syntaxe crontab',
            labelByEnv: { windows: 'Dire quand : le déclencheur' },
          },
          {
            type: 'code',
            content: '# Les horaires les plus demandés\n0 8 * * *       # chaque jour à 8 h\n0 9 * * 1       # chaque lundi à 9 h\n0 * * * *       # chaque heure, à la minute 0\n*/5 * * * *     # toutes les 5 minutes\n0 9-17 * * 1-5  # chaque heure de la journée de travail, du lundi au vendredi\n0 0 * * 0       # chaque dimanche à minuit (7 marche aussi)\n@daily          # raccourci : chaque jour à minuit\n@reboot         # une fois, au démarrage de la machine',
            contentByEnv: {
              windows: '# Chaque jour à 8 h, lancer backup.ps1\n$action = New-ScheduledTaskAction -Execute "powershell.exe" -Argument "-File C:\\Users\\user\\backup.ps1"\n$trigger = New-ScheduledTaskTrigger -Daily -At 8am\nRegister-ScheduledTask -TaskName "Backup" -Action $action -Trigger $trigger',
            },
            label: 'Horaires courants',
            labelByEnv: { windows: 'Une tâche chaque jour à 8 h' },
          },
          {
            type: 'text',
            content:
              'Chaque étoile veut dire « à chaque fois ». `*/5` dans le champ des minutes se lit « toutes les 5 minutes », `1-5` dans celui des jours « du lundi au vendredi », et `1,15` dans celui du jour du mois « le 1er et le 15 ». L\'heure est celle de la machine.',
            contentByEnv: {
              windows:
                'L\'action dit quoi lancer, le déclencheur dit quand, et `Register-ScheduledTask` enregistre les deux sous un nom. Pour supprimer la tâche : `Unregister-ScheduledTask -TaskName "Backup"`.',
            },
          },
          {
            type: 'warning',
            content:
              'Un script qui marche à la main et pas dans cron ? cron ne lit pas votre `.bashrc` et son `PATH` est réduit : écrivez les chemins complets. Et gardez une trace des erreurs en ajoutant `>> /home/user/cron.log 2>&1` à la fin de la ligne.',
            contentByEnv: {
              macos:
                'Un script qui marche à la main et pas dans cron ? cron ne lit pas votre `.zshrc` et son `PATH` est réduit : écrivez les chemins complets. Et gardez une trace des erreurs en ajoutant `>> /Users/user/cron.log 2>&1` à la fin de la ligne.',
              windows:
                'Un script qui marche à la main et pas en tâche planifiée ? Écrivez les chemins complets : la tâche ne démarre pas dans le dossier où vous travaillez. Et sur un Windows neuf, les scripts sont bloqués : autorisez-les une fois avec `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.',
            },
          },
          {
            type: 'code',
            content: '$ crontab -l       # Lister les tâches planifiées\n$ crontab -e       # Éditer (ouvre vi/nano)\n$ crontab -r       # Supprimer TOUTES les tâches, sans confirmation',
            contentByEnv: {
              windows: 'PS> Get-ScheduledTask       # Lister les tâches planifiées',
            },
            label: 'Commandes crontab',
            labelByEnv: { windows: 'Voir ce qui est planifié' },
          },
          {
            type: 'info',
            content:
              'Une tâche planifiée ne tourne que si l\'ordinateur est allumé à l\'heure dite. Sous Windows, le même travail revient au Planificateur de tâches.',
            contentByEnv: {
              windows:
                'Le **Planificateur de tâches** a aussi sa fenêtre : `taskschd.msc`. En PowerShell, `Get-ScheduledTask` liste les tâches, `Register-ScheduledTask` en crée une. Sous Linux et macOS, l\'outil s\'appelle cron.',
            },
          },
          {
            type: 'tip',
            content:
              'Utilisez https://crontab.guru pour vérifier la syntaxe de vos expressions cron avant de les utiliser en production.',
            contentByEnv: {
              windows:
                'Avant de compter sur une tâche planifiée, lancez-la une fois à la main : `Start-ScheduledTask -TaskName "Backup"`. Une sauvegarde qu\'on n\'a jamais vue tourner n\'est pas une sauvegarde.',
            },
          },
        ],
        exercise: {
          instruction: 'Affichez la liste de vos tâches planifiées.',
          hint: 'Une option par action, d\'une seule lettre. Prenez celle qui liste, surtout pas celle qui supprime tout.',
          hintByEnv: { windows: 'Un verbe (Get) et un nom (ScheduledTask), reliés par un tiret.' },
          validate: validateCron,
          successMessage: 'Parfait ! Vous savez maintenant lister vos tâches planifiées.',
        },
      },
      missionVariables,
    ],
  },
  scripts,
  donnees,
  // ========================
  // MODULE: PERSONNALISER SON TERMINAL
  // ========================
  {
    id: 'personnaliser',
    title: 'Personnaliser son terminal',
    description: 'Raccourcis, invite, thèmes, couleurs : un terminal à ton goût, sur Linux, macOS et Windows',
    iconName: 'Palette',
    color: '#818cf8',
    level: 3,
    // Open to everyone: some come for this module only, and its lessons explain the file they change.
    prerequisites: [],
    unlocks: [],
    lessons: [raccourcis, invite, themes, themePerso],
  },

  {
    id: 'reseau',
    title: 'Réseau & SSH',
    description: 'Teste la connectivité, effectue des requêtes HTTP et connecte-toi à des serveurs distants',
    iconName: 'Globe',
    color: '#06b6d4',
    level: 3,
    prerequisites: ['variables'],
    unlocks: ['github-collaboration'],
    lessons: [
      {
        id: 'ping',
        title: 'ping — Tester la connectivité',
        description: 'Vérifiez si un hôte est accessible sur le réseau',
        blocks: [
          {
            type: 'text',
            content:
              '`ping` envoie de petits messages à une machine du réseau (un « hôte ») et attend sa réponse. Il dit si elle répond, et en combien de temps (la « latence », en millisecondes). C\'est le premier réflexe pour diagnostiquer un problème réseau.',
          },
          {
            type: 'code',
            content: '$ ping -c 2 google.com\nPING google.com (142.250.74.46) 56(84) bytes of data.\n64 bytes from google.com (142.250.74.46): icmp_seq=1 ttl=54 time=12.3 ms\n64 bytes from google.com (142.250.74.46): icmp_seq=2 ttl=54 time=11.8 ms\n\n--- google.com ping statistics ---\n2 packets transmitted, 2 received, 0% packet loss, time 1001ms\nrtt min/avg/max/mdev = 11.800/12.050/12.300/0.250 ms',
            label: 'Exemple (Linux)',
            labelByEnv: {
              macos: 'Exemple (macOS)',
              windows: 'Exemple (Windows)',
            },
            contentByEnv: {
              macos: '$ ping google.com\nPING google.com (142.250.74.46): 56 data bytes\n64 bytes from google.com: icmp_seq=0 ttl=54 time=12.3 ms\n64 bytes from google.com: icmp_seq=1 ttl=54 time=11.8 ms\n64 bytes from google.com: icmp_seq=2 ttl=54 time=12.1 ms\n\n--- google.com ping statistics ---\n3 packets transmitted, 3 packets received, 0.0% packet loss\nround-trip min/avg/max/stddev = 11.800/12.067/12.300/0.205 ms',
              windows: 'PS> ping google.com\nPinging google.com [142.250.74.46] with 32 bytes of data:\nReply from 142.250.74.46: bytes=32 time=12ms TTL=117\nReply from 142.250.74.46: bytes=32 time=11ms TTL=117\n\nPing statistics for 142.250.74.46:\n    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss)',
            },
          },
          {
            type: 'info',
            content:
              '`ping` envoie des paquets en continu : Ctrl+C l\'arrête. Avec `-c 4`, il s\'arrête seul après 4 paquets.',
            contentByEnv: {
              windows: '`ping` envoie 4 paquets, puis s\'arrête seul. Avec `-t`, il continue jusqu\'à Ctrl+C : pratique pour attendre qu\'une machine revienne.',
            },
          },
          {
            type: 'code',
            content: '# Limiter le nombre de paquets\n$ ping -c 4 google.com\n\n# Tester une adresse IP directement\n$ ping 8.8.8.8\n\n# Ping rapide (intervalle 0.2s)\n$ ping -i 0.2 google.com',
            label: 'Options utiles (Linux/macOS)',
            labelByEnv: {
              windows: 'Options utiles (Windows)',
            },
            contentByEnv: {
              windows: '# Limiter le nombre de paquets\nPS> ping -n 4 google.com\n\n# Tester une adresse IP directement\nPS> ping 8.8.8.8\n\n# Ping en continu (comme Unix)\nPS> ping -t google.com',
            },
          },
          {
            type: 'tip',
            content: 'Si `ping` échoue, testez `ping 8.8.8.8` (DNS Google). Si ça marche mais que `ping google.com` échoue, c\'est le service qui traduit les noms en adresses (le DNS) qui ne répond pas, pas le réseau.',
          },
        ],
        exercise: {
          instruction: 'Le serveur `example.com` répond-il ? Vérifiez-le.',
          hint: 'La commande de la leçon, puis le nom du serveur à tester.',
          validate: validatePing,
          successMessage: 'Excellent ! Vous savez maintenant tester la connectivité réseau.',
        },
      },
      {
        id: 'curl',
        title: 'curl — Requêtes HTTP',
        description: 'Effectuez des requêtes HTTP/HTTPS directement depuis le terminal',
        blocks: [
          {
            type: 'text',
            content:
              '`curl` (Client URL) envoie une demande à une adresse web et affiche la réponse, sans navigateur. HTTP est la langue que parlent les navigateurs et les serveurs. Il sert à télécharger un fichier, ou à interroger une API : une adresse faite pour les programmes, qui répond par des données, souvent en JSON (un texte rangé en paires nom et valeur, comme `{"status": "ok"}`). `GET` demande quelque chose, `POST` en envoie.',
          },
          {
            type: 'code',
            content: '# Requête GET simple\n$ curl https://example.com\n\n# Afficher les en-têtes (headers) HTTP\n$ curl -I https://example.com\n\n# Envoyer du JSON (POST) ; un \\ en fin de ligne : la commande continue en dessous\n$ curl -X POST https://api.example.com/data \\\n  -H "Content-Type: application/json" \\\n  -d \'{"key": "value"}\'',
            label: 'Usages courants (Linux/macOS)',
            labelByEnv: {
              windows: 'Usages courants (Windows)',
            },
            contentByEnv: {
              windows: '# curl.exe est livré avec Windows 10+ (curl.exe marche dans les deux PowerShell)\nPS> curl.exe https://example.com\n\n# Afficher les en-têtes (headers) HTTP\nPS> curl.exe -I https://example.com\n\n# Alternative PowerShell native\nPS> Invoke-WebRequest -Uri https://example.com',
            },
          },
          {
            type: 'info',
            content:
              '`curl` est déjà installé sur la plupart des systèmes, et s\'écrit partout de la même façon. Sans option, il affiche la page elle-même, balises comprises : c\'est normal que ce soit illisible.',
            contentByEnv: {
              windows: 'Dans Windows PowerShell 5.1 (celui livré avec Windows), `curl` est un alias de `Invoke-WebRequest`, qui ne connaît pas les options de curl : `curl -I` y échoue. PowerShell 7 a retiré cet alias. Tapez `curl.exe` : c’est le vrai curl dans les deux.',
            },
          },
          {
            type: 'code',
            content: '# Sauvegarder la réponse dans un fichier\n$ curl -o fichier.json https://api.example.com\n\n# Suivre les redirections\n$ curl -L https://example.com\n\n# Authentification\n$ curl -u user:password https://api.example.com',
            label: 'Options avancées',
          },
          {
            type: 'tip',
            content: 'Ajoutez `-s` (silent) pour supprimer la barre de progression, et `| jq .` pour présenter le JSON ligne par ligne : `curl -s https://api.example.com/data | jq .` Il faut d\'abord installer `jq` : `sudo apt install jq`.',
            contentByEnv: {
              macos: 'Ajoutez `-s` (silent) pour supprimer la barre de progression, et `| jq .` pour présenter le JSON ligne par ligne : `curl -s https://api.example.com/data | jq .` Si `jq` manque sur votre Mac : `brew install jq`.',
              windows: 'Ajoutez `-s` (silent) pour supprimer la barre de progression : `curl.exe -s https://api.example.com/data`',
            },
          },
        ],
        exercise: {
          instruction: 'Interrogez l\'API publique de GitHub, à l\'adresse `https://api.github.com`, et affichez sa réponse.',
          hint: 'Une requête GET simple : la commande de la leçon, puis l\'adresse. Aucune option n\'est nécessaire.',
          validate: validateCurl,
          successMessage: 'Parfait ! Vous savez maintenant interroger des APIs depuis le terminal.',
        },
      },
      {
        id: 'wget',
        title: 'wget — Télécharger des fichiers',
        description: 'Téléchargez des fichiers depuis le web en ligne de commande',
        blocks: [
          {
            type: 'text',
            content:
              '`wget` (Web Get) est un utilitaire de téléchargement non-interactif. Contrairement à `curl`, il est optimisé pour télécharger des fichiers et peut reprendre les téléchargements interrompus.',
          },
          {
            type: 'code',
            content: '# Télécharger un fichier\n$ wget https://example.com/archive.zip\n\n# Nommer le fichier à la sortie (un chemin marche aussi : dossier/nom)\n$ wget -O mon-archive.zip https://example.com/archive.zip\n\n# Reprendre un téléchargement interrompu\n$ wget -c https://example.com/gros-fichier.iso',
            label: 'Usages courants (Linux/macOS)',
            labelByEnv: {
              windows: 'Usages courants (Windows)',
            },
            contentByEnv: {
              windows: '# La commande native de PowerShell\n# Quand tout va bien, rien ne s\'affiche : vérifiez avec ls\nPS> Invoke-WebRequest -Uri https://example.com/archive.zip -OutFile archive.zip\n\n# Alias court\nPS> iwr https://example.com/archive.zip -OutFile archive.zip',
            },
          },
          {
            type: 'info',
            content:
              '`wget` est préinstallé sur la plupart des distributions Linux. Sur macOS, il s\'installe avec Homebrew : `brew install wget`.',
            contentByEnv: {
              macos: '`wget` n\'est pas fourni avec macOS : sur un vrai Mac, on l\'ajoute avec Homebrew, un installateur de programmes (`brew install wget`). Ici, il est déjà là. Sans lui, `curl -O` suivi de l\'adresse fait le même travail.',
              windows: 'Sur Windows, l\'équivalent natif de `wget` est `Invoke-WebRequest` (alias `iwr`). Donnez toujours `-OutFile` : sans lui, la page s\'affiche et rien n\'est enregistré. Attention, dans Windows PowerShell 5.1, `wget` n\'est qu\'un alias d\'`Invoke-WebRequest`.',
            },
          },
          {
            type: 'code',
            content: '# Télécharger en arrière-plan\n$ wget -b https://example.com/gros-fichier.iso\n\n# Télécharger plusieurs fichiers d\'une liste (une URL par ligne)\n$ echo "https://example.com/a.zip" > liste-urls.txt\n$ wget -i liste-urls.txt\n\n# Limiter la vitesse (utile pour ne pas saturer la connexion)\n$ wget --limit-rate=1m https://example.com/fichier.iso',
            label: 'Options avancées (Linux/macOS)',
            contentByEnv: {
              windows: '# Choisir le dossier d\'arrivée\nPS> Invoke-WebRequest https://example.com/archive.zip -OutFile Downloads/archive.zip',
            },
            labelByEnv: { windows: 'Enregistrer ailleurs' },
          },
          {
            type: 'tip',
            content: 'Pour télécharger un site entier en local (mirror) : `wget --mirror --convert-links https://example.com`. Utile pour archiver ou consulter hors-ligne.',
          contentByEnv: {
            windows:
              'Un gros fichier n\'en finit pas dans Windows PowerShell 5.1 ? C\'est la barre de progression qui ralentit tout. Coupez-la pour cette fenêtre : `$ProgressPreference = \'SilentlyContinue\'`.',
          },
          },
        ],
        exercise: {
          instruction: 'Téléchargez dans le répertoire courant le fichier qui se trouve à l\'adresse `https://example.com/fichier.zip`.',
          instructionByEnv: { windows: 'Téléchargez le fichier qui se trouve à l\'adresse `https://example.com/fichier.zip`, et enregistrez-le sous le nom `fichier.zip`.' },
          hint: 'La commande de la leçon, puis l\'adresse du fichier.',
          hintByEnv: { windows: 'La commande native de PowerShell, l\'adresse, puis le paramètre `-OutFile` et le nom du fichier à créer.' },
          validate: validateWget,
          reached: zipDownloaded,
          successMessage: 'Bien joué ! Vous savez maintenant télécharger des fichiers depuis le terminal.',
        },
      },
      {
        id: 'dns',
        title: 'DNS — Résoudre les noms de domaine',
        description: 'Comprenez le DNS et diagnostiquez les problèmes de résolution de noms',
        blocks: [
          {
            type: 'text',
            content:
              'Le DNS (Domain Name System) traduit les noms de domaine (`google.com`) en adresses IP (`142.250.74.46`). Quand une page web ne charge pas, le problème vient souvent du DNS.',
          },
          {
            type: 'code',
            content: '# Résolution simple\n$ nslookup google.com\nServer:  8.8.8.8\nAddress: 8.8.8.8#53\n\nNon-authoritative answer:\nName: google.com\nAddress: 142.250.74.46\n\n# Interroger un serveur DNS spécifique\n$ nslookup google.com 1.1.1.1',
            label: 'nslookup (disponible partout)',
          },
          {
            type: 'code',
            content: '# dig — plus verbeux, idéal pour le diagnostic\n$ dig google.com\n\n; <<>> DiG 9.18.1 <<>> google.com\n;; ANSWER SECTION:\ngoogle.com. 299 IN A 142.250.74.46\n\n;; Query time: 12 msec\n;; SERVER: 8.8.8.8#53\n\n# Réponse courte\n$ dig +short google.com\n142.250.74.46',
            label: 'dig (Linux/macOS)',
            labelByEnv: {
              windows: 'Alternatives Windows',
            },
            contentByEnv: {
              windows: '# nslookup fonctionne sur tous les OS\nPS> nslookup google.com\n\n# Résolution via PowerShell\nPS> Resolve-DnsName google.com\n\nName                           Type TTL  Section IPAddress\n----                           ---- ---  ------- ---------\ngoogle.com                     A    299  Answer  142.250.74.46',
            },
          },
          {
            type: 'info',
            content:
              '`nslookup` répond la même chose sur tous les systèmes. `dig` donne plus de détails ; avec `+short`, il ne garde que l\'adresse.',
            contentByEnv: {
              windows: '`nslookup` est disponible nativement sur Windows. `Resolve-DnsName` est l\'outil PowerShell natif plus moderne. `dig` n\'est pas inclus par défaut mais peut être installé via Chocolatey.',
            },
          },
          {
            type: 'tip',
            content: 'Les serveurs DNS publics les plus rapides : `8.8.8.8` (Google), `1.1.1.1` (Cloudflare), `9.9.9.9` (Quad9 — axé privacy). Utilisez `dig @1.1.1.1 google.com` pour tester un DNS spécifique.',
          },
        ],
        exercise: {
          instruction: 'Quelle adresse IP se cache derrière le nom `example.com` ? Demandez-la au DNS.',
          hint: 'Une commande qui marche sur tous les systèmes : ns (name server), suivi de lookup (chercher), en un seul mot. Puis le nom de domaine.',
          validate: validateDns,
          successMessage: 'Parfait ! Vous savez maintenant interroger le DNS depuis le terminal.',
        },
      },
      {
        id: 'ssh',
        title: 'SSH — Connexion distante sécurisée',
        description: 'Connectez-vous à des serveurs distants et gérez vos clés SSH',
        blocks: [
          {
            type: 'text',
            content:
              'SSH (Secure Shell) est le protocole standard pour se connecter à des serveurs distants de manière chiffrée. C\'est une compétence fondamentale pour tout développeur qui déploie des applications.',
          },
          {
            type: 'code',
            content: '# Connexion de base\n$ ssh user@serveur.example.com\n\n# Connexion sur un port non-standard\n$ ssh -p 2222 user@serveur.example.com\n\n# Connexion avec une clé spécifique\n$ ssh -i ~/.ssh/ma-cle user@serveur.example.com',
            contentByEnv: {
              windows: '# Connexion de base\nPS> ssh user@serveur.example.com\n\n# Connexion sur un port non-standard\nPS> ssh -p 2222 user@serveur.example.com\n\n# Connexion avec une clé spécifique\nPS> ssh -i $env:USERPROFILE\\.ssh\\ma-cle user@serveur.example.com',
            },
            label: 'Connexion SSH',
          },
          {
            type: 'code',
            content: '# Générer une paire de clés ED25519 (recommandé)\n# -C ajoute une étiquette pour reconnaître la clé, souvent votre e-mail\n# À chaque question, Entrée accepte la valeur proposée\n# La passphrase est un mot de passe qui protège la clé : rien ne s\'affiche pendant la frappe\n$ ssh-keygen -t ed25519 -C "mon@email.com"\nGenerating public/private ed25519 key pair.\nEnter file in which to save the key (/home/user/.ssh/id_ed25519):\nEnter passphrase for "/home/user/.ssh/id_ed25519" (empty for no passphrase):\nEnter same passphrase again:\nYour identification has been saved in /home/user/.ssh/id_ed25519\nYour public key has been saved in /home/user/.ssh/id_ed25519.pub\n…\n\n# Copier la clé publique sur un serveur\n$ ssh-copy-id user@serveur.example.com',
            contentByEnv: {
              macos: '# Générer une paire de clés ED25519 (recommandé)\n# -C ajoute une étiquette pour reconnaître la clé, souvent votre e-mail\n# À chaque question, Entrée accepte la valeur proposée\n# La passphrase est un mot de passe qui protège la clé : rien ne s\'affiche pendant la frappe\n$ ssh-keygen -t ed25519 -C "mon@email.com"\nGenerating public/private ed25519 key pair.\nEnter file in which to save the key (/Users/user/.ssh/id_ed25519):\nEnter passphrase for "/Users/user/.ssh/id_ed25519" (empty for no passphrase):\nEnter same passphrase again:\nYour identification has been saved in /Users/user/.ssh/id_ed25519\nYour public key has been saved in /Users/user/.ssh/id_ed25519.pub\n…\n\n# Copier la clé publique sur un serveur\n$ ssh-copy-id user@serveur.example.com',
              windows: '# Générer une paire de clés ED25519 (recommandé)\n# -C ajoute une étiquette pour reconnaître la clé, souvent votre e-mail\n# À chaque question, Entrée accepte la valeur proposée\n# La passphrase est un mot de passe qui protège la clé : rien ne s\'affiche pendant la frappe\nPS> ssh-keygen -t ed25519 -C "mon@email.com"\nGenerating public/private ed25519 key pair.\n…\n\n# ssh-copy-id n\'existe pas sous Windows : envoyez la clé publique avec ssh\nPS> Get-Content $env:USERPROFILE\\.ssh\\id_ed25519.pub | ssh user@serveur.example.com "cat >> ~/.ssh/authorized_keys"',
            },
            label: 'Générer des clés SSH',
          },
          {
            type: 'info',
            content:
              'SSH utilise une paire de clés : une **clé privée** (à ne jamais partager) et une **clé publique** (à déposer sur les serveurs). L\'authentification se fait sans mot de passe — bien plus sécurisé.',
            contentByEnv: {
              windows: 'OpenSSH est intégré à Windows 10+ (version 1803) : `ssh` et `ssh-keygen` fonctionnent dans PowerShell et CMD, et les clés sont stockées dans `%USERPROFILE%\\.ssh\\`. En revanche, `ssh-copy-id` n\'est pas fourni sous Windows. Pour déposer votre clé publique sur un serveur : `Get-Content $env:USERPROFILE\\.ssh\\id_ed25519.pub | ssh user@serveur "cat >> ~/.ssh/authorized_keys"`.',
            },
          },
          {
            type: 'tip',
            content: 'Préférez `ed25519` à `rsa` pour les nouvelles clés : plus court, plus rapide, plus sécurisé. Ajoutez toujours une passphrase à votre clé privée — c\'est votre dernière ligne de défense si la clé est volée.',
          },
        ],
        exercise: {
          instruction: 'Créez votre paire de clés SSH, du type recommandé aujourd\'hui.',
          hint: 'Le générateur de clés (keygen) de SSH, puis l\'option `-t` suivie du type de clé que la théorie conseille.',
          validate: validateSsh,
          successMessage: 'Bravo ! Vous venez de générer votre première paire de clés SSH.',
        },
      },
      {
        id: 'scp',
        title: 'scp — Copier des fichiers via SSH',
        description: 'Transférez des fichiers entre machines de manière sécurisée',
        blocks: [
          {
            type: 'text',
            content:
              '`scp` (Secure Copy Protocol) copie des fichiers entre machines en utilisant le protocole SSH. C\'est la méthode la plus simple pour transférer des fichiers vers un serveur distant sans interface graphique. La première fois, il vous demande de confirmer le serveur (`yes`), puis votre mot de passe, sauf si une clé SSH le remplace. Et il n\'écrit que là où votre compte en a le droit. Ici, le serveur est simulé : la copie part sans poser de question.',
          },
          {
            type: 'code',
            content: '# Copier un fichier local vers un serveur\n$ scp Documents/rapport.md user@serveur:/home/user/\n\n# Copier depuis un serveur vers local\n$ scp user@serveur:/home/user/rapport.md ./\n\n# Copier un répertoire entier (-r)\n$ scp -r projets/ user@serveur:/var/www/',
            label: 'Syntaxe scp (Linux/macOS/Windows)',
          },
          {
            type: 'code',
            content: '# Copier sur un port non-standard\n$ scp -P 2222 Documents/rapport.md user@serveur:/home/user/\n\n# Copier avec compression (-C)\n$ scp -C Documents/rapport.md user@serveur:/backup/\n\n# Afficher la progression (-v verbose)\n$ scp -v Documents/rapport.md user@serveur:/home/user/',
            label: 'Options utiles',
          },
          {
            type: 'info',
            content:
              'Note : `-p` en minuscule pour `ssh` (port), `-P` en majuscule pour `scp` (port). Cette asymétrie est historique.',
            contentByEnv: {
              windows: 'Sur Windows 10+, `scp` est disponible nativement. Pour des transferts récurrents ou complexes, `rsync` (via WSL ou Git Bash) offre plus d\'options : reprise sur interruption, synchronisation différentielle.',
            },
          },
          {
            type: 'tip',
            content: 'Pour des transferts récurrents ou de gros volumes, préférez `rsync` : `rsync -avz mon-projet/ user@serveur:/var/www/`. Il transfère uniquement les fichiers modifiés et supporte la reprise.',
          },
        ],
        exercise: {
          instruction: 'Envoyez votre fichier `Documents/notes.txt` sur le serveur `serveur.example.com`, dans le dossier `/home/user/`. Votre compte là-bas s\'appelle `user`.',
          hint: 'D\'abord le fichier à envoyer, ensuite la destination : le compte, une arobase, le serveur, deux points, puis le dossier.',
          validate: validateScp,
          reached: notesSent,
          successMessage: 'Excellent ! Vous savez maintenant transférer des fichiers de manière sécurisée.',
        },
      },
      missionReseau,
    ],
  },

  depannage,
  systeme,

  // ── Module 9 — Git Fondamentaux ─────────────────────────────────────────────
  {
    id: 'git',
    title: 'Git Fondamentaux',
    description: 'Maîtrise le contrôle de version avec Git — l\'outil indispensable de tout développeur professionnel',
    iconName: 'GitBranch',
    color: '#f97316',
    level: 4,
    prerequisites: ['variables'],
    unlocks: ['github-collaboration'],
    lessons: [
      {
        id: 'git-init',
        title: 'git init — Initialiser un dépôt',
        description: 'Créez votre premier dépôt Git et comprenez la structure interne',
        blocks: [
          {
            type: 'text',
            content:
              'Git garde l\'historique d\'un projet. Le dossier qu\'il suit s\'appelle un **dépôt**, et chaque version enregistrée un **commit** : une photo de vos fichiers à un moment donné. Chaque développeur possède une copie complète de cet historique. C\'est l\'outil #1 dans tous les environnements professionnels — maîtriser Git est non-négociable.',
          },
          {
            type: 'code',
            content: '# Créer un dépôt dans un nouveau dossier\n$ git init essai\nInitialized empty Git repository in /home/user/essai/.git/\n$ cd essai\n\n# Relancer git init dans un dépôt existant ne casse rien\n$ git init\nReinitialized existing Git repository in /home/user/essai/.git/',
            label: 'git init',
            contentByEnv: {
              macos: '# Créer un dépôt dans un nouveau dossier\n$ git init essai\nInitialized empty Git repository in /Users/user/essai/.git/\n$ cd essai\n\n# Relancer git init dans un dépôt existant ne casse rien\n$ git init\nReinitialized existing Git repository in /Users/user/essai/.git/',
              windows: '# Même commande sous PowerShell (Git écrit les chemins avec des /)\nPS> git init essai\nInitialized empty Git repository in C:/Users/user/essai/.git/\nPS> cd essai\n\n# Sans nom, git init agit dans le dossier où vous êtes\nPS> git init\nReinitialized existing Git repository in C:/Users/user/essai/.git/',
            },
          },
          {
            type: 'info',
            content:
              'Le dossier `.git/` contient tout l\'historique du projet : commits, branches, configuration. **Ne jamais supprimer ce dossier** — c\'est la mémoire complète du dépôt.',
            contentByEnv: {
              windows: 'Sur Windows, `.git/` est un dossier caché. Dans l\'Explorateur, activez "Éléments masqués" pour le voir. En PowerShell : `ls -Force` ou `Get-ChildItem -Force`.',
            },
          },
          {
            type: 'tip',
            content: 'Convention pro : toujours initialiser un dépôt git dès le début d\'un projet, même seul. L\'historique est inestimable pour comprendre pourquoi une décision a été prise — même des mois plus tard.',
          },
        ],
        exercise: {
          instruction: 'Démarrez un projet comme un développeur : créez son dossier, entrez-y, puis faites-en un dépôt Git.',
          hint: 'Chaque étape dit le résultat à obtenir. La théorie montre la commande avec un autre exemple : à vous de l\'adapter.',
          steps: [
            {
              instruction: 'Créez un dossier nommé `mon-projet`.',
              hint: 'La commande qui crée un dossier, vue dans le module Fichiers.',
              check: ({ state }) => homeDirExists(state, 'mon-projet'),
              warn: ({ state }) => {
                if (repoInHomeDir(state)) return 'git init vient de créer un dépôt dans votre dossier personnel lui-même : Git suivrait tout ce qu\'il contient. Cliquez sur « Réinitialiser », puis créez d\'abord le dossier du projet.';
                if (madeElsewhere(state, 'mon-projet')) return 'mon-projet est bien créé, mais dans un autre dossier que votre dossier personnel. Revenez-y avec cd ~, puis créez mon-projet là.';
                return undefined;
              },
            },
            {
              instruction: 'Entrez dans ce dossier.',
              hint: 'La commande qui change de dossier, vue dans le module Navigation.',
              check: ({ state }) => inHomeDir(state, 'mon-projet'),
              warn: ({ state }) => repoInHomeDir(state)
                ? 'git init vient de créer un dépôt dans votre dossier personnel lui-même : Git suivrait tout ce qu\'il contient. Cliquez sur « Réinitialiser » et entrez d\'abord dans mon-projet.'
                : undefined,
            },
            {
              instruction: 'Transformez ce dossier en dépôt : Git y créera le dossier caché `.git`, où il rangera tout l\'historique.',
              hint: 'Dans la théorie, la commande est suivie d\'un nom de dossier. Ici, vous êtes déjà dedans : aucun nom n\'est nécessaire.',
              check: ({ state }) => repoInHomeDir(state, 'mon-projet'),
            },
          ],
          successMessage: 'Votre premier dépôt Git est prêt, dans son propre dossier. Git y a créé le dossier caché `.git` : c\'est lui, le dépôt. Le supprimer effacerait tout l\'historique, jamais vos fichiers.',
        },
      },
      {
        id: 'git-config',
        title: 'git config — Configurer votre identité',
        description: 'Configurez votre nom et email avant votre premier commit',
        blocks: [
          {
            type: 'text',
            content:
              'Avant de commencer à committer, Git a besoin de savoir qui vous êtes. Cette identité est attachée à chaque commit — elle est visible dans l\'historique et sur GitHub. Dans ce terminal, `git config --list` montre aussi des réglages déjà faits ; sur un ordinateur neuf, la liste peut être plus courte.',
          },
          {
            type: 'code',
            content: '# Configuration globale (pour tous vos projets)\n$ git config --global user.name "Votre Nom"\n$ git config --global user.email "vous@example.com"\n\n# Vérifier la configuration\n$ git config --list\nuser.name=Votre Nom\nuser.email=vous@example.com\ncore.editor=nano\ninit.defaultBranch=main',
            label: 'Configuration git (Linux/macOS/Windows)',
          },
          {
            type: 'code',
            content: '# Définir l\'éditeur par défaut\n$ git config --global core.editor "code --wait"   # VS Code\n$ git config --global core.editor "nano"          # Nano\n$ git config --global core.editor "vim"           # Vim\n\n# Définir la branche par défaut\n$ git config --global init.defaultBranch main',
            label: 'Configuration avancée',
          },
          {
            type: 'info',
            content:
              '`--global` configure Git pour tous vos projets (fichier `~/.gitconfig`). Sans ce flag, la configuration ne s\'applique qu\'au dépôt courant (fichier `.git/config`). Utilisez `--local` pour surcharger par projet.',
            contentByEnv: {
              windows: 'Sur Windows, le fichier de configuration global est dans `C:\\Users\\VotreNom\\.gitconfig`. Vous pouvez aussi utiliser `git config --list --show-origin` pour voir d\'où vient chaque paramètre.',
            },
          },
          {
            type: 'tip',
            content: 'En entreprise, vous utiliserez souvent une configuration globale pour votre compte personnel et une configuration locale par projet (email pro vs perso). `git config --list --show-origin` vous montre exactement quelle config est active.',
          },
        ],
        exercise: {
          instruction: 'Présentez-vous à Git : donnez-lui votre nom et votre email, puis vérifiez ce qu\'il a retenu.',
          hint: 'Chaque étape dit le résultat à obtenir. La théorie montre la commande avec un autre exemple : à vous de l\'adapter.',
          steps: [
            {
              instruction: 'Donnez à Git le nom qui signera vos commits, pour tous vos projets.',
              hint: 'La commande de la leçon, l\'option qui vaut pour tous les projets, le réglage `user.name`, puis votre nom entre guillemets.',
              check: ({ state }) => Boolean(state.gitConfig?.['user.name']?.trim()),
              warn: ({ command, lines }) => (/^git\s+config\b/.test(command.trim()) && printed(lines).includes('not in a git directory')
                ? 'Sans l\'option qui vaut pour tous les projets, Git range le réglage dans le dépôt courant, et vous n\'êtes dans aucun dépôt.'
                : undefined),
            },
            {
              instruction: 'Donnez-lui aussi votre adresse email (une adresse inventée convient ici).',
              hint: 'La même commande : seul le réglage change, avec `user.email`.',
              check: ({ state }) => /^\S+@\S+$/.test(state.gitConfig?.['user.email'] ?? ''),
            },
            {
              instruction: 'Vérifiez : affichez tous vos réglages.',
              hint: 'La commande de la leçon, avec l\'option qui veut dire « liste ».',
              check: ({ command, lines }) => /^git\s+config\b/.test(command.trim()) && /^user\.name=/m.test(printed(lines)),
            },
          ],
          successMessage: 'Votre configuration Git est visible. Nom et email sont les deux réglages essentiels avant le premier commit.',
        },
      },
      {
        id: 'git-add-commit',
        title: 'git add & commit — Enregistrer vos modifications',
        description: 'Comprenez la zone de staging et créez vos premiers commits',
        blocks: [
          {
            type: 'text',
            content:
              'Git utilise un système en trois zones : le **répertoire de travail** (vos fichiers), la **zone de staging** (les modifications prêtes à être commitées) et le **dépôt** (l\'historique permanent). Cette architecture donne un contrôle précis sur ce qu\'on enregistre.',
          },
          {
            type: 'code',
            content: '# Voir l\'état actuel\n$ git status\nOn branch main\n\nNo commits yet\n\nUntracked files:\n  (use "git add <file>..." to include in what will be committed)\n\t.gitignore\n\tREADME.md\n\tindex.html\n\tscript.sh\n\nnothing added to commit but untracked files present (use "git add" to track)\n\n# Ajouter un fichier spécifique (git add n\'affiche rien quand tout va bien)\n$ git add README.md\n\n# Ajouter tous les fichiers du répertoire courant\n$ git add .\n\n# Ajouter interactivement (sélection fine)\n$ git add -p',
            label: 'Staging (Linux/macOS/Windows)',
          },
          {
            type: 'code',
            content: '# Préparer tous les fichiers, puis créer le premier commit\n$ git add .\n$ git commit -m "feat: ajouter la page d\'accueil"\n[main (root-commit) a3f8c12] feat: ajouter la page d\'accueil\n 4 files changed, 20 insertions(+)\n create mode 100644 .gitignore\n create mode 100644 README.md\n create mode 100644 index.html\n create mode 100755 script.sh\n\n# Commit avec titre + description\n$ git commit -m "feat: authentification utilisateur" -m "Ajoute login/logout avec JWT et refresh token automatique"',
            label: 'Créer un commit',
          },
          {
            type: 'info',
            content:
              'Convention de message de commit (Conventional Commits) : `type(scope): description`. Types courants : `feat` (nouvelle feature), `fix` (bug), `refactor`, `test`, `docs`, `chore`. Cette convention est standard en entreprise — lisez les commits de projets open source pour vous en imprégner.',
          },
          {
            type: 'warning',
            content: '`git add .` ajoute TOUT — y compris les fichiers `.env`, les clés API, les mots de passe. Configurez toujours un `.gitignore` AVANT de faire `git add .` pour ne pas exposer de secrets.',
          },
          {
            type: 'tip',
            content: '`git add -p` ("patch mode") permet de sélectionner des hunks individuels à l\'intérieur d\'un même fichier. Indispensable pour faire des commits propres et atomiques — chaque commit = un sujet précis.',
          },
        ],
        exercise: {
          instruction: 'Faites le premier commit du projet : regardez ce que Git voit, préparez les fichiers, puis enregistrez-les.',
          hint: 'Chaque étape dit le résultat à obtenir. La théorie montre la commande avec un autre exemple : à vous de l\'adapter.',
          setup: gitRepoEmpty,
          steps: [
            {
              instruction: 'Demandez à Git l\'état du dépôt : il liste des fichiers qu\'il ne suit pas encore (« Untracked files »).',
              hint: 'La première commande de la théorie. Son second mot veut dire « état » en anglais.',
              // Any git status counts: typed after `git add .`, it shows « Changes to be committed » instead.
              check: ({ lines }) => /^On branch /m.test(printed(lines)),
            },
            {
              instruction: 'Préparez tous les fichiers d\'un coup pour le prochain commit.',
              hint: 'La théorie prépare un seul fichier, puis tout le répertoire. Le répertoire courant s\'écrit avec un point.',
              check: ({ state }) => ['README.md', 'index.html', 'script.sh', '.gitignore']
                .every((f) => state.git?.index?.[f] !== undefined),
              warn: ({ state }) => (state.git?.index?.['README.md'] !== undefined && state.git.index['script.sh'] !== undefined && state.git.index['.gitignore'] === undefined
                ? 'Il manque .gitignore : son nom commence par un point, et l\'étoile * ne prend pas les fichiers cachés. Préparez-le aussi.'
                : undefined),
            },
            {
              instruction: 'Enregistrez-les dans un premier commit, avec un message de votre choix.',
              hint: 'La commande qui enregistre, l\'option `-m`, puis votre message entre guillemets.',
              check: ({ state }) => (state.git?.commits.length ?? 0) > 0 && state.git?.stagedFiles.length === 0,
            },
          ],
          successMessage: 'Premier commit enregistré ! Remarquez que `.env` n\'en fait pas partie : le `.gitignore` l\'a écarté au moment de `git add .` : `git log --oneline` montre maintenant votre commit.',
        },
      },
      {
        id: 'git-status-log',
        title: 'git status & log — Surveiller votre dépôt',
        description: 'Inspectez l\'état courant et consultez l\'historique des commits',
        blocks: [
          {
            type: 'text',
            content:
              '`git status` et `git log` sont vos yeux dans Git. Status vous dit où vous en êtes maintenant ; log vous raconte l\'histoire du projet. Vous les utiliserez des dizaines de fois par jour en entreprise.',
          },
          {
            type: 'code',
            content: '# Modifier un fichier suivi, puis en créer un nouveau\n$ echo "<p>Bienvenue</p>" >> index.html\n$ touch style.css\n\n# État du répertoire de travail\n$ git status\nOn branch main\nChanges not staged for commit:\n  (use "git add <file>..." to update what will be committed)\n  (use "git restore <file>..." to discard changes in working directory)\n\tmodified:   index.html\n\nUntracked files:\n  (use "git add <file>..." to include in what will be committed)\n\tstyle.css\n\nno changes added to commit (use "git add" and/or "git commit -a")\n\n# Version courte : une ligne par fichier (M modifié, ?? pas suivi)\n$ git status -s\n M index.html\n?? style.css',
            contentByEnv: {
              windows: '# Modifier un fichier suivi, puis en créer un nouveau\n$ echo "<p>Bienvenue</p>" >> index.html\n$ New-Item style.css\n\n# État du répertoire de travail\n$ git status\nOn branch main\nChanges not staged for commit:\n  (use "git add <file>..." to update what will be committed)\n  (use "git restore <file>..." to discard changes in working directory)\n\tmodified:   index.html\n\nUntracked files:\n  (use "git add <file>..." to include in what will be committed)\n\tstyle.css\n\nno changes added to commit (use "git add" and/or "git commit -a")\n\n# Version courte : une ligne par fichier (M modifié, ?? pas suivi)\n$ git status -s\n M index.html\n?? style.css',
            },
            label: 'git status',
          },
          {
            type: 'code',
            content: '# Historique complet\n$ git log\ncommit a3f8c12 (HEAD -> main)\nAuthor: Vous <vous@example.com>\nDate:   Mon Apr 11 2026\n\n    feat: ajouter la page d\'accueil\n\n# Format court (très utilisé en pratique)\n$ git log --oneline\na3f8c12 feat: ajouter la page d\'accueil\nb2e9d01 chore: initialisation du projet\n\n# Avec le graphe de branches\n$ git log --oneline --graph --all',
            label: 'git log',
          },
          {
            type: 'code',
            content: '# Voir un commit spécifique en détail\n$ git show a3f8c12\n\n# Voir les commits d\'un auteur\n$ git log --author="Votre Nom"\n\n# Chercher dans les messages de commit\n$ git log --grep="feat"\n\n# Voir les fichiers modifiés par commit\n$ git log --stat',
            label: 'git log avancé',
          },
          {
            type: 'tip',
            content: '`git log --oneline --graph --all --decorate` est la commande de référence pour visualiser l\'état complet d\'un dépôt avec toutes ses branches. Créez un alias : `git config --global alias.lg "log --oneline --graph --all --decorate"`',
          },
        ],
        exercise: {
          instruction: 'Vous reprenez un projet après quelques jours. Faites le point : où en est le dépôt, et que raconte son histoire ?',
          hint: 'Chaque étape dit le résultat à obtenir. La théorie montre la commande avec un autre exemple : à vous de l\'adapter.',
          steps: [
            {
              instruction: 'Demandez à Git l\'état du dépôt : la branche actuelle, et s\'il reste des modifications à enregistrer.',
              hint: 'La première des deux commandes de la leçon : son nom veut dire « état » en anglais.',
              check: ({ command, lines }) => /^git\s+status\b/.test(command.trim()) && !printedError(lines),
            },
            {
              instruction: 'Affichez l\'historique en version courte : une seule ligne par commit.',
              hint: 'La seconde commande de la leçon, avec l\'option qui veut dire « une ligne ».',
              check: ({ command, lines }) => /^git\s+log\b/.test(command.trim()) && /^(\* )?[0-9a-f]{7,40} /m.test(printed(lines)),
            },
          ],
          setup: gitRepoWithCommit,
          successMessage: 'Vous savez lire l\'état de votre dépôt. git status sera votre commande la plus utilisée au quotidien.',
        },
      },
      {
        id: 'git-diff-gitignore',
        title: 'git diff & .gitignore — Comparer et filtrer',
        description: 'Visualisez les différences et excluez les fichiers non pertinents',
        blocks: [
          {
            type: 'text',
            content:
              '`git diff` montre exactement ce qui a changé dans vos fichiers. `.gitignore` dit à Git quels fichiers ignorer — variables d\'environnement, dépendances, fichiers de build. Ces deux outils sont essentiels pour des commits propres.',
          },
          {
            type: 'code',
            content: '# Voir les modifications non-stagées\n$ git diff\ndiff --git a/README.md b/README.md\nindex 7d825c5..6827029 100644\n--- a/README.md\n+++ b/README.md\n@@ -1,6 +1,6 @@\n # Mes Projets\n \n-Bienvenue dans mon répertoire de projets.\n+Bienvenue dans mon répertoire de projets Git.\n \n ## Projets actuels\n - script.sh : Script de démonstration\n\n# Voir les modifications stagées (avant commit)\n$ git diff --staged\n\n# Comparer deux branches (une branche toute neuve : aucune différence, donc rien ne s\'affiche)\n$ git branch feature/login\n$ git diff main feature/login',
            label: 'git diff',
          },
          {
            type: 'code',
            content: '# Exemple de .gitignore pour un projet Node.js\nnode_modules/\ndist/\nbuild/\n\n# Fichiers sensibles — JAMAIS committer\n.env\n.env.local\n.env.*.local\n*.key\n*.pem\n\n# OS & IDE\n.DS_Store\nThumbs.db\n.vscode/settings.json\n.idea/\n\n# Logs\n*.log\nnpm-debug.log*',
            label: '.gitignore — fichier de référence',
          },
          {
            type: 'code',
            content: '# Vérifier si un fichier est ignoré, et par quelle ligne du .gitignore\n$ git check-ignore -v .env\n.gitignore:2:.env\t.env\n\n# Git refuse d\'ajouter un fichier ignoré\n$ git add .env\nThe following paths are ignored by one of your .gitignore files:\n.env\nhint: Use -f if you really want to add them.\nhint: Disable this message with "git config set advice.addIgnoredFile false"\n\n# git add --force passerait outre : à éviter pour un fichier de secrets\n\n# Utiliser github.com/github/gitignore pour des templates\n# Ex. gitignore pour Node, Python, Rust, etc.',
            label: 'Vérification et debug',
          },
          {
            type: 'warning',
            content: 'Un `.gitignore` ajouté après que des fichiers ont déjà été commités ne les supprime PAS de l\'historique. Et si Git suit déjà un fichier, le `.gitignore` n\'y change rien : `git rm --cached config.ini` arrête de le suivre sans l\'effacer du disque, puis enregistrez ce changement avec un commit. Pour supprimer des secrets déjà commités, utilisez `git filter-repo` ou contactez GitHub Support — et considérez les secrets compromis.',
          },
          {
            type: 'tip',
            content: 'Créez toujours votre `.gitignore` AVANT le premier `git add`. GitHub propose des templates ready-to-use pour chaque langage sur `github.com/github/gitignore`.',
          },
        ],
        exercise: {
          instruction: 'Suivez une modification de `README.md` jusqu\'au commit, en regardant le diff à chaque étape.',
          hint: 'Chaque étape dit le résultat à obtenir. La théorie montre la commande avec un autre exemple : à vous de l\'adapter.',
          setup: gitRepoWithChange,
          steps: [
            {
              instruction: 'Un fichier a changé depuis le dernier commit. Affichez ce qui a changé : en rouge (-) la ligne retirée, en vert (+) la ligne ajoutée.',
              hint: 'La commande de la leçon, seule : elle compare vos fichiers au dernier commit.',
              check: ({ lines }) => printed(lines).includes('diff --git a/README.md b/README.md'),
              warn: ({ state }) => {
                if ((state.git?.commits.length ?? 0) >= 2) return 'La modification est déjà commitée : git diff n\'a plus rien à montrer. git show affiche le diff du dernier commit.';
                if (state.git?.stagedFiles.includes('README.md')) return 'README.md est déjà préparé : git diff n\'affiche plus rien. git diff --staged montre le changement.';
                if (repoFile(state, 'README.md') === state.git?.head?.['README.md']) return 'La modification de README.md a été annulée : il n\'y a plus rien à comparer. Cliquez sur « Réinitialiser » pour la retrouver.';
                return undefined;
              },
            },
            {
              instruction: 'Préparez ce fichier pour le prochain commit.',
              hint: 'La commande qui prépare un fichier, vue dans la leçon sur le premier commit, puis son nom.',
              check: ({ state }) => Boolean(state.git?.stagedFiles.includes('README.md')) || (state.git?.commits.length ?? 0) >= 2,
              warn: ({ state }) => (repoFile(state, 'README.md') === state.git?.head?.['README.md']
                ? 'La modification de README.md a déjà été jetée : il n\'y a plus rien à préparer. Cliquez sur « Réinitialiser » pour la retrouver.'
                : undefined),
            },
            {
              instruction: 'La comparaison simple n\'affiche plus rien. Affichez ce que le prochain commit va enregistrer.',
              hint: 'La même comparaison, avec l\'option qui regarde la zone de staging.',
              // Already committed (git commit -a): git show printed the same diff.
              check: ({ lines, state }) => printed(lines).includes('diff --git a/README.md b/README.md') || (state.git?.commits.length ?? 0) >= 2,
            },
            {
              instruction: 'Enregistrez la modification, avec un message de votre choix.',
              hint: 'La commande qui enregistre, l\'option `-m`, puis votre message entre guillemets.',
              check: ({ state }) => (state.git?.commits.length ?? 0) >= 2 && state.git?.stagedFiles.length === 0,
            },
          ],
          successMessage: 'Vous savez lire un diff, et où il regarde : `git diff` compare vos fichiers à la zone de staging, `git diff --staged` compare la zone de staging au dernier commit. Après le commit, les deux sont vides.',
        },
      },
      {
        id: 'git-undo',
        title: 'git restore & reset — Annuler sans paniquer',
        description: 'Retirez un fichier de la zone de staging, jetez une modification ou annulez un commit local',
        blocks: [
          {
            type: 'text',
            content:
              'Tout le monde se trompe : un fichier préparé par erreur, une modification ratée, un commit fait trop vite. Git sait presque tout annuler, à condition de choisir le bon outil. `git restore` agit sur les **fichiers**, `git reset` déplace la **branche** vers un commit précédent.',
          },
          {
            type: 'code',
            content: '# Vous modifiez index.html, et vous le préparez par erreur\n$ echo "<p>Oups</p>" >> index.html\n$ git add index.html\n$ git status -s\n M README.md\nM  index.html\n\n# Le retirer de la zone de staging : le fichier garde sa modification\n$ git restore --staged index.html\n$ git status -s\n M README.md\n M index.html\n\n# Jeter la modification : le fichier revient à son état du dernier commit\n$ git restore index.html\n$ git status -s\n M README.md',
            label: 'git restore — annuler sur les fichiers',
            contentByEnv: {
              windows: '# Vous modifiez index.html, et vous le préparez par erreur\nPS> echo "<p>Oups</p>" >> index.html\nPS> git add index.html\nPS> git status -s\n M README.md\nM  index.html\n\n# Le retirer de la zone de staging : le fichier garde sa modification\nPS> git restore --staged index.html\nPS> git status -s\n M README.md\n M index.html\n\n# Jeter la modification : le fichier revient à son état du dernier commit\nPS> git restore index.html\nPS> git status -s\n M README.md',
            },
          },
          {
            type: 'code',
            content: '# Un commit fait trop vite (-q : sans le résumé)\n$ git commit -q -am "docs: précise le README"\n\n# --soft : annule le commit, la modification reste préparée\n$ git reset --soft HEAD~1\n$ git status -s\nM  README.md\n\n# --mixed (le défaut) : retire aussi la préparation\n$ git reset\nUnstaged changes after reset:\nM\tREADME.md\n\n# --hard : remet tout comme au dernier commit, modifications comprises\n$ git reset --hard\nHEAD is now at a3f8c12 feat: premier commit du projet',
            label: 'git reset — revenir en arrière',
            contentByEnv: {
              windows: '# Un commit fait trop vite (-q : sans le résumé)\nPS> git commit -q -am "docs: précise le README"\n\n# --soft : annule le commit, la modification reste préparée\nPS> git reset --soft HEAD~1\nPS> git status -s\nM  README.md\n\n# --mixed (le défaut) : retire aussi la préparation\nPS> git reset\nUnstaged changes after reset:\nM\tREADME.md\n\n# --hard : remet tout comme au dernier commit, modifications comprises\nPS> git reset --hard\nHEAD is now at a3f8c12 feat: premier commit du projet',
            },
          },
          {
            type: 'info',
            content:
              '`HEAD` désigne le commit où vous êtes, le dernier de votre branche. `HEAD~1` veut dire « le commit juste avant ». Les trois modes de `git reset` déplacent tous la branche ; ils diffèrent par ce qu\'ils font de vos changements : `--soft` les garde préparés, `--mixed` les garde dans les fichiers, `--hard` les efface.',
          },
          {
            type: 'warning',
            content:
              '`git restore README.md` et `git reset --hard` effacent des modifications que Git n\'a jamais enregistrées : aucune commande ne les ramène. Et ne réécrivez pas un commit déjà poussé sur GitHub : vos collègues l\'ont peut-être récupéré. Pour annuler un commit partagé, on crée un commit inverse avec `git revert`.',
          },
          {
            type: 'tip',
            content:
              'Pas sûr de vous ? Lisez `git status` : il écrit lui-même la commande d\'annulation à côté de chaque fichier (`use "git restore --staged <file>..." to unstage`). Sur un vieux tutoriel, vous croiserez `git checkout -- README.md` : c\'est l\'ancienne forme de `git restore`, d\'avant Git 2.23.',
          },
        ],
        exercise: {
          instruction: '`README.md` a été modifié par erreur. Préparez-le, puis défaites tout, étape par étape, jusqu\'à retrouver un dépôt propre.',
          hint: 'Chaque étape dit le résultat à obtenir. La théorie montre la commande avec un autre exemple : à vous de l\'adapter.',
          setup: gitRepoWithChange,
          steps: [
            {
              instruction: 'Préparez `README.md` pour le prochain commit : c\'est l\'erreur que vous allez réparer.',
              hint: 'La commande qui met un fichier dans la zone de staging, puis son nom.',
              check: ({ state }) => Boolean(state.git?.stagedFiles.includes('README.md')) && (state.git?.commits.length ?? 0) < 2,
              warn: ({ state }) => {
                if ((state.git?.commits.length ?? 0) >= 2) return 'La modification est commitée. Annulez ce commit avec git reset --soft HEAD~1 : la modification redevient préparée.';
                if (repoFile(state, 'README.md') === state.git?.head?.['README.md']) return 'La modification de README.md a déjà été jetée : il n\'y a plus rien à préparer. Cliquez sur « Réinitialiser » pour la retrouver.';
                return undefined;
              },
            },
            {
              instruction: 'Retirez-le de la zone de staging, sans perdre sa modification.',
              hint: 'La théorie le fait pour `index.html`, avec une option qui nomme la zone de staging.',
              check: ({ state }) => !state.git?.stagedFiles.includes('README.md') && (state.git?.commits.length ?? 0) < 2,
              warn: ({ state }) => (state.git?.commits.length ?? 0) >= 2
                ? 'La modification est commitée. Annulez ce commit avec git reset --soft HEAD~1, puis reprenez cette étape.'
                : undefined,
            },
            {
              instruction: 'Jetez maintenant la modification : le fichier doit revenir à son état du dernier commit.',
              hint: 'La même commande, sans l\'option.',
              check: ({ state }) => !state.git?.stagedFiles.length && (state.git?.commits.length ?? 0) < 2
                && repoFile(state, 'README.md') === state.git?.head?.['README.md'],
              warn: ({ state }) => (state.git?.commits.length ?? 0) >= 2
                ? 'La modification est commitée. Annulez ce commit avec git reset --hard HEAD~1 : il disparaît, avec sa modification.'
                : undefined,
            },
          ],
          successMessage: 'Dépôt propre ! `git restore --staged` défait un `git add`, `git restore` défait une modification, et `git reset` défait des commits. Avant d\'effacer, demandez-vous toujours : ce travail est-il enregistré quelque part ?',
        },
      },
      {
        id: 'git-branch',
        title: 'git branch — Travailler avec les branches',
        description: 'Créez, listez et gérez les branches pour isoler vos développements',
        blocks: [
          {
            type: 'text',
            content:
              'Les branches sont l\'une des forces majeures de Git. Elles permettent de travailler sur une feature ou un bug fix en isolation totale, sans perturber la branche principale. En entreprise, vous ne travaillez pratiquement jamais directement sur `main`.',
          },
          {
            type: 'code',
            content: '# Lister les branches locales (* = branche active)\n$ git branch\n* main\n  feature/login\n  fix/typo-header\n\n# Créer une nouvelle branche\n$ git branch feature/panier\n\n# Créer et basculer immédiatement (méthode classique)\n$ git checkout -b feature/paiement\n\n# Méthode moderne (Git 2.23+)\n$ git switch -c feature/recherche\nSwitched to a new branch \'feature/recherche\'\n\n# Revenir sur une branche qui existe déjà (sans -c)\n$ git switch main\nSwitched to branch \'main\'',
            label: 'Créer et lister des branches (Linux/macOS/Windows)',
          },
          {
            type: 'code',
            content: '# Renommer une branche (ancien nom, puis nouveau nom)\n$ git branch feature/brouillon\n$ git branch -m feature/brouillon feature/cart\n\n# Supprimer une branche mergée\n$ git branch -d feature/login\n\n# Supprimer une branche non-mergée (force)\n$ git branch -D feature/experimental\n\n# Lister toutes les branches (locales + distantes)\n$ git branch -a\n* main\n  feature/login\n  remotes/origin/main\n  remotes/origin/develop',
            label: 'Gérer les branches',
          },
          {
            type: 'info',
            content:
              'Convention de nommage en entreprise : `feature/THI-28-git-modules` (prefixe + ID issue + description), `fix/login-redirect`, `hotfix/cve-2026`, `release/v2.0.0`. Chaque équipe a ses conventions — vérifiez le CONTRIBUTING.md du projet.',
            contentByEnv: {
              windows: 'Toutes les commandes git branch fonctionnent identiquement sur Windows, macOS et Linux. Git est conçu pour être cross-platform depuis le départ.',
            },
          },
          {
            type: 'tip',
            content: 'La règle d\'or : **une branche = un sujet**. Ne mélangez pas une feature et un bugfix sur la même branche. Les Pull Requests seront plus faciles à relire et à revenir en arrière si nécessaire.',
          },
        ],
        exercise: {
          instruction: 'Voyez une branche isoler votre travail : créez-la, commitez-y un fichier, puis revenez sur `main`.',
          hint: 'Chaque étape dit le résultat à obtenir. La théorie montre la commande avec un autre exemple : à vous de l\'adapter.',
          setup: gitRepoWithCommit,
          steps: [
            {
              instruction: 'Créez une branche nommée `feature/ma-feature` et basculez dessus.',
              hint: 'La théorie montre deux façons de créer et de basculer d\'un coup : l\'ancienne avec `-b`, la moderne avec `-c`.',
              check: ({ state }) => state.git?.branch === 'feature/ma-feature' && !mainHasFile(state, 'feature.txt'),
              warn: ({ state }) => {
                const git = state.git;
                if (mainHasFile(state, 'feature.txt')) return 'feature.txt vient d\'être commité sur main, avant la création de la branche. Cliquez sur « Réinitialiser » pour recommencer.';
                if (git?.refs?.['feature/ma-feature']) return 'La branche feature/ma-feature existe, mais vous n\'êtes pas dessus. Il reste à basculer.';
                if (git && git.branch !== 'main') return `Votre branche s'appelle ${git.branch}. L'exercice en attend une autre : feature/ma-feature. Créez-la de la même façon.`;
                return undefined;
              },
            },
            {
              instruction: 'Créez sur cette branche un fichier `feature.txt`, avec le texte de votre choix.',
              hint: 'La commande qui affiche un texte, le texte, le symbole de redirection, puis le nom du fichier. Tout vient du module Redirection.',
              check: ({ state }) => repoFile(state, 'feature.txt') !== null,
            },
            {
              instruction: 'Préparez `feature.txt` pour le prochain commit.',
              hint: 'La commande qui met un fichier dans la zone de staging, puis son nom.',
              check: ({ state }) => Boolean(state.git?.stagedFiles.includes('feature.txt')),
            },
            {
              instruction: 'Enregistrez-le sur la branche, avec un message de votre choix.',
              hint: 'La commande qui enregistre, l\'option `-m`, puis votre message entre guillemets.',
              check: ({ state }) => state.git?.branch === 'feature/ma-feature' && state.git.head?.['feature.txt'] !== undefined,
              warn: ({ state }) => {
                const git = state.git;
                if (git?.branch !== 'main') return undefined;
                if (git.head?.['feature.txt'] !== undefined) return 'Ce commit est parti sur main, pas sur la branche : main contient maintenant feature.txt. Cliquez sur « Réinitialiser » pour recommencer.';
                if (git.stagedFiles.includes('feature.txt')) return 'feature.txt est préparé mais pas encore commité, et vous êtes sur main. Revenez avec git switch feature/ma-feature (Git emporte le fichier préparé avec vous), puis commitez-le.';
                return undefined;
              },
            },
            {
              instruction: 'Revenez sur la branche principale, `main`, puis regardez les fichiers : `feature.txt` n\'y est pas.',
              hint: 'La commande qui bascule, sans l\'option qui crée, puis le nom de la branche.',
              check: ({ state }) => state.git?.branch === 'main' && repoFile(state, 'feature.txt') === null && Boolean(state.git.refs?.['feature/ma-feature']),
            },
          ],
          successMessage: 'feature.txt a disparu de votre dossier : il n\'existe que sur la branche `feature/ma-feature`. `git switch feature/ma-feature` le fait revenir. C\'est tout l\'intérêt d\'une branche : travailler sans toucher à `main`.',
        },
      },
      {
        id: 'git-merge',
        title: 'git merge — Fusionner des branches',
        description: 'Intégrez le travail d\'une branche dans une autre et gérez les conflits',
        blocks: [
          {
            type: 'text',
            content:
              'Une fois votre feature terminée, vous devez l\'intégrer dans la branche principale. `git merge` fusionne l\'historique de deux branches. C\'est la dernière étape du workflow feature branch — avant la Pull Request sur GitHub.',
          },
          {
            type: 'code',
            content: '# Retourner sur la branche cible\n$ git switch main\n\n# Fusionner la branche feature\n$ git merge feature/panier\nUpdating a3f8c12..b7e2d45\nFast-forward\n panier.html | 42 ++++++++++++\n 1 file changed, 42 insertions(+)',
            label: 'Merge fast-forward (Linux/macOS/Windows)',
          },
          {
            type: 'code',
            content: '# En cas de conflit (la leçon « conflits », plus loin, les règle pas à pas) :\n$ git merge feature/login\nAuto-merging index.html\nCONFLICT (content): Merge conflict in index.html\nAutomatic merge failed; fix conflicts and then commit the result.\n\n# Ouvrez le fichier conflictueux :\n<<<<<<< HEAD\n<title>Mon App</title>\n=======\n<title>Login — Mon App</title>\n>>>>>>> feature/login\n\n# Après résolution manuelle :\n$ git add index.html\n$ git commit -m "merge: resolve conflict in index.html"',
            label: 'Résoudre un conflit de merge',
          },
          {
            type: 'info',
            content:
              'Deux stratégies de merge : **fast-forward** (si la branche cible n\'a pas avancé — historique linéaire) et **merge commit** (si les deux branches ont divergé — conserve la trace de la fusion). `git merge --no-ff` force un merge commit même si fast-forward est possible.',
          },
          {
            type: 'tip',
            content: 'En pratique en entreprise, le merge est souvent fait via une Pull Request sur GitHub — pas directement en ligne de commande. La PR permet la code review avant le merge. Comprendre `git merge` reste indispensable pour gérer les conflits.',
          },
        ],
        exercise: {
          instruction: 'Intégrez le travail de la branche `feature/ma-feature` dans `main`, puis rangez la branche devenue inutile.',
          hint: 'Chaque étape dit le résultat à obtenir. La théorie montre la commande avec un autre exemple : à vous de l\'adapter.',
          setup: gitRepoWithBranch('feature/ma-feature'),
          steps: [
            {
              instruction: 'Vous êtes sur `main`. Faites-y entrer le travail de `feature/ma-feature`. Comme `main` n\'a pas bougé entre-temps, Git avance simplement (« Fast-forward »).',
              hint: 'La commande de la leçon, puis le nom de la branche à faire entrer.',
              check: ({ state }) => state.git?.branch === 'main' && state.git.head?.['ma-feature.html'] !== undefined,
              warn: ({ state }) => !state.git?.refs?.['feature/ma-feature'] && state.git?.head?.['ma-feature.html'] === undefined
                ? 'La branche feature/ma-feature n\'existe plus (supprimée avec -D, ou renommée) et son travail n\'a pas été fusionné. C\'est pour éviter cela que git branch -d refuse. Cliquez sur « Réinitialiser » pour recommencer.'
                : undefined,
            },
            {
              instruction: 'Supprimez la branche fusionnée. Son travail est déjà dans `main`, rien n\'est perdu.',
              hint: 'La commande des branches, avec l\'option qui supprime (la minuscule, la prudente), puis le nom.',
              check: ({ state }) => !state.git?.refs?.['feature/ma-feature'] && state.git?.head?.['ma-feature.html'] !== undefined,
            },
          ],
          successMessage: 'Fusion réussie et branche rangée ! `git branch -d` refuse de supprimer une branche dont le travail n\'est pas encore fusionné : c\'est un garde-fou. C\'est le coeur du workflow Git en entreprise.',
        },
      },
      {
        id: 'git-stash',
        title: 'git stash — Mettre son travail de côté',
        description: 'Rangez une modification en cours pour traiter une urgence, puis reprenez-la là où vous l\'aviez laissée',
        blocks: [
          {
            type: 'text',
            content:
              'Vous êtes au milieu d\'une modification, et on vous demande de corriger un bug urgent sur une autre branche. Committer un travail à moitié fait ? Non. `git stash` range vos changements dans une réserve et vous rend un dépôt propre. Une fois l\'urgence traitée, vous les reprenez.',
          },
          {
            type: 'code',
            content: '# Travail en cours sur README.md : on le met de côté\n$ git stash\nSaved working directory and index state WIP on main: a3f8c12 feat: premier commit du projet\n$ git status\nOn branch main\nnothing to commit, working tree clean\n\n# La réserve (la sauvegarde la plus récente est stash@{0})\n$ git stash list\nstash@{0}: WIP on main: a3f8c12 feat: premier commit du projet\n\n# Reprendre le travail et vider la réserve\n$ git stash pop\nOn branch main\nChanges not staged for commit:\n\tmodified:   README.md\n# (puis « Dropped refs/stash@{0} » et l\'identifiant de la sauvegarde)',
            label: 'Mettre de côté, puis reprendre',
            contentByEnv: {
              windows: '# Travail en cours sur README.md : on le met de côté\nPS> git stash\nSaved working directory and index state WIP on main: a3f8c12 feat: premier commit du projet\nPS> git status\nOn branch main\nnothing to commit, working tree clean\n\n# La réserve (la sauvegarde la plus récente est stash@{0})\nPS> git stash list\nstash@{0}: WIP on main: a3f8c12 feat: premier commit du projet\n\n# Reprendre le travail et vider la réserve\nPS> git stash pop\nOn branch main\nChanges not staged for commit:\n\tmodified:   README.md\n# (puis « Dropped refs/stash@{0} » et l\'identifiant de la sauvegarde)',
            },
          },
          {
            type: 'code',
            content: '# Nommer la sauvegarde : utile quand la réserve en contient plusieurs\n$ git stash -m "wip: section contact"\nSaved working directory and index state On main: wip: section contact\n$ git stash list\nstash@{0}: On main: wip: section contact\n\n# apply : réappliquer en GARDANT la sauvegarde\n$ git stash apply\nOn branch main\n\tmodified:   README.md\n\n# drop : supprimer la sauvegarde devenue inutile\n$ git stash drop\nDropped refs/stash@{0}',
            label: 'Nommer, appliquer, supprimer',
            contentByEnv: {
              windows: '# Nommer la sauvegarde : utile quand la réserve en contient plusieurs\nPS> git stash -m "wip: section contact"\nSaved working directory and index state On main: wip: section contact\nPS> git stash list\nstash@{0}: On main: wip: section contact\n\n# apply : réappliquer en GARDANT la sauvegarde\nPS> git stash apply\nOn branch main\n\tmodified:   README.md\n\n# drop : supprimer la sauvegarde devenue inutile\nPS> git stash drop\nDropped refs/stash@{0}',
            },
          },
          {
            type: 'info',
            content:
              'Par défaut, `git stash` ne range que les fichiers que Git suit déjà. Un fichier tout neuf, jamais ajouté, reste sur place. Sur votre ordinateur, `git stash -u` le range aussi (ce terminal d\'entraînement ne simule pas cette option).',
          },
          {
            type: 'warning',
            content:
              'La réserve n\'est pas un endroit où laisser du travail des semaines : elle est locale (jamais envoyée sur GitHub) et on oublie vite ce qu\'elle contient. Pour un travail qui dure, créez plutôt une branche et committez.',
          },
          {
            type: 'tip',
            content:
              'Scénario classique : `git stash`, puis `git switch -c fix/urgent`, la correction, le commit, `git switch` vers votre branche, et enfin `git stash pop`. Votre travail revient exactement où il était.',
          },
        ],
        exercise: {
          instruction: 'Une urgence tombe pendant que vous modifiez `README.md`. Mettez votre travail de côté, vérifiez qu\'il est bien rangé, puis reprenez-le.',
          hint: 'Chaque étape dit le résultat à obtenir. La théorie montre les commandes, et `git status` vous dit où vous en êtes.',
          setup: gitRepoWithChange,
          steps: [
            {
              instruction: 'Rangez la modification dans la réserve de Git : le dépôt doit redevenir propre.',
              hint: 'La commande de la leçon, sans rien ajouter.',
              check: ({ state }) => (state.git?.stash?.length ?? 0) > 0 && repoFile(state, 'README.md') === state.git?.head?.['README.md'],
              warn: ({ state }) => {
                if ((state.git?.commits.length ?? 0) >= 2) return 'La modification a été commitée : il n\'y a plus rien à mettre de côté. Cliquez sur « Réinitialiser » pour recommencer.';
                if (repoFile(state, 'README.md') === state.git?.head?.['README.md']) return 'La modification de README.md a été jetée : git stash n\'a plus rien à ranger. Cliquez sur « Réinitialiser » pour la retrouver.';
                return undefined;
              },
            },
            {
              instruction: 'Vérifiez que votre travail est bien dans la réserve.',
              hint: 'La commande de la leçon, suivie du mot anglais pour « liste ».',
              // Already taken back (git stash pop): the work is there again, nothing left to list.
              check: ({ lines, state }) => (printed(lines).includes('stash@{0}') && Boolean(state.git?.stash?.length))
                || (!state.git?.stash?.length && repoFile(state, 'README.md') !== state.git?.head?.['README.md']),
              warn: ({ state }) => {
                if (state.git?.stash?.length || repoFile(state, 'README.md') !== state.git?.head?.['README.md']) return undefined;
                return (state.git?.commits.length ?? 0) >= 2
                  ? 'La modification a été commitée : il n\'y a plus rien à mettre de côté. Cliquez sur « Réinitialiser » pour recommencer.'
                  : STASH_LOST;
              },
            },
            {
              instruction: 'Reprenez votre travail : la modification revient et la réserve se vide.',
              hint: 'La commande de la leçon, suivie d\'un mot de trois lettres. `apply`, lui, garderait la sauvegarde.',
              check: ({ state }) => !state.git?.stash?.length && repoFile(state, 'README.md') !== state.git?.head?.['README.md'],
              warn: ({ state }) => {
                if (state.git?.stash?.length && repoFile(state, 'README.md') !== state.git?.head?.['README.md']) return 'Le travail est revenu, mais la sauvegarde est restée dans la réserve (git stash apply la garde). Supprimez-la avec git stash drop.';
                if (!state.git?.stash?.length) return STASH_LOST;
                return undefined;
              },
            },
          ],
          successMessage: 'Travail rangé puis repris ! `git stash` vous laisse changer de sujet sans committer un brouillon. Retenez la différence : `pop` réapplique et supprime la sauvegarde, `apply` la garde.',
        },
      },
      {
        id: 'git-history',
        title: 'git log, show & tag — Lire l\'historique',
        description: 'Dessinez les branches, ouvrez un commit pour voir ce qu\'il a changé, et marquez une version avec un tag',
        blocks: [
          {
            type: 'text',
            content:
              'L\'historique de Git répond à trois questions : qu\'est-ce qui a changé, quand, et pourquoi. `git log` liste les commits, `git show` en ouvre un, et `git tag` pose une étiquette durable sur une version (`v1.0`). Savoir lire l\'historique, c\'est aussi savoir retrouver ce qu\'on croyait perdu.',
          },
          {
            type: 'code',
            content: '# Toutes les branches, une ligne par commit, avec le dessin des branches\n$ git log --oneline --graph --all\n* b7e2d45 (feature/contact) feat(contact): ajoute la page contact.html\n* a3f8c12 (HEAD -> main) feat: premier commit du projet\n\n# Ouvrir un commit par son numéro : son auteur, sa date, son message, puis les lignes ajoutées et retirées\n$ git show a3f8c12\ncommit a3f8c129e4b7d60c1f25a8e3b9d47f0c6a1e582d (HEAD -> main)\nAuthor: user <user@terminal-lab.local>\nDate:   Thu Jan 15 10:00:00 2026 +0100\n\n    feat: premier commit du projet\n# (puis les lignes de chaque fichier)',
            label: 'git log --graph et git show',
            contentByEnv: {
              windows: '# Toutes les branches, une ligne par commit, avec le dessin des branches\nPS> git log --oneline --graph --all\n* b7e2d45 (feature/contact) feat(contact): ajoute la page contact.html\n* a3f8c12 (HEAD -> main) feat: premier commit du projet\n\n# Ouvrir un commit par son numéro : son auteur, sa date, son message, puis les lignes ajoutées et retirées\nPS> git show a3f8c12\ncommit a3f8c129e4b7d60c1f25a8e3b9d47f0c6a1e582d (HEAD -> main)\nAuthor: user <user@terminal-lab.local>\nDate:   Thu Jan 15 10:00:00 2026 +0100\n\n    feat: premier commit du projet\n# (puis les lignes de chaque fichier)',
            },
          },
          {
            type: 'code',
            content: '# Chercher un commit par mot du message, sur toutes les branches\n$ git log --oneline --all --grep contact\nb7e2d45 (feature/contact) feat(contact): ajoute la page contact.html\n\n# Les fichiers touchés et le nombre de lignes, sans le diff complet\n$ git log --stat -1 feature/contact\ncommit b7e2d451c8f3a90e6d2b47c5f18a3e9d0b6c742e (feature/contact)\n contact.html | 1 +\n 1 file changed, 1 insertion(+)\n\n# -p : chaque commit avec son diff (ici, le dernier de feature/contact)\n$ git log -p -1 feature/contact\ncommit b7e2d451c8f3a90e6d2b47c5f18a3e9d0b6c742e (feature/contact)\n+<h2>contact</h2>',
            label: 'Fouiller l\'historique',
            contentByEnv: {
              windows: '# Chercher un commit par mot du message, sur toutes les branches\nPS> git log --oneline --all --grep contact\nb7e2d45 (feature/contact) feat(contact): ajoute la page contact.html\n\n# Les fichiers touchés et le nombre de lignes, sans le diff complet\nPS> git log --stat -1 feature/contact\ncommit b7e2d451c8f3a90e6d2b47c5f18a3e9d0b6c742e (feature/contact)\n contact.html | 1 +\n 1 file changed, 1 insertion(+)\n\n# -p : chaque commit avec son diff (ici, le dernier de feature/contact)\nPS> git log -p -1 feature/contact\ncommit b7e2d451c8f3a90e6d2b47c5f18a3e9d0b6c742e (feature/contact)\n+<h2>contact</h2>',
            },
          },
          {
            type: 'code',
            content: '# Marquer le commit actuel comme version 0.9\n$ git tag v0.9\n$ git tag\nv0.9\n$ git log --oneline -1\na3f8c12 (HEAD -> main, tag: v0.9) feat: premier commit du projet\n\n# Un tag annoté garde un message, un auteur et une date\n$ git tag -a v0.9.1 -m "Version 0.9.1"',
            label: 'git tag — marquer une version',
            contentByEnv: {
              windows: '# Marquer le commit actuel comme version 0.9\nPS> git tag v0.9\nPS> git tag\nv0.9\nPS> git log --oneline -1\na3f8c12 (HEAD -> main, tag: v0.9) feat: premier commit du projet\n\n# Un tag annoté garde un message, un auteur et une date\nPS> git tag -a v0.9.1 -m "Version 0.9.1"',
            },
          },
          {
            type: 'info',
            content:
              'Une branche avance à chaque commit ; un tag, lui, ne bouge jamais. C\'est pour cela que les versions publiées (`v2.3.0`) sont des tags. `git push` n\'envoie pas les tags : sur un vrai dépôt, on les pousse avec `git push origin v1.0`.',
          },
          {
            type: 'warning',
            content:
              'L\'historique garde TOUT, y compris un mot de passe commité puis effacé au commit suivant : `git log -p` le montre encore. C\'est la première chose qu\'un attaquant regarde dans un dépôt public. Un secret commité est un secret à changer.',
          },
          {
            type: 'tip',
            content:
              'Le long `log` vous enferme dans un pager ? Sur votre ordinateur, appuyez sur `q` pour en sortir. Retenez `git log --oneline --graph --all` : c\'est la carte du dépôt, à regarder dès que vous êtes perdu.',
          },
        ],
        exercise: {
          instruction: 'Explorez l\'historique du dépôt : dessinez les branches, ouvrez le commit de la page contact, puis marquez la version actuelle de `main`.',
          hint: 'Chaque étape dit le résultat à obtenir. La théorie montre la commande avec un autre exemple : à vous de l\'adapter.',
          setup: gitRepoWithBranch('feature/contact'),
          steps: [
            {
              instruction: 'Affichez la carte du dépôt : les commits de toutes les branches, un par ligne, avec le dessin des branches.',
              hint: 'La commande de l\'historique et trois options : une ligne par commit, le dessin, toutes les branches.',
              check: ({ lines }) => printed(lines).includes('b7e2d45') && printed(lines).includes('a3f8c12'),
            },
            {
              instruction: 'Ouvrez le commit qui ajoute la page contact, pour voir qui l\'a fait, quand, et la ligne ajoutée.',
              hint: 'La commande qui ouvre un commit, puis son numéro : lisez-le sur la carte de l\'étape 1.',
              check: ({ lines }) => printed(lines).includes('diff --git a/contact.html b/contact.html'),
            },
            {
              instruction: 'Marquez le commit actuel de `main` comme version `v1.0`.',
              hint: 'La commande qui pose une étiquette, vue dans la théorie, puis le nom de la version.',
              check: ({ state }) => Boolean(state.git?.tags?.['v1.0']) && state.git?.tags?.['v1.0'] === state.git?.refs?.main,
              warn: ({ state }) => (state.git?.tags?.['v1.0']
                ? 'L\'étiquette v1.0 est posée sur un autre commit que celui de main. Retirez-la avec git tag -d v1.0, revenez sur main si besoin, puis recommencez.'
                : undefined),
            },
            {
              instruction: 'Vérifiez : affichez l\'historique, où la version apparaît à côté de son commit.',
              hint: 'La commande de l\'historique. La version courte, limitée à un seul commit, suffit.',
              check: ({ command, lines, state }) => /^git\s+(log|show)\b/.test(command.trim()) && !printedError(lines)
                && Boolean(state.git?.tags?.['v1.0']) && printed(lines).includes('v1.0'),
              warn: ({ state }) => (state.git?.tags?.['v1.0']
                ? undefined
                : 'L\'étiquette v1.0 n\'existe plus : l\'historique ne peut pas la montrer. Posez-la à nouveau sur main, puis affichez l\'historique.'),
            },
          ],
          successMessage: 'Vous savez lire un dépôt : la carte (`git log --oneline --graph --all`), le détail d\'un commit (`git show`) et les versions (`git tag`). C\'est aussi comme cela qu\'on retrouve un secret oublié dans l\'historique, avant qu\'un autre le trouve.',
        },
      },
      missionGit,
    ],
  },

  // ── Module 10 — GitHub & Collaboration ──────────────────────────────────────
  {
    id: 'github-collaboration',
    title: 'GitHub & Collaboration',
    description: 'Synchronise ton travail avec des dépôts distants, ouvre des Pull Requests et collabore comme en entreprise',
    iconName: 'GitFork',
    color: '#8b5cf6',
    level: 4,
    prerequisites: ['git', 'reseau'],
    unlocks: [],
    lessons: [
      {
        id: 'git-remote',
        title: 'git remote — Connecter au dépôt distant',
        description: 'Liez votre dépôt local à GitHub et gérez vos remotes',
        blocks: [
          {
            type: 'text',
            content:
              'Un "remote" est un lien entre votre dépôt local et un dépôt hébergé (GitHub, GitLab, Bitbucket…). C\'est le pont entre votre machine et le monde. En équipe, le remote `origin` est la référence partagée par tous.',
          },
          {
            type: 'code',
            content: '# Ajouter un remote (étape après git init)\n$ git remote add origin https://github.com/user/repo.git\n\n# Lister les remotes configurés\n$ git remote -v\norigin	https://github.com/user/repo.git (fetch)\norigin	https://github.com/user/repo.git (push)\n\n# Renommer un remote (origin devient upstream)\n$ git remote rename origin upstream\n$ git remote -v\nupstream	https://github.com/user/repo.git (fetch)\nupstream	https://github.com/user/repo.git (push)\n\n# Supprimer un remote : git remote -v n\'affiche plus rien\n$ git remote remove upstream\n$ git remote -v',
            label: 'Gérer les remotes (Linux/macOS/Windows)',
          },
          {
            type: 'code',
            content: '# HTTPS vs SSH — deux méthodes d\'authentification\n\n# HTTPS (simple, authentification par token)\nhttps://github.com/user/repo.git\n\n# SSH (recommandé, clé cryptographique)\ngit@github.com:user/repo.git\n\n# Changer l\'URL d\'un remote existant (ici, passer de HTTPS à SSH)\n$ git remote add origin https://github.com/user/repo.git\n$ git remote set-url origin git@github.com:user/repo.git\n$ git remote -v\norigin\tgit@github.com:user/repo.git (fetch)\norigin\tgit@github.com:user/repo.git (push)',
            label: 'HTTPS vs SSH',
          },
          {
            type: 'info',
            content:
              'Sur votre vrai ordinateur, il faut d\'abord un compte gratuit sur github.com, puis un dépôt vide créé avec le bouton « New repository », dont vous copiez l\'adresse.\n\nGitHub a supprimé l\'authentification par mot de passe en 2021. Pour HTTPS, vous avez besoin d\'un **Personal Access Token (PAT)** ou d\'utiliser GitHub CLI (`gh auth login`). Pour SSH, configurez vos clés SSH dans les paramètres GitHub → SSH and GPG keys.',
            contentByEnv: {
              windows: 'Sur votre vrai ordinateur, il faut d\'abord un compte gratuit sur github.com, puis un dépôt vide créé avec le bouton « New repository », dont vous copiez l\'adresse.\n\nSur Windows, **Git Credential Manager** (inclus avec Git for Windows) stocke automatiquement vos tokens HTTPS. Pour SSH, les clés générées avec `ssh-keygen` dans PowerShell ou Git Bash fonctionnent identiquement.',
            },
          },
          {
            type: 'tip',
            content: 'Convention : le remote principal s\'appelle toujours `origin`. Quand vous forkez un projet pour contribuer, le dépôt original s\'appelle `upstream` — vous pouvez synchroniser avec `git pull upstream main`.',
          },
        ],
        exercise: {
          instruction: 'Reliez votre dépôt à GitHub, vérifiez le lien, puis passez-le en SSH.',
          hint: 'Chaque étape dit le résultat à obtenir. La théorie montre la commande avec un autre exemple : à vous de l\'adapter.',
          setup: gitRepoWithCommit,
          steps: [
            {
              instruction: 'Ajoutez un remote nommé `origin`, à l\'adresse `https://github.com/user/mon-projet.git`.',
              hint: 'La commande des remotes, le mot qui ajoute, le nom, puis l\'adresse.',
              check: ({ state }) => originIsProject(state),
              warn: ({ state }) => {
                if (state.git?.remotes.origin) return 'origin existe, mais son adresse n\'est pas celle de l\'exercice. Corrigez-la avec git remote set-url origin, suivi de la bonne adresse.';
                const [other] = Object.keys(state.git?.remotes ?? {});
                return other
                  ? `Ce remote s'appelle ${other}, pas origin. Renommez-le avec git remote rename ${other} origin`
                  : undefined;
              },
            },
            {
              instruction: 'Vérifiez le lien avec ses adresses : une ligne pour récupérer (fetch), une pour envoyer (push).',
              hint: 'La commande des remotes, avec l\'option d\'une lettre qui montre les détails.',
              check: ({ lines }) => !printedError(lines) && /^origin\t\S+ \(fetch\)$/m.test(printed(lines)),
            },
            {
              instruction: 'Remplacez l\'adresse de `origin` par sa version SSH : `git@github.com:user/mon-projet.git`.',
              hint: 'Le deuxième exemple de la théorie : le mot qui change l\'URL, le nom du remote, puis la nouvelle adresse.',
              check: ({ state }) => state.git?.remotes.origin === 'git@github.com:user/mon-projet.git',
            },
          ],
          restart: ({ state }) => (state.git?.remotes.origin
            ? undefined
            : 'Le remote origin n\'existe plus (supprimé ou renommé). On reprend à l\'étape 1.'),
          successMessage: 'Votre dépôt sait où envoyer son travail : `origin` pointe vers GitHub, en SSH. `git push` et `git pull` passeront par ce lien. Sur votre vrai ordinateur, SSH demande d\'abord une clé ajoutée sur GitHub : sans elle, l\'envoi est refusé.',
        },
      },
      {
        id: 'git-push-pull',
        title: 'git push & pull — Synchroniser avec GitHub',
        description: 'Envoyez vos commits vers GitHub et récupérez les modifications de votre équipe',
        blocks: [
          {
            type: 'text',
            content:
              '`git push` envoie vos commits locaux vers le dépôt distant. `git pull` récupère les commits distants et les intègre à votre branche. Ces deux commandes sont le rythme quotidien du travail en équipe.',
          },
          {
            type: 'code',
            content: '# Le premier envoi d\'une branche se fait avec -u : git push -u origin main\n# -u relie main à sa copie sur GitHub, origin/main (le suivi). Ce dépôt l\'a déjà fait :\n$ git status\nOn branch main\nYour branch is up to date with \'origin/main\'.\n\nnothing to commit, working tree clean\n\n# « up to date » d\'après le dernier échange avec GitHub : git status ne le contacte pas.\n# Entre-temps, une collègue a poussé un commit. GitHub refuse d\'écraser son travail :\n$ git push\nTo https://github.com/user/mon-projet.git\n ! [rejected]        main -> main (fetch first)\nerror: failed to push some refs to \'https://github.com/user/mon-projet.git\'\nhint: Updates were rejected because the remote contains work that you do not\nhint: have locally. This is usually caused by another repository pushing to\nhint: the same ref. If you want to integrate the remote changes, use\nhint: \'git pull\' before pushing again.\nhint: See the \'Note about fast-forwards\' in \'git push --help\' for details.',
            label: 'git push (Linux/macOS/Windows)',
          },
          {
            type: 'code',
            content: '# Récupérer le commit de la collègue ET l\'intégrer\n$ git pull\nFrom https://github.com/user/mon-projet\n   a3f8c12..e5d1a8c  main       -> origin/main\nUpdating a3f8c12..e5d1a8c\nFast-forward\n README.md | 4 ++++\n 1 file changed, 4 insertions(+)\n\n# Travailler, committer, puis envoyer : cette fois, GitHub accepte\n# (commit -q : Git n\'affiche pas son résumé)\n$ echo "Contact" > contact.html\n$ git add contact.html\n$ git commit -q -m "feat: ajoute la page contact"\n$ git push\nTo https://github.com/user/mon-projet.git\n# (suivi de e5d1a8c..<hash de votre commit>  main -> main)\n# (Dans un vrai terminal, Git affiche aussi sa progression : Enumerating objects…, Writing objects…)\n\n# Plus rien de neuf sur GitHub\n$ git pull\nAlready up to date.',
            label: 'git pull',
          },
          {
            type: 'code',
            content: '# Vous avez committé AVANT de récupérer le commit de la collègue : les historiques divergent\n$ echo "Contact" > contact.html\n$ git add contact.html\n$ git commit -q -m "feat: ajoute la page contact"\n$ git pull\nFrom https://github.com/user/mon-projet\n   a3f8c12..e5d1a8c  main       -> origin/main\nhint: You have divergent branches and need to specify how to reconcile them.\n...\nfatal: Need to specify how to reconcile divergent branches.\n\n# Fusionner les deux historiques en un commit de fusion\n# (--no-edit garde le message proposé : sans lui, un vrai terminal ouvre un éditeur)\n$ git pull --no-rebase --no-edit\nMerge made by the \'ort\' strategy.\n README.md | 4 ++++\n 1 file changed, 4 insertions(+)\n\n# Autre choix : git pull --rebase rejoue votre commit par-dessus celui de la collègue\n# (historique linéaire ; ce cas n\'est pas simulé dans ce terminal)',
            label: 'Quand git pull refuse : branches divergentes',
          },
          {
            type: 'info',
            content:
              'La différence entre `pull` et `fetch` : `fetch` télécharge les changements sans les intégrer (safe), `pull` = `fetch` + `merge` : il intègre tout de suite, sauf quand les deux historiques ont avancé chacun de leur côté (il demande alors comment faire). En équipe active, `fetch` d\'abord, puis analyser, puis `merge` ou `rebase`.',
            contentByEnv: {
              windows: 'Toutes ces commandes fonctionnent identiquement sur Windows. Si vous utilisez GitHub Desktop ou Fork (GUI), ces apps exécutent les mêmes commandes git en arrière-plan.',
            },
          },
          {
            type: 'warning',
            content: '`git push --force` ou `git push -f` réécrit l\'historique distant. **Ne jamais faire sur une branche partagée** (`main`, `develop`) — vous écrasez le travail de vos collègues. Utilisez `--force-with-lease` si vous devez forcer sur votre propre branche feature.',
          },
          {
            type: 'tip',
            content: 'Workflow quotidien en équipe : 1) `git pull` au démarrage, 2) travailler sur votre branche, 3) `git push` en fin de journée ou après chaque feature terminée. Ne laissez jamais des commits locaux non-poussés plus d\'une journée.',
          },
        ],
        exercise: {
          instruction: 'Une collègue a poussé un commit sur GitHub. Récupérez-le, ajoutez votre page, puis envoyez votre travail.',
          hint: 'Chaque étape dit le résultat à obtenir. La théorie montre les commandes, et `git status` vous dit où vous en êtes.',
          setup: gitRepoBehindRemote,
          steps: [
            {
              instruction: 'Partez du travail de l\'équipe : récupérez le commit de la collègue et intégrez-le.',
              hint: 'Une seule commande fait les deux. En anglais, c\'est « tirer » ; envoyer, c\'est « pousser ».',
              check: ({ state }) => hasColleagueCommit(state),
              warn: ({ state, lines }) => {
                if (!inTeamRepo(state)) return OTHER_REPO;
                if (colleagueErased(state)) return 'Ce push forcé a effacé le commit de la collègue sur GitHub : c\'est le danger de --force. Cliquez sur « Réinitialiser » pour recommencer.';
                if (!/\[rejected\]|divergent branches|Diverging branches/.test(printed(lines))) return undefined;
                return (state.git?.commits.length ?? 0) > 1
                  ? 'Vous avez committé avant de récupérer le commit de la collègue : les deux historiques ont divergé. Fusionnez-les avec git pull --no-rebase --no-edit (un commit de fusion).'
                  : 'GitHub refuse votre push : il contient le commit de la collègue, que vous n\'avez pas encore. Récupérez-le d\'abord avec git pull.';
              },
            },
            {
              instruction: 'Créez la page `horaires.html`, qui contient le mot `Horaires`.',
              hint: 'La commande qui affiche un texte, le texte, le symbole de redirection, puis le nom du fichier. Tout vient du module Redirection.',
              check: ({ state }) => pageWritten(state, 'horaires.html', 'Horaires'),
              warn: ({ state }) => pageWithout(state, 'horaires.html', 'Horaires'),
            },
            {
              instruction: 'Préparez `horaires.html` pour le prochain commit.',
              hint: 'La commande qui met un fichier dans la zone de staging, puis son nom.',
              check: ({ state }) => pageStaged(state, 'horaires.html', 'Horaires'),
            },
            {
              instruction: 'Enregistrez-la, avec un message de votre choix.',
              hint: 'La commande qui enregistre, l\'option `-m`, puis votre message entre guillemets.',
              check: ({ state }) => pageCommitted(state, 'horaires.html', 'Horaires'),
            },
            {
              instruction: 'Envoyez votre travail sur GitHub. `main` suit déjà `origin/main` : rien à préciser.',
              hint: 'La commande qui « pousse », sans option.',
              check: ({ state }) => state.git?.branch === 'main' && pushed(state, 'main') && pageCommitted(state, 'horaires.html', 'Horaires'),
            },
          ],
          successMessage: 'C\'est le rythme d\'une équipe : `git pull` pour partir du travail de tous, commit, puis `git push`. Quand GitHub refuse un push (« fetch first »), il contient un travail que vous n\'avez pas encore : `git pull`, puis `git push` à nouveau.',
        },
      },
      {
        id: 'git-fetch-clone',
        title: 'git fetch & clone — Récupérer et cloner',
        description: 'Clonez un dépôt existant et récupérez les mises à jour sans intégration automatique',
        blocks: [
          {
            type: 'text',
            content:
              '`git clone` est votre point d\'entrée sur un projet existant. `git fetch` est l\'outil de synchronisation safe — il télécharge sans toucher à votre travail. Ces deux commandes sont indispensables dès le premier jour dans une entreprise.',
          },
          {
            type: 'code',
            content: '# On clone hors d\'un dépôt existant : depuis votre dossier personnel, par exemple\n$ cd ~\n\n# Cloner un dépôt public\n$ git clone https://github.com/org/projet.git\nCloning into \'projet\'...\n# (Dans un vrai terminal, Git affiche aussi sa progression : remote: Enumerating objects…, Receiving objects…)\n\n# Cloner dans un dossier spécifique\n$ git clone https://github.com/org/projet.git mon-dossier\n\n# Cloner une branche spécifique (ici dans projet-develop)\n$ git clone -b develop https://github.com/org/projet.git projet-develop\n\n# Cloner en SSH (recommandé), dans un dossier qui n\'existe pas encore\n$ git clone git@github.com:org/projet.git projet-ssh',
            label: 'git clone (Linux/macOS/Windows)',
          },
          {
            type: 'code',
            content: '# Fetch : télécharger sans intégrer (ici, une collègue a poussé un commit)\n$ git fetch origin\nFrom https://github.com/user/mon-projet\n   a3f8c12..e5d1a8c  main       -> origin/main\n\n# Voir les commits arrivés sur origin/main, pas encore dans votre branche\n# (A..B : ce que B a de plus que A ; HEAD : le commit où vous êtes)\n$ git log HEAD..origin/main --oneline\ne5d1a8c (origin/main, origin/HEAD) docs: ajoute la section Installation au README\n\n# Comparer votre branche à la copie de GitHub\n$ git diff main origin/main\ndiff --git a/README.md b/README.md\n...\n+## Installation\n+npm install\n\n# Intégrer quand vous êtes prêt\n$ git merge origin/main\nUpdating a3f8c12..e5d1a8c\nFast-forward\n README.md | 4 ++++\n 1 file changed, 4 insertions(+)\n\n# Récupérer tous les remotes d\'un coup (rien de neuf ici : aucune sortie)\n$ git fetch --all',
            label: 'git fetch',
          },
          {
            type: 'code',
            content: '# Workflow de contribution typique en open source\n# 1. Forker sur GitHub (via l\'interface web)\n\n# 2. Cloner votre fork, depuis votre dossier personnel\n$ cd ~\n$ git clone git@github.com:VOTRE-USER/projet.git\n$ cd projet\n\n# 3. Ajouter l\'upstream (projet original)\n$ git remote add upstream git@github.com:org/projet.git\n\n# 4. Synchroniser régulièrement\n$ git fetch upstream\n$ git merge upstream/main',
            label: 'Workflow fork & contribution',
          },
          {
            type: 'tip',
            content: '`git fetch` est la commande la plus "safe" pour la synchronisation — elle ne modifie jamais votre travail local. Utilisez-la pour voir les changements avant de les intégrer avec `merge` ou `rebase`.',
          },
        ],
        exercise: {
          instruction: 'Une collègue a poussé un commit. Téléchargez-le sans toucher à votre travail, regardez-le, puis intégrez-le.',
          hint: 'Chaque étape dit le résultat à obtenir. La théorie montre les commandes, et `git status` vous dit où vous en êtes.',
          setup: gitRepoBehindRemote,
          steps: [
            {
              instruction: 'Téléchargez les nouveautés de GitHub, sans que vos fichiers bougent.',
              hint: 'La commande « safe » de la leçon. L\'autre, `pull`, toucherait à vos fichiers.',
              check: ({ state }) => {
                const server = onServer(state, 'origin/main');
                return inTeamRepo(state) && Boolean(server) && state.git?.remoteRefs?.['origin/main'] === server;
              },
              warn: ({ state }) => (inTeamRepo(state) ? undefined : OTHER_REPO),
            },
            {
              instruction: 'Affichez les commits arrivés sur `origin/main` que votre branche n\'a pas encore.',
              hint: 'L\'historique entre deux endroits, séparés par `..` : votre position (`HEAD`) d\'abord, la branche de GitHub ensuite.',
              // Already merged: there is nothing left to look at.
              check: (ctx) => showsColleagueCommit(ctx) || hasColleagueCommit(ctx.state),
              warn: ({ command, lines, state }) => {
                if (!inTeamRepo(state)) return OTHER_REPO;
                return /^git\s+(log|diff)\b.*\.\./.test(command.trim()) && !printed(lines).trim()
                  ? 'Rien ne s\'affiche : dans ce sens, vous demandez vos commits que GitHub n\'a pas. Inversez les deux côtés des points.'
                  : undefined;
              },
            },
            {
              instruction: 'Intégrez ces commits dans votre branche.',
              hint: 'La commande qui fusionne une branche, avec le nom de celle de GitHub.',
              check: ({ state }) => hasColleagueCommit(state),
              warn: ({ state }) => (inTeamRepo(state) ? undefined : OTHER_REPO),
            },
          ],
          successMessage: '`git fetch` télécharge sans rien changer à votre travail ; vous regardez, puis vous intégrez avec `git merge`. `git pull` fait les deux d\'un coup. Pour démarrer sur un projet existant, `git clone` télécharge tout le dépôt.',
        },
      },
      {
        id: 'pull-requests',
        title: 'Pull Requests — Revue de code et collaboration',
        description: 'Maîtrisez le workflow Pull Request, pilier de la collaboration professionnelle',
        blocks: [
          {
            type: 'text',
            content:
              'La Pull Request (PR) — ou Merge Request sur GitLab — est le mécanisme central de la collaboration en équipe. Elle permet de proposer des changements, de les faire relire avant le merge, et de documenter les décisions techniques.',
          },
          {
            type: 'code',
            content: '# Workflow complet pour ouvrir une PR\n\n# 1. Créer une branche pour le sujet\n$ git switch -c feature/contact\nSwitched to a new branch \'feature/contact\'\n\n# 2. Développer et committer\n$ echo "Contact" > contact.html\n$ git add contact.html\n$ git commit -q -m "feat: ajoute la page contact"\n\n# 3. Pousser la branche : GitHub répond avec le lien pour ouvrir la PR\n$ git push -u origin feature/contact\nremote:\nremote: Create a pull request for \'feature/contact\' on GitHub by visiting:\nremote:      https://github.com/user/mon-projet/pull/new/feature/contact\nremote:\nTo https://github.com/user/mon-projet.git\n * [new branch]      feature/contact -> feature/contact\nbranch \'feature/contact\' set up to track \'origin/feature/contact\'.\n\n# 4. Ouvrir la PR : le lien ci-dessus, ou GitHub CLI sur votre ordinateur\n# (gh n\'est pas simulé dans ce terminal : il agit sur votre compte GitHub)\n$ gh pr create --title "feat: ajoute la page contact" --body "..."',
            label: 'Workflow PR complet',
          },
          {
            type: 'code',
            content: '# GitHub CLI (gh) — travailler avec les PRs depuis le terminal\n# (à installer sur votre ordinateur : https://cli.github.com ; non simulé ici)\n\n# Lister les PRs ouvertes\n$ gh pr list\n\n# Voir une PR spécifique\n$ gh pr view 42\n\n# Checkout d\'une PR pour review locale\n$ gh pr checkout 42\n\n# Approuver une PR\n$ gh pr review 42 --approve\n\n# Merger une PR\n$ gh pr merge 42 --squash',
            label: 'GitHub CLI — PR management',
          },
          {
            type: 'info',
            content:
              'Anatomie d\'une bonne PR : **titre clair** (même format que le commit message), **description** avec le contexte + screenshots si UI, **checklist** de ce qui a été fait et testé, **lien vers l\'issue** Linear/Jira. Une PR < 400 lignes de diff est plus facile à relire.',
            contentByEnv: {
              windows: 'GitHub CLI (`gh`) est disponible sur Windows via `winget install GitHub.cli` ou `scoop install gh`. Il s\'intègre avec Git Credential Manager pour l\'authentification.',
            },
          },
          {
            type: 'tip',
            content: 'En code review : soyez constructif, non subjectif. "Cette fonction fait 200 lignes, pourrions-nous la découper ?" est mieux que "c\'est trop long". Approuvez ce qui est bon, suggérez ce qui peut s\'améliorer, bloquez ce qui est une erreur réelle.',
          },
        ],
        exercise: {
          instruction: 'Préparez une Pull Request : votre travail sur une branche, envoyé sur GitHub.',
          hint: 'Chaque étape dit le résultat à obtenir. La théorie montre la commande avec un autre exemple : à vous de l\'adapter.',
          setup: gitRepoPushed,
          steps: [
            {
              instruction: 'Créez une branche nommée `feature/tarifs` pour votre sujet, et basculez dessus.',
              hint: 'Une seule commande crée et bascule : la première du workflow de la théorie.',
              check: ({ state }) => state.git?.branch === 'feature/tarifs',
              warn: ({ state }) => {
                const git = state.git;
                if (git?.branch === 'main' && git.head?.['tarifs.html'] !== undefined) return 'tarifs.html vient d\'être commité sur main, avant la création de la branche. Cliquez sur « Réinitialiser » pour recommencer.';
                if (git?.refs?.['feature/tarifs']) return 'La branche feature/tarifs existe, mais vous n\'êtes pas dessus. Il reste à basculer.';
                if (git && git.branch !== 'main') return `Votre branche s'appelle ${git.branch}. L'exercice en attend une autre : feature/tarifs. Créez-la de la même façon.`;
                return undefined;
              },
            },
            {
              instruction: 'Créez la page `tarifs.html`, qui contient le mot `Tarifs`.',
              hint: 'La commande qui affiche un texte, le texte, le symbole de redirection, puis le nom du fichier. Tout vient du module Redirection.',
              check: ({ state }) => pageWritten(state, 'tarifs.html', 'Tarifs'),
              warn: ({ state }) => pageWithout(state, 'tarifs.html', 'Tarifs'),
            },
            {
              instruction: 'Préparez `tarifs.html` pour le prochain commit.',
              hint: 'La commande qui met un fichier dans la zone de staging, puis son nom.',
              check: ({ state }) => pageStaged(state, 'tarifs.html', 'Tarifs'),
            },
            {
              instruction: 'Enregistrez-la sur la branche, avec un message de votre choix.',
              hint: 'La commande qui enregistre, l\'option `-m`, puis votre message entre guillemets.',
              check: ({ state }) => state.git?.branch !== 'main' && pageCommitted(state, 'tarifs.html', 'Tarifs'),
              warn: ({ state }) => {
                const git = state.git;
                if (git?.branch !== 'main') return undefined;
                if (git.head?.['tarifs.html'] !== undefined) return 'Ce commit est parti sur main, pas sur la branche. Cliquez sur « Réinitialiser » pour recommencer.';
                const branch = Object.keys(git.refs ?? {}).find((b) => b !== 'main');
                if (branch && git.stagedFiles.includes('tarifs.html')) return `tarifs.html est préparé, mais vous êtes revenu sur main. Revenez avec git switch ${branch} (Git emporte le fichier préparé avec vous), puis commitez.`;
                return undefined;
              },
            },
            {
              instruction: 'Envoyez la branche sur GitHub, en la reliant à sa copie distante. GitHub répond avec le lien pour ouvrir la Pull Request.',
              hint: 'Le premier envoi d\'une branche demande l\'option `-u`, le nom du remote, puis celui de la branche.',
              check: ({ state }) => {
                const branch = state.git?.branch;
                return Boolean(branch && branch !== 'main' && pushed(state, branch) && state.git?.upstream?.[branch] === `origin/${branch}`
                  && pageCommitted(state, 'tarifs.html', 'Tarifs'));
              },
              warn: ({ state }) => {
                const branch = state.git?.branch;
                return branch && branch !== 'main' && pushed(state, branch) && !state.git?.upstream?.[branch]
                  ? `La branche est sur GitHub, mais votre copie ne la suit pas : sans -u, git push et git pull ne savent pas où aller. Tapez git push -u origin ${branch}`
                  : undefined;
              },
            },
          ],
          successMessage: 'Votre branche est sur GitHub. Reste à ouvrir la Pull Request : le lien affiché par GitHub (`remote: Create a pull request…`), ou le bouton « Compare & pull request » sur la page du dépôt. Vos collègues relisent, commentent, puis fusionnent.',
        },
      },
      {
        id: 'merge-strategies',
        title: 'Stratégies de merge — Merge commit, Squash, Rebase',
        description: 'Choisissez la bonne stratégie de merge selon le contexte (feature, hotfix, historique propre)',
        blocks: [
          {
            type: 'text',
            content:
              'Quand vous fermez une Pull Request, GitHub vous propose trois boutons : **Create a merge commit**, **Squash and merge**, **Rebase and merge**. Chacun produit un historique différent sur `main`. Ce choix n\'est pas cosmétique — il détermine la lisibilité du `git log`, la facilité à revenir en arrière, et la traçabilité des features.',
          },
          {
            type: 'code',
            content: '# Stratégie 1 : Merge commit (--no-ff)\n# Garde la branche comme un bloc identifiable dans l\'historique\n\n$ git checkout main\nAlready on \'main\'\n$ git merge --no-ff --no-edit feature/ma-feature\nMerge made by the \'ort\' strategy.\n ma-feature.html | 1 +\n 1 file changed, 1 insertion(+)\n create mode 100644 ma-feature.html\n# (--no-edit garde le message proposé : sans lui, un vrai terminal ouvre un éditeur)\n\n# La branche est dans main : git branch -d la supprime sans risque\n$ git branch -d feature/ma-feature\nDeleted branch feature/ma-feature (was b7e2d45).',
            label: '1️⃣ Merge commit (--no-ff)',
          },
          {
            type: 'code',
            content: '*   d8fdc42 Merge branch \'feature/ma-feature\'\n|\\\n| * b7e2d45 feat(ma-feature): ajoute la page ma-feature.html\n|/\n* a3f8c12 feat: premier commit du projet',
            label: 'Ce que montre ensuite git log --oneline --graph (le dessin n\'est pas simulé dans ce terminal)',
          },
          {
            type: 'code',
            content: '# (à la place de la stratégie 1 : la branche n\'est pas encore fusionnée)\n# Stratégie 2 : Squash merge (--squash)\n# Condense toute la branche en UN SEUL commit sur main\n\n# (« Fast-forward » : main n\'avait rien de neuf à combiner ; « Squash commit » : les\n# changements sont prêts, il reste à les committer)\n$ git merge --squash feature/ma-feature\nUpdating a3f8c12..b7e2d45\nFast-forward\nSquash commit -- not updating HEAD\n ma-feature.html | 1 +\n 1 file changed, 1 insertion(+)\n create mode 100644 ma-feature.html\n$ git commit -q -m "feat: ajoute la page ma-feature (#42)"\n\n# Les commits de la branche ne sont pas dans main : git branch -d refuse\n$ git branch -d feature/ma-feature\nerror: the branch \'feature/ma-feature\' is not fully merged\nhint: If you are sure you want to delete it, run \'git branch -D feature/ma-feature\'\nhint: Disable this message with "git config set advice.forceDeleteBranch false"\n# -D force la suppression, même d\'un travail jamais fusionné : vérifiez d\'abord\n# que le squash est bien dans main.\n$ git branch -D feature/ma-feature\nDeleted branch feature/ma-feature (was b7e2d45).\n\n# Équivalent via GitHub CLI (non simulé dans ce terminal) :\n$ gh pr merge 42 --squash --delete-branch',
            label: '2️⃣ Squash merge (--squash)',
          },
          {
            type: 'code',
            content: '# (à la place de la stratégie 1 : la branche n\'est pas encore fusionnée)\n# Stratégie 3 : Rebase (historique linéaire, pas de commit de fusion)\n# Rejoue les commits de la branche au sommet de main\n\n$ git checkout feature/ma-feature\nSwitched to branch \'feature/ma-feature\'\n$ git rebase main\nCurrent branch feature/ma-feature is up to date.\n# (main n\'a pas bougé depuis la création de la branche : rien à rejouer)\n$ git checkout main\nSwitched to branch \'main\'\n$ git merge feature/ma-feature\nUpdating a3f8c12..b7e2d45\nFast-forward\n ma-feature.html | 1 +\n 1 file changed, 1 insertion(+)\n create mode 100644 ma-feature.html\n\n$ git log --oneline\nb7e2d45 (HEAD -> main, feature/ma-feature) feat(ma-feature): ajoute la page ma-feature.html\na3f8c12 feat: premier commit du projet\n\n# Équivalent via GitHub CLI (non simulé dans ce terminal) :\n$ gh pr merge 42 --rebase --delete-branch',
            label: '3️⃣ Rebase merge (--rebase)',
          },
          {
            type: 'info',
            content:
              '**Tableau de décision — quand choisir quoi ?**\n\n• **Merge commit (--no-ff)** → feature large, plusieurs commits qui racontent une histoire utile (refactor progressif, spike documenté). On garde la branche visible pour pouvoir la revisiter 6 mois plus tard.\n\n• **Squash (--squash)** → petit fix, feature courte, PR avec 12 commits "wip" / "oops typo" / "fix tests". Un seul commit propre sur main = `git log` lisible, `git bisect` fiable.\n\n• **Rebase (--rebase)** → équipe qui tient un historique strictement linéaire, pas de merge commits. Demande de la discipline (jamais rebaser une branche déjà partagée) et une bonne maîtrise des conflits.',
          },
          {
            type: 'tip',
            content: 'Dans les **Settings → General → Pull Requests** d\'un repo GitHub, on peut désactiver les stratégies qu\'on ne veut pas voir utilisées. La plupart des équipes pro activent **Squash only** pour la cohérence : un commit sur main = une PR = une feature identifiable.',
          },
          {
            type: 'warning',
            content: '**Règle absolue du rebase** : ne jamais rebaser une branche déjà poussée et partagée avec d\'autres développeurs. Rebaser réécrit l\'historique — si quelqu\'un a pullé votre branche, son repo local sera incohérent avec le remote après votre force-push.',
          },
        ],
        exercise: {
          instruction: 'Votre équipe veut pouvoir retrouver chaque branche dans l\'historique. Fusionnez `feature/ma-feature` avec la stratégie qui convient, puis rangez la branche.',
          hint: 'La théorie compare trois stratégies : une seule garde la branche visible dans l\'historique.',
          setup: gitRepoWithBranch('feature/ma-feature'),
          steps: [
            {
              instruction: 'Fusionnez `feature/ma-feature` dans `main` en créant un commit de fusion, même si Git pourrait simplement avancer.',
              hint: 'La stratégie 1 : une option interdit l\'avance rapide (« fast-forward », ff), une autre garde le message proposé.',
              check: ({ state }) => state.git?.branch === 'main' && (state.git.commits[0]?.parents?.length ?? 0) === 2
                && state.git.head?.['ma-feature.html'] !== undefined,
              warn: ({ state }) => {
                const git = state.git;
                if (git?.branch !== 'main') return undefined;
                if (branchContains(state, 'main', git.refs?.['feature/ma-feature'])) return 'Git a avancé main sans commit de fusion (« Fast-forward ») : il n\'y a plus rien à fusionner. Cliquez sur « Réinitialiser » pour recommencer avec --no-ff.';
                if (!git.refs?.['feature/ma-feature']) return 'La branche feature/ma-feature n\'existe plus (supprimée avec -D, ou renommée) et son travail n\'a pas été fusionné. Cliquez sur « Réinitialiser » pour recommencer.';
                // --squash copies the branch's changes without merging it (stratégie 2 of the lesson).
                if (git.head?.['ma-feature.html'] !== undefined) return 'Ce commit vient de --squash : main a le travail de la branche, mais pas de commit de fusion. git merge --no-ff --no-edit feature/ma-feature en crée un quand même, ou cliquez sur « Réinitialiser » pour repartir proprement.';
                if (git.stagedFiles.includes('ma-feature.html')) return '--squash a préparé le travail de la branche sans fusionner, et Git refuse maintenant de fusionner par-dessus. Cliquez sur « Réinitialiser » pour recommencer avec --no-ff.';
                return undefined;
              },
            },
            {
              instruction: 'Supprimez la branche fusionnée. Le commit de fusion garde sa trace dans l\'historique.',
              hint: 'La commande des branches, avec l\'option qui supprime une branche déjà fusionnée.',
              check: ({ state }) => !state.git?.refs?.['feature/ma-feature'] && state.git?.head?.['ma-feature.html'] !== undefined,
            },
          ],
          restart: ({ state }) => (state.git?.head?.['ma-feature.html'] === undefined
            ? 'La fusion a été annulée : main n\'a plus le travail de la branche. On reprend à l\'étape 1.'
            : undefined),
          successMessage: 'Le commit de fusion garde la branche visible : dans un vrai terminal, `git log --oneline --graph` dessine son embranchement (ce dessin n\'est pas simulé ici). Sur GitHub, c\'est le bouton « Create a merge commit » d\'une Pull Request.',
        },
      },
      {
        id: 'conflicts',
        title: 'Conflits de merge — Les résoudre comme un pro',
        description: 'Comprenez pourquoi les conflits apparaissent et apprenez à les résoudre avec méthode',
        blocks: [
          {
            type: 'text',
            content:
              'Les conflits de merge sont inévitables en équipe. Ils surviennent quand deux développeurs modifient la même ligne dans la même période. Ce n\'est pas un bug Git — c\'est Git qui refuse de deviner lequel des deux changements est correct. Dans le fichier, il encadre les deux versions : sous `<<<<<<< HEAD`, la vôtre (`HEAD` désigne l\'endroit où vous êtes) ; sous `=======`, le travail qui arrive.',
          },
          {
            type: 'code',
            content: '# Scénario typique de conflit\n$ git merge feature/login\nAuto-merging index.html\nCONFLICT (content): Merge conflict in index.html\nAutomatic merge failed; fix conflicts and then commit the result.\n\n# Voir quels fichiers sont en conflit\n$ git status\nboth modified:   index.html\n\n# Contenu d\'un fichier en conflit\n<<<<<<< HEAD (votre version)\n<title>Mon App v2</title>\n=======\n<title>Login — Mon App</title>\n>>>>>>> feature/login (version entrante)',
            label: 'Comprendre un conflit',
          },
          {
            type: 'code',
            content: '# Résolution en 4 étapes\n\n# 1. Ouvrir le fichier conflictueux dans votre éditeur\n# Linux, macOS : nano index.html. Windows : edit index.html. Ou VS Code.\n\n# 2. Choisir ou combiner les deux versions\n<title>Login — Mon App v2</title>  # version fusionnée\n\n# 3. Supprimer les marqueurs de conflit\n# (<<<, ===, >>> n\'ont plus lieu d\'être)\n\n# 4. Stager et committer\n$ git add index.html\n$ git commit -m "merge: resolve title conflict between main and feature/login"',
            label: 'Résolution étape par étape',
          },
          {
            type: 'code',
            content: '# Outils graphiques pour les conflits\n\n# VS Code intégré (recommandé débutants)\n$ git mergetool\n\n# Garder une des deux versions en entier (l\'autre est abandonnée), sans éditeur :\n#   git checkout --ours style.css     la version de votre branche\n#   git checkout --theirs style.css   la version de la branche entrante\n#   Pendant un rebase (git pull --rebase aussi), c\'est l\'inverse : ours est la\n#   branche sur laquelle on rejoue, theirs vos propres commits.\n# Puis marquer le conflit comme résolu, et finir avec le message proposé :\n#   git add style.css        résolu\n#   git commit --no-edit     garde le message\n\n# Réécrire le fichier en conflit avec les 3 versions (base, local, remote)\n$ git checkout --conflict=diff3 index.html\n\n# Abandonner le merge\n$ git merge --abort\n\n# Prévenir les conflits : merge fréquemment\n$ git pull --rebase origin main  # au lieu de merge\n\n# Stratégie rebase pour historique linéaire\n$ git rebase main',
            label: 'Outils et stratégies avancées',
          },
          {
            type: 'warning',
            content: 'Ne jamais committer un fichier avec des marqueurs de conflit (`<<<<<<<`, `=======`, `>>>>>>>`) encore présents. Certains outils de CI détectent automatiquement ces marqueurs et bloquent le build.',
          },
          {
            type: 'tip',
            content: 'La meilleure façon d\'éviter les conflits : merger/rebaser souvent depuis main. Une branche qui diverge pendant 2 semaines aura beaucoup plus de conflits qu\'une branche quotidiennement synchronisée.',
          },
        ],
        exercise: {
          instruction: 'Résolvez un vrai conflit, du début à la fin : fusionnez `feature/nouvelle-feature`, regardez le fichier en conflit, gardez la version de la branche, puis terminez la fusion.',
          hint: 'Chaque étape dit le résultat à obtenir. La théorie montre les commandes, et `git status` vous dit où vous en êtes.',
          setup: gitRepoWithConflict('feature/nouvelle-feature'),
          steps: [
            {
              instruction: 'Lancez la fusion de `feature/nouvelle-feature` dans `main`. Git va s\'arrêter sur un conflit : c\'est prévu.',
              hint: 'La commande qui fusionne, puis le nom de la branche.',
              check: ({ state }) => Boolean(state.git?.merge?.conflicts['index.html']),
            },
            {
              instruction: 'Affichez le contenu de `index.html` : les deux titres sont là, entre `<<<<<<<` et `>>>>>>>`.',
              hint: 'La commande qui affiche un fichier, vue dans le module Lecture.',
              check: ({ lines }) => !printedError(lines) && lines.some((l) => l.text.includes('<title>')),
            },
            {
              instruction: 'Gardez la version de la branche `feature/nouvelle-feature`, en entier. Il ne doit plus rester aucun marqueur dans le fichier.',
              hint: 'Deux options existent, « la nôtre » et « la leur ». Vous êtes sur `main` : la branche entrante, c\'est la leur.',
              check: ({ state }) => {
                const text = repoFile(state, 'index.html');
                return text !== null && text === versionOf(state, 'feature/nouvelle-feature', 'index.html');
              },
              warn: ({ state }) => {
                const git = state.git;
                const text = repoFile(state, 'index.html');
                if (git?.merge && text !== null && !hasConflictMarkers(text)) return 'Les marqueurs ont disparu, mais ce n\'est pas la version de la branche. « ours », c\'est main, où vous êtes ; « theirs », c\'est la branche qui arrive. Reprenez-la avec git checkout feature/nouvelle-feature -- index.html';
                if (!git?.merge || git.merge.conflicts['index.html'] || !hasConflictMarkers(git.index?.['index.html'] ?? '')) return undefined;
                return 'index.html contient encore les marqueurs <<<<<<< : Git a accepté le git add sans rien dire, et le prochain commit enregistrerait le conflit tel quel. Reprenez la version de la branche avec git checkout feature/nouvelle-feature -- index.html';
              },
            },
            {
              instruction: 'Dites à Git que le conflit de `index.html` est résolu.',
              hint: 'La même commande que pour préparer un fichier.',
              check: ({ state }) => {
                const git = state.git;
                return Boolean(git) && !git?.merge?.conflicts['index.html'] && git?.index?.['index.html'] === versionOf(state, 'feature/nouvelle-feature', 'index.html');
              },
            },
            {
              instruction: 'Terminez la fusion, en gardant le message proposé par Git.',
              hint: 'La commande qui enregistre, avec l\'option qui dit « sans modifier » (no edit).',
              check: ({ state }) => {
                const git = state.git;
                return Boolean(git) && !git?.merge && (git?.commits[0]?.parents?.length ?? 0) === 2 && git?.head?.['index.html'] === versionOf(state, 'feature/nouvelle-feature', 'index.html');
              },
            },
          ],
          restart: ({ state, prevState }) => {
            if (!prevState.git?.merge || state.git?.merge) return undefined;
            const head = state.git?.commits[0];
            if ((head?.parents?.length ?? 0) < 2) return 'La fusion a été annulée (git merge --abort) : tout est revenu comme avant. On reprend à l\'étape 1.';
            if (hasConflictMarkers(state.git?.head?.['index.html'] ?? '')) {
              return 'Ce commit de fusion a enregistré index.html avec ses marqueurs de conflit. En vrai, on corrigerait le fichier dans un nouveau commit ; ici, cliquez sur « Réinitialiser » pour recommencer proprement.';
            }
            if (state.git?.head?.['index.html'] !== versionOf(state, 'feature/nouvelle-feature', 'index.html')) {
              return 'La fusion est terminée, mais index.html ne contient pas la version de la branche. Cliquez sur « Réinitialiser » pour recommencer.';
            }
            return undefined;
          },
          successMessage: 'Conflit résolu ! Vous avez fait exactement ce que fait un développeur : lire les marqueurs, choisir une version, `git add` pour dire à Git que c\'est réglé, puis `git commit` pour conclure la fusion. `git log --oneline` montre maintenant le commit de fusion.',
        },
      },
      {
        id: 'github-actions',
        title: 'GitHub Actions — CI/CD automatisé',
        description: 'Automatisez vos tests, builds et déploiements avec GitHub Actions',
        blocks: [
          {
            type: 'text',
            content:
              'GitHub Actions est la plateforme CI/CD intégrée à GitHub. Elle permet d\'automatiser tout ce qui doit se passer à chaque push, PR ou merge : tests, linting, build, déploiement. En entreprise, c\'est le garde-fou qualité de l\'équipe.\n\nQuelques mots d\'abord. **CI/CD** : vérifier le code, puis le mettre en ligne, automatiquement. Un **workflow** est la liste des étapes, écrite dans un fichier `.yml` (du texte où les espaces en début de ligne comptent). Le **build** fabrique le programme, le **linting** relit le code à la recherche de maladresses.',
          },
          {
            type: 'code',
            content: '# Structure d\'un workflow GitHub Actions (versions d\'octobre 2026)\n# Fichier : .github/workflows/ci.yml\n\nname: CI\non:\n  push:\n    branches: [main, develop]\n  pull_request:\n    branches: [main]\n\njobs:\n  build:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v7\n      - uses: actions/setup-node@v7\n        with:\n          node-version: 24\n      - run: npm ci\n      - run: npm run lint\n      - run: npm test\n      - run: npm run build',
            label: 'Workflow CI/CD minimal',
          },
          {
            type: 'code',
            content: '# Workflow multi-jobs avec matrix\njobs:\n  test:\n    runs-on: ${{ matrix.os }}\n    strategy:\n      matrix:\n        os: [ubuntu-latest, windows-latest, macos-latest]\n        node: [22, 24]\n    steps:\n      - uses: actions/checkout@v7\n      - uses: actions/setup-node@v7\n        with:\n          node-version: ${{ matrix.node }}\n      - run: npm test\n\n  deploy:\n    needs: test  # attend que tous les tests passent\n    if: github.ref == \'refs/heads/main\'\n    runs-on: ubuntu-latest\n    steps:\n      - run: echo "Déploiement en production"',
            label: 'Matrix + déploiement conditionnel',
          },
          {
            type: 'code',
            content: '# Commandes utiles avec GitHub CLI\n# (à installer sur votre ordinateur : https://cli.github.com ; non simulé ici)\n\n# Lister les workflows\n$ gh workflow list\n\n# Voir les runs récents\n$ gh run list\n\n# Voir les détails d\'un run\n$ gh run view 12345\n\n# Déclencher manuellement un workflow\n$ gh workflow run ci.yml\n\n# Télécharger les artifacts d\'un run\n$ gh run download 12345',
            label: 'Gestion via GitHub CLI',
          },
          {
            type: 'code',
            content: '# GitHub ne lit les workflows que dans .github/workflows/\n$ mkdir -p .github/workflows\n$ echo "name: Deploy" > .github/workflows/deploy.yml\n$ git add .github\n$ git commit -q -m "ci: ajoute le déploiement"\n$ git push\nTo https://github.com/user/mon-projet.git\n# (suivi de a3f8c12..<hash de votre commit>  main -> main)\n# Sur GitHub, ce push lance le workflow : onglet Actions du dépôt\n# Un fichier qui existe déjà se déplace dans ce dossier, comme n\'importe quel fichier',
            contentByEnv: {
              windows: '# GitHub ne lit les workflows que dans .github/workflows/\nPS> New-Item -ItemType Directory .github/workflows\n# (Un vrai PowerShell affiche ici le dossier créé ; ce terminal reste muet.)\nPS> Set-Content .github/workflows/deploy.yml "name: Deploy"\nPS> git add .github\nPS> git commit -q -m "ci: ajoute le déploiement"\nPS> git push\nTo https://github.com/user/mon-projet.git\n# (suivi de a3f8c12..<hash de votre commit>  main -> main)\n# Sur GitHub, ce push lance le workflow : onglet Actions du dépôt\n# Un fichier qui existe déjà se déplace dans ce dossier, comme n\'importe quel fichier',
            },
            label: 'Ajouter le workflow au dépôt',
          },
          {
            type: 'info',
            content:
              'Le fichier de workflow doit être dans `.github/workflows/`. GitHub détecte automatiquement tous les fichiers `.yml` dans ce dossier. Les triggers les plus courants : `push`, `pull_request`, `schedule` (cron), `workflow_dispatch` (manuel).',
            contentByEnv: {
              windows: 'Les runners GitHub Actions disponibles incluent `windows-latest` (Windows Server). Vous pouvez tester sur plusieurs OS en parallèle avec la matrix strategy — utile pour les outils cross-platform.',
            },
          },
          {
            type: 'tip',
            content: 'Règle pratique : si vous le faites à la main à chaque PR, automatisez-le avec GitHub Actions. Tests, linting, type-check, build, déploiement preview, mise à jour de la documentation — tout peut être automatisé.',
          },
        ],
        exercise: {
          instruction: 'Un workflow `ci.yml` attend à la racine du dépôt. Placez-le là où GitHub le cherche, puis envoyez-le.',
          hint: 'Chaque étape dit le résultat à obtenir. La théorie montre la commande avec un autre exemple : à vous de l\'adapter.',
          setup: gitRepoWithWorkflow,
          steps: [
            {
              instruction: 'Créez le dossier où GitHub cherche les workflows : `workflows`, dans `.github`.',
              hint: '`.github` n\'existe pas encore : l\'option `-p` crée les deux dossiers d\'un coup.',
              hintByEnv: { windows: 'La commande qui crée un élément, avec le type `Directory`. PowerShell crée aussi `.github`.' },
              check: ({ state }) => homeDirExists(state, 'projets', '.github', 'workflows'),
              warn: ({ state }) => workflowLost(state),
            },
            {
              instruction: 'Déplacez `ci.yml` dans ce dossier.',
              hint: 'La commande qui déplace, vue dans le module Fichiers : la source, puis la destination.',
              check: ({ state }) => /^jobs:/m.test(repoFile(state, '.github/workflows/ci.yml') ?? '') && repoFile(state, 'ci.yml') === null,
              warn: ({ state }) => (/^jobs:/m.test(repoFile(state, '.github/workflows/ci.yml') ?? '')
                ? 'ci.yml est au bon endroit, mais il en reste une copie à la racine. Déplacer, ce n\'est pas copier : supprimez celle de la racine.'
                : workflowLost(state)),
            },
            {
              instruction: 'Préparez le dossier `.github` pour le prochain commit.',
              hint: 'La commande qui prépare, avec le nom du dossier au lieu d\'un fichier.',
              check: ({ state }) => Boolean(state.git?.stagedFiles.includes('.github/workflows/ci.yml')) || state.git?.head?.['.github/workflows/ci.yml'] !== undefined,
            },
            {
              instruction: 'Enregistrez-le, avec un message de votre choix.',
              hint: 'La commande qui enregistre, l\'option `-m`, puis votre message entre guillemets.',
              check: ({ state }) => state.git?.head?.['.github/workflows/ci.yml'] !== undefined,
            },
            {
              instruction: 'Envoyez-le sur GitHub : c\'est cet envoi qui lance le workflow.',
              hint: 'La commande qui « pousse », sans option.',
              check: ({ state }) => state.git?.branch === 'main' && pushed(state, 'main') && state.git.head?.['.github/workflows/ci.yml'] !== undefined,
            },
          ],
          successMessage: 'Sur GitHub, l\'onglet Actions du dépôt montrerait maintenant le workflow CI en route : il récupère le code (`actions/checkout`) puis lance `bash script.sh`, comme l\'écrit votre `ci.yml`, à chaque push sur main et à chaque Pull Request. Ce terminal ne simule pas GitHub : votre push s\'arrête ici.',
        },
      },
      missionGithub,
    ],
  },

  // ── Module 11 — L'IA comme outil dev ──────────────────────────────────────
  {
    id: 'ia-dev',
    title: "L'IA comme outil dev",
    description: "Maîtrise l'IA comme amplificateur de tes compétences — pas comme béquille",
    iconName: 'Bot',
    color: '#a78bfa',
    level: 5,
    prerequisites: ['github-collaboration'],
    unlocks: [],
    lessons: [
      {
        id: 'ia-dev-intro',
        title: "L'IA en 2026 : un outil, pas un oracle",
        description: "Comprendre ce que l'IA change réellement pour un développeur",
        blocks: [
          { type: 'text', content: "En 2026, l'IA fait partie du quotidien du développeur. Elle génère du code, explique des erreurs, rédige de la documentation. Mais elle n'est pas infaillible — et surtout, elle n'est pas un remplacement. C'est un amplificateur : elle décuple ce que vous savez déjà faire." },
          { type: 'text', content: "Ce module vous apprend à utiliser l'IA avec discernement. Pas à copier-coller aveuglément, mais à collaborer intelligemment. La différence entre un développeur junior et un senior qui utilisent l'IA, c'est la maîtrise des fondamentaux — exactement ce que vous venez d'acquérir dans les modules précédents." },
          { type: 'info', content: "Terminal Learning a lui-même été construit avec l'IA (Claude Sonnet/Opus). Pas en demandant à l'IA de tout faire — en collaborant : l'humain pose les questions, comprend les réponses, prend les décisions. C'est la posture que vous allez apprendre ici." },
          { type: 'tip', content: "La commande `ai-help` vous accompagne tout au long de ce module : elle est propre à Terminal Learning, elle n'existe pas sur un vrai ordinateur. Tapez `ai-help` pour voir la liste des guides. Pour en ouvrir un, ajoutez son nom après un espace, par exemple `ai-help prompts`." },
        ],
        exercise: iaVerifier.intro,
      },
      {
        id: 'ia-dev-capacites',
        title: "Ce que l'IA sait vraiment faire",
        description: "Inventaire honnête des capacités réelles des IA de code en 2026",
        blocks: [
          { type: 'text', content: "Les IA de code (GitHub Copilot, Claude, GPT-4o, Gemini) sont remarquablement efficaces sur un spectre de tâches précis. Les connaître évite deux erreurs opposées : sous-utiliser l'outil par méfiance, ou lui confier des tâches pour lesquelles il n'est pas fiable." },
          { type: 'code', content: '# Tâches où l\'IA excelle\n# Les phrases entre guillemets sont des demandes à une IA, pas des commandes\n# Génération de code depuis une description\n"Crée une fonction TypeScript qui valide un email avec regex"\n# Explication de code existant\n"Explique ce que fait cette fonction ligne par ligne"\n# Débogage avec contexte fourni\n"TypeError: Cannot read properties of null — voici mon code"\n# Écriture de tests unitaires\n"Génère les tests Vitest pour cette fonction validateUser"\n# Refactoring guidé\n"Refactorise pour suivre le pattern Strategy"', label: "Cas d'usage à haute valeur ajoutée" },
          { type: 'info', content: "L'IA est aussi très forte pour les tâches répétitives : traduire du code d'un langage à un autre, générer de la documentation, adapter du contenu pour différents niveaux. Pour un enseignant, c'est un gain de temps considérable.", contentByEnv: { windows: "Sur Windows, GitHub Copilot s'intègre nativement à VS Code. Claude Code CLI fonctionne dans PowerShell et Windows Terminal. Les capacités sont identiques sur toutes les plateformes." } },
          { type: 'tip', content: "Règle pratique : si une tâche est mécanique, répétitive ou bien définie, l'IA peut l'accélérer. Si elle demande du jugement ou de l'expérience — c'est votre rôle." },
          { type: 'code', content: '# Le dossier s\'écrit devant le nom : bureau/equipe.csv\n# Compter les lignes qui contiennent un mot\ngrep -c Lina bureau/equipe.csv\n\n# Noter le vrai résultat dans un fichier\necho "Lina: 7" > bureau/note.txt', contentByEnv: { windows: '# Le dossier s\'écrit devant le nom : bureau\\equipe.csv\n# Compter les lignes qui contiennent un mot\n# (Measure-Object -Line compte les lignes trouvées : lisez la colonne Lines)\nSelect-String -Path bureau\\equipe.csv -Pattern Lina | Measure-Object -Line\n\n# Noter le vrai résultat dans un fichier\necho "Lina: 7" > bureau\\note.txt' }, label: 'Vérifier un chiffre' },
        ],
        exercise: iaVerifier.capacites,
      },
      {
        id: 'ia-dev-limites',
        title: "Ce que l'IA ne sait pas faire",
        description: "Les limites réelles et les pièges à éviter pour ne pas accumuler de la dette technique",
        blocks: [
          { type: 'text', content: "Connaître les limites d'un outil est aussi important que ses forces. Les développeurs qui ont les pires expériences avec l'IA sont ceux qui lui font une confiance aveugle, sans vérifier. Le résultat : du code qui fonctionne aujourd'hui mais qui explose en production dans six mois." },
          { type: 'warning', content: "Hallucinations : les IA inventent des fonctions, des API, des arguments qui n'existent pas. Exemple courant : proposer une méthode avec des options qui n'ont jamais existé dans la version que vous utilisez." },
          { type: 'code', content: '# Exemples de sorties problématiques\n# 1. API inventée\nconst result = await db.findAndModify({ ... })  # peut ne pas exister\n# 2. Version obsolète\nnpm install react-scripts@3.x  # vulnérabilités connues\n# 3. Dépendance manquante\nimport { toast } from \'sonner\'  # pas dans votre projet\n# 4. Race condition ignorée\nasync function saveUser(id) {\n  const user = await getUser(id)  # user peut être null\n  user.updatedAt = new Date()     # TypeError en prod\n}', label: 'Pièges typiques générés par IA' },
          { type: 'info', content: "La date de coupure de connaissance est critique : un modèle entraîné en 2024 ne connaît pas les breaking changes d'une librairie publiée en 2025. Vérifiez toujours la compatibilité de version avec la documentation officielle." },
          { type: 'code', content: '# Le manuel de la commande liste ses vraies options\nsort --help\n\n# Trier à l\'envers : de Z à A. Si chaque ligne commence par sa date, la plus récente passe en tête\nsort -r liste/prenoms.txt', contentByEnv: { macos: '# Le manuel de la commande liste ses vraies options (touche q pour sortir)\nman sort\n\n# Trier à l\'envers : de Z à A. Si chaque ligne commence par sa date, la plus récente passe en tête\nsort -r liste/prenoms.txt', windows: '# Trier à l\'envers : de Z à A. Si chaque ligne commence par sa date, la plus récente passe en tête\nGet-Content liste\\prenoms.txt | Sort-Object -Descending' }, label: 'Une option se vérifie' },
        ],
        exercise: iaVerifier.limites,
      },
      {
        id: 'ia-dev-prompts-basics',
        title: "Écrire un bon prompt — les bases",
        description: "La qualité de la réponse dépend directement de la qualité de la question",
        blocks: [
          { type: 'text', content: "Un « prompt », c'est la demande que vous écrivez à l'IA (à ne pas confondre avec l'invite du terminal, appelée elle aussi « prompt »). Le prompt engineering n'est pas une discipline mystérieuse. C'est l'art d'être précis. Une IA reçoit exactement ce que vous lui envoyez — pas plus. Si votre demande est vague, la réponse sera générique. Si elle est précise, la réponse sera utile." },
          { type: 'code', content: '# Mauvais prompt (réponse trop générique)\n"Fix my code"\n\n# Bon prompt (réponse ciblée)\n"J\'ai une TypeError: Cannot read properties of undefined\n(reading \'id\') à la ligne 42 de fetchUser().\nL\'objet user peut être null quand l\'utilisateur est\ndéconnecté. Corrige avec un guard approprié.\nStack : TypeScript 5, React 18, Supabase."', label: 'Comparaison prompt vague vs précis' },
          { type: 'code', content: '# Structure d\'un prompt efficace\n[CONTEXTE]   Stack, version, environnement\n[PROBLÈME]   Erreur exacte ou comportement attendu vs observé\n[CODE]       Uniquement le snippet concerné\n[CONTRAINTE] Ce que vous ne voulez pas changer\n[FORMAT]     Type de réponse : explication / code / liste', label: 'Template universel' },
          { type: 'tip', content: "Si l'IA donne une réponse à côté, ce n'est pas forcément sa faute — c'est souvent un manque de contexte dans le prompt. Avant de relancer, demandez-vous : qu'est-ce que j'ai oublié de dire ?" },
          { type: 'code', content: '# La première ligne crée le fichier\necho "Python 3.12, Django 5" > aide/question.txt\n\n# Deux chevrons ajoutent une ligne à la suite, sans rien effacer\necho "views.py" >> aide/question.txt\n\n# De même avec le contenu d\'un autre fichier\ncat aide/message.txt >> aide/question.txt', contentByEnv: { windows: '# La première ligne crée le fichier\necho "Python 3.12, Django 5" > aide\\question.txt\n\n# Deux chevrons ajoutent une ligne à la suite, sans rien effacer\necho "views.py" >> aide\\question.txt\n\n# De même avec le contenu d\'un autre fichier\nGet-Content aide\\message.txt >> aide\\question.txt' }, label: 'Écrire la demande dans un fichier' },
        ],
        exercise: iaVerifier.promptsBasics,
      },
      {
        id: 'ia-dev-prompts-avances',
        title: "Prompts avancés — donner du contexte technique",
        description: "Maîtrisez les prompts complexes pour des tâches d'architecture et de formation",
        blocks: [
          { type: 'text', content: "Pour des tâches complexes — refactoring d'une architecture, génération de contenu pédagogique, migration de base de données — le prompt doit inclure le contexte complet du projet. L'IA n'a pas accès au code de votre projet : vous devez lui donner les informations dont elle a besoin." },
          { type: 'code', content: '# Prompt d\'architecture complet\n# Un projet avancé : les sigles ne sont pas à retenir ici\n"Je travaille sur une app React 18 + TypeScript strict\n+ Supabase (PostgreSQL + RLS). Je dois implémenter\nun système RBAC avec 4 rôles : student, teacher,\ninstitution_admin, super_admin.\nContrainte : les policies RLS doivent éviter la\nrécursion sur la table profiles.\nPropose l\'architecture SQL + les policies RLS."', label: "Prompt d'architecture (exemple réel)" },
          { type: 'code', content: '# Prompt pédagogique pour enseignants\n"Génère 5 exercices progressifs sur grep\npour des débutants en terminal Linux.\nNiveau 1 : recherche simple dans un fichier\nNiveau 2 : options -i, -r, -n\nNiveau 3 : regex basiques\nChaque exercice inclut : consigne, exemple, corrigé\net les 2 erreurs les plus fréquentes des débutants."', label: "Prompt de génération de contenu pédagogique" },
          { type: 'info', content: "Pour les enseignants qui construisent des parcours : l'IA peut adapter automatiquement le même exercice pour Linux, macOS et Windows. Précisez toujours les 3 environnements dans votre prompt si vous ciblez une plateforme multi-OS." },
          { type: 'code', content: '# Tous les fichiers d\'un projet, sous-dossiers compris, dans un fichier\nfind web/blog > web/resume.txt\n\n# .env : le fichier où un projet range ses mots de passe et ses clés\n# Ajouter le contenu d\'un fichier utile, jamais celui de .env\ncat web/blog/tsconfig.json >> web/resume.txt', contentByEnv: { windows: '# Tous les fichiers d\'un projet, sous-dossiers compris, dans un fichier\nGet-ChildItem -Recurse web\\blog > web\\resume.txt\n\n# .env : le fichier où un projet range ses mots de passe et ses clés\n# Ajouter le contenu d\'un fichier utile, jamais celui de .env\nGet-Content web\\blog\\tsconfig.json >> web\\resume.txt' }, label: 'Rassembler le contexte d\'un projet' },
        ],
        exercise: iaVerifier.promptsAvances,
      },
      {
        id: 'ia-dev-valider',
        title: "Valider la sortie — ne jamais copier-coller aveuglément",
        description: "La checklist critique pour évaluer tout code généré par une IA",
        blocks: [
          { type: 'text', content: "Copier-coller du code sans le comprendre était risqué sur Stack Overflow. Avec l'IA, le volume de code généré est tellement plus grand que le risque est multiplié. Chaque ligne que vous committez — qu'elle vienne de vous ou d'une IA — vous appartient. Vous en êtes responsable." },
          { type: 'warning', content: "Cas réel : un développeur colle du code IA en production. Le code fonctionne. Six mois plus tard, une dépendance a une CVE critique (une faille de sécurité connue et numérotée). L'audit révèle que le code n'a jamais été relu. Résultat : incident de sécurité, données exposées." },
          { type: 'code', content: '# Checklist avant tout commit de code IA\n□ Lu entièrement — chaque ligne, pas juste le résultat\n□ Compris — si une ligne est floue, demandez l\'explication\n□ Testé en isolation — pas directement en production\n□ Dépendances vérifiées — version, licence, CVE connues\n□ Hallucinations chassées — fonctions qui n\'existent pas\n□ Tests lancés — le code IA peut casser l\'existant\n□ Edge cases ajoutés — l\'IA oublie souvent null/undefined', label: 'Checklist validation code IA' },
          { type: 'tip', content: "Astuce : demandez à l'IA de critiquer son propre code. \"Quels sont les problèmes potentiels dans le code que tu viens de générer ?\" La réponse est souvent révélatrice." },
          { type: 'code', content: '# Un script .sh est une liste de commandes, exécutées l\'une après l\'autre\n# rm -rf efface un dossier avec tout son contenu, sans rien demander\n# $HOME désigne votre dossier personnel\n# (dans rm -rf, r veut dire « dossiers compris » et f « sans demander » ;\n# * veut dire « tout ce qu\'il y a dedans » ; une première ligne #!/bin/bash\n# dit quel programme lit le script)\n\n# Trouver un mot, avec le numéro de chaque ligne\ngrep -n curl outils/installer.sh\n\n# Tout garder, sauf les lignes qui contiennent ce mot\ngrep -v curl outils/installer.sh > outils/installer-sur.sh', contentByEnv: { windows: '# Un script .ps1 est une liste de commandes, exécutées l\'une après l\'autre\n# Remove-Item -Recurse -Force efface un dossier avec tout son contenu, sans rien demander\n# C:\\Users\\user est votre dossier personnel dans ce terminal\n\n# Trouver un mot : le numéro de la ligne suit le nom du fichier\nSelect-String -Path outils\\installer.ps1 -Pattern Invoke\n\n# Tout garder, sauf les lignes qui contiennent ce mot\n# (Where-Object filtre ligne par ligne : $_ est la ligne en cours,\n# -notmatch veut dire « ne contient pas »)\nGet-Content outils\\installer.ps1 | Where-Object { $_ -notmatch "Invoke" } > outils\\installer-sur.ps1' }, label: 'Relire un script, puis retirer une ligne' },
        ],
        exercise: iaVerifier.valider,
      },
      {
        id: 'ia-dev-debug',
        title: "Déboguer avec l'IA — workflow pratique",
        description: "Transformez l'IA en partenaire de debug efficace avec la bonne méthode",
        blocks: [
          { type: 'text', content: "Le debug assisté par IA est l'un des cas d'usage les plus puissants — et les plus mal utilisés. La plupart des développeurs collent juste l'erreur et attendent. Les développeurs efficaces préparent un contexte complet qui permet à l'IA de diagnostiquer précisément." },
          { type: 'code', content: '# Workflow de debug assisté\n# Exemple à lire : git bisect n\'est pas joué dans ce terminal\n# 1. Isolez le problème\ngit stash          # revenez à un état stable\ngit bisect start   # trouvez quel commit a introduit le bug\n# 2. Reproduisez de façon minimale\n# Créez le plus petit exemple qui reproduit le bug\n# 3. Collectez le contexte\ncat package.json | grep -E "react|typescript|vite"\n# 4. Collez à l\'IA\n"Stack trace complète + code minimal + versions + contexte"', label: 'Préparation du contexte de debug', contentByEnv: { windows: '# Workflow de debug — PowerShell\n# Exemple à lire : git bisect n\'est pas joué dans ce terminal\ngit stash\ngit bisect start\nGet-Content package.json | Select-String "react|typescript|vite"' } },
          { type: 'code', content: '# Anti-pattern vs pattern efficace\n# ✗ Prompt inutile :\n"Mon app plante"\n# ✓ Prompt efficace :\n"TypeError: Cannot read properties of null (reading \'data\')\nà la ligne 89 de useAuth.tsx. Reproductible quand :\n- l\'utilisateur se déconnecte pendant une requête en cours\nStack : React 18.3, Supabase 2.x, TypeScript 5.4\nVoici le hook complet : [code]"', label: 'Anti-pattern vs pattern efficace' },
          { type: 'info', content: "Si l'IA ne résout pas en 2 itérations, changez d'angle : demandez-lui d'expliquer pourquoi le bug existe plutôt que de donner un correctif. La compréhension mène souvent à la solution." },
          { type: 'code', content: '# Seulement les lignes qui contiennent un mot, dans un fichier\ngrep WARN logs/serveur.log > logs/alerte.txt\n\n# Ajouter la version d\'un outil, lue dans les dépendances\ngrep vite site/package.json >> logs/alerte.txt', contentByEnv: { windows: '# Seulement les lignes qui contiennent un mot, dans un fichier\nSelect-String -Path logs\\serveur.log -Pattern WARN > logs\\alerte.txt\n\n# Ajouter la version d\'un outil, lue dans les dépendances\nSelect-String -Path site\\package.json -Pattern vite >> logs\\alerte.txt' }, label: 'Garder l\'utile d\'un journal' },
        ],
        exercise: iaPratiquer.debug,
      },
      {
        id: 'ia-dev-securite',
        title: "Sécurité & IA — ce qu'il ne faut jamais partager",
        description: "Les règles absolues pour utiliser l'IA sans compromettre votre sécurité",
        blocks: [
          { type: 'text', content: "Utiliser une IA cloud, c'est envoyer du texte à un serveur distant. La plupart des providers ont des politiques de confidentialité solides — mais la règle de base reste la même qu'avec tout service externe : ne jamais envoyer ce que vous ne voudriez pas voir fuiter." },
          { type: 'warning', content: "Données interdites à envoyer à une IA cloud : clés API, tokens, mots de passe, fichiers .env (où un projet range les siens), données personnelles clients (protégées par le RGPD, la loi européenne), code source propriétaire sous NDA (un accord de confidentialité), données de production (logs avec IPs, exports DB)." },
          { type: 'code', content: '# Anonymisation avant d\'envoyer\n# ✗ Ne jamais envoyer :\nconst supabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."\nconst dbUrl = "postgresql://user:password@host:5432/db"\n# ✓ Anonymisez toujours :\nconst supabaseKey = "YOUR_SUPABASE_ANON_KEY"\nconst dbUrl = "YOUR_DATABASE_URL"\n# ✗ Données personnelles :\n{ "email": "jean.dupont@client.com" }\n# ✓ Anonymisées :\n{ "email": "user@example.com" }', label: "Règles d'anonymisation" },
          { type: 'info', content: "Pour les entreprises et données très sensibles : des IA locales existent (Ollama + Llama, LM Studio). Elles tournent entièrement sur votre machine, sans envoi de données vers l'extérieur.", contentByEnv: { windows: "Sur Windows, Ollama s'installe via winget : `winget install Ollama.Ollama`. LM Studio propose une interface graphique complète. Les deux fonctionnent sans connexion internet une fois les modèles téléchargés." } },
          { type: 'code', content: '# D\'abord lire le fichier, pour savoir quels mots chercher\ncat ventes/clients.txt\n\n# Chercher deux mots à la fois : -E, et une barre entre les mots\ngrep -E "iban|phone" ventes/clients.txt\n\n# Garder toutes les autres lignes, dans une copie\ngrep -vE "iban|phone" ventes/clients.txt > ventes/clients-propre.txt', contentByEnv: { windows: '# D\'abord lire le fichier, pour savoir quels mots chercher\nGet-Content ventes\\clients.txt\n\n# Chercher deux mots à la fois : une barre entre les mots\nSelect-String -Path ventes\\clients.txt -Pattern "iban|phone"\n\n# Garder toutes les autres lignes, dans une copie\n# (Where-Object filtre ligne par ligne : $_ est la ligne en cours,\n# -notmatch veut dire « ne contient pas »)\nGet-Content ventes\\clients.txt | Where-Object { $_ -notmatch "iban|phone" } > ventes\\clients-propre.txt' }, label: 'Nettoyer un fichier avant de l\'envoyer' },
        ],
        exercise: iaPratiquer.securite,
      },
      {
        id: 'ia-dev-claude-cli',
        title: "Claude Code CLI — l'IA dans le terminal",
        description: "Découvrez le workflow terminal-first avec un agent IA agentique",
        blocks: [
          { type: 'text', content: "Claude Code est un agent IA qui vit dans votre terminal. Contrairement aux chatbots web, il peut lire vos fichiers, exécuter des commandes, analyser votre git history et modifier votre code — tout en expliquant chaque action. C'est l'incarnation du workflow terminal-first." },
          { type: 'code', content: '# Exemple à lire : claude et npm ne tournent pas dans ce terminal\n# Installer avec npm (la documentation propose aussi son propre installateur)\nnpm install -g @anthropic-ai/claude-code\n\n# Session interactive\nclaude\n\n# Question directe\nclaude "Qu\'est-ce que fait ce fichier ?"\n\n# Mode non-interactif (scripts, CI)\nclaude --print "Génère un README pour ce projet"\n\n# Combiner avec Unix\ngit diff HEAD~1 | claude -p "Revue de code"\ncat error.log | claude -p "Analyse ces erreurs"', label: 'Commandes Claude Code essentielles', contentByEnv: { windows: '# Exemple à lire : claude et npm ne tournent pas dans ce terminal\n# Installer avec npm (la documentation propose aussi son propre installateur)\nnpm install -g @anthropic-ai/claude-code\nclaude\ngit diff HEAD~1 | claude -p "Revue de code"\nGet-Content error.log | claude -p "Analyse ces erreurs"' } },
          { type: 'code', content: '# Workflows puissants, à essayer sur votre ordinateur, pas dans ce terminal\ngrep -r "TypeError" src/ | claude -p "Identifie les patterns"\nclaude "Génère les tests Vitest pour src/auth.ts"\nclaude "Explique l\'architecture de ce projet"\nclaude "Migre ce composant de class à function component"', label: 'Workflows avancés', contentByEnv: { windows: '# Workflows puissants, à essayer sur votre ordinateur, pas dans ce terminal\nGet-ChildItem src -Recurse -File | Select-String "TypeError" | claude -p "Identifie les patterns"\nclaude "Génère les tests Vitest pour src/auth.ts"\nclaude "Explique l\'architecture de ce projet"\nclaude "Migre ce composant de class à function component"' } },
          { type: 'tip', content: "Claude Code a accès à votre système de fichiers et peut exécuter des commandes. Selon le mode choisi, il vous demande votre accord avant de modifier un fichier ou de lancer une commande, ou bien un contrôle automatique bloque les actions risquées. Dans tous les cas, relisez ce qu'il propose, et ne coupez jamais ces protections (mode `bypassPermissions`) hors d'une machine jetable." },
          { type: 'code', content: '# Git répond en anglais : modified signale un fichier modifié\n# Sur un vrai ordinateur, une longue comparaison défile page par page : q pour sortir\n# Quels fichiers ont changé, puis quelles lignes\ngit status\ngit diff\n\n# Remettre un seul fichier comme avant\ngit restore style.css\n\n# Enregistrer le reste : -a prépare les fichiers déjà suivis\ngit commit -am "feat: menu"', label: 'Contrôler le travail d\'un agent' },
        ],
        exercise: iaPratiquer.claudeCli,
      },
      {
        id: 'ia-dev-metiers',
        title: "L'IA par parcours métier",
        description: "Applications concrètes selon votre métier : développeur, DevOps, data, cybersécurité, support, créatifs, enseignants",
        blocks: [
          { type: 'text', content: "L'IA n'est pas utilisée de la même façon selon le métier. Un DevOps l'utilise pour de l'infrastructure as code. Un enseignant pour générer des exercices. Un développeur fullstack pour accélérer les PR. Voici les cas d'usage concrets par rôle." },
          { type: 'code', content: '# DevOps / SRE (exemples à lire : claude ne tourne pas dans ce terminal)\nclaude "Génère un Dockerfile optimisé pour Node.js 20 + non-root user"\ncat alert.log | claude -p "Identifie la cause racine et propose un runbook"\nclaude "Écris un script bash pour nettoyer les images Docker orphelines"\nclaude "Identifie les vulnérabilités dans ce workflow GitHub Actions"', label: "DevOps — cas d'usage", contentByEnv: { windows: '# DevOps / SRE — PowerShell (exemples à lire : claude ne tourne pas dans ce terminal)\nclaude "Génère un Dockerfile optimisé pour Node.js 20"\nGet-Content alert.log | claude -p "Identifie la cause racine"\nclaude "Écris un script PowerShell pour nettoyer les images Docker"' } },
          { type: 'code', content: '# Développeur Fullstack\nclaude "Génère l\'endpoint REST POST /users avec validation Zod,\ngestion d\'erreur et tests Vitest"\ngit diff main...feature/auth | claude -p "Revue de code + sécurité"\n\n# Enseignant / Formateur\nclaude "Crée 5 exercices progressifs sur grep pour débutants Linux,\navec corrigés et erreurs fréquentes"\n\n# Étudiant en reconversion\n# Demandez l\'explication du POURQUOI, pas juste la solution', label: 'Fullstack + Enseignant + Étudiant' },
          { type: 'info', content: "Pour les étudiants en reconversion : demandez à l'IA d'expliquer pourquoi une solution est préférable à une autre. C'est la différence entre apprendre et copier." },
          { type: 'tip', content: "Data, cybersécurité défensive, support informatique, créatifs : le guide des métiers, dans le terminal, les couvre aussi. Et chaque métier a son parcours dans Terminal Learning, sur la page Parcours (lien en bas de l'accueil) : l'ordre des modules qui comptent pour lui, avec un lien direct vers chaque leçon clé." },
          { type: 'code', content: '# Voir les fichiers d\'un dossier\nls modeles\n\n# Copier un modèle sous un autre nom, puis le compléter\ncp modeles/lettre.txt ma-lettre.txt\necho "Signature: Nora" >> ma-lettre.txt', contentByEnv: { windows: '# Voir les fichiers d\'un dossier\nGet-ChildItem modeles\n\n# Copier un modèle sous un autre nom, puis le compléter\nCopy-Item modeles\\lettre.txt ma-lettre.txt\necho "Signature: Nora" >> ma-lettre.txt' }, label: 'Partir d\'un modèle' },
        ],
        exercise: iaPratiquer.metiers,
      },
      {
        id: 'ia-dev-posture',
        title: "Posture senior : l'IA comme amplificateur",
        description: "Ce que l'IA n'apprend pas à votre place — et pourquoi les fondamentaux restent essentiels",
        blocks: [
          { type: 'text', content: "Il y a une illusion dangereuse : avec l'IA, on n'aurait plus besoin d'apprendre les fondamentaux. C'est faux. Un développeur junior qui utilise l'IA produit du code plus rapidement — du code qu'il ne comprend pas. La dette technique (les raccourcis qu'il faudra payer plus tard) s'accumule jusqu'à l'incident." },
          { type: 'code', content: '# La différence n\'est pas dans l\'outil\n# Les sigles ci-dessous protègent une connexion : pas besoin de les connaître ici\n# Junior avec IA :\n"Génère-moi un système d\'auth"\n→ Colle sans lire → fonctionne en dev → CVE en prod\n\n# Senior avec IA :\n"Génère l\'auth avec PKCE, JWT rotation 15min,\nblacklist Redis, rate limiting 5 tentatives/min.\nExplique chaque choix de sécurité."\n→ Relit chaque ligne → comprend les trade-offs\n→ Adapte au contexte → revue de pair avant merge', label: 'Junior vs Senior avec IA' },
          { type: 'code', content: '# Ce que l\'IA n\'apprend pas à votre place\n✗ Lire et comprendre un projet inconnu de 50k lignes\n✗ Anticiper les problèmes de scalabilité à 1M d\'utilisateurs\n✗ Arbitrer les trade-offs techniques sous contrainte\n✗ Communiquer une décision technique à un client non-tech\n✗ Faire des revues de code qui forment les juniors\n✗ Prendre la responsabilité d\'une architecture sur 5 ans\n# Ces compétences viennent de la pratique et des erreurs\n# — et des modules que vous venez de terminer.', label: "Compétences non-délégables à l'IA" },
          { type: 'info', content: "Terminal Learning a été construit par un autodidacte avec l'IA — pas par l'IA toute seule. Chaque décision d'architecture, chaque choix de sécurité : humain. L'IA a implémenté, suggéré, accéléré. L'humain a décidé, validé, corrigé. C'est la posture." },
          { type: 'code', content: '# Ce que la branche ia/menu change par rapport à main\ngit diff main ia/menu\n\n# -d refuse d\'effacer un travail jamais fusionné, -D insiste\ngit branch -D ia/menu', label: 'Relire une branche, puis la refuser' },
        ],
        exercise: iaPratiquer.posture,
      },
      {
        id: 'ia-dev-workflow',
        title: "Workflow complet — du brief au déploiement avec l'IA",
        description: "Synthèse : le cycle de vie complet d'un projet avec l'IA comme partenaire",
        blocks: [
          { type: 'text', content: "Vous avez maintenant toutes les pièces. Cette leçon les assemble dans un workflow complet — de la première conversation client jusqu'au monitoring en production. C'est le workflow que les développeurs seniors utilisent avec l'IA en 2026." },
          { type: 'code', content: '# Cycle complet d\'un projet avec IA (à lire : claude ne tourne pas ici)\n# 1. BRIEF\nclaude "Pose-moi les questions pour clarifier les specs."\n# 2. ARCHITECTURE\nclaude "Propose une architecture pour [description]. Stack : [stack]."\n# 3. IMPLÉMENTATION\n# IA génère → vous relisez → vous testez → vous committez\ngit add -p  # toujours réviser avant de stager\n# 4. REVUE\ngit diff main | claude -p "Revue : sécurité, perf, lisibilité"\n# 5. TESTS\nclaude "Génère les tests pour [fichier] avec edge cases."', label: 'Étapes 1–5 : brief à tests' },
          { type: 'code', content: '# 6. CI/CD\n# Si le pipeline échoue :\ngh run view --log-failed | claude -p "Explique et corrige"\n# 7. DÉPLOIEMENT\nclaude "Checklist de déploiement pour [type de projet]"\n# 8. MONITORING\n# Si une alerte Sentry arrive :\nclaude "Analyse cette stack trace : [trace anonymisée]"\n\n# Votre IA ne remplace pas votre expertise.\n# Elle la rend 5× plus rapide.', label: 'Étapes 6–8 : CI/CD à monitoring' },
          { type: 'tip', content: "Vous venez de terminer les modules du développeur de Terminal Learning, du terminal de base à l'IA professionnelle. Vous avez le profil d'un développeur autonome en 2026. Pour voir vos commandes avec les yeux d'un attaquant, le module « Sécurité offensive » vous attend." },
          { type: 'code', content: '# Une branche pour ce travail\ngit switch -c feature/menu\n\n# Le brouillon est dans le dossier voisin : garder tout, sauf une ligne\ngrep -v TODO ../brouillons/menu.html > menu.html\ngit add menu.html\ngit commit -m "feat: menu"\n\n# Fusionner, depuis main\ngit switch main\ngit merge feature/menu', contentByEnv: { windows: '# Une branche pour ce travail\ngit switch -c feature/menu\n\n# Le brouillon est dans le dossier voisin : garder tout, sauf une ligne\n# (Where-Object filtre ligne par ligne : $_ est la ligne en cours,\n# -notmatch veut dire « ne contient pas »)\nGet-Content ..\\brouillons\\menu.html | Where-Object { $_ -notmatch "TODO" } > menu.html\ngit add menu.html\ngit commit -m "feat: menu"\n\n# Fusionner, depuis main\ngit switch main\ngit merge feature/menu' }, label: 'Du brouillon de l\'IA à main' },
        ],
        exercise: iaPratiquer.workflow,
      },
    ],
  },
  securiteOffensive,
  journaux,
  securiteReseau,
];

export function getModuleById(id: string): Module | undefined {
  return curriculum.find((m) => m.id === id);
}

export function getLessonById(moduleId: string, lessonId: string): Lesson | undefined {
  const mod = getModuleById(moduleId);
  return mod?.lessons.find((l) => l.id === lessonId);
}

export function getNextLesson(
  moduleId: string,
  lessonId: string
): { moduleId: string; lessonId: string } | null {
  const modIndex = curriculum.findIndex((m) => m.id === moduleId);
  if (modIndex === -1) return null;
  const mod = curriculum[modIndex];
  const lessonIndex = mod.lessons.findIndex((l) => l.id === lessonId);
  if (lessonIndex < mod.lessons.length - 1) {
    return { moduleId, lessonId: mod.lessons[lessonIndex + 1].id };
  }
  if (modIndex < curriculum.length - 1) {
    const nextMod = curriculum[modIndex + 1];
    return { moduleId: nextMod.id, lessonId: nextMod.lessons[0].id };
  }
  return null;
}

export function getPrevLesson(
  moduleId: string,
  lessonId: string
): { moduleId: string; lessonId: string } | null {
  const modIndex = curriculum.findIndex((m) => m.id === moduleId);
  if (modIndex === -1) return null;
  const mod = curriculum[modIndex];
  const lessonIndex = mod.lessons.findIndex((l) => l.id === lessonId);
  if (lessonIndex > 0) {
    return { moduleId, lessonId: mod.lessons[lessonIndex - 1].id };
  }
  if (modIndex > 0) {
    const prevMod = curriculum[modIndex - 1];
    return { moduleId: prevMod.id, lessonId: prevMod.lessons[prevMod.lessons.length - 1].id };
  }
  return null;
}

export function getTotalLessons(): number {
  return curriculum.reduce((acc, mod) => acc + mod.lessons.length, 0);
}
