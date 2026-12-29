// Types are defined in ./commands/types.ts and re-exported here for backward compatibility.
import { baseSystem } from './commands/baseSystem';
import { UNIX_ONLY } from './unixOnly';
import { elsewhereNote } from './elsewhere';
import { isPowerShellName } from './commands/psOnly';
import type { TerminalEnv, FileNode, DirectoryNode, FSNode, GitCommit, GitState, TerminalState, CommandOutput, OutputLine, OutputPart } from './commands/types';
export type { TerminalEnv, FileNode, DirectoryNode, FSNode, GitCommit, GitState, TerminalState, CommandOutput, OutputLine };

// ─── Command module handlers ──────────────────────────────────────────────────
import { handleGit } from './commands/git';
import { activateRepo, keptOf } from './commands/gitRepos';
import { isHeldKey, isOver, changeJob, cmdBg, cmdJobs, endProcess, foregroundOf, hasJobs, heldNote, isRunning, jobsOf, LINE_SECONDS, newJob, noSuchJob, passTime, pauseOf, pressWhileHeld, reapJobs, SHORT_PAUSE, sleepMistake, sleepSeconds, takeJob, tellJobs, withJobs, findJob, type SimJob } from './commands/jobs';
import { mentionsJobs, psJobs, psPause, runPsJobs, setPsJobs, tooManyJobs, type PsJobHost } from './commands/psJobs';
import { handleNetwork } from './commands/network';
import { loadOf, memoryOf, nowOf, runFree, runHostnamectl, runLsbRelease, runSwVers, runSysctl, runUptime, upFor } from './commands/machine';
import { runSystemctl } from './commands/systemctl';
import { runLaunchctl } from './commands/launchctl';
import type { NetworkIO, SaveDownload } from './commands/network';
import { pipedFirewallRule } from './commands/firewallRules';
import { KEYWORD_HELP, SLASH_HELP, UNIX_HELP, WINDOWS_HELP, type LessonHelp } from './commands/lessonHelp';
import { fingerprintLines, keygenOptions, keygenType, sshKeygen } from './commands/sshKeygen';
import { handleAiHelp } from './commands/ai';
import { cmdEnv, handleEnv } from './commands/env';
import { nodeAt } from './commands/gitTree';
import { fileAccess, handleWindows, itemPaths, patternList, whatIf } from './commands/windows';
import { STAR, starSource } from './commands/starPattern';
import { LISTING, writtenBy } from './commands/psPipeline';
import { GET_CHILD_ITEM, JOIN_PATH, parsePsArgs, psNotSimulated } from './commands/psParams';
import type { PsCmdlet } from './commands/psParams';
import { GET_UNIQUE, GROUP_OBJECT, SORT_OBJECT, helpNote, psGetUnique, psGroupLines, psSortLines, runCut, runDiff, runSort, runUniq, runWc, notSimulated, teeTargets } from './commands/textTools';
import { compareLines, compareTable, psWhereObject } from './commands/psFilters';
import { psForEachObject, psSortByBlock } from './commands/psExpression';
import { compareBytes, compareLocale, getopt, pushAll } from './commands/textTools';
import type { OptionSpec, ReadText } from './commands/textTools';
import { runSshd } from './commands/sshd';
import { runLsof, runSs } from './commands/sockets';
import { ownAddresses, runIfconfig, runIp, runIpconfig, runResolvectl, runRoute, runScutil } from './commands/interfaces';
import { pipedNetAdapter, runIfconfigSet, runIpLinkSet, runNetworksetup, runNmcli } from './commands/networkSwitch';
import { runMacFirewall, SOCKET_FILTER } from './commands/macFirewall';
import { runUfw } from './commands/ufw';
import { runLast, runWho } from './commands/logins';
import { runTar, runUnzip, runZip, type ArchiveDeps, type ArchiveResult } from './commands/archives';
import { psNumber, runDf, runDu, type DiskDeps } from './commands/diskUsage';
import { editorArguments, editorKind } from './commands/editorCommand';
import { getHelp, manTarget, openManual, printHelp, topicHint, type ManualAnswer } from './commands/manualCommand';
import { runPager } from './commands/pager';
import { runJq } from './commands/jq';
import { apropos, getCommand, whatis, type Descriptions } from './commands/lookup';
import { unplayedOption } from './commands/unplayedOptions';
import { psLinux } from './commands/psLinux';
import { manualId } from './manual/index';
import { realWord } from './commands/realWords';
import type { ManualPage } from './manual/types';
import { fileBytes, markedBytes } from './commands/fileBytes';
import { openEditor, play, type EditorKind, type Session } from './editor';
import { splitKeys } from './editor/keys';
import type { EditorHost } from './editor/types';
import { runCompressArchive, runExpandArchive } from './commands/psArchive';
import { listEvents, runJournalctl } from './commands/journal';
import { runFormatHex, runStrings, runXxd } from './commands/hexdump';
import { runBase64, runSha256sum, runShasum } from './commands/encoding';
import { expandAliases, runAlias } from './commands/aliases';
import { definePsFunction, isDefaultAlias, joinPsBlocks, psFolderCommand, runPsAlias, wordAfterQuote } from './commands/psAliases';
import { ansiPieces, decodeBashPrompt, decodeZshPrompt, expandZshPrompt, psColorCodes, type Expand, type PromptContext, type PromptPiece } from './commands/promptStyle';
import { provideShell } from './shellProbe';
import { runEcho, runPrintf } from './commands/echo';
import { nameGlob, runGrep } from './commands/grep';
import type { GrepFiles } from './commands/grep';
import { grepPattern } from './commands/grepPattern';
import type { GrepDialect } from './commands/grepPattern';
import { runCat, runHeadTail } from './commands/readFiles';
import { ExpansionError, NoMatchError, ansiQuoted, bracedVariable, evalArithmetic, expandBraces, rawWords, substitutionEnd } from './commands/shellExpand';
import { listOptions, humanSize } from './commands/lsOptions';
import { runTest } from './commands/testCommand';
import { cdError, shellError } from './commands/shellErrors';
import { runBlock, type Jump } from './commands/runBlocks';
import { psColumns, psOfAccount, runPathName, runPidSearch, runTr } from './commands/smallTools';
import { locationRecord, locationTable } from './commands/psObjects';
import { PsRun, PsTooDeep, type PsEngine } from './commands/psRun';
import { PsProblem, psSplit, readPsScript, type PsStatement } from './commands/psSyntax';
import { psCmdlet } from './commands/psAliases';
import { MAX_PS_TEXT, PsError, PsNotSimulated, psShown, type PsItem } from './commands/psValue';
import { needsPsRun, startsValue, usesPsValues } from './commands/psDetect';
import { fullNames, wrongName } from './commands/psNames';
import { affordsPattern, resetPatternWork } from './commands/patternWork';
import { psArgsOf, type PsArg } from './commands/psArguments';
import { blockProblem, readBlock, scriptUnits, startsBlock, type BlockProblem, type ScriptUnit } from './commands/shellBlocks';
import { runGetFileHashValue, runPsBase64 } from './commands/psCrypto';
import { runAwk } from './commands/awk';
import { isPython, keptText, otherPython, pythonArguments, pythonFailure, pythonFiles, pythonLines } from './commands/python';
import { pythonNow } from '@/lib/python/now';
import type { PythonRequest, PythonResult } from '@/lib/python/types';
import { runSed } from './commands/sed';
import { runFind, runXargs } from './commands/find';
import { runHistory } from './commands/history';
import { runGetent, runGroups, runId } from './commands/identity';
import { accountsOf, groupsOf, inGroup } from './commands/accountFiles';
import { ACCOUNT_TOOLS, runAccounts } from './commands/accounts';
import { runApt } from './commands/apt';
import { runBrew } from './commands/softwareStores';
import { macAccounts, macPasswd, runDscl, runDseditgroup, runSysadminctl } from './commands/macAccounts';
import { runNginx } from './commands/nginxConfig';
import { missingPackage, runCowsay, runSl, runTree, runWhich } from './commands/addedPrograms';
import type { TextToolResult } from './commands/textTools';
import { applyChmod, modeOf, ownerCanExecute } from './commands/modeBits';
import { expandGlob } from './commands/glob';
import type { FindDeps } from './commands/find';
import { parseCommandLine, isPlainCommand, isNullDevice, splitBackground, splitList, stripComment } from './commands/shellSyntax';
import type { ListPart, Stage, Fd } from './commands/shellSyntax';
import { UNIX_DEFAULT_PATH, varsForEnv } from './commands/shellVars';
import { accountOf, currentAccount, fromAccountView, renameInCommand, renameInText, runAs, showAccount, toAccountView, LESSON_ACCOUNT } from './commands/account';
import { exchangeHome, fromMacView, toMacView } from './commands/macHome';
import { strftime } from './commands/dateFormat';
import { drawTheme, readRepo, type ThemeContext } from './commands/promptThemes';
import { psReadMistake, readPsReplace } from './commands/psReplace';
import { drawStarship } from './commands/starshipConfig';
import { legible, readLook, wearing } from './commands/keptLook';
import { parseLook, type TerminalLook } from './commands/lookShape';
import { gitPromptInfo, isStarshipInit, loadOmz, omzLoaded, omzTheme, pluginList, poshColors, poshInstalled, poshTheme, runOmz, runPosh, runStarship, STARSHIP_CONFIG, STARSHIP_PROGRAM, starshipPreset, starshipRuns, startPosh, startStarship, type PromptToolDeps } from './commands/promptTools';
import { activityOf } from './commands/activity';
import { cmdKill, cmdKillall, cmdPkill, processesOf, processRunning, loadedTopRows, psFull, psRows, stopProcess } from './commands/processes';
import { copiedMode, newMode, runUmask } from './commands/umask';
import type { WindowsCmdDeps } from './commands/windows';

// ─── Initial Filesystem ───────────────────────────────────────────────────────

function makeFile(content: string, permissions = '-rw-r--r--', owner = currentAccount()): FileNode {
  return {
    type: 'file',
    content,
    permissions,
    owner,
    group: owner,
    size: content.length,
  };
}

/** A folder's entries, without the names every JavaScript object inherits: `constructor` or `__proto__` are ordinary file names. */
function childMap(entries: Iterable<[string, FSNode]>): Record<string, FSNode> {
  const children: Record<string, FSNode> = Object.create(null);
  for (const [name, node] of entries) children[name] = node;
  return children;
}

function makeDir(
  children: Record<string, FSNode>,
  permissions = 'drwxr-xr-x',
  owner = currentAccount()
): DirectoryNode {
  return { type: 'directory', children: childMap(Object.entries(children)), permissions, owner, group: owner };
}

/** The other folders macOS creates in every home folder. All are private (700), except `Public`. */
const MAC_HOME_FOLDERS = ['Desktop', 'Library', 'Movies', 'Music', 'Pictures', 'Public'];

/** The folders Windows creates for every account. It marks them read-only: `d-r--` in the Mode column. */
const WINDOWS_HOME_FOLDERS = [
  'Contacts', 'Desktop', 'Documents', 'Downloads', 'Favorites', 'Links', 'Music', 'Pictures', 'Saved Games', 'Searches', 'Videos',
];

/** The configuration files of bash and zsh. Windows has none: PowerShell reads `$PROFILE`. */
const unixShellFiles = (): Record<string, FSNode> => ({
  '.bashrc': makeFile(
    '# Configuration Bash\nalias ll="ls -la"\nalias la="ls -a"\nexport PATH=$PATH:/usr/local/bin\nexport EDITOR=nano'
  ),
  '.zshrc': makeFile(
    '# Configuration Zsh\nsetopt hist_ignore_space\nsetopt hist_ignore_dups\nalias ll="ls -la"\nalias la="ls -a"\nexport PATH=$PATH:/usr/local/bin'
  ),
  '.profile': makeFile(
    '# ~/.profile\n# Chargé lors de la connexion\nif [ -f ~/.bashrc ]; then\n  . ~/.bashrc\nfi'
  ),
});

/** The machine a lesson starts on. `env`: each system creates its own folders in a new home folder. */
export function createInitialState(env: TerminalEnv = 'linux'): TerminalState {
  const personal = env === 'macos' ? 'drwx------' : 'drwxr-xr-x';
  const systemFolders = env === 'macos' ? MAC_HOME_FOLDERS : env === 'windows' ? WINDOWS_HOME_FOLDERS : [];
  const root: DirectoryNode = makeDir(
    {
      home: makeDir(
        {
          user: makeDir({
            ...Object.fromEntries(systemFolders.map((name) => [name, makeDir({}, name === 'Public' ? 'drwxr-xr-x' : personal)])),
            Documents: makeDir({
              'notes.txt': makeFile(
                'Mes notes importantes\nTâches du jour:\n1. Apprendre les commandes bash\n2. Pratiquer la navigation\n3. Maîtriser les permissions\nFin du fichier'
              ),
              'rapport.md': makeFile(
                '# Rapport Mensuel\n\n## Introduction\nCe rapport résume les activités du mois.\n\n## Section 1\nLes objectifs ont été atteints à 95%.\n\n## Conclusion\nExcellent travail de l\'équipe.'
              ),
            }, personal),
            Downloads: makeDir({}, personal),
            projets: makeDir({
              'script.sh': makeFile(
                '#!/bin/bash\necho "Bonjour le monde !"\necho "Ce script fonctionne !"',
                '-rwxr-xr-x'
              ),
              'README.md': makeFile(
                '# Mes Projets\n\nBienvenue dans mon répertoire de projets.\n\n## Projets actuels\n- script.sh : Script de démonstration'
              ),
              '.env': makeFile(
                '# Variables d\'environnement du projet\n# NE JAMAIS committer ce fichier !\nDB_HOST=localhost\nDB_PORT=5432\nDB_NAME=myapp\nDB_USER=admin\nDB_PASSWORD=EXAMPLE_PASSWORD_NOT_REAL\nAPI_KEY=EXAMPLE_API_KEY_NOT_REAL\nNODE_ENV=development'
              ),
            }),
            ...(env === 'windows' ? {} : unixShellFiles()),
          }),
        },
        'drwxr-xr-x',
        'root'
      ),
      tmp: makeDir({}, 'drwxrwxrwt', 'root'),
      ...baseSystem(env, 'user'),
    },
    'drwxr-xr-x',
    'root'
  );

  return {
    root,
    cwd: ['home', 'user'],
    commandHistory: [],
    user: 'user',
    hostname: 'terminal-lab',
    envVars: {
      PATH: UNIX_DEFAULT_PATH,
      HOME: '/home/user',
      USER: 'user',
      SHELL: '/bin/bash',
      TERM: 'xterm-256color',
      LANG: 'en_US.UTF-8',
      EDITOR: 'nano',
    },
  };
}

// ─── Filesystem Helpers ───────────────────────────────────────────────────────

const getNode = nodeAt;


/** True while a command runs in the Windows environment (see processCommand). */
let windowsPaths = false;

const HOME_PATH = ['home', LESSON_ACCOUNT];
/** Where `~` leads in the tree a command works on: `/Users/user` in the macOS view (see commands/macHome.ts). */
let homePath = HOME_PATH;

/**
 * PowerShell accepts `\` as a separator and drive paths:
 * `Documents\notes.txt`, `.\script.ps1`, `C:\Users\user\projets` (= /home/user/projets).
 * Another drive (a USB key, `E:\photos`) is kept at the root of the tree under its letter, `E:`.
 */
function fromWindowsPath(input: string): string {
  const path = input.replace(/\\/g, '/');
  const drive = path.match(/^([A-Za-z]:)(\/.*)?$/);
  if (!drive) return path;
  return /^c:$/i.test(drive[1]) ? drive[2] ?? '/' : `/${drive[1].toUpperCase()}${drive[2] ?? ''}`;
}
const DRIVE = /^[A-Z]:$/;

/** The simulated /home is shown as C:\Users on Windows (see displayPathForEnv). */
function windowsName(parentPath: string[], name: string, windows: boolean): string {
  return windows && parentPath.length === 0 && name === 'home' ? 'Users' : name;
}

/** `E:` is beside `C:`, not in it. */
const isOtherDrive = (parentPath: string[], name: string): boolean => parentPath.length === 0 && DRIVE.test(name);

function resolvePath(state: TerminalState, rawInput: string): string[] {
  const path = resolveSegments(state, windowsPaths ? fromWindowsPath(rawInput) : rawInput);
  // From `E:\`, `..` stays on the key and `\photos` is `E:\photos`: only `C:\` leads back to the main disk.
  if (windowsPaths && DRIVE.test(state.cwd[0] ?? '') && path[0] !== state.cwd[0] && !/^[a-z]:|^~|^\/home\//i.test(rawInput)) path.unshift(state.cwd[0]);
  // `C:\Users`, `\Users` or `Users` from `C:\` all mean the simulated /home.
  if (windowsPaths && path[0]?.toLowerCase() === 'users') path[0] = 'home';
  return ignoresCase() ? existingCase(state.root, path) : path;
}

/** The command runs in the macOS view of the files (see commands/macHome.ts). */
const onMac = () => homePath[0] === 'Users';

/** The disks of Windows and of a Mac ignore case: `cd documents` opens `Documents`. Linux does not. */
const ignoresCase = () => windowsPaths || onMac();

/** The path with each name written as it is on the disk; names that do not exist stay as typed. */
function existingCase(root: DirectoryNode, path: string[]): string[] {
  let node: FSNode | undefined = root;
  return path.map((name) => {
    if (node?.type !== 'directory') return name;
    const names: string[] = Object.keys(node.children);
    const found = names.includes(name) ? name : names.find((n) => n.toLowerCase() === name.toLowerCase());
    node = found === undefined ? undefined : node.children[found];
    return found ?? name;
  });
}

function resolveSegments(state: TerminalState, input: string): string[] {
  if (!input || input === '~') return [...homePath];
  // `.` and `..` are resolved the same way whatever the start: `cd /home/user/..`
  // and `cd ~/../user` work in bash, not only relative paths.
  let base: string[];
  let rest: string;
  if (input.startsWith('~/')) {
    base = [...homePath];
    rest = input.slice(2);
  } else if (input.startsWith('/')) {
    base = [];
    rest = input;
  } else {
    base = [...state.cwd];
    rest = input;
  }
  for (const seg of rest.split('/')) {
    if (!seg || seg === '.') continue;
    if (seg === '..') {
      if (base.length > 0) base.pop();
    } else {
      base.push(seg);
    }
  }
  return base;
}

/** The path of a stored state, `~` for the home folder. */
function displayPath(cwd: string[], env: TerminalEnv = 'linux'): string {
  if (cwd.length >= 2 && cwd[0] === 'home' && cwd[1] === homePath[1]) {
    const rest = cwd.slice(2);
    return rest.length === 0 ? '~' : '~/' + rest.join('/');
  }
  return '/' + (env === 'macos' ? exchangeHome(cwd) : cwd).join('/');
}

/**
 * Returns the current path formatted for the target environment.
 * Windows: C:\Users\user\Documents style
 * Linux/macOS: ~/Documents style
 */
export function displayPathForEnv(cwd: string[], env: TerminalEnv = 'linux'): string {
  if (env === 'windows') {
    // The simulated /home is C:\Users on Windows (so /home/user is C:\Users\user).
    if (DRIVE.test(cwd[0] ?? '')) return `${cwd[0]}\\${cwd.slice(1).join('\\')}`;
    const parts = cwd[0] === 'home' ? ['Users', ...cwd.slice(1)] : cwd;
    return 'C:\\' + parts.join('\\');
  }
  return displayPath(cwd, env);
}

export function getPrompt(state: TerminalState, env: TerminalEnv = 'linux'): string {
  if (env === 'windows') {
    return `PS ${renameInText(displayPathForEnv(state.cwd, 'windows'), LESSON_ACCOUNT, accountOf(state))}>`;
  }
  if (env === 'macos') {
    // The prompt of a new Mac (`PS1="%n@%m %1~ %# "` in Apple's /etc/zshrc): the
    // current folder only, `~`, `projets`, and `/Users` or `/` near the root.
    const path = displayPath(state.cwd, env);
    const folder = path.lastIndexOf('/') > 0 ? path.slice(path.lastIndexOf('/') + 1) : path;
    return `${accountOf(state)}@${state.hostname} ${folder} %`;
  }
  return `${accountOf(state)}@${state.hostname}:${displayPath(state.cwd)}$`;
}

/**
 * The prompt the learner gave this session, or null for the one of the system.
 * PowerShell shows `PS>` when the `prompt` function fails or gives nothing.
 */
export function customPrompt(state: TerminalState, env: TerminalEnv): PromptPiece[] | null {
  // Windows runs its `prompt` function as a command, which takes the learner's name by itself.
  if (env === 'windows' || !state.account) return drawPrompt(state, env);
  return inSession(state, 'linux', () => drawPrompt(toAccountView(state, 'home'), env));
}

/**
 * The look kept from « Personnaliser son terminal », drawn over this session.
 * Null when it cannot be drawn or read here: the system's prompt then stands.
 */
export function keptPrompt(state: TerminalState, env: TerminalEnv, look: TerminalLook): PromptPiece[] | null {
  try {
    const dressed = wearing(state, look);
    const pieces = look.starship === undefined
      ? customPrompt(dressed, env)
      : inSession(state, 'linux', () => starshipPrompt(toAccountView(state, 'home'), look.starship ?? ''));
    return pieces && legible(pieces);
  } catch {
    // It comes from the browser's storage: whatever it holds, the lessons must open.
    return null;
  }
}

/**
 * The look of this session, for the other lessons. Null without one, or when it
 * needs what stays here (a file, a function of the learner's): it must draw the
 * same prompt, colours included, on a machine that has nothing else.
 */
export function lookOf(state: TerminalState, env: TerminalEnv): TerminalLook | null {
  const fresh = createInitialState(env);
  const look = customPrompt(state, env) && readLook(state, env, fresh.envVars);
  if (!look || !parseLook(look)) return null;
  // Both in the home folder, outside any repository: only the look can make a difference.
  const here = customPrompt({ ...state, cwd: fresh.cwd, git: undefined, lastStatus: 0 }, env);
  const there = keptPrompt({ ...fresh, account: state.account, lastStatus: 0 }, env, look);
  // Digits of the text aside: a clock or a counter may differ between the two drawings.
  const seen = (pieces: PromptPiece[] | null) => JSON.stringify(pieces?.map((p) => ({ ...p, text: p.text.replace(/\d+/g, '0') })));
  return there && here && seen(there) === seen(legible(here)) ? look : null;
}

const starshipPrompt = (state: TerminalState, file: string): PromptPiece[] => {
  const preset = starshipPreset(file);
  return themedPrompt(state, 'linux', (c) => (preset === 'default' ? drawStarship(file, c) : drawTheme('starship', preset, c)));
};

function drawPrompt(state: TerminalState, env: TerminalEnv): PromptPiece[] | null {
  const body = env === 'windows' ? own(state.psFunctions ?? {}, 'prompt') : undefined;
  if (env === 'windows') {
    const theme = poshTheme(body);
    if (theme) return themedPrompt(state, env, (c) => drawTheme('posh', theme, c, poshColors(body)));
  } else if (env === 'linux' && starshipRuns(state) && starshipInstalled(state)) {
    const config = getNode(state.root, resolvePath(state, STARSHIP_CONFIG));
    return starshipPrompt(state, config?.type === 'file' ? config.content : '');
  }
  const chosen = env === 'windows' ? undefined : ['PROMPT', 'PS1'].slice(env === 'macos' ? 0 : 1).map((n) => own(state.shellVars ?? {}, n) ?? own(state.envVars, n)).find((v) => v !== undefined);
  if (body === undefined && chosen === undefined) return null;
  if (body !== undefined) {
    const wasLimit = commandLimit;
    commandLimit = MAX_PROMPT_COMMANDS;
    try {
      const { lines } = processCommand(state, psColorCodes(body), 'windows');
      const text = lines.some((l) => l.type === 'error') ? '' : lines.filter((l) => l.type === 'output').map((l) => l.text).join('\n');
      return ansiPieces(text || 'PS>');
    } finally {
      commandLimit = wasLimit;
    }
  }
  const ctx: PromptContext = {
    user: state.user, hostname: state.hostname, dir: displayPath(state.cwd, env), fullDir: `/${(env === 'macos' ? exchangeHome(state.cwd) : state.cwd).join('/')}`,
    status: state.lastStatus ?? 0, historyNumber: state.commandHistory.length + 1, now: new Date(),
  };
  if (env === 'macos') {
    const theme = omzTheme(chosen);
    if (theme) return themedPrompt(state, env, (c) => drawTheme('omz', theme, c));
    if (!omzLoaded(state)) return ansiPieces(decodeZshPrompt(chosen!, ctx));
    // Oh My Zsh turns `prompt_subst` on: `$X` and `$(…)` are read again at each prompt.
    const git = gitPart(state);
    return expandedPrompt(chosen!, state, env, (expand) => decodeZshPrompt(expandZshPrompt(chosen!, git, expand), ctx));
  }
  return expandedPrompt(chosen!, state, env, (expand) => decodeBashPrompt(chosen!, ctx, expand));
}

/** A prompt that runs commands of its own: they count apart from the learner's. */
function expandedPrompt(typed: string, state: TerminalState, env: TerminalEnv, decode: (expand: Expand) => string): PromptPiece[] {
  const outer = { substitutions, charged };
  substitutions = newSubstitutions();
  charged = 0;
  try {
    const vars = expansionVars(state, env);
    return ansiPieces(decode((input, i) => bashExpansion(input, i, vars)));
  } catch (e) {
    // `$((1/0))` or an unfinished `$(` in the prompt: shown as typed.
    if (!(e instanceof ExpansionError) && !(e instanceof LineTooLarge)) throw e;
    return [{ text: typed.slice(0, 200) }];
  } finally {
    ({ substitutions, charged } = outer);
  }
}

/** What a tool looks at before each prompt: the folder and its Git repository. */
/** What `git_prompt_info` of Oh My Zsh answers here. */
function gitPart(state: TerminalState): string {
  const { repo } = themeContext(state, 'macos');
  return gitPromptInfo(state.shellVars, repo && { branch: repo.branch, dirty: Object.values({ ...repo, branch: 0, remote: 0 }).some(Boolean) });
}

function themeContext(state: TerminalState, env: TerminalEnv): ThemeContext {
  const here = activateRepo(state);
  const show = (path: string[]) => (env === 'windows' ? displayPathForEnv(path, env).replace(/^C:\\Users\\[^\\]+/, '~') : displayPath(path, env));
  const inside = here.git?.initialized && here.git.repoPath?.every((p, i) => here.cwd[i] === p);
  const repo = inside ? readRepo(handleGit(here, ['status', '--porcelain', '--branch'], env).lines.map((l) => l.text)) : undefined;
  const now = new Date();
  return {
    user: accountOf(state), hostname: state.hostname, dir: show(here.cwd), ...(repo ? { repo, repoDir: show(here.git!.repoPath!) } : {}),
    ok: (state.lastStatus ?? 0) === 0, time: strftime(now, '%H:%M'), now,
  };
}
const themedPrompt = (state: TerminalState, env: TerminalEnv, draw: (c: ThemeContext) => string): PromptPiece[] => ansiPieces(draw(themeContext(state, env)));

/** What Starship and Oh My Zsh need from the files and the session. */
const promptToolDeps = (state: TerminalState, env: TerminalEnv): PromptToolDeps => ({
  read: (path) => { const node = getNode(state.root, resolvePath(state, path)); return node?.type === 'file' ? node.content : undefined; },
  write: (s, path, content) => {
    const at = resolvePath(s, path);
    return getNode(s.root, at.slice(0, -1))?.type === 'directory' && getNode(s.root, at)?.type !== 'directory' ? { ...s, root: writeFileAt(s.root, at, charge(content), false) } : null;
  },
  list: (path) => { const node = getNode(state.root, resolvePath(state, path)); return node?.type === 'directory' ? Object.keys(node.children) : []; },
  toScreen: stdoutIsTerminal,
  run: (s, line) => processCommand(s, line, env),
});

// ─── Tab Completion ───────────────────────────────────────────────────────────

const COMPLETION_COMMANDS = [
  'pwd', 'ls', 'cd', 'mkdir', 'touch', 'cat', 'echo', 'rm', 'cp', 'mv',
  'grep', 'head', 'tail', 'wc', 'chmod', 'whoami', 'id', 'groups', 'hostname', 'date',
  'uname', 'history', 'ps', 'kill', 'clear', 'help', 'man', 'exit', 'printf', 'base64', 'sha256sum', 'shasum',
  'ss', 'lsof', 'who', 'last', 'journalctl', 'systemctl', 'uptime', 'free', 'strings', 'xxd', 'du', 'df', 'tar', 'zip', 'unzip', 'ip', 'ufw', 'ssh-keyscan',
  'sed', 'awk', 'about', 'hall-of-fame', 'nano', 'vim', 'passwd',
  'export', 'env', 'printenv', 'source', 'crontab',
  'chown', 'chgrp', 'sudo', 'top', 'htop', 'jobs', 'fg', 'bg', 'tee',
  'git', 'less', 'more', 'sort', 'uniq', 'cut', 'diff', 'find',
];
/** Programs only one system has. */
const COMPLETION_BY_ENV: Record<TerminalEnv, readonly string[]> = {
  linux: ['tr', 'python3', 'nmcli', 'apt', 'adduser', 'usermod', 'addgroup', 'deluser', 'getent'],
  macos: ['tr', 'python3', 'networksetup', 'brew', 'sysadminctl', 'dseditgroup', 'dscl', 'launchctl'],
  windows: ['python', 'winget', 'edit', 'notepad'],
};

/**
 * Returns possible completions for the current input.
 * - No space: completes command names
 * - With space: completes filesystem paths (relative or absolute)
 */
export function getTabCompletions(input: string, state: TerminalState, env: TerminalEnv = 'linux'): string[] {
  return inSession(state, env, () => completionsFor(input, toSession(state, env), env));
}

function completionsFor(input: string, state: TerminalState, env: TerminalEnv): string[] {
  const firstSpaceIdx = input.indexOf(' ');

  // No space yet → complete the command name
  if (firstSpaceIdx === -1) {
    return [...COMPLETION_COMMANDS, ...COMPLETION_BY_ENV[env]].filter((c) => c.startsWith(input) && !(env === 'windows' && UNIX_ONLY.has(c)));
  }

  // Has space → complete a path argument (use last token as the partial path)
  const lastSpaceIdx = input.lastIndexOf(' ');
  const inputPrefix = input.slice(0, lastSpaceIdx + 1); // "cmd " or "cmd arg1 "
  const partial = input.slice(lastSpaceIdx + 1);        // partial path to complete

  let parentPath: string[];
  let namePrefix: string;
  let pathPrefix: string;

  // PowerShell also separates with `\` (`Documents\n` → `Documents\notes.txt`).
  const slashIdx = env === 'windows'
    ? Math.max(partial.lastIndexOf('/'), partial.lastIndexOf('\\'))
    : partial.lastIndexOf('/');
  const separator = slashIdx >= 0 ? partial[slashIdx] : '/';

  if (slashIdx >= 0) {
    pathPrefix = partial.slice(0, slashIdx + 1); // e.g. "Documents/"
    namePrefix = partial.slice(slashIdx + 1);    // e.g. "n"
    const dirPart = pathPrefix.length > 1 ? pathPrefix.slice(0, -1) : '/';
    const wasWindows = windowsPaths;
    windowsPaths = env === 'windows';
    try {
      parentPath = resolvePath(state, dirPart);
    } finally {
      windowsPaths = wasWindows;
    }
  } else {
    pathPrefix = '';
    namePrefix = partial;
    parentPath = state.cwd;
  }

  const parentNode = getNode(state.root, parentPath);
  if (!parentNode || parentNode.type !== 'directory') return [];

  const shown = (name: string) => windowsName(parentPath, name, env === 'windows');
  const matches = Object.keys(parentNode.children).filter((n) =>
    // PowerShell completes whatever the case; bash and zsh want the right one.
    env === 'windows' ? shown(n).toLowerCase().startsWith(namePrefix.toLowerCase()) : shown(n).startsWith(namePrefix));

  return matches.map((name) => {
    const node = (parentNode as DirectoryNode).children[name];
    const suffix = node.type === 'directory' ? separator : '';
    const path = pathPrefix + shown(name) + suffix;
    // PowerShell puts quotes around a path with a space (`cd 'Saved Games/'`): without them it reads two arguments.
    return inputPrefix + (env === 'windows' && path.includes(' ') ? `'${path}'` : path);
  });
}

/** Maximum number of filesystem nodes allowed in a single clone operation. */
const MAX_FS_NODES = 10_000;

/** The line would leave more files than the simulator can copy: it is refused as a whole. */
class FilesystemTooLarge extends Error {}

/** Whether the tree holds more than MAX_FS_NODES nodes; stops counting there. */
function tooManyNodes(root: DirectoryNode): boolean {
  let count = 0;
  const todo: FSNode[] = [root];
  for (let node = todo.pop(); node; node = todo.pop()) {
    if (++count > MAX_FS_NODES) return true;
    if (node.type === 'directory') for (const child of Object.values(node.children)) todo.push(child);
  }
  return false;
}

/**
 * Recursively clones a filesystem node (file or directory).
 * Throws if the node count exceeds MAX_FS_NODES, guarding against CPU spikes
 * from pathologically large simulated filesystems.
 */
function cloneFSNode(node: FSNode, counter: { n: number }): FSNode {
  if (++counter.n > MAX_FS_NODES) {
    throw new FilesystemTooLarge();
  }
  if (node.type === 'file') {
    return { ...node };
  }
  // A loop, not a callback: one stack frame per folder, so a very deep tree fits.
  const children: Array<[string, FSNode]> = [];
  for (const name of Object.keys(node.children)) children.push([name, cloneFSNode(node.children[name], counter)]);
  // Everything else the folder carries (Windows access list included) goes along.
  return { ...node, children: childMap(children) };
}

/**
 * Deep-clones the virtual filesystem root.
 * Includes a node-count guard to prevent CPU spikes from pathologically large
 * simulated filesystems (defensive measure — the curriculum FS is always small).
 */
function deepCloneRoot(root: DirectoryNode): DirectoryNode {
  return cloneFSNode(root, { n: 0 }) as DirectoryNode;
}

// ─── Argument Parser ──────────────────────────────────────────────────────────

/**
 * Splits a command line into words, removing quotes. With `expand`, the shell's
 * expansions are made, outside single quotes only. bash and zsh: `$NAME`,
 * `${NAME}`, `$1`, `$?`, `$(command)`, `$((1 + 2))`, `{a,b}`, a leading `~` and
 * `\$` (a literal dollar). PowerShell: `$env:NAME` (any case), `$name`, `$HOME`,
 * `$PWD`, `$?` and `$(command)`. An unset variable expands to nothing.
 */
type Expansion = {
  vars: Record<string, string>;
  env: TerminalEnv;
  glob?: (word: string, meta: boolean[]) => string[];
  /** Runs what `$(…)` holds and gives its output. */
  run?: (command: string) => string;
  /** The value of an assignment: one word, spaces and line ends kept (`X=$(ls)`). */
  oneWord?: boolean;
};

/** `$PID`: the PowerShell that `Get-Process` lists. */
const PWSH_PID = '5678';
/** PowerShell's own variables: left as typed, the simulator does not know their value. */
const PS_AUTOMATIC = new Set(['_', 'psitem', 'null', 'true', 'false', 'profile', 'args', 'input', 'matches', 'error', 'pid', 'host', 'psversiontable', 'psscriptroot', 'lastexitcode', 'psstyle']);

const own = (vars: Record<string, string>, name: string): string | undefined =>
  Object.prototype.hasOwnProperty.call(vars, name) ? vars[name] : undefined;

/** Text expanded as between double quotes: one string, never split into words. */
function expandText(raw: string, expand: Expansion): string {
  // `${X:-"a b"}` brings its own quotes.
  if (/["']/.test(raw)) return parseArgs(raw, { ...expand, glob: undefined }).join(' ');
  return parseArgs(`"${raw}"`, { ...expand, glob: undefined })[0] ?? '';
}

/** What the `$…` or `` `…` `` at `input[i]` becomes in bash and zsh, and how many characters it takes. */
function bashExpansion(input: string, i: number, expand: Expansion): { value: string; length: number; command?: boolean } | null {
  const rest = input.slice(i);
  if (input[i] === '`' || rest.startsWith('$(')) {
    const end = substitutionEnd(input, i);
    if (end < 0) throw new ExpansionError(`unexpected EOF while looking for matching \`${input[i] === '`' ? '`' : ')'}'`);
    const length = end - i + 1;
    if (rest.startsWith('$((') && input.slice(end - 1, end + 1) === '))') {
      const expr = expandText(input.slice(i + 3, end - 1), expand);
      return { value: String(evalArithmetic(expr, (name) => own(expand.vars, name) ?? '', expand.env === 'macos')), length };
    }
    const command = input[i] === '`' ? input.slice(i + 1, end).replace(/\\([`\\$])/g, '$1') : input.slice(i + 2, end);
    return { value: expand.run?.(command) ?? '', length, command: true };
  }
  if (rest.startsWith('${')) return bracedVariable(rest, (name) => own(expand.vars, name), (raw) => expandText(raw, expand), chargeSize);
  // `$1`…`$9` are empty in an interactive shell; a script gets its arguments there.
  const m = /^\$([A-Za-z_][A-Za-z0-9_]*|[0-9?#@*$!])/.exec(rest);
  if (!m) return null;
  // `$$`: the number of the shell itself, the one `ps` shows. zsh answers 0 to `$!` before any task.
  const fallback: Record<string, string> = { '$': '1234', '#': '0', '0': expand.env === 'macos' ? 'zsh' : 'bash', '!': expand.env === 'macos' ? '0' : '' };
  return { value: own(expand.vars, m[1]) ?? own(fallback, m[1]) ?? '', length: m[0].length };
}

/** The same for PowerShell. */
function powershellExpansion(input: string, i: number, expand: Expansion, inQuote: boolean): { value: string; length: number; command?: boolean } | null {
  const rest = input.slice(i);
  if (rest.startsWith('$(')) {
    const end = substitutionEnd(input, i);
    if (end < 0) return null;
    return { value: (expand.run?.(psFolderCommand(input.slice(i + 2, end))) ?? '').split('\n').join(' '), length: end - i + 1, command: true };
  }
  // `$HOME` and `$PWD` are PowerShell automatic variables: USERPROFILE and the current folder.
  const m = /^\$(?:env:([A-Za-z_][A-Za-z0-9_]*)|(home|pwd)(?![A-Za-z0-9_:]))/i.exec(rest);
  if (m) {
    const name = m[2] ? (m[2].toLowerCase() === 'home' ? 'USERPROFILE' : 'PWD') : m[1];
    // `$PWD.Path` outside quotes: the same text. In quotes, `.Path` stays as typed.
    const property = !inQuote && name === 'PWD' ? /^\.path\b/i.exec(rest.slice(m[0].length))?.[0].length ?? 0 : 0;
    return { value: own(expand.vars, envKey(expand.vars, name)) ?? '', length: m[0].length + property };
  }
  const pid = /^\$(?:pid\b|\{pid\})(?!:)/i.exec(rest);
  if (pid) return { value: PWSH_PID, length: pid[0].length };
  if (/^\$\?/.test(rest)) return { value: expand.vars['?'] === '0' ? 'True' : 'False', length: 2 };
  const nothing = inQuote ? /^\$null\b(?!:)/i.exec(rest) : null;
  if (nothing) return { value: '', length: nothing[0].length };
  const exitCode = /^\$(?:lastexitcode\b|\{lastexitcode\})(?!:)/i.exec(rest);
  if (exitCode) return { value: own(expand.vars, '$lastexitcode') ?? '', length: exitCode[0].length };
  const v = /^\$(?:([A-Za-z_]\w*)|\{([A-Za-z_]\w*)\})(?!:)/.exec(rest);
  const name = v?.[1] ?? v?.[2];
  if (!v || !name || PS_AUTOMATIC.has(name.toLowerCase())) return null;
  const value = own(expand.vars, `$${name.toLowerCase()}`);
  // `$x.Length` reads a property of an object: only texts and numbers are kept here.
  if (value !== undefined && !inQuote && /^[.[]/.test(rest.slice(v[0].length))) {
    throw new ExpansionError(PS_UNSUPPORTED_NOTE.text, true);
  }
  return { value: value ?? '', length: v[0].length };
}

/** The hidden variable that keeps the arguments of a script or a function apart, for `"$@"`. */
const ARGUMENT_LIST = '@list';

/** Words one command may receive: `echo *{,}{,}{,}…` multiplies the files of a folder. */
const MAX_WORDS = 10_000;

function parseArgs(input: string, expand?: Expansion): string[] {
  const windows = expand?.env === 'windows';
  if (expand && !windows) input = expandBraces(input);
  const result: string[] = [];
  let current = '';
  // One flag per character of `current`: true for a wildcard typed without quotes or backslash.
  let meta: boolean[] = [];
  const add = (text: string, active = false) => {
    current += text;
    for (let k = 0; k < text.length; k++) meta.push(active);
  };
  const pushWord = () => {
    const matches = expand?.glob && meta.some(Boolean) ? expand.glob(current, meta) : [];
    if (matches.length) pushAll(result, matches);
    else result.push(current);
    if (expand && result.length > MAX_WORDS) throw new ExpansionError(`Ce terminal d'entraînement s'arrête à ${MAX_WORDS} mots pour une commande.`, true);
    current = '';
    meta = [];
  };
  // `""` is an empty argument (`ssh-keygen -N ""`); an unquoted empty expansion is not.
  let quoted = false;
  let inQuote = false;
  let quoteChar = '';
  /** An unquoted value: its spaces separate words (zsh does that for `$(…)` only), its `*` are wildcards. */
  const addValue = (value: string, split: boolean) => {
    for (const ch of value) {
      if (split && /[ \t\n]/.test(ch)) {
        if (current || quoted) { pushWord(); quoted = false; }
      } else add(ch, split && '*?['.includes(ch));
    }
  };
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    const literal = inQuote && quoteChar === "'";
    if (expand && !windows && !literal && ch === '\\' && input[i + 1] === '$') {
      add('$');
      i++;
      continue;
    }
    // PowerShell's escape: "`$x" is the text $x.
    if (expand && windows && !literal && ch === '`' && input[i + 1] === '$') {
      add('$');
      i++;
      continue;
    }
    // "`n" and "`t": a line break and a tab.
    if (expand && windows && inQuote && !literal && ch === '`' && (input[i + 1] === 'n' || input[i + 1] === 't')) {
      add(input[i + 1] === 'n' ? '\n' : '\t');
      i++;
      continue;
    }
    // Outside quotes, bash drops a backslash and keeps the next character as typed (`find . -exec cat {} \;`,
    // `\(`, `\*`); inside double quotes, only before $ ` " and \. PowerShell's escape is the backtick:
    // there a backslash separates folders.
    if (expand && !windows && ch === '\\' && i + 1 < input.length && (!inQuote || (quoteChar === '"' && '`"\\'.includes(input[i + 1])))) {
      add(input[i + 1]);
      if (!inQuote) quoted = true;
      i++;
      continue;
    }
    // `~` at the start of an unquoted word is the home folder (`echo ~/Documents`).
    if (expand && !windows && !inQuote && ch === '~' && !current && !quoted && /^(?:$|[/\s])/.test(input.slice(i + 1, i + 2))) {
      add(capValue(own(expand.vars, 'HOME') ?? `/${homePath.join('/')}`));
      continue;
    }
    // `$'\e[32m'`: bash and zsh read the escapes themselves.
    if (expand && !windows && !inQuote && ch === '$' && input[i + 1] === "'") {
      const found = ansiQuoted(input, i);
      if (found) {
        add(found.value);
        quoted = true;
        i += found.length - 1;
        continue;
      }
    }
    // `"$@"`: one word per argument, spaces kept; no argument, no word.
    const all = expand && !windows && inQuote && !literal ? /^\$(?:@|\{@\})/.exec(input.slice(i, i + 4)) : null;
    const given = all && own(expand!.vars, ARGUMENT_LIST);
    if (all && given !== undefined && given !== null) {
      const list = given === '' ? [] : given.slice(1).split('\0');
      list.forEach((arg, k) => { if (k) pushWord(); add(arg); });
      i += all[0].length - 1;
      if (!list.length && !current && input[i + 1] === '"') { quoted = false; inQuote = false; i++; }
      continue;
    }
    if (expand && !literal && (ch === '$' || (ch === '`' && !windows))) {
      const found = windows ? powershellExpansion(input, i, expand, inQuote) : bashExpansion(input, i, expand);
      if (found) {
        // The output of a command is counted, not cut: a cut text would look like a result.
        const value = found.command ? charge(found.value) : capValue(found.value);
        if (inQuote || windows) add(value);
        else addValue(value, !expand.oneWord && (expand.env === 'linux' || Boolean(found.command)));
        i += found.length - 1;
        continue;
      }
    }
    if (inQuote) {
      // PowerShell writes a quote inside quotes by doubling it: 'it''s'.
      if (windows && ch === quoteChar && input[i + 1] === ch) { add(ch); i++; }
      else if (ch === quoteChar) inQuote = false;
      else add(ch);
    } else if (ch === '"' || ch === "'") {
      inQuote = true;
      quoted = true;
      quoteChar = ch;
    } else if (ch === ' ' || ch === '\t') {
      if (current || quoted) { pushWord(); quoted = false; }
    } else {
      add(ch, ch === '*' || ch === '?' || ch === '[');
    }
  }
  if (current || quoted) pushWord();
  return result;
}

/** A word quoted so that the shell reads it back unchanged. */
const shellQuote = (word: string) => (/^[\w@%+=:,./-]+$/.test(word) ? word : `'${word.split("'").join("'\\''")}'`);

// ─── Format Helpers ───────────────────────────────────────────────────────────

const macGroup = (group: string): string => (group === currentAccount() ? 'staff' : group === 'root' ? 'wheel' : group);

function formatLongEntry(name: string, node: FSNode, human = false): string {
  const perm = node.permissions;
  const owner = node.owner;
  // A Mac has no group named after each account: a file belongs to `staff`, root's to `wheel`.
  const group = onMac() ? macGroup(node.group) : node.group;
  // Bytes on disk, computed from the content (the stored `size` is not kept up to date on edits).
  const bytes = nodeSize(node);
  const size = (human ? humanSize(bytes) : String(bytes)).padStart(6);
  const date = 'Mar 30 10:00';
  return `${perm} ${hardLinks(node)} ${owner} ${group} ${size} ${date} ${name}`;
}

/** Bytes on disk. A folder takes one 4096-byte block on ext4 (Linux), 32 bytes per entry on APFS (macOS). */
const nodeSize = (node: FSNode) =>
  node.type === 'file' ? fileBytes(node.content) : onMac() ? 32 * hardLinks(node) : 4096;

/** The number after the permissions: a folder counts `.`, `..` and its sub-folders; on APFS, everything in it. */
function hardLinks(node: FSNode): number {
  if (node.type === 'file') return 1;
  const children = Object.values(node.children);
  return 2 + (onMac() ? children : children.filter((c) => c.type === 'directory')).length;
}

/** The `total` of `ls -l`: 1 KB blocks on Linux, 512-byte blocks on macOS, where a folder takes none. */
function diskBlocks(node: FSNode): number {
  if (node.type === 'directory') return onMac() ? 0 : 4;
  return Math.ceil(nodeSize(node) / 4096) * (onMac() ? 8 : 4);
}

// ─── Command Handlers ─────────────────────────────────────────────────────────

/** The absolute path, as `pwd` prints it (the prompt shortens it to `~`, pwd never does). */
function absolutePath(cwd: string[], env: TerminalEnv): string {
  return env === 'windows' ? displayPathForEnv(cwd, env) : '/' + cwd.join('/');
}

function cmdPwd(state: TerminalState, env: TerminalEnv = 'linux'): OutputLine[] {
  // PowerShell shows a table, and hands the path alone to a pipe or a text.
  if (env === 'windows' && stdoutIsFormatted) return outLines(locationTable(absolutePath(state.cwd, env)));
  return [{ text: absolutePath(state.cwd, env), type: 'output' }];
}

/** A name as `ls -F` marks it: `/` for a folder, `*` for an executable file. */
function lsClassify(name: string, node: FSNode, opts: Set<string>): string {
  if (node.type === 'directory') return opts.has('F') || opts.has('p') ? `${name}/` : name;
  if (!opts.has('F')) return name;
  return ownerCanExecute(node.permissions) ? `${name}*` : name;
}

/** How a terminal colours a name in `ls`: folders in bold blue, executable files in bold green. */
function nameStyle(node: FSNode): OutputPart['style'] {
  if (node.type === 'directory') return 'directory';
  return ownerCanExecute(node.permissions) ? 'executable' : undefined;
}

/** A name as `ls` shows it: the name coloured, then the `-F` mark (`/`, `*`) uncoloured, as GNU ls does. */
function lsName(name: string, node: FSNode, opts: Set<string>, mark = true): OutputPart[] {
  const suffix = mark ? lsClassify(name, node, opts).slice(name.length) : '';
  return suffix ? [{ text: name, style: nameStyle(node) }, { text: suffix }] : [{ text: name, style: nameStyle(node) }];
}

/**
 * One line of output made of pieces. The colours are kept only on the screen:
 * into a pipe or a file a real `ls --color=auto` writes plain text.
 */
function partsLine(parts: OutputPart[]): OutputLine {
  const line: OutputLine = { text: parts.map((p) => p.text).join(''), type: 'output' };
  if (stdoutIsTerminal && parts.some((p) => p.style)) line.parts = parts;
  return line;
}

/** Names side by side, two spaces apart, as `ls` prints them on a terminal. */
const joinNames = (names: OutputPart[][]): OutputPart[] =>
  names.flatMap((n, i) => (i === 0 ? n : [{ text: '  ' }, ...n]));

/**
 * The order of `ls` and of wildcards. Linux follows the language (en_US.UTF-8, as $LANG says:
 * `a.txt  Documents  .profile  projets`), a Mac puts capitals before small letters.
 */
const compareNames = (a: string, b: string): number => (onMac() ? compareBytes(a, b) : compareLocale(a, b));

/** `ls`, `mkdir`, `touch` and `rm` of macOS name the path, then the reason: no « cannot access », no quotes. */
const bsdWords = (lines: OutputLine[], env: TerminalEnv): OutputLine[] =>
  env !== 'macos' ? lines : lines.map((l) => (l.type === 'error' ? { ...l, text: l.text
    .replace(/^(ls|mkdir): cannot (?:access|create directory|open directory) ['‘](.*)['’]: /, '$1: $2: ')
    .replace(/^(rm|touch): cannot (?:remove|touch) '(.*)': (?=Permission denied$|No such file)/, '$1: $2: ') } : l));

function cmdLs(state: TerminalState, args: string[], env: TerminalEnv): OutputLine[] {
  const closed = (name: string): OutputLine => ({ text: `ls: cannot open directory '${name}': Permission denied`, type: 'error' });
  const shut = (name: string): OutputLine => ({ text: `ls: cannot access '${name}': Permission denied`, type: 'error' });
  const parsed = listOptions(args);
  if ('lines' in parsed) return parsed.lines;
  const { opts, paths } = parsed;
  const longFormat = opts.has('l');
  const dirsAsFiles = opts.has('d');

  if (paths.length <= 1 && !dirsAsFiles && !opts.has('R')) {
    if (paths[0] === '') return [{ text: "ls: cannot access '': No such file or directory", type: 'error' }];
    const targetPath = paths[0] ? resolvePath(state, paths[0]) : state.cwd;
    const node = getNode(state.root, targetPath);
    if (paths[0] && closedOnTheWay(state, targetPath, env)) return [shut(paths[0])];
    if (!node) return [{ text: `ls: cannot access '${paths[0] ?? '.'}': No such file or directory`, type: 'error' }];
    if (node.type === 'file') return listFiles([[paths[0] || '', node]], opts);
    if (readRefused(state, node, env)) return [closed(paths[0] ?? '.')];
    return longFormat && rightRefused(state, node, env, 'x') ? namesOnly(node, paths[0] ?? '.', opts, env) : listDirectory(node, targetPath, opts);
  }

  // Several operands (often from a wildcard: `ls Documents/*`), as GNU ls prints them
  // (captured on Ubuntu, 2 October 2026): errors first, then the files together,
  // then each folder under a "name:" header, separated by blank lines.
  const errors: OutputLine[] = [];
  const files: [string, FSNode][] = [];
  const dirs: [string, DirectoryNode, string[]][] = [];
  for (const p of paths.length ? paths : ['.']) {
    const target = resolvePath(state, p);
    const node = getNode(state.root, target);
    if (closedOnTheWay(state, target, env)) errors.push(shut(p));
    else if (!node) errors.push({ text: `ls: cannot access '${p}': No such file or directory`, type: 'error' });
    else if (node.type === 'file' || dirsAsFiles) files.push([p, node]);
    else dirs.push([p, node, target]);
  }
  const byName = <T,>(a: [string, ...T[]], b: [string, ...T[]]) => compareNames(a[0], b[0]);
  files.sort(byName);
  dirs.sort(byName);
  if (opts.has('r')) { files.reverse(); dirs.reverse(); }
  const out: OutputLine[] = [...errors];
  let printed = false;
  if (files.length) { pushAll(out, listFiles(files, opts)); printed = true; }
  const show = (name: string, node: DirectoryNode, target: string[]) => {
    if (closedOnTheWay(state, target, env) || readRefused(state, node, env)) { out.push(closed(name)); return; }
    if (printed) out.push({ text: '', type: 'output' });
    out.push({ text: `${name}:`, type: 'output' });
    if (longFormat && closedFolder(state, node, env)) pushAll(out, namesOnly(node, name, opts, env));
    else pushAll(out, listDirectory(node, target, opts).filter((l) => l.text !== '' || longFormat));
    printed = true;
    if (!opts.has('R')) return;
    // `-R`: then each folder inside, depth first, hidden ones only with -a or -A.
    const inside = Object.entries(node.children)
      .filter(([child]) => opts.has('a') || opts.has('A') || !child.startsWith('.'))
      .sort(([a], [b]) => compareNames(a, b) * (opts.has('r') ? -1 : 1));
    for (const [child, sub] of inside) {
      if (sub.type === 'directory') show(`${name.replace(/\/$/, '')}/${child}`, sub, [...target, child]);
    }
  };
  for (const [name, node, target] of dirs) show(name, node, target);
  return out;
}

/** Files named on the command line: together on one line in a terminal, one per line otherwise. */
function listFiles(files: [string, FSNode][], opts: Set<string>): OutputLine[] {
  if (opts.has('S')) files = [...files].sort(([, a], [, b]) => (nodeSize(b) - nodeSize(a)) * (opts.has('r') ? -1 : 1));
  if (opts.has('l')) return files.map(([name, n]) => partsLine([{ text: formatLongEntry('', n, opts.has('h')) }, ...lsName(name, n, opts)]));
  const names = files.map(([name, n]) => lsName(name, n, opts));
  if (!stdoutIsTerminal || opts.has('1')) return names.map(partsLine);
  return [partsLine(joinNames(names))];
}

/**
 * `ls -l` in a folder with `r` and no `x`: the names can be read, nothing about
 * them. GNU ls prints question marks (captured on 26 December 2026); the ls of
 * macOS names each file in an error and lists nothing (from its source).
 */
function namesOnly(node: DirectoryNode, shown: string, opts: Set<string>, env: TerminalEnv): OutputLine[] {
  const names = Object.entries(node.children)
    .filter(([name]) => opts.has('a') || opts.has('A') || !name.startsWith('.'))
    .sort(([a], [b]) => compareNames(a, b) * (opts.has('r') ? -1 : 1));
  const refused = names.map(([name]): OutputLine => ({ text: env === 'macos' ? `ls: ${name}: Permission denied` : `ls: cannot access '${shown.replace(/\/$/, '')}/${name}': Permission denied`, type: 'error' }));
  const rows = env === 'macos' ? [] : names.map(([name, child]): OutputLine => ({ text: `${child.type === 'directory' ? 'd' : '-'}????????? ? ? ? ?            ? ${name}`, type: 'output' }));
  return [...refused, { text: 'total 0', type: 'output' }, ...rows];
}

/** The contents of one folder, as `ls` lists it. */
function listDirectory(node: DirectoryNode, targetPath: string[], opts: Set<string>): OutputLine[] {
  // `-a` adds the hidden files and `.` and `..`; `-A` only the hidden files.
  const showAll = opts.has('a');
  const showHidden = showAll || opts.has('A');
  const longFormat = opts.has('l');

  // One alphabetical list, no directories-first.
  const entries = Object.entries(node.children)
    .filter(([name]) => !isOtherDrive(targetPath, name))
    .map(([name, child]): [string, FSNode] => [windowsName(targetPath, name, windowsPaths), child])
    .filter(([name]) => showHidden || !name.startsWith('.'))
    .sort(([a], [b]) => compareNames(a, b));

  if (showAll) {
    entries.unshift(['.', node], ['..', node]);
  }
  // `-S`: the biggest first, names in order between equals.
  if (opts.has('S')) entries.sort(([, a], [, b]) => nodeSize(b) - nodeSize(a));
  if (opts.has('r')) entries.reverse();

  // `-F` marks directories with `/` and executables with `*`; plain `ls` marks nothing.
  const shown = (name: string, n: FSNode) => lsName(name, n, opts, name !== '.' && name !== '..');
  if (!longFormat) {
    const names = entries.map(([name, n]) => shown(name, n));
    // Into a pipe or a file, a real `ls` writes one plain name per line
    // (that is what `ls | wc -l` counts); `-1` asks for it on screen too.
    if (!stdoutIsTerminal || opts.has('1')) return names.map(partsLine);
    return [partsLine(joinNames(names))];
  }

  const total = entries.reduce((sum, [, n]) => sum + diskBlocks(n), 0);
  const lines: OutputLine[] = [{ text: `total ${opts.has('h') && !onMac() ? humanSize(total * 1024) : total}`, type: 'output' }];
  for (const [name, n] of entries) {
    lines.push(partsLine([{ text: formatLongEntry('', n, opts.has('h')) }, ...shown(name, n)]));
  }
  return lines;
}

/** `*.md`, `?ote*` against a name, case-insensitive, as PowerShell wildcards. */
const psWildcard = (pattern: string) =>
  new RegExp(`^${starSource(pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, STAR).replace(/\?/g, '.'))}$`, 'i');

/** One row of Get-ChildItem's table; every date is the one `ls -l` shows (30 March, 10:00). */
function childItemRow(name: string, node: FSNode, hidden: boolean, readOnly = false): string {
  const mode = node.type === 'directory' ? `d-${readOnly ? 'r' : '-'}${hidden ? 'h' : '-'}-` : `-a-${hidden ? 'h' : '-'}-`;
  const length = node.type === 'file' ? String(fileBytes(node.content, false)) : '';
  return `${mode.padEnd(16)}${'3/30/2026 10:00 AM'.padStart(18)}${length.padStart(15)} ${name}`;
}

/**
 * Get-ChildItem (and its aliases `ls`, `dir`, `gci` under PowerShell), as
 * PowerShell 7.6 prints it (checked on 1 October 2026, en-US): a table per
 * directory under `Directory: C:\…`, folders first, then files, each sorted
 * by name. Only `.git` is hidden (git marks it so on Windows); a name that
 * starts with a dot is an ordinary file. Into a cmdlet that does not format
 * (see stdoutIsFormatted), one name per line, so `Get-ChildItem |
 * Measure-Object` counts the items as PowerShell does.
 */
type ChildItem = { key: string; name: string; node: FSNode; hidden: boolean };
interface ChildItems { groups: { path: string[]; items: ChildItem[] }[]; basePath: string[]; base: FSNode; set: Set<string>; denied?: string[] }

function cmdChildItem(state: TerminalState, args: string[]): OutputLine[] {
  const found = childItems(state, args);
  if (Array.isArray(found)) return found;
  const { groups, basePath, base, set } = found;

  // One line per item, a folder's empty: it has no Length.
  if (stdoutIsSizes) {
    return groups.flatMap((g) => g.items.map(({ node }) => ({ text: node.type === 'file' ? `${fileBytes(node.content, false)}` : '-', type: 'output' as const })));
  }
  const relative = (path: string[], name: string) => [...path.slice(basePath.length), name].join('\\');
  if (set.has('Name') || !stdoutIsFormatted) {
    return groups.flatMap((g) => g.items.map(({ name }) => ({
      text: set.has('Name') && base.type === 'directory' ? relative(g.path, name) : name,
      type: 'output' as const,
    })));
  }
  return [...(found.denied ?? []).map((path) => ({ text: `Get-ChildItem: Access to the path '${path}' is denied.`, type: 'error' as const })), ...childItemTable(groups)];
}

/** The files a path with wildcards stands for under PowerShell; the path itself without any. */
function expandWindowsPath(s: TerminalState, p: string): string[] {
  if (!/[*?[]/.test(p)) return [p];
  // `C:\Users\user\Downloads\*.pdf` = /home/user/Downloads/*.pdf, like resolvePath.
  const word = fromWindowsPath(p.replace(/^~(?=[\\/])/, () => displayPathForEnv(resolvePath(s, '~'), 'windows'))).replace(/^\/users(?=\/|$)/i, '/home');
  const meta = word.split('').map((c) => c === '*' || c === '?' || c === '[');
  return expandGlob(word, meta, s.cwd, (parts) => {
    const node = getNode(s.root, parts);
    if (node?.type === 'directory') visit(Object.keys(node.children).length + parts.length);
    return node?.type === 'directory'
      ? Object.entries(node.children).map(([name, child]) => ({ name, isDir: child.type === 'directory' }))
      : null;
  }, { powershell: true });
}

/** What Get-ChildItem finds, folder by folder, or the error it prints. */
function childItems(state: TerminalState, args: string[]): OutputLine[] | ChildItems {
  const parsed = parsePsArgs(GET_CHILD_ITEM, args);
  const typed = 'switches' in parsed ? parsed.values.Path : undefined;
  // `photos, livraison` and `livraison/*/*.tif`: one listing for each folder, one after the other.
  const inFolders = /[*?].*[\\/]./;
  if (typed === undefined || !(typed.includes(',') || inFolders.test(typed))) return childItemsAt(state, parsed);
  const each = typed.split(',').filter(Boolean).flatMap((one) => {
    if (!inFolders.test(one)) return [one];
    const cut = Math.max(one.lastIndexOf('/'), one.lastIndexOf('\\'));
    return expandWindowsPath(state, one.slice(0, cut)).filter((p) => !/[*?]/.test(p) && getNode(state.root, resolvePath(state, p))?.type === 'directory').map((p) => `${p}/${one.slice(cut + 1)}`);
  });
  const all: ChildItems = { groups: [], basePath: state.cwd, base: state.root, set: 'switches' in parsed ? parsed.switches : new Set() };
  for (const path of each) {
    const found = childItemsAt(state, { ...parsed as Exclude<typeof parsed, OutputLine>, values: { ...(parsed as Exclude<typeof parsed, OutputLine>).values, Path: path } });
    if (Array.isArray(found)) return found;
    all.groups.push(...found.groups);
    all.basePath = found.basePath;
  }
  return all;
}

/** The same for a single folder. */
function childItemsAt(state: TerminalState, parsed: ReturnType<typeof parsePsArgs>): OutputLine[] | ChildItems {
  const fail = (text: string): OutputLine[] => [{ text: `Get-ChildItem: ${text}`, type: 'error' }];
  if (!('switches' in parsed)) return [parsed];
  const { switches: set, values } = parsed;
  if (values.Depth !== undefined && !/^\d+$/.test(values.Depth)) {
    return fail(`Cannot bind parameter 'Depth'. Cannot convert value "${values.Depth}" to type "System.UInt32". Error: "The input string '${values.Depth}' was not in a correct format."`);
  }
  const skipped = psNotSimulated(GET_CHILD_ITEM, parsed, ['Include', 'Exclude', 'Attributes', 'ReadOnly', 'System', 'FollowSymlink']);
  if (skipped) return skipped;

  let typedPath: string | undefined = values.Path ?? values.LiteralPath;
  let filter = values.Filter;
  // A wildcard in the last segment filters that folder: `Get-ChildItem *.md`.
  if (typedPath !== undefined && values.LiteralPath === undefined && /[*?]/.test(typedPath)) {
    const cut = Math.max(typedPath.lastIndexOf('/'), typedPath.lastIndexOf('\\'));
    filter = typedPath.slice(cut + 1);
    typedPath = cut >= 0 ? typedPath.slice(0, cut) || '/' : undefined;
  }
  const basePath = typedPath !== undefined ? resolvePath(state, typedPath) : state.cwd;
  const base = getNode(state.root, basePath);
  if (!base) return fail(`Cannot find path '${displayPathForEnv(basePath, 'windows')}' because it does not exist.`);
  const shut = (path: string[], node: FSNode) => closedOnTheWay(state, path, 'windows') || (node.type === 'directory' && readRefused(state, node, 'windows'));
  if (shut(basePath, base)) return fail(`Access to the path '${displayPathForEnv(basePath, 'windows')}' is denied.`);

  const recurse = set.has('Recurse') || values.Depth !== undefined;
  const depth = values.Depth !== undefined ? Number(values.Depth) : Infinity;
  const matchesFilter = filter ? psWildcard(filter) : null;
  const shown = (name: string, node: FSNode, hidden: boolean) =>
    (set.has('Hidden') ? hidden : set.has('Force') || !hidden)
    && !(set.has('Directory') && node.type !== 'directory')
    && !(set.has('File') && node.type !== 'file')
    && (!matchesFilter || matchesFilter.test(name));

  // Each folder listed: its items, then each sub-folder in turn.
  const byName = (a: string, b: string) => {
    const x = a.toLowerCase();
    const y = b.toLowerCase();
    return x < y ? -1 : x > y ? 1 : 0;
  };
  const groups: ChildItems['groups'] = [];
  const denied: string[] = [];
  const walk = (path: string[], dir: DirectoryNode, level: number) => {
    if (shut(path, dir)) { denied.push(displayPathForEnv(path, 'windows')); return; }
    const entries = Object.entries(dir.children);
    visit(entries.length);
    const children = entries
      .filter(([key]) => !isOtherDrive(path, key))
      .map(([key, node]): ChildItem => ({ key, name: windowsName(path, key, true), node, hidden: key === '.git' }))
      .sort((a, b) => (a.node.type === b.node.type ? byName(a.name, b.name) : a.node.type === 'directory' ? -1 : 1));
    groups.push({ path, items: children.filter((c) => shown(c.name, c.node, c.hidden)) });
    if (!recurse || level >= depth) return;
    for (const c of children) {
      if (c.node.type === 'directory' && (!c.hidden || set.has('Force') || set.has('Hidden'))) walk([...path, c.key], c.node, level + 1);
    }
  };
  if (base.type === 'file') {
    const key = basePath[basePath.length - 1];
    groups.push({ path: basePath.slice(0, -1), items: [{ key, name: key, node: base, hidden: false }] });
  } else {
    walk(basePath, base, 0);
  }

  return { groups, basePath, base, set, denied };
}

/** The table of Get-ChildItem, one per folder. */
function childItemTable(groups: ChildItems['groups']): OutputLine[] {
  const lines: OutputLine[] = [];
  for (const g of groups) {
    if (!g.items.length) continue;
    lines.push(
      { text: '', type: 'output' },
      { text: `    Directory: ${displayPathForEnv(g.path, 'windows')}`, type: 'output' },
      { text: '', type: 'output' },
      { text: 'Mode                 LastWriteTime         Length Name', type: 'output' },
      { text: '----                 -------------         ------ ----', type: 'output' },
      // PowerShell 7 puts a folder's name on a blue background ($PSStyle.FileInfo.Directory).
      ...g.items.map(({ name, node, hidden }) => partsLine([
        { text: childItemRow('', node, hidden, g.path.join('/') === HOME_PATH.join('/') && WINDOWS_HOME_FOLDERS.includes(name)) },
        { text: name, style: node.type === 'directory' ? 'directory' : undefined },
      ])),
    );
  }
  if (lines.length) lines.push({ text: '', type: 'output' });
  return lines;
}

function cmdCd(state: TerminalState, args: string[], env: TerminalEnv = 'linux'): { lines: OutputLine[]; newCwd?: string[] } {
  // `cd d*` with two matches: bash refuses and stays where it is.
  if (env !== 'windows') {
    // `-L` and `-P` choose how links are followed: there are none here.
    while (/^-[LPe]+$/.test(args[0] ?? '') || args[0] === '--') args = args.slice(1);
    if (args.length > 1) {
      const text = env === 'linux' ? 'bash: cd: too many arguments' : args.length > 2 ? 'cd: too many arguments' : `cd: string not in pwd: ${args[0]}`;
      return { lines: [{ text, type: 'error' }] };
    }
    if (/^-./.test(args[0] ?? '') && env === 'linux') {
      return { lines: [{ text: `bash: cd: ${args[0].slice(0, 2)}: invalid option`, type: 'error' }, { text: 'cd: usage: cd [-L|[-P [-e]] [-@]] [dir]', type: 'error' }] };
    }
    // An empty name (`cd "$UNSET"`) stays here; no name at all goes home.
    if (args[0] === '') return { lines: [] };
  }
  const target = args[0];
  if (target === '-') {
    // `cd -` returns to $OLDPWD; bash prints where it lands. PowerShell 6.2+ (the
    // simulated 7.x) goes back in its location history silently; 5.1 did not have it.
    // zsh writes the home folder as `~`, and starts with $OLDPWD set to the current folder (checked with zsh 5.9).
    const previous = state.previousCwd && ignoresCase() ? existingCase(state.root, state.previousCwd) : state.previousCwd;
    const back = previous ?? (shellOf(env) === 'macos' ? state.cwd : undefined);
    // The folder may be gone since (`cd projets`, `cd ..`, `rm -r projets`).
    if (back && getNode(state.root, back)?.type !== 'directory') {
      return { lines: [cdError(shellOf(env), absolutePath(back, env), 'No such file or directory')] };
    }
    if (back && shellOf(env) === 'macos') {
      const inHome = homePath.every((name, i) => back[i] === name);
      const shown = inHome ? ['~', ...back.slice(homePath.length)].join('/') : absolutePath(back, env);
      return { lines: [{ text: shown, type: 'output' }], newCwd: back };
    }
    if (!back) {
      return { lines: env === 'windows' ? [] : [{ text: 'bash: cd: OLDPWD not set', type: 'error' }] };
    }
    const lines: OutputLine[] = env === 'windows' ? [] : [{ text: absolutePath(back, env), type: 'output' }];
    return { lines, newCwd: back };
  }
  if (!target || target === '~') {
    return { lines: [], newCwd: [...homePath] };
  }
  const resolved = resolvePath(state, target);
  if (closedOnTheWay(state, resolved, env)) return { lines: [cdError(shellOf(env), target, 'Permission denied')] };
  const node = getNode(state.root, resolved);
  if (!node) {
    return {
      lines: [cdError(shellOf(env), target, 'No such file or directory')],
    };
  }
  if (node.type !== 'directory') {
    return { lines: [cdError(shellOf(env), target, 'Not a directory')] };
  }
  // To go into a folder takes its `x`.
  if (env && rightRefused(state, node, env, 'x')) {
    return { lines: [cdError(shellOf(env), target, 'Permission denied')] };
  }
  return { lines: [], newCwd: resolved };
}

const longFlag = (key: string) => ({ key, valued: false });
const MKDIR_SPEC: OptionSpec = { flags: 'pv', valued: 'm', unsupported: 'Z', long: { parents: longFlag('p'), verbose: longFlag('v'), mode: { key: 'm', valued: true } }, unsupportedLong: ['context'] };
const TOUCH_SPEC: OptionSpec = {
  flags: 'acfmh', valued: 'dtr', unsupported: '',
  long: { 'no-create': longFlag('c'), 'no-dereference': longFlag('h'), date: { key: 'd', valued: true }, reference: { key: 'r', valued: true }, time: { key: 't', valued: true } },
  unsupportedLong: [],
};
const RM_SPEC: OptionSpec = {
  flags: 'rRfivdI', valued: '', unsupported: '',
  long: {
    recursive: longFlag('r'), force: longFlag('f'), verbose: longFlag('v'), dir: longFlag('d'), interactive: longFlag('i'),
    'no-preserve-root': longFlag('no-preserve-root'), 'preserve-root': longFlag('preserve-root'),
  },
  unsupportedLong: ['one-file-system'],
};

/** `env`: refuses to create inside a folder of another account (not checked without it, e.g. PowerShell's own cmdlets). */
function cmdMkdir(state: TerminalState, args: string[], env?: TerminalEnv): { lines: OutputLine[]; newRoot?: DirectoryNode } {
  const parsed = getopt('mkdir', args, MKDIR_SPEC);
  if ('status' in parsed) return { lines: parsed.lines };
  const paths = parsed.operands;
  const makeParents = parsed.options.some((o) => o.key === 'p');
  const verbose = parsed.options.some((o) => o.key === 'v');
  const mode = parsed.options.filter((o) => o.key === 'm').pop()?.value;
  if (mode !== undefined && !applyChmod('drwxr-xr-x', mode)) return { lines: [{ text: `mkdir: invalid mode ‘${mode}’`, type: 'error' }] };

  if (!paths.length) return { lines: [{ text: 'mkdir: missing operand', type: 'error' }] };

  const newRoot = deepCloneRoot(state.root);
  // Like GNU mkdir, a folder that cannot be made does not stop the others (`mkdir new Documents`).
  const errors: OutputLine[] = [];
  const made = (shown: string): DirectoryNode => {
    if (verbose) errors.push({ text: `mkdir: created directory '${shown}'`, type: 'output' });
    const dir = makeDir({}, newMode('d', state.umask));
    if (mode !== undefined && shown === current) dir.permissions = applyChmod(dir.permissions, mode)?.perm ?? dir.permissions;
    return dir;
  };
  let current = '';

  for (const p of paths) {
    current = p;
    const resolved = resolvePath(state, p);
    // `/` (or `/..`) is the root, which always exists: without this the code
    // below would create a folder named `undefined`.
    if (resolved.length === 0) {
      if (!makeParents) errors.push({ text: `mkdir: cannot create directory ‘${p}’: File exists`, type: 'error' });
      continue;
    }
    if (env && closedOnTheWay(state, resolved, env)) {
      errors.push({ text: `mkdir: cannot create directory ‘${p}’: Permission denied`, type: 'error' });
      continue;
    }
    if (makeParents) {
      let cur: DirectoryNode = newRoot;
      let refused = false;
      for (const [depth, seg] of resolved.entries()) {
        if (!cur.children[seg]) {
          if (env && writeRefused(state, cur, env)) { refused = true; break; }
          // `-v` names each folder as it is reached: a, then a/b.
          const left = resolved.length - 1 - depth;
          cur.children[seg] = made(left ? p.replace(/\/+$/, '').split('/').slice(0, -left).join('/') || seg : p);
        }
        const next = cur.children[seg];
        if (next.type !== 'directory') {
          return { lines: [{ text: `mkdir: cannot create directory ‘${p}’: Not a directory`, type: 'error' }] };
        }
        cur = next;
      }
      if (refused) errors.push({ text: `mkdir: cannot create directory ‘${p}’: Permission denied`, type: 'error' });
    } else {
      const parentPath = resolved.slice(0, -1);
      const name = resolved[resolved.length - 1];
      // PowerShell's mkdir (New-Item -ItemType Directory) creates missing parents.
      if (windowsPaths) {
        let cur: DirectoryNode = newRoot;
        for (const seg of parentPath) {
          if (!cur.children[seg]) cur.children[seg] = makeDir({});
          const next = cur.children[seg];
          if (next.type !== 'directory') break;
          cur = next;
        }
      }
      const parent = getNode(newRoot, parentPath) as DirectoryNode;
      if (!parent || parent.type !== 'directory') {
        errors.push({ text: `mkdir: cannot create directory ‘${p}’: No such file or directory`, type: 'error' });
        continue;
      }
      if (parent.children[name]) {
        errors.push({ text: `mkdir: cannot create directory ‘${p}’: File exists`, type: 'error' });
        continue;
      }
      if (env && writeRefused(state, parent, env)) {
        errors.push({ text: `mkdir: cannot create directory ‘${p}’: Permission denied`, type: 'error' });
        continue;
      }
      parent.children[name] = made(p);
    }
  }
  return { lines: errors, newRoot };
}

function cmdTouch(state: TerminalState, args: string[], env?: TerminalEnv): { lines: OutputLine[]; newRoot?: DirectoryNode } {
  const parsed = getopt('touch', args, TOUCH_SPEC);
  if ('status' in parsed) return { lines: parsed.lines };
  if (!parsed.operands.length) return { lines: [{ text: 'touch: missing file operand', type: 'error' }] };
  const noCreate = parsed.options.some((o) => o.key === 'c');
  const newRoot = deepCloneRoot(state.root);
  // Like GNU touch, a file that cannot be made does not stop the others.
  const errors: OutputLine[] = [];
  const fail = (text: string) => errors.push({ text: `touch: ${text}`, type: 'error' });

  for (const p of parsed.operands) {
    const resolved = resolvePath(state, p);
    // The root exists already and belongs to root: GNU touch run by a user says so.
    if (resolved.length === 0) { fail(`setting times of '${p}': Permission denied`); continue; }
    const parentPath = resolved.slice(0, -1);
    const name = resolved[resolved.length - 1];
    const parent = getNode(newRoot, parentPath) as DirectoryNode;
    if (env && closedOnTheWay(state, resolved, env)) { fail(`cannot touch '${p}': Permission denied`); continue; }
    if (parent?.type === 'directory' && parent.children[name]) {
      // The owner may always change the dates of their own file, read-only or not.
      if (env && parent.children[name].owner !== state.user && writeRefused(state, parent.children[name], env)) fail(`cannot touch '${p}': Permission denied`);
      continue;
    }
    if (noCreate) continue;
    if (!parent || parent.type !== 'directory') fail(`cannot touch '${p}': No such file or directory`);
    else if (p.endsWith('/')) fail(`setting times of '${p}': No such file or directory`);
    else if (env && writeRefused(state, parent, env)) fail(`cannot touch '${p}': Permission denied`);
    else parent.children[name] = makeFile('', newMode('-', state.umask));
  }
  return { lines: errors, newRoot };
}

/**
 * Reading a file someone else owns takes the read bit of the class you fall in
 * (group when you share it, otherwise others). Not checked without an env, on Windows
 * (ACLs are not simulated) or under sudo.
 */
/**
 * Text one command line may read and write, in characters. A line such as
 * `cat a a a a > b; cat b b b b > a` multiplies its files eightfold at each step:
 * without a limit INSIDE the line, a few hundred characters took about 1 GB in the
 * server replay (api/verify-lesson), where the state is only measured between lines.
 */
export const MAX_LINE_CHARS = 512 * 1024;
let charged = 0;
let lineDepth = 0;

class LineTooLarge extends Error {}

/** Commands one typed line may run in all: PowerShell functions that call each other multiply them. */
const MAX_COMMANDS = 5_000;
/** The same for a prompt, drawn again after every line. */
const MAX_PROMPT_COMMANDS = 50;
let commandLimit = MAX_COMMANDS;
let commandsRun = 0;
class TooManyCommands extends Error {}

/** Counts text read from or written to a file by the current line; stops the line past the limit. */
function charge(text: string): string {
  chargeSize(text.length);
  return text;
}
/** The same for text about to be made: `a` replaced by `aaaa`, again and again. */
function chargeSize(size: number): void {
  charged += size;
  if (charged > MAX_LINE_CHARS) throw new LineTooLarge();
}

/** Files and folders looked at by the listings and wildcards of the typed line: folders and their parents can be gone through again and again. */
const MAX_VISITS = 100_000;
let visits = 0;
function visit(count: number): void {
  visits += count + 1;
  if (visits > MAX_VISITS) throw new LineTooLarge();
}

/** The learner's account, or the one `sudo -u` plays, is in the group of this file. */
const sharesGroup = (state: TerminalState, node: FSNode, env: TerminalEnv): boolean =>
  node.group === state.user || (env === 'macos' ? node.group === 'staff' || macAccounts(state).groups.some((g) => g.name === node.group && g.members.includes(state.user)) : inGroup(state, state.user, node.group));

/** On Windows only an ordinary account is judged, and only on what is not its own. */
const keptOut = (state: TerminalState, node: FSNode): boolean => Boolean(state.standardAccount) && node.owner !== state.user;
function readRefused(state: TerminalState, node: FSNode, env?: TerminalEnv): boolean {
  if (!env || runningAsRoot || (env === 'windows' && !keptOut(state, node))) return false;
  // The owner is judged on the owner's bit alone: `chmod 000` shuts them out too.
  if (node.owner === state.user) return node.permissions[1] !== 'r';
  return (sharesGroup(state, node, env) ? node.permissions[4] : node.permissions[7]) !== 'r';
}

/** GNU's words for a short option it does not have. */
const invalidOption = (command: string, option: string): OutputLine[] => [
  { text: `${command}: invalid option -- '${option.charAt(1)}'`, type: 'error' },
  { text: `Try '${command} --help' for more information.`, type: 'error' },
];

function cmdCat(state: TerminalState, args: string[], env?: TerminalEnv): OutputLine[] {
  return runCat(args, undefined, readerFor(state, env ?? 'windows')).lines;
}

const MAX_ENV_VAR_LENGTH = 1024;

/** True while a bash script runs in the macOS terminal: its lines follow bash's rules, not zsh's. */
let inBashScript = false;

/** Whose rules apply (word splitting, wildcards, messages): on macOS zsh, except inside a bash script. */
const shellOf = (env: TerminalEnv): TerminalEnv => (env === 'macos' && inBashScript ? 'linux' : env);

/** Variables a command line expands: the session's, and PWD for the current folder. */
/** What `echo $PS1` shows before the learner changes it: Ubuntu's `~/.bashrc`, and zsh as macOS sets it up. */
const DEFAULT_PROMPTS: Record<TerminalEnv, Record<string, string>> = {
  linux: { PS1: '\\[\\e]0;${debian_chroot:+($debian_chroot)}\\u@\\h: \\w\\a\\]${debian_chroot:+($debian_chroot)}\\[\\033[01;32m\\]\\u@\\h\\[\\033[00m\\]:\\[\\033[01;34m\\]\\w\\[\\033[00m\\]\\$ ' },
  macos: { PS1: '%n@%m %1~ %# ', PROMPT: '%n@%m %1~ %# ' },
  windows: {},
};

function expansionVars(state: TerminalState, terminal: TerminalEnv): Expansion {
  const env = shellOf(terminal);
  const shown = varsForEnv(state.envVars, env);
  const pwd = env === 'windows' ? displayPathForEnv(state.cwd, env) : '/' + state.cwd.join('/');
  // bash expands wildcards against the files; PowerShell leaves them to each cmdlet.
  const glob = env === 'windows' ? undefined : (word: string, meta: boolean[]) => {
    const found = expandGlob(word, meta, state.cwd, (parts) => {
      const node = getNode(state.root, parts);
      if (node?.type === 'directory') visit(Object.keys(node.children).length + parts.length);
      return node?.type === 'directory'
        ? Object.entries(node.children).map(([name, child]) => ({ name, isDir: child.type === 'directory' }))
        : null;
    }, { mac: onMac() });
    // `[-f a.txt]`, without its spaces: zsh reads a pattern that is never closed, and gives the line up.
    if (env === 'macos' && !found.length && /^\[(?!\[?$)[^\]]*$/.test(word) && meta[0]) throw new NoMatchError(`bad pattern: ${word}`);
    // bash leaves a pattern that matches nothing as typed; zsh refuses the line (a lone `[` is the test command).
    if (!found.length && env === 'macos' && ([...word].some((c, i) => meta[i] && c !== '[') || /\[[^\]]+\]/.test(word))) {
      throw new NoMatchError(`no matches found: ${word}`);
    }
    return found;
  };
  const exitCode: Record<string, string> = env === 'windows' && state.psVars?.lastexitcode !== undefined ? { $lastexitcode: String(state.psVars.lastexitcode) } : {};
  const vars = { PWD: pwd, ...DEFAULT_PROMPTS[env], ...shown, ...state.shellVars, ...exitCode, '?': String(state.lastStatus ?? 0), ...(state.jobs?.bang && env !== 'windows' ? { '!': String(state.jobs.bang) } : {}) };
  return { vars, env, glob, run: (command) => runSubstitution(state, command, terminal) };
}

/** A variable value, cut at MAX_ENV_VAR_LENGTH so a huge variable cannot flood the terminal [H3]. */
function capValue(v: string): string {
  return v.length > MAX_ENV_VAR_LENGTH ? v.slice(0, MAX_ENV_VAR_LENGTH) + '…' : v;
}

/** The stored name of a PowerShell `$env:` variable, matched without regard to case. */
function envKey(vars: Record<string, string>, name: string): string {
  return Object.keys(vars).find((k) => k.toLowerCase() === name.toLowerCase()) ?? name;
}

/**
 * Variables are already expanded by parseArgs, which leaves `'$HOME'` literal
 * like the shell does. Each word is capped at MAX_ENV_VAR_LENGTH so a huge
 * variable cannot flood the terminal [H3].
 */
function cmdEcho(args: string[]): OutputLine[] {
  const text = args
    .map((a) => (a.length > MAX_ENV_VAR_LENGTH ? a.slice(0, MAX_ENV_VAR_LENGTH) + '…' : a))
    .join(' ');
  return [{ text, type: 'output' }];
}

/**
 * `rm -r` in a folder: what this account may not reach or remove stays, with one line each, and
 * keeps its parents (GNU coreutils 9.4, captured on 27 December 2026). True once it is empty.
 */
function emptyFolder(state: TerminalState, dir: DirectoryNode, shown: string, env: TerminalEnv, lines: OutputLine[], gone: (child: FSNode, path: string) => void): boolean {
  const names = Object.keys(dir.children);
  if (!names.length) return true;
  const refuse = (path: string) => { lines.push({ text: `rm: cannot remove '${path}': Permission denied`, type: 'error' }); return false; };
  if (readRefused(state, dir, env)) return refuse(shown);
  const shut = closedFolder(state, dir, env);
  const base = shown.replace(/\/+$/, '');
  for (const name of names) {
    const path = `${base}/${name}`;
    const child = dir.children[name];
    if (shut) { refuse(path); continue; }
    if (child.type === 'directory' && !emptyFolder(state, child, path, env, lines, gone)) continue;
    if (writeRefused(state, dir, env)) { refuse(path); continue; }
    delete dir.children[name];
    gone(child, path);
  }
  return !Object.keys(dir.children).length;
}

function cmdRm(state: TerminalState, args: string[], env?: TerminalEnv): { lines: OutputLine[]; newRoot?: DirectoryNode } {
  const parsed = getopt('rm', args, RM_SPEC);
  if ('status' in parsed) return { lines: parsed.lines };
  const paths = parsed.operands;
  const on = (keys: string) => parsed.options.some((o) => o.key.length === 1 && keys.includes(o.key));
  const recursive = on('rR');
  // `-f` ignores missing files and says nothing (`rm -f *.tmp` when there is none).
  const force = on('f');
  const verbose = on('v');

  if (!paths.length) return { lines: force ? [] : [{ text: 'rm: missing operand', type: 'error' }] };
  // GNU rm refuses to wipe the whole system (`rm -rf /`) unless forced explicitly.
  if (recursive && paths.some((p) => resolvePath(state, p).length === 0) && !parsed.options.some((o) => o.key === 'no-preserve-root')) {
    return { lines: [
      { text: "rm: it is dangerous to operate recursively on '/'", type: 'error' },
      { text: 'rm: use --no-preserve-root to override this failsafe', type: 'error' },
    ] };
  }

  // `rm -rf /` forced, or `sudo rm -rf /*`, which names everything under it.
  const targets = paths.map((p) => resolvePath(state, p));
  const wholeSystem = targets.some((t) => t.length === 0)
    || (runningAsRoot && Object.keys(state.root.children).every((name) => targets.some((t) => t.length === 1 && t[0] === name)));
  if (recursive && wholeSystem) {
    return { lines: [{ text: 'Sur une vraie machine, cette commande effacerait tout le système, sans retour possible. Ici, rien n\'est supprimé.', type: 'info' }] };
  }

  const newRoot = deepCloneRoot(state.root);
  // GNU rm reports each operand it cannot remove and still removes the others (`rm *`).
  const errors: OutputLine[] = [];
  let removed = false;
  const gone = (node: FSNode, path: string) => {
    removed = true;
    if (verbose) errors.push({ text: node.type === 'directory' ? `removed directory '${path}'` : `removed '${path}'`, type: 'output' });
  };

  for (const p of paths) {
    const resolved = resolvePath(state, p);
    const parentPath = resolved.slice(0, -1);
    const name = resolved[resolved.length - 1];
    const parent = getNode(newRoot, parentPath) as DirectoryNode;

    // Without the `x` of a folder, rm does not even know whether the file exists: `-f` says so too.
    if (env && closedOnTheWay(state, resolved, env)) {
      errors.push({ text: `rm: cannot remove '${p}': Permission denied`, type: 'error' });
      continue;
    }
    if (!parent || parent.type !== 'directory' || !parent.children[name]) {
      if (!force) errors.push({ text: `rm: cannot remove '${p}': No such file or directory`, type: 'error' });
      continue;
    }
    const target = parent.children[name];
    if (target.type === 'directory' && !recursive) {
      // `-d` removes an empty folder, like rmdir.
      const why = !on('d') ? 'Is a directory' : Object.keys(target.children).length ? 'Directory not empty' : undefined;
      if (why) {
        errors.push({ text: `rm: cannot remove '${p}': ${why}`, type: 'error' });
        continue;
      }
    }
    if (target.type === 'directory' && !emptyFolder(state, target, p, env ?? 'windows', errors, gone)) continue;
    // Removing an entry writes to its folder: someone else's folder needs its write bit.
    if (env && writeRefused(state, parent, env)) {
      errors.push({ text: `rm: cannot remove '${p}': Permission denied`, type: 'error' });
      continue;
    }
    delete parent.children[name];
    gone(target, p);
  }
  if (on('iI') && !force && removed) {
    errors.push({ text: "(Un vrai rm -i pose une question avant chaque suppression. Ici, la question n'est posée que pour des fichiers, avec rm -i seul sur la ligne : cette fois, rm a supprimé sans demander.)", type: 'info' });
  }
  return { lines: errors, newRoot };
}

// ─── cp / mv ──────────────────────────────────────────────────────────────────
// GNU coreutils semantics: when the destination is an existing directory, each
// source goes INSIDE it (`mv notes.txt .`, `cp -r docs backup/`); several
// sources need a directory destination; a directory never lands inside itself.

type TransferResult = { lines: OutputLine[]; newRoot?: DirectoryNode; newCwd?: string[] };

const TRANSFER_LONG_OPTIONS: Record<string, string> = {
  '--recursive': 'r', '--verbose': 'v', '--no-clobber': 'n', '--interactive': 'i', '--force': 'f', '--archive': 'a',
};

function isInside(inner: string[], outer: string[]): boolean {
  return inner.length > outer.length && outer.every((seg, i) => inner[i] === seg);
}

interface Merge { noClobber: boolean; keepsMode: boolean; force: boolean; refuse: (existing: FSNode, shown: string) => boolean }
/**
 * Moves every entry of `made` (a copy ready to be placed) into `dst`, merging
 * sub-directories like `cp -r` does. A file already there keeps its owner and its
 * rights; one that cannot be written stops the copy, unless `-f` replaces it.
 * With `noClobber` (`-n` / `-i`), files already there are kept, at any depth.
 */
function mergeDirInto(dst: DirectoryNode, made: DirectoryNode, shown: string, how: Merge): void {
  for (const [typed, child] of Object.entries(made.children)) {
    const [name] = ignoresCase() ? existingCase(dst, [typed]) : [typed];
    const existing = dst.children[name];
    const at = `${shown.replace(/\/$/, '')}/${name}`;
    if (!existing) dst.children[name] = child;
    else if (existing.type === 'directory' && child.type === 'directory') mergeDirInto(existing, child, at, how);
    else if (existing.type !== child.type || how.noClobber) continue;
    else if (how.refuse(existing, at)) { if (how.force) dst.children[name] = child; }
    else dst.children[name] = placed(existing, child, how.keepsMode);
  }
}
/** An existing file only gets the new text: its owner and its rights stay (GNU cp, 27 December 2026; Copy-Item too). */
const placed = (existing: FSNode | undefined, made: FSNode, keepsMode: boolean): FSNode =>
  (existing?.type === 'file' && made.type === 'file' && !keepsMode ? { ...existing, content: made.content, size: made.size } : made);

/** Takes out of a copy what the learner may not read (captured with GNU cp 9.4, 27 December 2026). */
function dropUnreadable(state: TerminalState, dir: DirectoryNode, shown: string, env: TerminalEnv, refuse: (gnu: string, bsd: string) => void): void {
  for (const [name, child] of Object.entries(dir.children)) {
    const at = `${shown.replace(/\/$/, '')}/${name}`;
    if (readRefused(state, child, env)) {
      refuse(child.type === 'directory' ? `cannot access '${at}'` : `cannot open '${at}' for reading`, at);
      if (child.type === 'directory') child.children = childMap([]); else delete dir.children[name];
    } else if (child.type === 'directory') dropUnreadable(state, child, at, env, refuse);
  }
}

/** `env`: refuses to write in (or, for mv, take from) a folder of another account; not checked without it. */
function transfer(cmd: 'cp' | 'mv', state: TerminalState, args: string[], env?: TerminalEnv): TransferResult {
  const err = (text: string): OutputLine => ({ text: `${cmd}: ${text}`, type: 'error' });
  const flags = new Set<string>();
  const paths: string[] = [];
  let endOfOptions = false;
  for (const a of args) {
    if (!endOfOptions && a === '--') { endOfOptions = true; continue; }
    if (!endOfOptions && a.startsWith('--')) {
      const short = TRANSFER_LONG_OPTIONS[a];
      if (!short || (cmd === 'mv' && /[ra]/.test(short))) {
        return { lines: [err(`unrecognized option '${a}'`), { text: `Try '${cmd} --help' for more information.`, type: 'error' }] };
      }
      flags.add(short);
      continue;
    }
    if (!endOfOptions && a.startsWith('-') && a.length > 1) {
      for (const f of a.slice(1)) {
        if (!(cmd === 'cp' ? 'rRavinfp' : 'vinf').includes(f)) {
          return { lines: [err(`invalid option -- '${f}'`), { text: `Try '${cmd} --help' for more information.`, type: 'error' }] };
        }
        flags.add(f);
      }
      continue;
    }
    paths.push(a);
  }
  if (paths.length === 0) return { lines: [err('missing file operand')] };
  if (paths.length === 1) return { lines: [err(`missing destination file operand after '${paths[0]}'`)] };

  const recursive = cmd === 'mv' || flags.has('r') || flags.has('R') || flags.has('a');
  // -f overrides an earlier -i / -n, as in coreutils when it comes last; kept simple: -f wins.
  const noClobber = !flags.has('f') && (flags.has('n') || flags.has('i'));
  const keepsMode = flags.has('p') || flags.has('a');
  const dst = paths[paths.length - 1];
  const sources = paths.slice(0, -1);
  const newRoot = deepCloneRoot(state.root);
  const dstPath = resolvePath(state, dst);
  // `mv projets Projets` only changes the case of the name, where the disk ignores it (Apple's mv.c has a case for it).
  const typedDst = resolveSegments(state, windowsPaths ? fromWindowsPath(dst) : dst);
  if (cmd === 'mv' && ignoresCase() && sources.length === 1 && typedDst.length > 0
    && typedDst[typedDst.length - 1] !== dstPath[dstPath.length - 1]
    && resolvePath(state, sources[0]).join('/') === dstPath.join('/')) {
    const folder = getNode(newRoot, dstPath.slice(0, -1));
    if (folder?.type === 'directory' && !(env && writeRefused(state, folder, env))) {
      const before = dstPath[dstPath.length - 1];
      const after = typedDst[typedDst.length - 1];
      // Move-Item renames a file this way, not a folder.
      if (windowsPaths && folder.children[before].type === 'directory') return { lines: [err('Source and destination path must be different.')] };
      folder.children = childMap(Object.entries(folder.children).map(([name, child]) => [name === before ? after : name, child]));
      const inside = dstPath.every((seg, i) => state.cwd[i] === seg);
      return { lines: [], newRoot, newCwd: inside ? [...dstPath.slice(0, -1), after, ...state.cwd.slice(dstPath.length)] : undefined };
    }
  }
  const intoDir = getNode(newRoot, dstPath)?.type === 'directory';
  if (sources.length > 1 && !intoDir) return { lines: [err(`target '${dst}' is not a directory`)] };

  const lines: OutputLine[] = [];
  let changed = false;
  let newCwd: string[] | undefined;
  // On Windows a read-only file of one's own stops the copy; the file of another account, only when this one is not an administrator.
  const locked = (node: FSNode): boolean => writeRefused(state, node, windowsPaths && node.owner !== state.user ? 'windows' : 'linux');
  /** A copy belongs to whoever made it, and holds what they could read. */
  const copyOf = (srcNode: FSNode, src: string): FSNode => {
    const copy = cloneFSNode(srcNode, { n: 0 });
    if (env && copy.type === 'directory') {
      // What a closed folder holds cannot be reached: the copy starts empty.
      if (closedFolder(state, srcNode, env)) {
        for (const inside of Object.keys(copy.children).sort(compareNames)) lines.push(err(`cannot stat '${src.replace(/\/$/, '')}/${inside}': Permission denied`));
        copy.children = childMap([]);
      }
      dropUnreadable(state, copy, src, env, (gnu, bsd) => lines.push(err(`${env === 'macos' ? bsd : gnu}: Permission denied`)));
    }
    return withoutAcl(giveTo(keepsMode ? copy : withMask(copy, state.umask), runningAsRoot ? 'root' : state.user));
  };
  for (const src of sources) {
    const srcPath = resolvePath(state, src);
    const typedName = src.replace(/\/+$/, '').split('/').pop() ?? src;
    const isDotName = typedName === '.' || typedName === '..' || srcPath.length === 0;
    const srcNode = getNode(newRoot, srcPath);
    if (env && closedOnTheWay(state, srcPath, env)) { lines.push(err(`cannot stat '${src}': Permission denied`)); continue; }
    if (!srcNode) { lines.push(err(`cannot stat '${src}': No such file or directory`)); continue; }
    if (srcNode.type === 'directory' && !recursive) { lines.push(err(`-r not specified; omitting directory '${src}'`)); continue; }
    if (cmd === 'cp' && srcNode.type === 'file' && env && readRefused(state, srcNode, env)) {
      lines.push(err(env === 'macos' ? `${src}: Permission denied` : `cannot open '${src}' for reading: Permission denied`));
      continue;
    }

    // `cp -r . dir` copies the contents of `.` into `dir`; `mv .` is refused by the kernel.
    const name = srcPath[srcPath.length - 1];
    const inDir = [...dstPath, name];
    // Where the disk ignores case, `Notes.txt` moved next to `notes.txt` takes its place.
    const targetPath = intoDir && !isDotName ? (ignoresCase() ? existingCase(newRoot, inDir) : inDir) : dstPath;
    const shown = intoDir && !isDotName ? `${dst.replace(/\/+$/, '')}/${name}` : dst;
    if (cmd === 'mv' && isDotName) { lines.push(err(`cannot move '${src}' to '${shown}': Device or resource busy`)); continue; }
    if (targetPath.join('/') === srcPath.join('/')) { lines.push(err(`'${src}' and '${shown}' are the same file`)); continue; }
    if (srcNode.type === 'directory' && isInside(targetPath, srcPath)) {
      lines.push(err(cmd === 'mv'
        ? `cannot move '${src}' to a subdirectory of itself, '${shown}'`
        : `cannot copy a directory, '${src}', into itself, '${shown}'`));
      continue;
    }
    if (env && closedOnTheWay(state, targetPath, env)) { lines.push(err(`cannot stat '${shown}': Permission denied`)); continue; }
    const parent = getNode(newRoot, targetPath.slice(0, -1));
    // A folder may take a name typed with a slash (`mv docs archives/`).
    const trailingSlashOnFile = !intoDir && dst.endsWith('/') && srcNode.type === 'file';
    // `dir/` names a directory: an existing file there cannot be one; a missing
    // one is not created by mv, and cp says the file it would create is no folder.
    if (trailingSlashOnFile && parent?.type === 'directory' && parent.children[targetPath[targetPath.length - 1]]) {
      lines.push(err(`failed to access '${dst}': Not a directory`));
      continue;
    }
    if (!parent || parent.type !== 'directory' || trailingSlashOnFile) {
      const reason = trailingSlashOnFile && parent && (cmd === 'cp' || env === 'linux') ? 'Not a directory' : 'No such file or directory';
      lines.push(err(cmd === 'mv'
        ? `cannot move '${src}' to '${shown}': ${reason}`
        : `cannot create ${srcNode.type === 'directory' ? 'directory' : 'regular file'} '${shown}': ${reason}`));
      continue;
    }

    const targetName = targetPath[targetPath.length - 1];
    const existing = targetPath.length ? parent.children[targetName] : newRoot;
    // Creating an entry, or taking one away (mv), needs the write bit of its folder.
    const srcFolder = getNode(state.root, srcPath.slice(0, -1));
    const dstFolder = getNode(state.root, targetPath.slice(0, -1));
    if (env && ((!existing && writeRefused(state, dstFolder, env)) || (cmd === 'mv' && writeRefused(state, srcFolder, env)))) {
      lines.push(err(cmd === 'mv'
        ? `cannot move '${src}' to '${shown}': Permission denied`
        : `cannot create ${srcNode.type === 'directory' ? 'directory' : 'regular file'} '${shown}': Permission denied`));
      continue;
    }
    if (existing) {
      if (noClobber && !(cmd === 'cp' && existing.type === 'directory' && srcNode.type === 'directory')) {
        if (flags.has('i')) {
          lines.push({ text: `${cmd}: overwrite '${shown}'? n`, type: 'output' });
          lines.push({ text: '(simulateur : la réponse est « n », rien n\'est écrasé)', type: 'info' });
        }
        continue;
      }
      if (cmd === 'cp' && existing.type === 'file' && locked(existing) && !flags.has('f')) {
        lines.push(err(`cannot create regular file '${shown}': Permission denied`));
        continue;
      }
      if (existing.type === 'directory' && srcNode.type === 'file') { lines.push(err(`cannot overwrite directory '${shown}' with non-directory`)); continue; }
      if (existing.type === 'file' && srcNode.type === 'directory') { lines.push(err(`cannot overwrite non-directory '${shown}' with directory '${src}'`)); continue; }
      if (existing.type === 'directory' && srcNode.type === 'directory') {
        if (cmd === 'mv' && Object.keys(existing.children).length) {
          lines.push(err(`cannot move '${src}' to '${shown}': Directory not empty`));
          continue;
        }
        if (cmd === 'cp') {
          mergeDirInto(existing, copyOf(srcNode, src) as DirectoryNode, shown, {
            noClobber, keepsMode, force: flags.has('f'),
            refuse: (node, path) => {
              if (locked(node) && !flags.has('f')) lines.push(err(`cannot create regular file '${path}': Permission denied`));
              return locked(node);
            },
          });
          changed = true;
          if (flags.has('v')) lines.push({ text: `'${src}' -> '${shown}'`, type: 'output' });
          continue;
        }
      }
    }

    if (cmd === 'mv') {
      const srcParent = getNode(newRoot, srcPath.slice(0, -1)) as DirectoryNode;
      delete srcParent.children[name];
      parent.children[targetName] = srcNode;
      // Moving the directory you stand in (or one of its parents) takes you along.
      const cwd = newCwd ?? state.cwd;
      if (cwd.length >= srcPath.length && srcPath.every((seg, i) => cwd[i] === seg)) {
        newCwd = [...targetPath, ...cwd.slice(srcPath.length)];
      }
      if (flags.has('v')) lines.push({ text: `renamed '${src}' -> '${shown}'`, type: 'output' });
    } else {
      parent.children[targetName] = placed(existing && locked(existing) ? undefined : existing, copyOf(srcNode, src), keepsMode);
      if (flags.has('v')) lines.push({ text: `'${src}' -> '${shown}'`, type: 'output' });
    }
    changed = true;
  }
  return { lines, newRoot: changed ? newRoot : undefined, newCwd };
}

function cmdCp(state: TerminalState, args: string[], env?: TerminalEnv): TransferResult {
  return transfer('cp', state, args, env);
}

function cmdMv(state: TerminalState, args: string[], env?: TerminalEnv): TransferResult {
  return transfer('mv', state, args, env);
}

/** The files `grep` searches: a folder given with -r expands to its files, depth first in name order. */
function grepFiles(state: TerminalState, env?: TerminalEnv): GrepFiles {
  return (paths, recursive) => {
    const targets: { name: string; content: string }[] = [];
    const errors: OutputLine[] = [];
    const walk = (dir: DirectoryNode, shown: string) => {
      const denied = (name: string) => errors.push({ text: `grep: ${name}: Permission denied`, type: 'error' });
      if (readRefused(state, dir, env)) { denied(shown); return; }
      const shut = env !== undefined && closedFolder(state, dir, env);
      for (const [name, child] of Object.entries(dir.children).sort(([a], [b]) => a.localeCompare(b))) {
        const childName = `${shown.replace(/\/$/, '')}/${name}`;
        if (shut) denied(childName);
        else if (child.type === 'directory') walk(child, childName);
        else if (readRefused(state, child, env)) errors.push({ text: `grep: ${childName}: Permission denied`, type: 'error' });
        else targets.push({ name: childName, content: charge(child.content) });
      }
    };
    for (const p of paths) {
      const node = getNode(state.root, resolvePath(state, p));
      if (env && closedOnTheWay(state, resolvePath(state, p), env)) errors.push({ text: `grep: ${p}: Permission denied`, type: 'error' });
      else if (!node) errors.push({ text: `grep: ${p}: No such file or directory`, type: 'error' });
      else if (node.type === 'file' && readRefused(state, node, env)) errors.push({ text: `grep: ${p}: Permission denied`, type: 'error' });
      else if (node.type === 'file') targets.push({ name: p, content: charge(node.content) });
      else if (recursive) walk(node, p);
      else errors.push({ text: `grep: ${p}: Is a directory`, type: 'error' });
    }
    return { targets, errors };
  };
}

function cmdGrep(state: TerminalState, args: string[], env: TerminalEnv, stdin?: string, dialect?: GrepDialect): { lines: OutputLine[]; status?: number } {
  return runGrep({ args, stdin, files: grepFiles(state, env), env, dialect });
}


/**
 * What `wc` counts. The simulator stores text without its final newline; a real
 * file (and a real pipe) ends with one, and `wc -c` counts bytes, not characters.
 */
function textCounts(text: string): { lines: number; words: number; bytes: number } {
  if (text === '') return { lines: 0, words: 0, bytes: 0 };
  return {
    lines: text.split('\n').length,
    words: text.split(/\s+/).filter(Boolean).length,
    bytes: fileBytes(text),
  };
}

function cmdWc(state: TerminalState, args: string[]): OutputLine[] {
  const flags = args.filter((a) => a.startsWith('-'));
  const paths = args.filter((a) => !a.startsWith('-'));
  if (!paths.length) return [{ text: 'wc: missing file operand', type: 'error' }];

  const lines: OutputLine[] = [];
  for (const p of paths) {
    const node = getNode(state.root, resolvePath(state, p));
    if (!node) { lines.push({ text: `wc: ${p}: No such file or directory`, type: 'error' }); continue; }
    if (node.type === 'directory') { lines.push({ text: `wc: ${p}: Is a directory`, type: 'error' }); continue; }
    const { lines: lc, words: wc, bytes: cc } = textCounts(node.content);
    if (flags.some((f) => f.includes('l'))) lines.push({ text: ` ${lc} ${p}`, type: 'output' });
    else if (flags.some((f) => f.includes('w'))) lines.push({ text: ` ${wc} ${p}`, type: 'output' });
    else if (flags.some((f) => f.includes('c'))) lines.push({ text: ` ${cc} ${p}`, type: 'output' });
    else lines.push({ text: ` ${lc} ${wc} ${cc} ${p}`, type: 'output' });
  }
  return lines;
}

function cmdChmod(state: TerminalState, rawArgs: string[], env: TerminalEnv): { lines: OutputLine[]; newRoot?: DirectoryNode; failed?: boolean } {
  // `-R`, `-v`, `-c`, `-f` come before the mode; `-x`, `-w`… are modes. A Mac has no `-c`.
  const isMac = env === 'macos';
  const LONG: Record<string, string> = { '--recursive': 'R', '--verbose': 'v', '--changes': 'c', '--silent': 'f', '--quiet': 'f' };
  const isOption = (a: string) => (isMac ? /^-[Rvf]+$/.test(a) : /^-[Rvcf]+$/.test(a) || LONG[a] !== undefined);
  const options = (rawArgs.includes('--') ? rawArgs.slice(0, rawArgs.indexOf('--')) : rawArgs).filter(isOption).map((a) => LONG[a] ?? a).join('');
  const [recursive, silent] = [options.includes('R'), options.includes('f')];
  // GNU keeps the last of -v and -c.
  const report = /[vc](?!.*[vc])/.exec(options)?.[0];
  const ends = rawArgs.indexOf('--');
  const args = rawArgs.filter((a, i) => i !== ends && ((ends >= 0 && i > ends) || !isOption(a)));
  const usage = (text: string): OutputLine[] => [{ text, type: 'error' }, { text: "Try 'chmod --help' for more information.", type: 'error' }];
  const macUsage: OutputLine[] = [{ text: 'usage: chmod [-fhv] [-R [-H | -L | -P]] mode file ...', type: 'error' }];
  const unknown = isMac ? undefined : (ends < 0 ? rawArgs : rawArgs.slice(0, ends)).find((a) => /^-./.test(a) && !isOption(a) && !/^-[rwxXst,ugoa=+-]+$/.test(a.replace(/^--/, '?')));
  if (unknown) return { lines: usage(unknown.startsWith('--') ? `chmod: unrecognized option '${unknown}'` : `chmod: invalid option -- '${/[^-RvcfrwxXstugoa]/.exec(unknown)?.[0] ?? unknown[1]}'`) };
  if (args.length === 0) return { lines: isMac ? macUsage : usage('chmod: missing operand') };
  const [mode, ...files] = args;
  if (isMac && files.length === 0) return { lines: macUsage };
  if (!applyChmod('-rw-r--r--', mode)) return { lines: isMac ? [{ text: `chmod: Invalid file mode: ${mode}`, type: 'error' }] : usage(`chmod: invalid mode: ‘${mode}’`) };
  if (files.length === 0) return { lines: usage(`chmod: missing operand after ‘${mode}’`) };
  const newRoot = deepCloneRoot(state.root);
  // Every file gets the mode (`chmod +x Documents/*`); a missing one is reported and skipped.
  // A real chmod prints nothing when it succeeds, unless it is asked to.
  const lines: OutputLine[] = [];
  let failed = false;
  const refuse = (text: string) => { failed = true; if (!silent) lines.push({ text, type: 'error' }); };
  const say = (text: string) => lines.push({ text, type: 'output' });
  const unreached = (shown: string, onMac: string, gnu: string) => { refuse(isMac ? onMac : gnu); if (report === 'v' && !isMac) say(`'${shown}' could not be accessed`); };
  const digits = (perm: string) => `${modeOf(perm).toString(8).padStart(4, '0')} (${perm.slice(1)})`;
  const apply = (node: FSNode, shown: string) => {
    const inside = () => {
      if (!recursive || node.type !== 'directory') return;
      // The mode just given may close the folder to its own owner: nothing inside changes then
      // (`chmod -R 644 folder`, captured on 26 December 2026).
      if (readRefused(state, node, env)) return unreached(shown, `chmod: ${shown}: Permission denied`, `chmod: cannot read directory '${shown}': Permission denied`);
      const closed = rightRefused(state, node, env, 'x');
      for (const [name, child] of Object.entries(node.children)) {
        const path = `${shown.replace(/\/$/, '')}/${name}`;
        if (closed) unreached(path, `chmod: ${path}: Permission denied`, `chmod: cannot access '${path}': Permission denied`); else apply(child, path);
      }
    };
    // A Mac changes a folder after what it holds.
    if (isMac) inside();
    const before = node.permissions;
    // Only the owner (or root) changes the mode of a file.
    if (ownedByOther(state, node, env)) {
      refuse(isMac ? `chmod: Unable to change file mode on ${shown}: Operation not permitted` : `chmod: changing permissions of '${shown}': Operation not permitted`);
      const wanted = applyChmod(before, mode, state.umask);
      if (report === 'v' && !isMac && wanted) say(`failed to change mode of '${shown}' from ${digits(before)} to ${digits(wanted.perm)}`);
    } else {
      const result = applyChmod(before, mode, state.umask);
      if (!result) return;
      node.permissions = result.perm;
      const changed = result.perm !== before;
      if (isMac && report && changed) say(shown);
      if (!isMac && report && (changed || report === 'v')) say(changed ? `mode of '${shown}' changed from ${digits(before)} to ${digits(result.perm)}` : `mode of '${shown}' retained as ${digits(before)}`);
      // GNU chmod warns when the umask kept a bit (`chmod -w` leaves group and others' w).
      if (result.umaskWarning && !isMac) { failed = true; lines.push({ text: `chmod: ${shown}: ${result.umaskWarning}`, type: 'error' }); }
    }
    if (!isMac) inside();
  };
  for (const filePath of files) {
    const node = getNode(newRoot, resolvePath(state, filePath));
    const shut = closedOnTheWay(state, resolvePath(state, filePath), env);
    if (node && !shut) { apply(node, filePath); continue; }
    const why = shut ? 'Permission denied' : 'No such file or directory';
    unreached(filePath, `chmod: ${filePath}: ${why}`, `chmod: cannot access '${filePath}': ${why}`);
  }
  return { lines, newRoot, failed };
}

// ─── Environment Variable Commands ───────────────────────────────────────────

// cmdExport, cmdEnv, cmdPrintenv, cmdSource → moved to ./commands/env.ts

// ─── Module 5/6 Commands ─────────────────────────────────────────────────────

/** Accounts and groups of the simulated machine (the lessons use alice and devs). */
const KNOWN_USERS = new Set(['root', 'alice', 'www-data', 'nobody']);
/** An account the machine of the lesson declares in /etc/passwd. */
const declaredUser = (root: DirectoryNode, name: string): boolean => {
  const passwd = getNode(root, ['etc', 'passwd']);
  return passwd?.type === 'file' && passwd.content.split('\n').some((l) => l.split(':')[0] === name);
};
const declaredGroup = (state: TerminalState, name: string): boolean => groupsOf(state).some((g) => g.name === name);
const KNOWN_GROUPS = new Set(['root', 'devs', 'www-data', 'staff', 'sudo', 'nogroup']);
/** Groups only one system has: root's group is `wheel` on macOS, `shadow` guards the password file on Linux. */
const systemGroups = (env: TerminalEnv) => (env === 'macos' ? ['wheel'] : ['shadow']);
const knownGroup = (name: string, env: TerminalEnv) => KNOWN_GROUPS.has(name) || systemGroups(env).includes(name);

/**
 * `chown [-R] [user][:group] file…` and `chgrp [-R] group file…`.
 *
 * The owner and the group really change (`ls -l` shows them). As on a real
 * system, only root gives a file to another user, and a user only sets a group
 * of their own on a file they own. Success prints nothing. Messages of GNU
 * coreutils 9 (captured on 14 December 2026); macOS uses the BSD wording.
 */
function cmdChown(tool: 'chown' | 'chgrp', rawArgs: string[], state: TerminalState, env: TerminalEnv): { lines: OutputLine[]; newRoot?: DirectoryNode } {
  const bsd = env === 'macos';
  const fail = (text: string): OutputLine => ({ text, type: 'error' });
  const bsdUsage = `usage: ${tool} [-R] ${tool === 'chown' ? 'owner[:group]' : 'group'} file ...`;
  const usage = (text: string): OutputLine[] => (bsd ? [fail(bsdUsage)] : [fail(text), fail(`Try '${tool} --help' for more information.`)]);
  const options = rawArgs.filter((a) => /^-[A-Za-z]/.test(a) || a.startsWith('--'));
  for (const option of options) {
    if (option === '--recursive') continue;
    const unknown = option.startsWith('--') ? option : [...option.slice(1)].find((f) => !'Rvcfh'.includes(f));
    if (unknown) return { lines: usage(option.startsWith('--') ? `${tool}: unrecognized option '${option}'` : `${tool}: invalid option -- '${unknown}'`) };
  }
  const recursive = options.some((a) => a === '--recursive' || a.includes('R'));
  const args = rawArgs.filter((a) => !options.includes(a));
  if (!args.length) return { lines: usage(`${tool}: missing operand`) };
  const [spec, ...files] = args;
  if (!files.length) return { lines: usage(`${tool}: missing operand after '${spec}'`) };

  const sep = spec.indexOf(':');
  const user = tool === 'chgrp' ? '' : sep === -1 ? spec : spec.slice(0, sep);
  // `chown www-data: file`: a colon and nothing after it also gives the file to the main group of that account.
  const group = tool === 'chgrp' ? spec : sep === -1 ? '' : spec.slice(sep + 1) || user;
  if (user && user !== state.user && !KNOWN_USERS.has(user) && !declaredUser(state.root, user) && !(bsd && macAccounts(state).users.some((u) => u.name === user))) {
    return { lines: [fail(bsd ? `chown: ${user}: illegal user name` : `chown: invalid user: '${spec}'`)] };
  }
  if (group && group !== state.user && !knownGroup(group, bsd ? 'macos' : 'linux') && !spec.endsWith(':') && !declaredUser(state.root, group) && !(bsd ? macAccounts(state).groups.some((g) => g.name === group) : declaredGroup(state, group))) {
    return { lines: [fail(bsd ? `${tool}: ${group}: illegal group name` : `${tool}: invalid group: '${spec}'`)] };
  }

  const newRoot = deepCloneRoot(state.root);
  const lines: OutputLine[] = [];
  // GNU says "ownership" as soon as an owner is named, "group" for `:group` and chgrp.
  const what = user ? 'ownership' : 'group';
  const apply = (node: FSNode, shown: string) => {
    // Like GNU chown -R: what a directory contains first, then the directory, one message per refusal.
    if (recursive && node.type === 'directory') {
      for (const [name, child] of Object.entries(node.children)) apply(child, `${shown.replace(/\/$/, '')}/${name}`);
    }
    const ownerChanges = Boolean(user) && node.owner !== user;
    const groupChanges = Boolean(group) && node.group !== group;
    // Without root: no gift of a file to someone else, and only the owner sets one of their own groups.
    const allowed = runningAsRoot || (!ownerChanges && (!groupChanges || (node.owner === state.user && sharesGroup(state, { ...node, group }, env))));
    if (!allowed) {
      lines.push(fail(bsd ? `${tool}: ${shown}: Operation not permitted` : `${tool}: changing ${what} of '${shown}': Operation not permitted`));
      return;
    }
    if (user) node.owner = user;
    if (group) node.group = group;
  };
  for (const filePath of files) {
    const node = getNode(newRoot, resolvePath(state, filePath));
    if (!node) lines.push(fail(bsd ? `${tool}: ${filePath}: No such file or directory` : `${tool}: cannot access '${filePath}': No such file or directory`));
    else apply(node, filePath);
  }
  return { lines, newRoot };
}

/** macOS asks with one word and shows nothing while you type; sudo on Linux names the account. */
const sudoPrompt = (user: string, env: TerminalEnv): string => (env === 'macos' ? 'Password:' : `[sudo] password for ${user}: ****`);

function cmdSudo(args: string[], state: TerminalState, env: TerminalEnv, piped?: { text: string; stdin: string }): CommandOutput {
  if (args.length === 0) {
    return { lines: [{ text: 'usage: sudo command [args...]', type: 'error' }], newState: state };
  }
  // An option of sudo itself, never the name of a command: no password for its help.
  if (env !== 'windows' && ['--help', '-h'].includes(args[0])) return runLine(state, 'man sudo', env);
  if (env !== 'windows' && args.join(' ') === '-k') return { lines: [], newState: { ...state, sudoAuthenticated: false } };
  if (env !== 'windows' && args[0].startsWith('-') && !['-i', '-s', '-u', '-l'].includes(args[0])) {
    return { lines: [{ text: `L'option ${args[0]} de sudo n'est pas simulée dans ce terminal d'entraînement.`, type: 'info' }], newState: state };
  }
  // Captured with sudo 1.9.15p5 on an account outside the sudo group, 27 December 2026.
  if (state.standardAccount) {
    const refusal = args[0] === '-l' ? `Sorry, user ${state.user} may not run sudo on ${state.hostname}.` : `${state.user} is not in the sudoers file.`;
    return { lines: [{ text: sudoPrompt(state.user, env), type: 'info' }, { text: refusal, type: 'error' }], newState: state, status: 1 };
  }
  // The first sudo of a session asks for the password; later ones reuse it (sudo's credential cache).
  const result = cmdSudoRun(args, state, env, piped);
  if (state.sudoAuthenticated) return result;
  return {
    ...result,
    lines: [{ text: sudoPrompt(state.user, env), type: 'info' }, ...result.lines],
    newState: { ...result.newState, sudoAuthenticated: true },
  };
}

/** `sudo -u lea cat f`: one command under the name of another account, with that account's rights only. */
function runAsAccount(name: string, args: string[], state: TerminalState, env: TerminalEnv): CommandOutput {
  const home = env === 'macos'
    ? macAccounts(state).users.some((u) => u.name === name) && `/Users/${name}`
    : accountsOf(state).find((a) => a.name === name)?.home;
  if (!home) {
    return { lines: [{ text: `sudo: unknown user ${name}`, type: 'error' }, { text: 'sudo: error initializing audit plugin sudoers_audit', type: 'error' }], newState: state, status: 1 };
  }
  const wasRoot = runningAsRoot;
  runningAsRoot = false;
  try {
    const result = runAs(name, () => runLine({ ...state, user: name, aliases: undefined, envVars: { ...state.envVars, HOME: home, USER: name } }, args.map(shellQuote).join(' '), env));
    return { ...result, newState: { ...result.newState, user: state.user, aliases: state.aliases, envVars: state.envVars, cwd: state.cwd } };
  } finally {
    runningAsRoot = wasRoot;
  }
}

function cmdSudoRun(args: string[], state: TerminalState, env: TerminalEnv, piped?: { text: string; stdin: string }): CommandOutput {
  if (args[0] === '-i' || args[0] === '-s' || args[0] === 'su') {
    // No root session here: announcing one while the prompt stays the learner's misleads.
    return { lines: [{ text: `Ce terminal n'ouvre pas de session root. Sur une vraie machine, l'invite deviendrait root@${state.hostname}:~# ; ici, tapez sudo devant chaque commande qui en a besoin.`, type: 'info' }], newState: state };
  }
  if (args[0] === '-u') {
    // `sudo -u root cmd` is `sudo cmd`; other accounts are not played.
    if (args[1] === 'root' && args.length > 2) return cmdSudoRun(args.slice(2), state, env, piped && { ...piped, text: piped.text.replace(/^-u\s+(["']?)root\1\s+/, '') });
    if (env !== 'windows' && args.length > 2) return runAsAccount(args[1], args.slice(2), state, env);
    return { lines: [{ text: 'Seul `sudo -u root` est simulé ici : ce terminal ne change pas d\'utilisateur.', type: 'info' }], newState: state };
  }
  if (args[0] === '-l') {
    // sudo 1.9.15p5 with Ubuntu 24.04's /etc/sudoers, for a member of the sudo group
    // (captured 20 December 2026). macOS ships other Defaults: not checked, same text shown.
    return { lines: [
      `Matching Defaults entries for ${state.user} on ${state.hostname}:`,
      '    env_reset, mail_badpass,',
      '    secure_path=/usr/local/sbin\\:/usr/local/bin\\:/usr/sbin\\:/usr/bin\\:/sbin\\:/bin\\:/snap/bin,',
      '    use_pty',
      '',
      `User ${state.user} may run the following commands on ${state.hostname}:`,
      '    (ALL : ALL) ALL',
    ].map((text) => ({ text, type: 'output' as const })), newState: state };
  }
  // Run the command as root — just delegate but mark it as sudo
  // Run the command as root. runLine, not processCommand: the history already
  // holds `sudo …`, the inner command must not be recorded a second time.
  const wasRoot = runningAsRoot;
  runningAsRoot = true;
  try {
    // sudo starts a program: the shell's aliases are not looked up after it.
    const bare = { ...state, aliases: undefined };
    // `echo x | sudo tee f`: the command behind sudo reads the pipe.
    const result = piped ? runFilter(bare, piped.text, piped.stdin, env) : runLine(bare, args.map(shellQuote).join(' '), env);
    // root's crontab is not the learner's: `sudo crontab -r` leaves theirs.
    result.newState = { ...result.newState, aliases: state.aliases, crontabRemoved: state.crontabRemoved };
    // The tools that make accounts say themselves who owns the new home folder.
    return result.newState.root === state.root || ACCOUNT_TOOLS.has(args[0]) || args[0] === 'sysadminctl' ? result : { ...result, newState: { ...result.newState, root: rootOwnsNew(state.root, result.newState.root) } };
  } finally {
    runningAsRoot = wasRoot;
  }
}

/** `whoami /priv`, `/groups`, `/all` for an account that is not elevated, as Windows lays them out. */
function whoamiDetails(flag: string, user: string): string[] {
  const account = ['', 'USER INFORMATION', '----------------', '', 'User Name              SID', '====================== ==============================================', `terminal-lab\\${user.toLowerCase().padEnd(10)} S-1-5-21-1004336348-1177238915-682003330-1001`];
  const groups = [
    '', 'GROUP INFORMATION', '-----------------', '',
    'Group Name                             Type             Attributes',
    '====================================== ================ ==================================================',
    'Everyone                               Well-known group Mandatory group, Enabled by default, Enabled group',
    'BUILTIN\\Users                          Alias            Mandatory group, Enabled by default, Enabled group',
    'NT AUTHORITY\\INTERACTIVE               Well-known group Mandatory group, Enabled by default, Enabled group',
    'NT AUTHORITY\\Authenticated Users       Well-known group Mandatory group, Enabled by default, Enabled group',
    'Mandatory Label\\Medium Mandatory Level Label',
  ];
  const privileges = [
    '', 'PRIVILEGES INFORMATION', '----------------------', '',
    'Privilege Name                Description                          State',
    '============================= ==================================== ========',
    'SeShutdownPrivilege           Shut down the system                 Disabled',
    'SeChangeNotifyPrivilege       Bypass traverse checking             Enabled',
    'SeUndockPrivilege             Remove computer from docking station Disabled',
    'SeIncreaseWorkingSetPrivilege Increase a process working set       Disabled',
    'SeTimeZonePrivilege           Change the time zone                 Disabled',
  ];
  return flag === '/priv' ? privileges : flag === '/groups' ? groups : [...account, ...groups, ...privileges];
}

/** True while `sudo` runs a command. */
let runningAsRoot = false;

/** The %CPU of a row of `top`, which sorts on it. */
const cpuShown = (row: string): number => Number(row.trim().split(/\s+/)[8]);
function cmdTop(state: TerminalState): OutputLine[] {
  const { total, free, used, cache } = memoryOf(state);
  const mib = (n: number) => n.toFixed(1).padStart(8);
  // The line counts the whole processor, a program's row one core: 8 cores here.
  const loads = processesOf(state).reduce((sum, p) => sum + (p.load?.cpu ?? 0), 0);
  const busy = loads ? Math.min(99.3, loads / 8) : 1.5;
  const pct = (n: number) => n.toFixed(1).padStart(4);
  return [
    { text: `top - ${strftime(new Date(nowOf(state)), '%H:%M:%S')} up ${upFor(state)},  1 user,  load average: ${loadOf(state).join(', ')}`, type: 'output' },
    { text: 'Tasks:  95 total,   1 running,  94 sleeping,   0 stopped,   0 zombie', type: 'output' },
    { text: `%Cpu(s): ${pct(busy)} us,  0.5 sy,  0.0 ni, ${pct(99.3 - busy)} id,  0.0 wa,  0.1 hi,  0.1 si`, type: 'output' },
    { text: `MiB Mem : ${mib(total)} total, ${mib(free)} free, ${mib(used)} used, ${mib(cache)} buff/cache`, type: 'output' },
    { text: '', type: 'output' },
    { text: '  PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND', type: 'output' },
    ...[...loadedTopRows(state), ...(processRunning(state, 'node') ? [` 2048 ${state.user}      20   0  450000  25000  10000 S   2.3   0.3   0:05.23 node`] : [])]
      .sort((a, b) => cpuShown(b) - cpuShown(a)).map((text) => ({ text, type: 'output' as const })),
    { text: '    1 root      20   0   22000   1500   1000 S   0.0   0.0   0:01.00 systemd', type: 'output' },
    { text: '  100 root      20   0   15000   1000    800 S   0.0   0.0   0:00.50 sshd', type: 'output' },
    { text: '', type: 'info' },
    { text: '[Simulation] top interactif non disponible — utilisez q pour quitter en vrai.', type: 'info' },
  ];
}

function cmdTee(args: string[]): OutputLine[] {
  const targets = teeTargets(args);
  if ('status' in targets) return targets.lines;
  return [{ text: `tee copie ce qui arrive par un pipe. Par exemple : ls | tee ${targets.files[0] ?? 'liste.txt'}`, type: 'info' }];
}

// cmdCrontab → moved to ./commands/env.ts

// ─── Scripts ──────────────────────────────────────────────────────────────────

/** PowerShell's $PROFILE for the simulated user (C:\Users\user = ~ in this filesystem). */
const PS_PROFILE_PATH = '~/Documents/PowerShell/Microsoft.PowerShell_profile.ps1';
const psProfileDisplay = () => `C:\\Users\\${currentAccount()}\\Documents\\PowerShell\\Microsoft.PowerShell_profile.ps1`;
const psReadLineHistory = () => `C:\\Users\\${currentAccount()}\\AppData\\Roaming\\Microsoft\\Windows\\PowerShell\\PSReadLine\\ConsoleHost_history.txt`;

/**
 * A script that calls itself (or two that call each other) must not hang the
 * tab. Depth alone is not enough: N lines each calling an N-line script is N³
 * runs within the depth limit, so the whole call tree also shares a line budget.
 */
const MAX_SCRIPT_DEPTH = 3;
const MAX_SCRIPT_LINES = 500;
let scriptDepth = 0;
let scriptLinesRun = 0;
let scriptBudgetHit = false;

interface ScriptCall {
  /** As typed, for error messages (`./script.sh`, `.\\script.sh`). */
  invoked: string;
  file: string;
  /** `./x` needs the execute bit; `bash x` does not — the lesson on chmod relies on it. */
  requireExec: boolean;
  /** What follows on the line: `$1`, `$2`… in the script. */
  args: string[];
  /** The shell named on the line (`bash x.sh`); otherwise the script's first line says it. */
  shell?: string;
}

function scriptCall(parts: string[], env: TerminalEnv): ScriptCall | null {
  const [first = '', second] = parts;
  // PowerShell's call operator, `& .\script.ps1` or `&.\script.ps1`, and a script given to `pwsh`.
  if (env === 'windows' && first === '&' && second) return scriptCall(parts.slice(1), env);
  if (env === 'windows' && /^&\.[\\/]/.test(first)) return scriptCall([first.slice(1), ...parts.slice(1)], env);
  if (env === 'windows' && /^pwsh$/i.test(first)) {
    const [file = '', ...rest] = /^-f(?:ile)?$/i.test(second ?? '') ? parts.slice(2) : parts.slice(1);
    return /\.ps1$/i.test(file) ? { invoked: file, file: file.replace(/\\/g, '/'), requireExec: false, args: rest } : null;
  }
  // Any path runs a file, `Documents/script.sh` and `/home/user/script.sh` like `./script.sh`.
  if (env === 'windows' ? /^\.[\\/]./.test(first) : first.includes('/') && !/^\/(usr\/)?s?bin\//.test(first)) {
    return { invoked: first, file: first.replace(/\\/g, '/'), requireExec: env !== 'windows', args: parts.slice(1) };
  }
  if (['bash', 'sh', 'zsh'].includes(first.toLowerCase()) && second && !second.startsWith('-')) {
    return { invoked: second, file: second.replace(/\\/g, '/'), requireExec: false, args: parts.slice(2), shell: first.toLowerCase() };
  }
  return null;
}

/** What the last command asked to leave: a loop (`break`), a function (`return`), the script (`exit`). */
let jump: Jump | null = null;
/** Loops, and functions or sourced files, around the command being run. */
let loopDepth = 0;
let returnDepth = 0;
/** True for the commands of a pipeline: each runs in a shell of its own, which its `exit` leaves. */
let inPipeline = false;
/** Turns made by all the loops of the typed line. */
let loopTurns = 0;
const MAX_LOOP_TURNS = 1000;
const MAX_FUNCTION_DEPTH = 30;
/** Loops, conditions and functions running inside one another, scripts included: the browser's own stack has an end. */
const MAX_BLOCK_DEPTH = 100;
let blockDepth = 0;
/** Lines printed by the loops of the typed line. */
let loopLines = 0;
const MAX_LOOP_LINES = 20_000;
let functionDepth = 0;
/** `set -e` in the script being run; commands used as a condition are allowed to fail. */
let stopOnError = false;
let testDepth = 0;
/** The last line failed where `set -e` lets it: `false && …`, `! true`. */
let failureAllowed = false;
/** What the lines read by `read` come from (`… | while read`), null without a pipe or a `<`. */
let stdinQueue: string[] | null = null;
/** Its last line has no line end (`printf 'a\nb'`): `read` gives it, and fails. */
let stdinQueueOpen = false;
/** The variables each running function declared `local`, as they were before. */
let localVars: Array<Map<string, { shell?: string; env?: string }>> = [];

const stopsScript = (status: number): boolean => stopOnError && testDepth === 0 && status !== 0 && !failureAllowed;

/** `$1`…`$9`, `$#`, `$@` and `$*` for the arguments given to a script or a function. */
function positionalVars(args: string[]): Record<string, string> {
  const vars: Record<string, string> = { '#': String(args.length), '@': args.join(' '), '*': args.join(' '), [ARGUMENT_LIST]: args.map((a) => `\0${a}`).join('') };
  args.slice(0, 9).forEach((a, i) => { vars[String(i + 1)] = a; });
  return vars;
}

/** Runs the lines of a file one after the other; `state` in the result is what they left behind. */
function runFileLines(start: TerminalState, content: string, shown: string, env: TerminalEnv): CommandOutput {
  if (scriptDepth === 0) {
    scriptLinesRun = 0;
    scriptBudgetHit = false;
  }
  scriptDepth++;
  const outer = { stopOnError, testDepth, loopDepth };
  stopOnError = false;
  testDepth = loopDepth = 0;
  try {
    let s = start;
    let lines: OutputLine[] = [];
    let cleared = false;
    let status = 0;
    let open = false;
    for (const { text: raw, problem } of env === 'windows' ? content.split('\n').map((text): ScriptUnit => ({ text })) : scriptUnits(content, shellOf(env))) {
      const line = raw.trim();
      if (problem) {
        lines = [...lines, ...scriptProblem(problem, shown, content, shellOf(env))];
        status = 'unsupported' in problem || shellOf(env) === 'macos' ? 1 : 2;
        break;
      }
      if (!line || line.startsWith('#')) continue; // comments and the #! shebang
      if (scriptBudgetHit) break;
      if (++scriptLinesRun > MAX_SCRIPT_LINES) {
        scriptBudgetHit = true;
        const prefix = env === 'windows' ? '' : env === 'macos' ? 'zsh: ' : 'bash: ';
        lines = [...lines, { text: `${prefix}${shown}: script interrompu après ${MAX_SCRIPT_LINES} lignes exécutées (limite du simulateur)`, type: 'error' }];
        status = 1;
        break;
      }
      // `set -e` stops the script at the first failure.
      const set = env === 'windows' ? null : /^set\s+([-+])([a-z]*)/.exec(line);
      if (set) { if (set[2].includes('e')) stopOnError = set[1] === '-'; continue; }
      const out = processCommand(s, line, env);
      if (out.clear) cleared = true;
      // `clear` wipes what the script printed so far; later lines still show.
      lines = out.clear ? [...out.lines] : appendOutput(lines, open, out.lines);
      if (out.lines.length || out.clear) open = Boolean(out.openEnded);
      s = out.newState;
      status = s.lastStatus ?? 0;
      // A loop spans several lines: running its body once would show a wrong result.
      if (jump || (!(env === 'windows' && definePsFunction(line, s)) && unsupportedSyntax(line, env)) || stopsScript(status)) break;
    }
    return { lines, clear: cleared || undefined, newState: s, status, openEnded: open || undefined };
  } finally {
    scriptDepth--;
    // `break` and `return` do not leave the file; past the limit of turns, everything stops.
    if (loopTurns <= MAX_LOOP_TURNS) jump = null;
    ({ stopOnError, testDepth, loopDepth } = outer);
  }
}

/** How a script says that a loop or a condition is badly written: the shell stops reading there. */
function scriptProblem(problem: BlockProblem, shown: string, content: string, env: TerminalEnv): OutputLine[] {
  if ('unsupported' in problem) return [UNSUPPORTED_BLOCK_NOTE];
  const near = 'near' in problem ? problem.near : null;
  const error = (text: string): OutputLine => ({ text, type: 'error' });
  if (env === 'macos') return [error(`${shown}:${problem.line}: parse error near \`${near === null || near === 'newline' ? '\\n' : near}'`)];
  if (near === null) return [error(`${shown}: line ${problem.line}: syntax error: unexpected end of file`)];
  return [error(`${shown}: line ${problem.line}: syntax error near unexpected token \`${near}'`), error(`${shown}: line ${problem.line}: \`${content.split('\n')[problem.line - 1] ?? ''}'`)];
}

/** `bash -c 'cd /srv; ls > /tmp/x'`: the text is the script, and what follows its name and arguments. */
function runInline(state: TerminalState, args: string[], shell: string, env: TerminalEnv): CommandOutput {
  if (args.length < 2) return { lines: [{ text: `${shell}: -c: option requires an argument`, type: 'error' }], newState: state, status: 2 };
  if (scriptDepth >= MAX_SCRIPT_DEPTH) return { lines: [{ text: `${shell}: trop de scripts imbriqués (limite du simulateur)`, type: 'error' }], newState: state, status: 126 };
  return runScriptText(state, args[1], { invoked: args[2] ?? shell, file: '', requireExec: false, args: args.slice(3), shell }, env);
}

function runScript(state: TerminalState, call: ScriptCall, env: TerminalEnv): CommandOutput {
  const fail = (reason: string, status = 126): CommandOutput => ({
    lines: [call.shell === 'zsh' && reason !== 'Is a directory' ? { text: `zsh: can't open input file: ${call.invoked}`, type: 'error' }
      : shellError(env === 'macos' && call.shell ? 'linux' : shellOf(env), call.invoked, reason)],
    newState: state,
    status,
  });
  const node = getNode(state.root, resolvePath(state, call.file));
  if (closedOnTheWay(state, resolvePath(state, call.file), env)) return fail('Permission denied');
  if (!node) return fail('No such file or directory', 127);
  // zsh words it "permission denied" for a folder too.
  if (node.type === 'directory') return fail(env === 'macos' && !call.shell ? 'Permission denied' : 'Is a directory');
  if ((call.requireExec && !ownerCanExecute(node.permissions)) || readRefused(state, node, env)) return fail('Permission denied');
  const refused = env === 'windows' ? scriptPolicyRefusal(state, call.file, call.invoked) : null;
  if (refused) return refused;
  if (scriptDepth >= MAX_SCRIPT_DEPTH) return fail('trop de scripts imbriqués (limite du simulateur)');
  if (!call.shell && env !== 'windows' && /^#!.*\bpython3?\s*(?:\n|$)/.test(node.content)) return cmdPython('python3', [call.file, ...call.args], state, env);
  const ran = runScriptText(state, node.content, call, env);
  if (!/\.py$/i.test(call.file) || env === 'windows') return ran;
  return { ...ran, lines: [...ran.lines, { text: 'Ce fichier contient du Python, et c\'est le shell qui l\'a lu. Lancez-le avec python3, ou donnez-lui `#!/usr/bin/env python3` comme première ligne.', type: 'info' }] };
}

function runScriptText(state: TerminalState, content: string, call: ScriptCall, env: TerminalEnv): CommandOutput {
  // A script runs in a child shell: it gets the exported variables and its arguments,
  // the files it writes stay, but its `cd` and its variables vanish with it (the
  // difference with `source`), and its lines never enter the caller's history.
  const positional = { '0': call.invoked, ...positionalVars(call.args) };
  const outerBash = inBashScript;
  const outer = { returnDepth, functionDepth, localVars };
  returnDepth = functionDepth = 0;
  localVars = [];
  inBashScript = call.shell ? call.shell !== 'zsh' : !/^#!.*\bzsh\b/.test(content);
  let result: CommandOutput;
  try {
    const start = { ...state, shellVars: positional, shellFunctions: undefined, psVars: undefined, aliases: env === 'windows' ? state.aliases : undefined, lastStatus: 0 };
    result = env === 'windows' && hasPsBlocks(content) ? runPsBody(start, content, call.args, call.invoked, env)
      : runFileLines(start, env === 'windows' ? joinPsBlocks(content) : content, call.invoked, env);
  } finally {
    inBashScript = outerBash;
    ({ returnDepth, functionDepth, localVars } = outer);
  }
  // `exit 3`: what `$LASTEXITCODE` shows.
  const code = result.newState.psVars?.lastexitcode;
  return { ...result, newState: { ...state, root: result.newState.root, ...keptOf(result.newState), ...(code === undefined ? {} : { psVars: { ...state.psVars, lastexitcode: code } }) } };
}

/**
 * A new Windows PC refuses every `.ps1` (policy Restricted, which `Get-ExecutionPolicy`
 * answers here); AllSigned refuses the unsigned ones. Null when the script may run.
 * Wording from about_Execution_Policies, PowerShell 7.
 */
function scriptPolicyRefusal(state: TerminalState, file: string, invoked: string): CommandOutput | null {
  const policy = (state.executionPolicy ?? 'Restricted').toLowerCase();
  if (!/\.ps1$/i.test(file) || !['restricted', 'allsigned', 'undefined'].includes(policy)) return null;
  const full = displayPathForEnv(resolvePath(state, file), 'windows');
  const why = policy === 'allsigned'
    ? `The file ${full} is not digitally signed. You cannot run this script on the current system.`
    : 'running scripts is disabled on this system.';
  const text = `${invoked}: File ${full} cannot be loaded${policy === 'allsigned' ? '. ' : ' because '}${why} For more information, see about_Execution_Policies at https://go.microsoft.com/fwlink/?LinkID=135170.`;
  return { lines: [{ text, type: 'error' }], newState: state, status: 1 };
}

/** `. fichier.ps1`: the file runs in this very session, its aliases, functions and variables stay. */
function runPsDot(args: string[], state: TerminalState, env: TerminalEnv): CommandOutput {
  const file = (args[0] ?? '').replace(/\\/g, '/');
  const node = file ? getNode(state.root, resolvePath(state, file)) : null;
  const isProfile = file === PS_PROFILE_PATH;
  if (node?.type !== 'file') {
    const shown = isProfile ? psProfileDisplay() : args[0] ?? '';
    return { lines: [{ text: `.: The term '${shown}' is not recognized as a name of a cmdlet, function, script file, or executable program.`, type: 'error' }], newState: state, status: 1 };
  }
  const refused = scriptPolicyRefusal(state, file, '.');
  if (refused) return refused;
  if (scriptDepth >= MAX_SCRIPT_DEPTH) return { lines: [shellError(env, file, 'trop de scripts imbriqués (limite du simulateur)')], newState: state, status: 1 };
  const result = hasPsBlocks(node.content) ? runPsBody(state, node.content, args.slice(1), file, env) : runFileLines(state, joinPsBlocks(node.content), file, env);
  const newState = { ...result.newState, commandHistory: state.commandHistory };
  // A real terminal prints nothing here: the simulator says the profile was read.
  return isProfile ? { ...result, lines: [...result.lines, ...handleEnv('.', args, state, env).lines], newState } : { ...result, newState };
}

/** A function the learner wrote: its body runs in this session. `$args` holds what follows its name. */
function runPsFunction(name: string, body: string, args: string[], state: TerminalState, env: TerminalEnv): CommandOutput {
  if (hasPsBlocks(body)) {
    if (functionDepth >= MAX_FUNCTION_DEPTH) return { lines: [shellError(env, name, 'trop de fonctions imbriquées (limite du simulateur)')], newState: state, status: 1 };
    functionDepth++;
    try {
      const { newState, ...result } = runPsBody(state, body, args, name, env);
      // Its variables go away with it, like its parameters.
      return { ...result, newState: { ...newState, shellVars: state.shellVars, psVars: state.psVars, commandHistory: state.commandHistory } };
    } finally { functionDepth--; }
  }
  if (scriptDepth >= MAX_SCRIPT_DEPTH) return { lines: [shellError(env, name, 'trop de scripts imbriqués (limite du simulateur)')], newState: state, status: 1 };
  const quoted = args.map((a) => (/^[\w.:~\\/-]+$/.test(a) ? a : `'${a.replace(/'/g, "''")}'`)).join(' ');
  const uses = body.match(/\$args\b/gi)?.length ?? 0;
  if (uses * quoted.length > MAX_LINE_CHARS) throw new LineTooLarge();
  const result = runFileLines(state, charge(body.replace(/\$args\b/gi, () => quoted).replace(/^return\s+/i, '')), name, env);
  for (const l of result.lines) charge(l.text);
  return { ...result, newState: { ...result.newState, commandHistory: state.commandHistory } };
}

/** Whether a script or a function needs values: parameters, blocks, `$args[0]`. */
const hasPsBlocks = (content: string): boolean => /\$args\s*[.[]|^\s*exit\b/im.test(content) || content.split('\n').some((line) => needsPsRun(line.trim()));

const PS_UNSUPPORTED_NOTE: OutputLine = { text: "Cette écriture de PowerShell n'est pas simulée dans ce terminal d'entraînement. Vérifiez-la, ou reprenez celle de la leçon.", type: 'info' };
const PS_UNFINISHED_NOTE: OutputLine = { text: "La commande n'est pas finie : il manque de quoi fermer une parenthèse, une accolade ou un guillemet. Un vrai terminal attendrait la suite ; ici, écrivez tout sur une seule ligne.", type: 'info' };

/** A file as PowerShell's scripts hold it. */
function psItemOf(path: string[], item: ChildItem): PsItem {
  const at = [...path, item.key];
  return { path: displayPathForEnv(at, 'windows'), name: item.name, at, folder: item.node.type === 'directory', length: item.node.type === 'file' ? fileBytes(item.node.content, false) : 0 };
}

/** The function of the learner, or the `.ps1`, that a name runs. */
function psCallable(state: TerminalState, name: string): { body: string; script: boolean } | null {
  if (!isDefaultAlias(name)) {
    const body = own(state.psFunctions ?? {}, name.toLowerCase());
    if (body !== undefined) return { body, script: false };
  }
  if (!/^[^\s"'$]*[\\/][^\s"'$]*\.ps1$/i.test(name)) return null;
  const file = name.replace(/\\/g, '/');
  const node = getNode(state.root, resolvePath(state, file));
  return node?.type === 'file' && !scriptPolicyRefusal(state, file, name) ? { body: node.content, script: true } : null;
}

/** Runs a function or a script inside `run`: what it sends out stays values. */
function callPs(run: PsRun, name: string, args: PsArg[]): boolean {
  const found = psCallable(run.state, name);
  // Past the limits, the usual road says so.
  if (!found || functionDepth >= MAX_FUNCTION_DEPTH || scriptDepth >= MAX_SCRIPT_DEPTH) return false;
  const read = readPs(found.body, true);
  if (!Array.isArray(read)) return false;
  const before = run.state;
  functionDepth++;
  if (found.script) { scriptDepth++; run.state = { ...before, shellVars: undefined, psVars: undefined, psFunctions: before.psFunctions }; }
  try { run.body(read, name.replace(/^.*[\\/]/, ''), args); } finally { functionDepth--; if (found.script) scriptDepth--; }
  const after = run.state;
  const code = after.psVars?.lastexitcode;
  // Its variables go away with it; a script leaves its files only.
  run.state = found.script
    ? { ...before, root: after.root, ...keptOf(after), ...(code === undefined ? {} : { psVars: { ...before.psVars, lastexitcode: code } }) }
    : { ...after, shellVars: before.shellVars, psVars: before.psVars };
  // `return` leaves the function, `exit` the whole script; past the limit of turns, everything stops.
  if (loopTurns <= MAX_LOOP_TURNS && (found.script || jump?.kind !== 'exit')) jump = null;
  return true;
}

function psEngine(env: TerminalEnv): PsEngine {
  return {
    calls: (s, name) => psCallable(s, name) !== null,
    call: callPs,
    run: (s, text) => runLine(s, text, env, true),
    filter: (s, text, input) => runFilter(s, text, charge(input.join('\n')), env),
    items: (s, typed) => {
      const asked = errorAction(typed);
      if (asked?.wrong) return [asked.wrong];
      const [cmd, ...args] = parseArgs(asked?.line ?? typed, expansionVars(s, env));
      const refused = (lines: OutputLine[]) => (asked?.silent ? withoutErrors(lines) : lines);
      if (/^(?:get-item|gi)$/i.test(cmd)) {
        const asked = itemPaths(typed, args);
        if ('lines' in asked) return refused(asked.lines);
        return (asked.names.length ? asked.names : ['']).flatMap((name): Array<PsItem | OutputLine> => {
          const at = resolvePath(s, name);
          const node = getNode(s.root, at);
          if (!node) return refused([{ text: `Get-Item: Cannot find path '${displayPathForEnv(at, 'windows')}' because it does not exist.`, type: 'error' }]);
          const key = at[at.length - 1] ?? '';
          return [psItemOf(at.slice(0, -1), { key, name: windowsName(at.slice(0, -1), key, true), node, hidden: false })];
        });
      }
      const found = childItems(s, args);
      return Array.isArray(found) ? refused(found) : found.groups.flatMap((g) => g.items.map((item) => psItemOf(g.path, item)));
    },
    read: (s, typed) => {
      const path = resolvePath(s, typed);
      const node = getNode(s.root, path);
      const shown = displayPathForEnv(path, 'windows');
      if (!node) return { error: getNode(s.root, path.slice(0, -1)) ? `Could not find file '${shown}'.` : `Could not find a part of the path '${shown}'.` };
      return node.type === 'directory' ? { error: `Access to the path '${shown}' is denied.` } : { text: charge(node.content) };
    },
    table: (s, items) => {
      const groups: ChildItems['groups'] = [];
      for (const item of items) {
        const node = getNode(s.root, item.at);
        if (!node) continue;
        const path = item.at.slice(0, -1);
        const last = groups[groups.length - 1];
        const row = { key: item.name, name: item.name, node, hidden: item.name === '.git' };
        if (last && last.path.join('/') === path.join('/')) last.items.push(row); else groups.push({ path, items: [row] });
      }
      return childItemTable(groups);
    },
    get: (s, name) => {
      if (name === 'pwd') return locationRecord(displayPathForEnv(s.cwd, env));
      if (name === 'home') return own(varsForEnv(s.envVars, 'windows'), 'USERPROFILE');
      if (name === 'lastexitcode') return s.psVars?.lastexitcode;
      const text = own(s.shellVars ?? {}, `$${name}`);
      const value = Object.prototype.hasOwnProperty.call(s.psVars ?? {}, name) ? s.psVars![name] : undefined;
      // `$x = 'a'` typed the plain way since: that text wins.
      if (value !== undefined && capValue(psShown(value)) === text) return value;
      if (text === undefined && PS_AUTOMATIC.has(name) && !['_', 'psitem', 'args'].includes(name)) throw new PsNotSimulated();
      return text;
    },
    env: (s, name) => { const shown = varsForEnv(s.envVars, env); return own(shown, envKey(shown, name)); },
    set: (s, name, value) => {
      if (/^(?:home|pwd)$/.test(name) || (PS_AUTOMATIC.has(name) && !['_', 'args'].includes(name))) throw new PsNotSimulated();
      const text = psShown(value);
      charge(text);
      const next = withVariable(s, `$${name}`, text);
      if (own(next.shellVars ?? {}, `$${name}`) === undefined) return s;
      if (text.length > MAX_PS_TEXT) throw new PsNotSimulated();
      return { ...next, psVars: { ...s.psVars, [name]: value } };
    },
    jump: () => jump,
    setJump: (next) => { jump = next; },
    turn: () => {
      if (++loopTurns <= MAX_LOOP_TURNS && loopLines <= MAX_LOOP_LINES) return null;
      const first = jump === null;
      jump = { kind: 'exit' };
      const tooManyLines = loopTurns <= MAX_LOOP_TURNS;
      loopTurns = MAX_LOOP_TURNS + 1;
      return first ? tooManyLines ? TOO_MANY_LINES_NOTE : TOO_MANY_TURNS_NOTE : null;
    },
    enter: () => { if (blockDepth >= MAX_BLOCK_DEPTH) return false; blockDepth++; return true; },
    leave: () => { blockDepth--; },
    append: (screen, open, lines) => { if (loopTurns) loopLines += lines.length; return appendOutput(screen, open, lines); },
  };
}

/** Reads the statements of a script; the note or the error when PowerShell, or the simulator, stops at the reading. */
function readPs(content: string, whole: boolean): PsStatement[] | OutputLine {
  try { return readPsScript(content); } catch (e) {
    if (!(e instanceof PsProblem)) throw e;
    if (e.kind === 'unsupported') return PS_UNSUPPORTED_NOTE;
    if (e.kind === 'unfinished' && !whole) return PS_UNFINISHED_NOTE;
    return { text: `ParserError: ${e.message || "Missing closing '}' in statement block or type definition."}`, type: 'error' };
  }
}

function runPsStatements(state: TerminalState, statements: PsStatement[], env: TerminalEnv, call?: { name: string; args: string[] }): CommandOutput & { unknown?: true } {
  const run = new PsRun(state, psEngine(env));
  const done = (note?: OutputLine): CommandOutput => ({ lines: note ? [...run.lines, note] : run.lines, newState: run.state, status: note ? 1 : run.status });
  try {
    if (call) run.body(statements, call.name, psArgsOf(call.args)); else run.all(statements);
    return done();
  } catch (e) {
    if (e instanceof PsNotSimulated) return { ...done(e.message ? { text: e.message, type: 'info' } : PS_UNSUPPORTED_NOTE), unknown: true };
    if (e instanceof ExpansionError) return { ...done({ text: e.message, type: 'info' }), unknown: true };
    if (e instanceof PsTooDeep) return done(TOO_DEEP_NOTE);
    if (e instanceof PsError) return done({ text: `${e.category}: ${e.message}`, type: 'error' });
    throw e;
  }
}

/** Whether the line gives values to a function or a script, or takes some from it: `F 1,2`, `F | Sort-Object`. */
const callsPs = (state: TerminalState, line: string): boolean => psSplit(line, ';').some((part) => {
  if ([...part.matchAll(/\(\s*([A-Za-z.][^\s)]*)/g)].some((m) => psCallable(state, m[1]) !== null)) return true;
  const stages = psSplit(part.trim(), '|');
  return (stages.length > 1 || /\s/.test(stages[0].trim())) && psCallable(state, stages[0].trim().split(/\s/)[0]) !== null;
});

const holdsPsValue = (state: TerminalState) => (name: string): boolean => {
  const kept = state.psVars ?? {};
  const value = Object.prototype.hasOwnProperty.call(kept, name) ? kept[name] : null;
  return typeof value === 'object' && value !== null;
};

/** A typed line with blocks, values or calculations; null when the engine's usual road may know it better. */
function runPsLine(state: TerminalState, line: string, env: TerminalEnv): CommandOutput | null {
  const read = readPs(line, false);
  if (!Array.isArray(read)) return { lines: [read], newState: state, status: 1 };
  const { unknown, ...result } = runPsStatements(state, read, env);
  // `('a'..'c').Count` starts no command: the usual road would only say it finds none.
  const known = !startsValue(line.trim()) && !/^(?:\w+-|[ie]p)csv\b/i.test(line.trim()) && psSplit(line, '|').length === 1 && !callsPs(state, line);
  return unknown && known && read.length === 1 && read[0].kind === 'line' ? null : result;
}

/** Runs a script or the body of a function: its `param(…)` first. */
function runPsBody(state: TerminalState, content: string, args: string[], called: string, env: TerminalEnv): CommandOutput {
  const read = readPs(content, true);
  if (!Array.isArray(read)) return { lines: [read], newState: state, status: 1 };
  const result: CommandOutput = runPsStatements(state, read, env, { name: called, args });
  // `return` and `exit` leave this script only; past the limit of turns, everything stops.
  if (loopTurns <= MAX_LOOP_TURNS) jump = null;
  return result;
}

const SHELL_RC = /(^|\/)\.(bashrc|zshrc|profile|bash_profile|zprofile|zshenv)$/;

/** The line that starts Starship or Oh My Zsh. */
const PROMPT_TOOL_LINE = /^\s*(?:eval\s.*\bstarship\s+init\b|(?:source|\.)\s+\S*\boh-my-zsh\.sh\s*$)/;

/** `source file` (or `. file`): the file's lines run in this very shell, its variables and `cd` stay. */
function runSource(cmd: string, args: string[], state: TerminalState, env: TerminalEnv): CommandOutput {
  const file = args[0];
  if (file === undefined) {
    const lines: OutputLine[] = env === 'macos' ? [{ text: `${cmd}: not enough arguments`, type: 'error' }]
      : [{ text: `bash: ${cmd}: filename argument required`, type: 'error' }, { text: `${cmd}: usage: ${cmd} filename [arguments]`, type: 'error' }];
    return { lines, newState: state, status: env === 'macos' ? 1 : 2 };
  }
  const node = getNode(state.root, resolvePath(state, file));
  // The shell's own settings file: its aliases and variables are set, its conditions are
  // skipped, and the terminal says it was read (a real one prints nothing).
  if (SHELL_RC.test(file) && node?.type !== 'directory') {
    const settings = node ? node.content.split('\n').filter((l) => /^\s*(alias|export|[A-Za-z_]\w*=)/.test(l) || PROMPT_TOOL_LINE.test(l) || /^\s*echo\s[^>]*$/.test(l))
      // zsh keeps `#` for the commands typed by hand, not for its files.
      .map((l) => stripComment(l, 'linux')).join('\n') : '';
    const after = runFileLines(state, settings, file, env);
    const read = handleEnv(cmd, args, { ...after.newState, commandHistory: state.commandHistory }, env);
    // The greeting an `echo` prints, and a theme or a plugin this terminal does not have.
    return { ...read, lines: [...after.lines.filter((l) => l.type === 'output' || /Oh My Zsh/.test(l.text)), ...read.lines] };
  }
  const shut = closedOnTheWay(state, resolvePath(state, file), env) || (node?.type === 'file' && readRefused(state, node, env));
  if (node?.type !== 'file' || shut) {
    const reason = shut ? 'Permission denied' : node ? 'Is a directory' : 'No such file or directory';
    const text = env === 'macos' ? `${cmd}: ${reason[0].toLowerCase()}${reason.slice(1)}: ${file}` : `bash: ${node && !shut ? `${cmd}: ` : ''}${file}: ${reason}`;
    return { lines: [{ text, type: 'error' }], newState: state, status: env === 'macos' ? 127 : 1 };
  }
  if (env === 'macos' && /(?:^|\/)\.oh-my-zsh\/oh-my-zsh\.sh$/.test(file)) return loadOmz(state, file.replace(/\/[^/]*$/, ''), promptToolDeps(state, env));
  if (scriptDepth >= MAX_SCRIPT_DEPTH) return { lines: [shellError(env, file, 'trop de scripts imbriqués (limite du simulateur)')], newState: state, status: 1 };
  // `source file a b`: `$1` and `$2` for the time of the file, then the caller's own again.
  const given = args.length > 1 ? positionalVars(args.slice(1)) : {};
  returnDepth++;
  let result: CommandOutput;
  try {
    result = runFileLines({ ...state, shellVars: { ...state.shellVars, ...given } }, node.content, file, env);
  } finally {
    returnDepth--;
  }
  const shellVars = Object.fromEntries(Object.entries(result.newState.shellVars ?? {}).filter(([k]) => own(given, k) === undefined));
  for (const k of Object.keys(given)) {
    const before = own(state.shellVars ?? {}, k);
    if (before !== undefined) shellVars[k] = before;
  }
  return { ...result, newState: { ...result.newState, shellVars, commandHistory: state.commandHistory } };
}

// ─── Shell layer: lists, pipelines, redirections ─────────────────────────────

/**
 * Whether the command running now writes to the screen. Commands that format
 * for a person (like `ls` in columns) switch to one item per line otherwise.
 * Set around each command by runPipeline, restored after it.
 */
let stdoutIsTerminal = true;

/**
 * Whether PowerShell would format what the command running now outputs: on
 * the screen, into a file (`> liste.txt`), or into a cmdlet that formats
 * (`| Tee-Object`, `| Out-File`). Into any other cmdlet it passes objects,
 * which this simulator stands in for with one name per line.
 */
let stdoutIsFormatted = true;
/** True when the next cmdlet adds up a property (`| Measure-Object Length -Sum`): Get-ChildItem then hands over the size of each file. */
let stdoutIsSizes = false;

/** Cmdlets whose output objects (files, processes) the simulator prints as text: filtering them by property is not simulated. */
const OBJECT_CMDLETS = new Set(['get-childitem', 'gci', 'dir', 'ls', 'get-item', 'gi', 'get-process', 'gps', 'ps', 'get-service', 'gsv', 'get-localuser', 'get-localgroup', 'get-localgroupmember', 'get-winevent', 'format-hex', 'fhx', 'get-nettcpconnection']);
/** Cmdlets that pass the objects they receive along unchanged in kind. */
const OBJECT_PASSING_CMDLETS = new Set(['sort-object', 'sort', 'select-object', 'select', 'where-object', 'where', '?', 'tee-object', 'tee']);
/** True while the stage being run reads the output of one of OBJECT_CMDLETS. */
let stdinIsObjects = false;
/** Cmdlets that receive objects and write them as PowerShell shows them. */
const FORMATTING_CMDLETS = new Set(['tee-object', 'tee', 'out-file', 'out-string', 'out-host', 'oh', 'format-table', 'ft']);

/** True while the stage being run reads a pipe that does not end with a newline (`echo -n x | wc -c`). */
let stdinOpenEnded = false;

/** Where a stream goes: the screen, the next command, a file, or nowhere. */
/** `fd`: the stream the screen stands for, which a `2>` or a `|` put around a function still tells apart. */
type Sink = { kind: 'screen'; fd?: Fd } | { kind: 'pipe' } | { kind: 'null' } | { kind: 'file'; key: string };

interface OpenFile { path: string[]; typed: string; append: boolean; chunks: string[] }

interface PipelineResult { lines: OutputLine[]; newState: TerminalState; status: number; clear: boolean; openEnded: boolean }

const outLines = (texts: string[]): OutputLine[] => texts.map((text) => ({ text, type: 'output' as const }));

function openFailure(typed: string, reason: string, env: TerminalEnv, program?: string): OutputLine {
  if (env !== 'windows' && program) return { text: `${program}: ${typed}: ${reason}`, type: 'error' };
  if (env === 'windows' && reason === 'Is a directory' && /^(?:Set|Add)-Content$/.test(program ?? '')) return { text: `${program}: Unable to write content because it is a directory: '${typed}'.`, type: 'error' };
  return env === 'windows'
    ? { text: `${program ?? 'Out-File'}: ${reason === 'Permission denied' ? `Access to the path '${typed}' is denied.` : `Could not find a part of the path '${typed}'.`}`, type: 'error' }
    : shellError(shellOf(env), typed, reason);
}

/**
 * The file a redirection names. bash expands the word like an argument (variables,
 * `~`, wildcards) and needs exactly one result: `> *` or `> $UNSET` is an
 * "ambiguous redirect" (bash 5.2, captured on Ubuntu, 2 October 2026).
 * PowerShell takes the path as typed, but for the home folder.
 */
function redirectTarget(state: TerminalState, raw: string, unquoted: string, env: TerminalEnv): { target: string } | { error: OutputLine } {
  if (env === 'windows') {
    if (/^\$profile$/i.test(unquoted)) return { target: PS_PROFILE_PATH };
    // `$HOME\x.txt`, `"$env:USERPROFILE\x.txt"`: the home folder, unless the quotes are single ones.
    return { target: raw.startsWith("'") ? unquoted : unquoted.replace(/^\$(?:home|\{home\}|env:userprofile)(?=[\\/])/i, '~') };
  }
  const words = parseArgs(raw, expansionVars(state, env));
  if (words.length !== 1) return { error: shellError(shellOf(env), raw, 'ambiguous redirect') };
  if (words[0] === '') return { error: shellError(shellOf(env), '', 'No such file or directory') };
  return { target: words[0] };
}

/**
 * A file of someone else: what only its owner or root may do (chmod) is refused.
 * PowerShell, where ownership is an ACL matter, is left alone, except for an
 * ordinary account: the shell of the other lessons runs as administrator.
 */
function ownedByOther(state: TerminalState, node: FSNode | null | undefined, env: TerminalEnv): boolean {
  return Boolean(node) && (env !== 'windows' || Boolean(state.standardAccount)) && !runningAsRoot && node!.owner !== state.user;
}
/** The learner may not use this right: the owner is judged on the owner's bit alone, so `chmod 000` shuts them out too. */
function rightRefused(state: TerminalState, node: FSNode | null | undefined, env: TerminalEnv, right: 'w' | 'x'): boolean {
  if (!node || runningAsRoot || (env === 'windows' && !keptOut(state, node))) return false;
  const bit = right === 'w' ? 2 : 3;
  const owned = node.owner === state.user ? 0 : sharesGroup(state, node, env) ? 3 : 6;
  const given = node.permissions[owned + bit];
  return right === 'w' ? given !== 'w' : given === '-' || given === 'S' || given === 'T';
}
/** A folder on the way to `path` is closed to this account: without its `x`, nothing inside can be reached. */
const closedOnTheWay = (state: TerminalState, path: string[], env: TerminalEnv): boolean =>
  path.some((_, i) => i > 0 && closedFolder(state, getNode(state.root, path.slice(0, i)), env));
/** A folder this account may not enter; a file on the way is not a door. */
const closedFolder = (state: TerminalState, node: FSNode | null | undefined, env: TerminalEnv): boolean =>
  node?.type === 'directory' && rightRefused(state, node, env, 'x');
const writeRefused = (state: TerminalState, node: FSNode | null | undefined, env: TerminalEnv): boolean => rightRefused(state, node, env, 'w');

/** Gives a node (and what it contains) to `owner`: what a copy made by that account looks like. */
function giveTo(node: FSNode, owner: string): FSNode {
  node.owner = owner;
  node.group = owner;
  if (node.type === 'directory') for (const child of Object.values(node.children)) giveTo(child, owner);
  return node;
}

const MAC_NO_SIGNAL = 'kill: type kill -l for a list of signals';
/** `kill -l` in the zsh of a Mac: the order is that of its numbers, which are not all those of Linux. */
const MAC_SIGNALS = 'HUP INT QUIT ILL TRAP ABRT EMT FPE KILL BUS SEGV SYS PIPE ALRM TERM URG STOP TSTP CONT CHLD TTIN TTOU IO XCPU XFSZ VTALRM PROF WINCH INFO USR1 USR2';

/** macOS numbers its signals in its own way: 10 is BUS there, and USR1 on Linux. `kill -17` becomes `kill -STOP`. */
function macSignals(args: string[]): string[] {
  // EMT ends a program as QUIT does, and INFO is ignored as WINCH is: the table of Linux has neither.
  const known = (name: string): string => (name === 'EMT' ? 'QUIT' : name === 'INFO' ? 'WINCH' : name);
  const named = (n: string): string | undefined => { const name = MAC_SIGNALS.split(' ')[Number(n) - 1]; return name && known(name); };
  const [first = '', value = ''] = args;
  if (/^-(?:SIG)?(?:EMT|INFO)$/.test(first)) return [`-${known(first.replace(/^-(?:SIG)?/, ''))}`, ...args.slice(1)];
  if (/^-[1-9]\d*$/.test(first)) return [`-${named(first.slice(1)) ?? first.slice(1)}`, ...args.slice(1)];
  if (first === '-s' && /^(?:SIG)?(?:EMT|INFO)$/.test(value)) return [first, known(value.replace(/^SIG/, '')), ...args.slice(2)];
  if (/^-[sn]$/.test(first) && /^[1-9]\d*$/.test(value)) return [first, named(value) ?? value, ...args.slice(2)];
  return args;
}

/** zsh's `kill -l 10`: the name of a number, the number of a name. A number without a name comes back as it is. */
function macSignalNames(asked: string[]): OutputLine[] {
  const names = MAC_SIGNALS.split(' ');
  return asked.map((typed) => {
    if (/^\d+$/.test(typed)) return { text: names[(Number(typed) > 128 ? Number(typed) - 128 : Number(typed)) - 1] ?? typed, type: 'output' };
    const at = names.indexOf(typed.toUpperCase().replace(/^SIG/, ''));
    return at < 0 ? { text: `kill: unknown signal: SIG${typed.replace(/^SIG/, '')}`, type: 'error' } : { text: String(at + 1), type: 'output' };
  });
}

/** What `cp` makes of the rights it reads, a whole folder included. */
function withMask(node: FSNode, umask: number | undefined): FSNode {
  node.permissions = copiedMode(node.permissions, umask);
  if (node.type === 'directory') for (const child of Object.values(node.children)) withMask(child, umask);
  return node;
}

/** A copy on Windows receives the rights of its new folder, not the list of the original. */
function withoutAcl(node: FSNode): FSNode {
  delete node.acl;
  delete node.noInherit;
  if (node.type === 'directory') for (const child of Object.values(node.children)) withoutAcl(child);
  return node;
}

/** bash's messages for kill, in zsh 5.9's words. */
function zshKillLine(l: OutputLine): OutputLine {
  const text = l.text
    .replace(/^bash: kill: \((\d+)\) - (.+)$/, (_, pid: string, why: string) => `kill: kill ${pid} failed: ${why.toLowerCase()}`)
    .replace(/^bash: kill: (.+): arguments must be process or job IDs$/, 'kill: illegal pid: $1')
    .replace(/^kill: usage: kill .*$/, 'kill: not enough arguments')
    .replace(/^bash: kill: (.+): invalid signal specification$/, (_, name: string) => `kill: unknown signal: SIG${name.replace(/^SIG/, '')}`)
    .replace(/^bash: kill: (.+): option requires an argument$/, 'kill: $1: argument expected')
    .replace(/^bash: /, '');
  return { ...l, text };
}

/** What `sudo` created belongs to root: every path of `after` that `before` did not have. */
function rootOwnsNew(before: DirectoryNode, after: DirectoryNode): DirectoryNode {
  const mark = (old: FSNode | undefined, node: FSNode): FSNode => {
    if (!old) return giveTo(node, 'root');
    if (node.type === 'directory' && old.type === 'directory') {
      for (const [name, child] of Object.entries(node.children)) node.children[name] = mark(old.children[name], child);
    }
    return node;
  };
  return mark(before, deepCloneRoot(after)) as DirectoryNode;
}

/** Checks a redirection target the way the shell opens it: before the command runs. */
function checkWritable(state: TerminalState, typed: string, env: TerminalEnv, cmdlet?: string): { path: string[] } | { error: OutputLine } {
  const path = resolvePath(state, typed);
  // PowerShell names the full path in its message; bash repeats what was typed.
  const shown = env === 'windows' ? displayPathForEnv(path, env) : typed;
  const parent = getNode(state.root, path.slice(0, -1));
  if (!parent || parent.type !== 'directory' || path.length === 0) {
    return { error: openFailure(shown, 'No such file or directory', env, cmdlet) };
  }
  if (closedOnTheWay(state, path, env)) return { error: openFailure(shown, 'Permission denied', env, cmdlet) };
  const existing = getNode(state.root, path);
  if (existing?.type === 'directory') return { error: openFailure(shown, 'Is a directory', env, cmdlet) };
  // `sudo echo x > f` fails too on a real system: the redirection is opened by the learner's shell, not by root.
  if (writeRefused(state, existing, env)) return { error: openFailure(shown, 'Permission denied', env, cmdlet) };
  // A new file needs the write bit of its folder.
  if (!existing && writeRefused(state, parent, env)) return { error: openFailure(shown, 'Permission denied', env, cmdlet) };
  return { path };
}

/** Writes (or appends) text to a file; the target was already checked. */
function writeFileAt(root: DirectoryNode, path: string[], content: string, append: boolean, blank = false, mask?: number): DirectoryNode {
  const newRoot = deepCloneRoot(root);
  const parent = getNode(newRoot, path.slice(0, -1)) as DirectoryNode;
  const name = path[path.length - 1];
  const existing = parent.children[name];
  const before = existing?.type === 'file' ? existing.content : '';
  const text = charge(append ? before + (before && (content || blank) ? '\n' : '') + content : content);
  parent.children[name] = existing?.type === 'file' ? { ...existing, content: text } : makeFile(text, newMode('-', mask));
  return newRoot;
}

/** `python3 total.py`: stops the line at the program, or carries on with what it gave. */
function cmdPython(name: string, args: string[], state: TerminalState, env: TerminalEnv): CommandOutput {
  const stdin = stdinQueue ? stdinQueue.splice(0).map((l) => l + '\n').join('') : undefined;
  const asked = pythonArguments(name, args, stdin);
  if ('print' in asked) return { lines: asked.print, newState: state, status: asked.status };
  const posix = (path: string[]) => '/' + path.join('/');
  const request: PythonRequest = {
    code: '', shown: 'code' in asked && asked.argv[0] !== '-c' ? '<stdin>' : '<string>', argv: asked.argv, cwd: posix(state.cwd), scriptDir: '', home: posix(homePath), ...(env === 'windows' ? { windows: true as const } : {}),
    ...pythonFiles(state.root, [homePath, state.cwd], (node) => !readRefused(state, node, env) && !(node.type === 'file' && markedBytes(node.content) !== undefined)),
    ...(stdin !== undefined && !('code' in asked && asked.code === stdin) ? { stdin } : {}),
  };
  if ('code' in asked) request.code = asked.code;
  else {
    const path = resolvePath(state, asked.file);
    const node = getNode(state.root, path);
    const shown = displayPathForEnv(path, env).replace(/^~(?=\/|$)/, posix(homePath));
    const program = env === 'windows' ? 'C:\\Program Files\\Python314\\python.exe' : name;
    const quoted = shown.replace(/\\/g, '\\\\');
    if (node?.type === 'directory') return { lines: [{ text: `${env === 'windows' ? program : `/usr/bin/${name}`}: can't find '__main__' module in '${quoted}'`, type: 'error' }], newState: state, status: 1 };
    if (!node || readRefused(state, node, env)) {
      return { lines: [{ text: `${program}: can't open file '${quoted}': ${node ? '[Errno 13] Permission denied' : '[Errno 2] No such file or directory'}`, type: 'error' }], newState: state, status: 2 };
    }
    Object.assign(request, { code: node.content, shown, scriptDir: posix(path.slice(0, -1)) });
  }
  const result = pythonResults.shift() ?? (pythonAsked || openedEditor ? undefined : pythonNow.run?.(request));
  if (!result) {
    if (!openedEditor) pythonAsked ??= request;
    return { lines: [], newState: state, status: 0 };
  }
  const failure = pythonFailure(result);
  if (failure || 'failed' in result) return { lines: failure?.lines ?? [], newState: state, status: failure?.status ?? 1 };
  const { lines, openEnded } = pythonLines(result, request);
  pythonRan = {
    shown: request.shown, code: request.code, status: result.status,
    out: result.chunks.filter((c) => c.fd === 1).map((c) => c.text).join(''),
    error: result.chunks.filter((c) => c.fd === 2).map((c) => c.text).join('').trimEnd().split('\n').pop() ?? '',
  };
  const { root, refused } = withPythonFiles(state, result, env);
  return { lines: [...lines, ...refused], newState: { ...state, root }, status: result.status, openEnded };
}

/** The files as the program left them. */
function withPythonFiles(state: TerminalState, run: Exclude<PythonResult, { failed: string }>, env: TerminalEnv): { root: DirectoryNode; refused: OutputLine[] } {
  const refused: OutputLine[] = [];
  const changed = Object.entries(run.written);
  if (!changed.length && !run.made.length && !run.removed.length && !run.binary.length) return { root: state.root, refused };
  let root = deepCloneRoot(state.root);
  const at = (path: string) => path.split('/').filter(Boolean);
  const allowed = (path: string): boolean => {
    const node = getNode(root, at(path));
    // Inside a folder the learner was just refused.
    if (getNode(root, at(path).slice(0, -1))?.type !== 'directory') return false;
    if (!writeRefused({ ...state, root }, node ?? getNode(root, at(path).slice(0, -1)), env)) return true;
    refused.push({ text: `${path}: Permission denied`, type: 'error' });
    return false;
  };
  // First what is gone: a file can leave its name to a folder.
  for (const path of run.removed) if (allowed(path)) delete childrenOf(root, at(path))[at(path).pop()!];
  for (const path of run.made) if (allowed(path)) childrenOf(root, at(path))[at(path).pop()!] = makeDir({});
  for (const [path, text] of changed) if (allowed(path)) root = writeFileAt(root, at(path), keptText(text), false);
  if (run.binary.length) refused.push({ text: `Ce terminal ne garde que les fichiers de texte : ${run.binary.map((p) => p.split('/').pop()).join(', ')} n'est pas enregistré.`, type: 'info' });
  return { root, refused };
}
const childrenOf = (root: DirectoryNode, path: string[]): Record<string, FSNode> => {
  const parent = getNode(root, path.slice(0, -1));
  return parent?.type === 'directory' ? parent.children : {};
};

/** nano, vim, Edit: opens the file, plays the keys that came with the line, or leaves the screen to the page. */
function cmdEditor(kind: EditorKind, args: string[], state: TerminalState, env: TerminalEnv): CommandOutput {
  const asked = editorArguments(kind, args);
  if ('print' in asked) return { lines: [{ text: asked.print, type: 'output' }], newState: state, status: asked.status };
  const session = openEditor(kind, asked.at, state, editorHost(env));
  if (session.done) return { lines: [], newState: session.state, status: session.status };
  const keys = editorKeys.shift();
  if (!keys) {
    openedEditor ??= session;
    return { lines: [], newState: state, status: 0 };
  }
  const played = play(session, keys);
  // Keys that stop before the way out: the editor is still open.
  if (!played.done) openedEditor ??= played;
  return { lines: [], newState: played.state, status: played.status };
}

/**
 * How an editor reaches the files. On the page it saves long after the line
 * ran: it keeps the account, the rights and the home folder it was started with.
 */
function editorHost(env: TerminalEnv): EditorHost {
  const [asRoot, home, windows, account] = [runningAsRoot, homePath, windowsPaths, currentAccount()];
  const inside = <T>(run: () => T): T => {
    const before = [runningAsRoot, homePath, windowsPaths] as const;
    [runningAsRoot, homePath, windowsPaths] = [asRoot, home, windows];
    try {
      return runAs(account, run);
    } finally {
      [runningAsRoot, homePath, windowsPaths] = before;
    }
  };
  const nothing = { text: '', writable: true, mine: true };
  return {
    open: (state, name) => inside(() => {
      const path = resolvePath(state, name);
      const node = getNode(state.root, path);
      const fullPath = displayPathForEnv(path, env);
      if (node?.type === 'directory') return { ...nothing, status: 'folder', fullPath };
      if (!node) {
        const parent = getNode(state.root, path.slice(0, -1));
        return parent?.type === 'directory' ? { ...nothing, status: 'new', writable: !writeRefused(state, parent, env), fullPath } : { ...nothing, status: 'no-folder', fullPath };
      }
      if (readRefused(state, node, env) || markedBytes(node.content) !== undefined) return { ...nothing, status: 'refused', fullPath };
      return { status: 'file', text: node.content, writable: !writeRefused(state, node, env), mine: node.owner === state.user, fullPath };
    }),
    save: (state, name, text, force) => inside(() => {
      const path = resolvePath(state, name);
      const node = getNode(state.root, path);
      const target = checkWritable(state, name, env);
      const passed = force && node?.type === 'file' && node.owner === state.user;
      if ('error' in target && !passed) return { why: target.error.text.split(': ').pop() ?? target.error.text };
      // Outside a line nothing counts the text: the editor has its own limit.
      if (lineDepth === 0) charged = 0;
      return { state: { ...state, root: writeFileAt(state.root, path, text, false, false, state.umask) } };
    }),
  };
}

const publicKeyAt = (state: TerminalState, path: string[]): string | undefined => {
  const node = getNode(state.root, path);
  return node?.type === 'file' ? node.content : undefined;
};

/**
 * `ssh-keygen`: writes the key pair (private 600, public 644), creating
 * `~/.ssh` (700) when it is missing, like OpenSSH does for the default path.
 * `-l` prints the fingerprint of an existing key; other modes are not simulated.
 */
function cmdSshKeygen(state: TerminalState, args: string[], env: TerminalEnv): CommandOutput {
  const parsed = keygenOptions(args);
  if ('missing' in parsed) {
    return { lines: [{ text: `option requires an argument -- ${parsed.missing}`, type: 'error' }], newState: state, status: 1 };
  }
  if ('unknown' in parsed) return { lines: [{ text: `unknown option -- ${parsed.unknown}`, type: 'error' }], newState: state, status: 1 };
  const { opts } = parsed;
  const fileArg = typeof opts.f === 'string' ? opts.f : undefined;
  const sshDir = [...homePath, '.ssh'];
  const sshDirShown = env === 'windows' ? `${displayPathForEnv(homePath, env)}/.ssh` : '/' + sshDir.join('/');

  const otherMode = opts.l ? undefined : ['y', 'p', 'c', 'e', 'i', 'R', 'F', 'H', 'D', 'k', 'Q', 's', 'Y', 'A', 'L', 'K', 'B', 'M', 'r'].find((m) => opts[m] !== undefined);
  if (!otherMode && parsed.words.length) return { lines: [{ text: 'Too many arguments.', type: 'error' }], newState: state, status: 1 };
  if (opts.l) {
    if (opts.E !== undefined && !/^sha256$/i.test(String(opts.E))) {
      return { lines: [{ text: 'Ici, ssh-keygen calcule les empreintes en SHA256, le format que ssh affiche.', type: 'info' }], newState: state };
    }
    // A private key is read through its .pub, as OpenSSH finds the public half.
    const typed = fileArg ?? `${sshDirShown}/id_ed25519`;
    const path = fileArg !== undefined ? resolvePath(state, fileArg) : [...sshDir, 'id_ed25519'];
    let node = getNode(state.root, path);
    if (node?.type === 'file' && node.content.startsWith('-----BEGIN')) {
      node = getNode(state.root, [...path.slice(0, -1), `${path[path.length - 1]}.pub`]);
    }
    if (!node) return { lines: [{ text: `ssh-keygen: ${typed}: No such file or directory`, type: 'error' }], newState: state, status: 255 };
    const found = node.type === 'file' ? fingerprintLines(charge(node.content), opts.v !== undefined) : null;
    if (found) charge(found.join('\n'));
    return found
      ? { lines: found.map((text) => ({ text, type: 'output' as const })), newState: state }
      : { lines: [{ text: `${typed} is not a public key file.`, type: 'error' }], newState: state, status: 255 };
  }
  if (otherMode) {
    return { lines: [{ text: `L'option -${otherMode} de ssh-keygen n'est pas simulée dans ce terminal d'entraînement.`, type: 'info' }], newState: state, status: 1 };
  }

  const wanted = fileArg !== undefined ? resolvePath(state, fileArg) : [...sshDir, `id_${keygenType(opts)}`];
  const wantedPub = [...wanted.slice(0, -1), `${wanted[wanted.length - 1] ?? ''}.pub`];
  // `~/.ssh` is created on the way, as OpenSSH does; any other folder must exist.
  const inSshDir = wanted.length === sshDir.length + 1 && sshDir.every((part, i) => wanted[i] === part);
  const folder = getNode(state.root, inSshDir ? homePath : wanted.slice(0, -1));
  const result = sshKeygen({
    opts,
    sshDirShown,
    defaultComment: `${state.user}@${state.hostname}`,
    sshDirExists: getNode(state.root, sshDir)?.type === 'directory',
    inSshDir,
    keyExists: getNode(state.root, wanted)?.type === 'file',
    overwrite: state.keygenOverwrite,
    previousKey: state.keygenOverwrite ? publicKeyAt(state, wantedPub) : undefined,
    keyIsDirectory: wanted.length === 0 || [wanted, wantedPub].some((p) => getNode(state.root, p)?.type === 'directory'),
    folderMissing: folder?.type !== 'directory',
  });
  if ('error' in result) return { lines: result.error, newState: state, status: result.status };

  const root = deepCloneRoot(state.root);
  if (inSshDir && getNode(root, sshDir)?.type !== 'directory') {
    (getNode(root, homePath) as DirectoryNode).children['.ssh'] = makeDir({}, 'drwx------');
  }
  const parent = getNode(root, wanted.slice(0, -1)) as DirectoryNode;
  const name = wanted[wanted.length - 1];
  parent.children[name] = makeFile(result.privateKey, '-rw-------');
  parent.children[`${name}.pub`] = makeFile(result.publicKey, '-rw-r--r--');
  return { lines: result.lines, newState: { ...state, root } };
}

/** `wget`, `curl -o`, `Invoke-WebRequest -OutFile` write the downloaded file where the learner is; `wget -i` reads its list. */
function networkIO(env: TerminalEnv): NetworkIO {
  const save: SaveDownload = (state, file, content) => {
    const target = checkWritable(state, file, env);
    // Only the reason (« Permission denied »): each command words the failure its own way.
    if ('error' in target) return { error: target.error.text.split(': ').pop() ?? target.error.text };
    return { state: { ...state, root: writeFileAt(state.root, target.path, content, false, false, state.umask) } };
  };
  const read = (state: TerminalState, file: string): string | null => {
    const node = getNode(state.root, resolvePath(state, file));
    return node?.type === 'file' ? node.content : null;
  };
  const exists = (state: TerminalState, path: string): boolean => getNode(state.root, resolvePath(state, path)) !== null;
  const isFolder = (state: TerminalState, path: string): boolean => getNode(state.root, resolvePath(state, path))?.type === 'directory';
  return { save, read, exists, isFolder, charge };
}

/** `tee`, `Tee-Object`, `Out-File`… : write the piped text to each file. */
function writeFromPipe(state: TerminalState, files: string[], text: string, append: boolean, env: TerminalEnv, cmdlet?: string): { root: DirectoryNode; errors: OutputLine[] } {
  let root = state.root;
  const errors: OutputLine[] = [];
  for (const named of files) {
    // `… | Out-File $PROFILE -Append`: the variable holds a path here too.
    const f = env === 'windows' && /^\$profile$/i.test(named) ? PS_PROFILE_PATH : named;
    const target = checkWritable({ ...state, root }, f, env, cmdlet);
    if ('error' in target) errors.push(target.error);
    else root = writeFileAt(root, target.path, text, append, false, state.umask);
  }
  return { root, errors };
}

/** Value that follows a PowerShell parameter (`-FilePath x`), case-insensitive. */
function psParam(args: string[], ...names: string[]): string | undefined {
  const i = args.findIndex((a) => names.includes(a.toLowerCase()));
  return i >= 0 ? args[i + 1] : undefined;
}

/** A table printed by the simulator (`Get-Process`, `ps aux`): header line + `----` line. */
function splitHeader(lines: string[]): { header: string[]; rows: string[] } {
  return lines.length >= 2 && /^[\s-]+$/.test(lines[1]) && lines[1].includes('--')
    ? { header: lines.slice(0, 2), rows: lines.slice(2) }
    : { header: [], rows: lines };
}

function compareValues(a: string, b: string, numeric: boolean): number {
  if (numeric) return (parseFloat(a) || 0) - (parseFloat(b) || 0);
  return a.localeCompare(b);
}

/**
 * `sort`, `uniq` and `cut` (GNU): from their files, from standard input, or
 * both (`-`). `sort -o` and `uniq in out` write a file instead of the screen.
 */
/** A file's text for the text tools, or why it cannot be read. */
function readerFor(state: TerminalState, env: TerminalEnv): ReadText {
  return (p) => {
    // A folder closed to this account hides what is in it, even whether the file exists.
    if (closedOnTheWay(state, resolvePath(state, p), env)) return { error: 'denied' };
    const node = getNode(state.root, resolvePath(state, p));
    if (!node) return { error: 'missing' };
    if (node.type === 'directory') return { error: 'directory' };
    return readRefused(state, node, env) ? { error: 'denied' } : { content: charge(node.content) };
  };
}

/** Nested JSON is indented again at each level: what jq writes counts, like a dump. */
function jqResult(args: string[], stdin: string | undefined, state: TerminalState, env: TerminalEnv): TextToolResult {
  const result = runJq(args, stdin, readerFor(state, env));
  for (const line of result.lines) charge(line.text);
  return result;
}

function runTextTool(state: TerminalState, cmd: 'sort' | 'uniq' | 'cut' | 'wc' | 'base64' | 'sha256sum' | 'shasum' | 'strings' | 'xxd', args: string[], stdin: string | undefined, env: TerminalEnv): CommandOutput {
  const read = readerFor(state, env);
  const vars = varsForEnv(state.envVars, env);
  const byBytes = /^(?:C(?:\..*)?|POSIX)$/i.test(own(vars, 'LC_ALL') || own(vars, 'LC_COLLATE') || own(vars, 'LANG') || '');
  const result = cmd === 'sort' ? runSort(args, stdin, read, byBytes) : ({ uniq: runUniq, cut: runCut, wc: runWc, base64: runBase64, sha256sum: runSha256sum, shasum: runShasum, strings: runStrings, xxd: runXxd })[cmd](args, stdin, read, stdinOpenEnded);
  // A dump is four times longer than what it shows: it counts too.
  if (cmd === 'xxd') for (const line of result.lines) charge(line.text);
  if (!result.writeTo) return { lines: result.lines, newState: state, status: result.status, openEnded: result.openEnded };
  const typed = result.writeTo.path;
  const path = resolvePath(state, typed);
  const parent = getNode(state.root, path.slice(0, -1));
  const why = !parent || parent.type !== 'directory' ? 'No such file or directory'
    : getNode(state.root, path)?.type === 'directory' ? 'Is a directory' : undefined;
  if (why) {
    const text = cmd === 'sort' ? `sort: open failed: ${typed}: ${why}` : `${cmd}: ${typed}: ${why}`;
    return { lines: [{ text, type: 'error' }], newState: state, status: cmd === 'sort' ? 2 : 1 };
  }
  return { lines: [], newState: { ...state, root: writeFileAt(state.root, path, result.writeTo.lines.join('\n'), false) }, status: 0 };
}

/** `sed` and `awk`: from their files or from what comes in. `sed -i` writes each file again. */
function runLineEditor(state: TerminalState, cmd: 'sed' | 'awk', args: string[], stdin: string | undefined, env: TerminalEnv): CommandOutput {
  const mac = env === 'macos';
  if (cmd === 'awk') {
    const { lines, status, openEnded } = runAwk(args, stdin, readerFor(state, env), mac);
    for (const line of lines) charge(line.text);
    return { lines, newState: state, status, openEnded };
  }
  const { lines, status, writes = [] } = runSed(args, stdin, readerFor(state, env), mac);
  for (const line of lines) charge(line.text);
  let root = state.root;
  for (const { path: typed, content } of writes) {
    const path = resolvePath(state, typed);
    const folder = getNode(root, path.slice(0, -1));
    // `sed -i.bak/x`, or a folder already named `f.bak`: the copy cannot take that name.
    const why = folder?.type !== 'directory' ? 'No such file or directory' : getNode(root, path)?.type === 'directory' ? 'Is a directory' : null;
    if (why) {
      const from = writes[writes.findIndex((w) => w.path === typed) + 1]?.path ?? typed;
      return { lines: [...lines, { text: mac ? `sed: ${from}: ${why}` : `sed: cannot rename ${from}: ${why}`, type: 'error' }], newState: { ...state, root }, status: mac ? 1 : 4 };
    }
    // sed writes a new file beside the old one, then swaps them: the folder must let it.
    if (writeRefused(state, folder, env)) {
      const text = mac ? `sed: ${typed}: Permission denied` : `sed: couldn't open temporary file ${typed.includes('/') ? typed.replace(/[^/]*$/, '') : './'}sedQ3xTfW: Permission denied`;
      return { lines: [...lines, { text, type: 'error' }], newState: { ...state, root }, status: mac ? 1 : 4 };
    }
    root = writeFileAt(root, path, content, false);
  }
  return { lines, newState: root === state.root ? state : { ...state, root }, status };
}

/** Builtins of bash with no program of the same name on Ubuntu (`ls /usr/bin/cd` fails). */
const SHELL_BUILTINS = new Set(['cd', 'export', 'alias', 'unalias', 'unset', 'source', '.', 'exit', 'set', 'history', 'pushd', 'popd', 'dirs', 'jobs', 'fg', 'bg', 'umask', 'read', 'eval', 'exec', 'shopt', 'declare', 'local', 'type', 'hash']);
/** Builtins that also exist as programs, for `find -exec` and `xargs`; zsh still runs its own. */
const DOUBLE_BUILTINS = new Set(['echo', 'printf', 'pwd', 'test', '[', 'kill', 'true', 'false']);

/**
 * What `find -exec`, `find -delete` and `xargs` need: the node at a path and a
 * way to run one command, both in a state that changes as those commands run.
 */
function commandRunner(start: TerminalState, env: TerminalEnv): { deps: FindDeps; state: () => TerminalState } {
  let s = start;
  return {
    deps: {
      env: env === 'macos' ? 'macos' : 'linux',
      node: (typed) => getNode(s.root, resolvePath(s, typed)) ?? undefined,
      unread: (node) => readRefused(s, node, env),
      closed: (node) => closedFolder(s, node, env),
      behind: (typed) => closedOnTheWay(s, resolvePath(s, typed), env),
      account: (kind, name) => {
        // A number is a uid or gid: GNU find accepts any, 0 is root and 1000 the learner.
        if (/^\d+$/.test(name)) return name === '0' ? 'root' : name === '1000' ? s.user : name;
        return name === s.user || (kind === 'user' ? KNOWN_USERS.has(name) || declaredUser(s.root, name) : knownGroup(name, env) || KNOWN_USERS.has(name) || declaredUser(s.root, name)) ? name : undefined;
      },
      run: (line) => {
        const name = parseArgs(line, expansionVars(s, env))[0] ?? '';
        // find and xargs start programs: a shell builtin (cd, export…) is not one.
        if (SHELL_BUILTINS.has(name)) return { lines: [], ok: false, notFound: true };
        const result = runSimpleLine(s, line, env);
        s = result.newState;
        const notFound = result.lines.length === 1 && result.lines[0].text.startsWith(`${name}: commande introuvable.`);
        const ok = result.status !== undefined ? result.status === 0 : !result.lines.some((l) => l.type === 'error');
        return { lines: result.lines, ok, notFound };
      },
    },
    state: () => s,
  };
}

const runHelpNote = (cmd: string, option: string) => {
  const note = helpNote(cmd, option === '--help' ? 'help' : 'version');
  return { lines: note.lines, status: note.status };
};

/** `rmdir`: removes empty folders only (GNU coreutils 9.4's messages, captured 2 October 2026). */
function cmdRmdir(state: TerminalState, args: string[], env: TerminalEnv = 'linux'): CommandOutput {
  const fail = (...texts: string[]): CommandOutput => ({ lines: texts.map((text) => ({ text, type: 'error' as const })), newState: state, status: 1 });
  const help = "Try 'rmdir --help' for more information.";
  let parents = false;
  let verbose = false;
  let ignoreNonEmpty = false;
  const dirs: string[] = [];
  let options = true;
  for (const a of args) {
    if (options && a === '--') { options = false; continue; }
    if (options && a.startsWith('--')) {
      if (a === '--parents') parents = true;
      else if (a === '--verbose') verbose = true;
      else if (a === '--ignore-fail-on-non-empty') ignoreNonEmpty = true;
      else if (a === '--help' || a === '--version') return { ...runHelpNote('rmdir', a), newState: state };
      else return fail(`rmdir: unrecognized option '${a}'`, help);
      continue;
    }
    if (options && a.startsWith('-') && a !== '-') {
      for (const c of a.slice(1)) {
        if (c === 'p') parents = true;
        else if (c === 'v') verbose = true;
        else return fail(`rmdir: invalid option -- '${c}'`, help);
      }
      continue;
    }
    dirs.push(a);
  }
  if (!dirs.length) return fail('rmdir: missing operand', help);

  let s = state;
  const lines: OutputLine[] = [];
  let status = 0;
  const remove = (dir: string, parent = false): boolean => {
    const node = getNode(s.root, resolvePath(s, dir));
    const last = dir.replace(/\/+$/, '').split('/').pop();
    const path = resolvePath(s, dir);
    const why = last === '.' || last === '..' ? 'Invalid argument'
      : closedOnTheWay(s, path, env) ? 'Permission denied'
      : !node ? 'No such file or directory'
      : node.type !== 'directory' ? 'Not a directory'
      : Object.keys(node.children).length ? 'Directory not empty'
      : writeRefused(s, getNode(s.root, path.slice(0, -1)), env) ? 'Permission denied' : undefined;
    if (why) {
      if (!(why === 'Directory not empty' && ignoreNonEmpty)) {
        // BSD rmdir (macOS) names the folder without quotes: `rmdir: Documents: Directory not empty`.
        const text = env === 'macos' ? `rmdir: ${dir}: ${why}` : `rmdir: failed to remove ${parent ? 'directory ' : ''}'${dir}': ${why}`;
        lines.push({ text, type: 'error' });
        status = 1;
      }
      return false;
    }
    if (verbose) lines.push({ text: `rmdir: removing directory, '${dir}'`, type: 'output' });
    const { newRoot } = cmdRm(s, ['-r', '--', dir]);
    if (newRoot) s = { ...s, root: newRoot };
    return true;
  };
  for (const dir of dirs) {
    if (!remove(dir) || !parents) continue;
    // -p: then each parent named in the path, a/b/c → a/b → a.
    let path = dir.replace(/\/+$/, '');
    while (path.includes('/')) {
      path = path.slice(0, path.lastIndexOf('/'));
      if (!path || !remove(path, true)) break;
    }
  }
  return { lines, newState: s, status };
}

/** A PowerShell table as the simulator prints it, with the blank lines that frame it (`Group-Object`). */
function framedTable(input: string[]): { lead: boolean; header: string[]; rows: string[]; trail: boolean } {
  const lead = input[0] === '';
  const trail = input.length > 1 && input[input.length - 1] === '';
  const { header, rows } = splitHeader(input.slice(lead ? 1 : 0, trail ? -1 : undefined));
  return { lead, header, rows, trail };
}

/** Tables under a title (`   ProviderName: …` of Get-WinEvent, `   Label: …` of Format-Hex): each row with the title it stands under; null for any other text. */
function groupedRows(input: string[]): Array<{ head: string[]; row: string }> | null {
  const isTitle = (l: string) => /^ {3}(?:ProviderName|Label): /.test(l);
  if (input[0] !== '' || !isTitle(input[1] ?? '')) return null;
  const rows: Array<{ head: string[]; row: string }> = [];
  let head: string[] = [];
  for (let i = 0; i < input.length; i++) {
    if (isTitle(input[i])) {
      const start = i;
      while (i < input.length && !/^\s*-[\s-]*--$/.test(input[i])) i++;
      head = input.slice(start, i + 1);
    } else if (input[i] !== '') rows.push({ head, row: input[i] });
  }
  return rows;
}

/**
 * One cell of a simulated PowerShell table. Group-Object's Name can hold
 * spaces, so its columns are read by position (Count is 5 wide, Name 25);
 * other tables have one-word cells.
 */
function tableCell(row: string, columns: string[], column: number): string {
  if (columns[0] === 'count' && columns[1] === 'name') {
    if (column === 0) return row.slice(0, 5).trim();
    if (column === 1) return (columns.length === 2 ? row.slice(6) : row.slice(6, 31)).trim();
    return row.slice(32);
  }
  return row.trim().split(/\s+/)[column] ?? '';
}

/** What `du` and `df` look at. */
const diskDeps = (state: TerminalState, env: TerminalEnv): DiskDeps => ({
  env,
  root: state.root,
  find: (typed) => { const path = resolvePath(state, typed); const node = getNode(state.root, path); return node && { node, path }; },
  denied: (node) => readRefused(state, node, env),
  closed: (node) => closedFolder(state, node, env),
  behind: (typed) => closedOnTheWay(state, resolvePath(state, typed), env),
});

/** What the archive commands read; the text of an archive counts in the line's budget. */
const archiveDeps = (state: TerminalState, env: TerminalEnv): ArchiveDeps => ({
  env,
  user: runningAsRoot ? 'root' : state.user,
  node: (typed) => getNode(state.root, resolvePath(state, typed)),
  place: (typed) => `/${resolvePath(state, typed).join('/')}`,
  denied: (node) => {
    if (node.type === 'file') charge(node.content);
    return readRefused(state, node, env);
  },
  closed: (node) => closedFolder(state, node, env),
  behind: (typed) => closedOnTheWay(state, resolvePath(state, typed), env),
});

/** Leaves on disk what an archive command made or took out, with the rights any other command has. */
function applyArchive(state: TerminalState, result: ArchiveResult, env: TerminalEnv): CommandOutput {
  const { lines, status, writes = [], refused } = result;
  if (!writes.length) return { lines, newState: state, status };
  const root = deepCloneRoot(state.root);
  const errors: OutputLine[] = [];
  const refuse = (path: string, why: string) => { errors.push({ text: refused?.(path, why) ?? `${path}: ${why}`, type: 'error' }); };
  // What an account takes out of an archive is its own; root keeps the owners.
  const owned = (entry: { owner: string; group: string }) => (runningAsRoot ? { owner: entry.owner, group: entry.group } : { owner: state.user, group: state.user });
  // Folders get their own mode once everything is out, as tar and unzip do: a read-only one still fills up.
  const sealed: { made: DirectoryNode; permissions: string }[] = [];
  for (const { path, entry } of writes) {
    // A file really called `~` stays where it is taken out.
    const place = resolvePath(state, path === entry.name && path.startsWith('~') ? `./${path}` : path);
    let folder: DirectoryNode = root;
    let why = '';
    const isFolder = entry.content === undefined;
    for (const [i, name] of place.entries()) {
      const isLast = i === place.length - 1;
      const there: FSNode | undefined = folder.children[name];
      if (isLast && !isFolder) {
        if (there?.type === 'directory') why = 'Is a directory';
        // An old file is taken away and written again: its folder decides, not its own mode.
        else if (writeRefused(state, folder, env)) why = 'Permission denied';
        else folder.children[name] = { ...makeFile(charge(entry.content ?? '')), permissions: entry.permissions, ...owned(entry) };
        break;
      }
      if (there?.type === 'file') { why = isLast ? 'File exists' : 'Not a directory'; break; }
      if (there) { folder = there; continue; }
      if (writeRefused(state, folder, env)) { why = 'Permission denied'; break; }
      const made: DirectoryNode = { ...makeDir({}), ...owned(entry) };
      if (isLast) sealed.push({ made, permissions: entry.permissions });
      folder.children[name] = made;
      folder = made;
    }
    if (why) refuse(path, why);
  }
  for (const { made, permissions } of sealed) made.permissions = permissions;
  return { lines: [...lines, ...errors], newState: { ...state, root }, status: errors.length ? status || (env === 'linux' ? 2 : 1) : status };
}

/** `diff a b` (GNU diffutils): from two files, or a file and standard input (`-`). */
function runDiffTool(state: TerminalState, args: string[], stdin: string | undefined, env: TerminalEnv): CommandOutput {
  const read = readerFor(state, env);
  const isDirectory = (p: string) => getNode(state.root, resolvePath(state, p))?.type === 'directory';
  const result = runDiff(args, stdin, read, isDirectory);
  return { lines: result.lines, newState: state, status: result.status };
}

/**
 * `Compare-Object (Get-Content a.txt) (Get-Content b.txt)` and its Windows
 * aliases `compare` and `diff`. A bare word is a string, not a file: `diff
 * a.txt b.txt` compares the two names, as the real PowerShell does.
 */
/** Compare-Object's own parameters, in the order PowerShell 7.7 lists them. */
const COMPARE_PARAMS = ['ReferenceObject', 'DifferenceObject', 'SyncWindow', 'Property', 'ExcludeDifferent', 'IncludeEqual', 'PassThru', 'Culture', 'CaseSensitive'];
const COMMON_PARAMS = ['Verbose', 'Debug', 'ErrorAction', 'WarningAction', 'InformationAction', 'ProgressAction', 'ErrorVariable', 'WarningVariable', 'InformationVariable', 'OutVariable', 'OutBuffer', 'PipelineVariable'];

function runCompareObject(state: TerminalState, rest: string): CommandOutput {
  const same = (lines: OutputLine[], status = 0): CommandOutput => ({ lines, newState: state, status });
  const token = /\s*(?:\(\s*(?:get-content|gc|cat|type)\s+(?:-path\s+)?('[^']*'|"[^"]*"|[^\s)]+)\s*\)|('[^']*'|"[^"]*"|[^\s]+))/iy;
  const lists: { reference?: string[]; difference?: string[] } = {};
  const switches = new Set<string>();
  const positional: string[][] = [];
  let pending: 'reference' | 'difference' | undefined;
  let m: RegExpExecArray | null;
  token.lastIndex = 0;
  const trimmedRest = rest.trim();
  while (token.lastIndex < trimmedRest.length && (m = token.exec(trimmedRest))) {
    const unquote = (t: string) => t.replace(/^(['"])(.*)\1$/, '$2');
    if (m[1] !== undefined) {
      const path = unquote(m[1]);
      const node = getNode(state.root, resolvePath(state, path));
      if (!node || node.type === 'directory') {
        return same([{ text: `Get-Content: Cannot find path '${displayPathForEnv(resolvePath(state, path), 'windows')}' because it does not exist.`, type: 'error' }], 1);
      }
      const lines = node.content === '' ? [] : charge(node.content).split('\n');
      if (pending) { lists[pending] = lines; pending = undefined; } else positional.push(lines);
      continue;
    }
    const word = m[2];
    const param = /^-(\w+)$/.exec(word)?.[1].toLowerCase();
    if (param) {
      // PowerShell resolves a prefix among the cmdlet's own parameters first,
      // then the common ones (-ErrorAction…); several own matches are ambiguous.
      const own = COMPARE_PARAMS.filter((n) => n.toLowerCase().startsWith(param));
      const exact = own.find((n) => n.toLowerCase() === param);
      if (own.length > 1 && !exact) {
        const all = [...own, ...COMMON_PARAMS.filter((n) => n.toLowerCase().startsWith(param))];
        return same([{ text: `Compare-Object: Parameter cannot be processed because the parameter name '${word.slice(1)}' is ambiguous. Possible matches include: ${all.map((n) => `-${n}`).join(' ')}.`, type: 'error' }], 1);
      }
      const name = exact ?? own[0];
      if (name === 'ReferenceObject') { pending = 'reference'; continue; }
      if (name === 'DifferenceObject') { pending = 'difference'; continue; }
      if (name === 'IncludeEqual' || name === 'ExcludeDifferent' || name === 'CaseSensitive') { switches.add(name.toLowerCase()); continue; }
      if (name || COMMON_PARAMS.some((n) => n.toLowerCase().startsWith(param))) {
        return same([{ text: `Le paramètre -${name ?? word.slice(1)} de Compare-Object n'est pas simulé dans ce terminal d'entraînement.`, type: 'info' }]);
      }
      return same([{ text: `Compare-Object: A parameter cannot be found that matches parameter name '${word.slice(1)}'.`, type: 'error' }], 1);
    }
    if (/^[$(@]/.test(word)) {
      return same([{ text: "Ce terminal d'entraînement simule Compare-Object sur des fichiers lus par Get-Content, (Get-Content a.txt), ou sur des mots. Les variables et les sous-expressions ne sont pas simulées.", type: 'info' }]);
    }
    const value = [unquote(word)];
    if (pending) { lists[pending] = value; pending = undefined; } else positional.push(value);
  }
  for (const list of positional) {
    if (!lists.reference) lists.reference = list;
    else if (!lists.difference) lists.difference = list;
  }
  if (!lists.reference || !lists.difference) {
    const missing = !lists.reference ? 'ReferenceObject' : 'DifferenceObject';
    return same([{ text: `Compare-Object: Cannot process command because of one or more missing mandatory parameters: ${missing}.`, type: 'error' }], 1);
  }
  const rows = compareLines(lists.reference, lists.difference, switches.has('casesensitive'))
    // -ExcludeDifferent alone still lists the equal lines (real pwsh 7.7).
    .filter((r) => (r.side === '==' ? switches.has('includeequal') || switches.has('excludedifferent') : !switches.has('excludedifferent')));
  return same(outLines(compareTable(rows)));
}

/** Script blocks (`Sort-Object { [int]$_ }`) are not simulated: say so rather than print a false error. */
function scriptBlockNote(cmdlet: string, args: string[]): OutputLine[] | null {
  return args.some((a) => a.startsWith('{'))
    ? [{ text: `Les blocs de script { … } de ${cmdlet} ne sont pas simulés dans ce terminal d'entraînement.`, type: 'info' }]
    : null;
}

/** Properties of a process, and the column of Get-Process's table that shows each. */
const PROCESS_COLUMNS: Record<string, string> = {
  name: 'processname', cpu: 'cpu(s)', workingset: 'ws(m)', workingset64: 'ws(m)', ws: 'ws(m)', pm: 'pm(m)', npm: 'npm(k)',
};

/**
 * `Sort-Object` (and `sort`, its alias in PowerShell): plain lines of text
 * through psSortLines; a table by one of its columns (`Get-Process |
 * Sort-Object CPU -Descending`). Ties keep their order, as in PowerShell.
 */
function psSortObject(args: string[], input: string[]): { lines: OutputLine[]; status?: number } {
  const table = framedTable(input);
  // Nothing came down the pipe (the command before it failed): nothing to sort, nothing to say.
  if (input.every((l) => l === '')) {
    const parsed = parsePsArgs(SORT_OBJECT, args);
    return 'switches' in parsed ? { lines: [] } : { lines: [parsed], status: 1 };
  }
  if (!table.header.length) {
    const result = psSortLines(args, input);
    return { lines: result.lines, status: result.status };
  }
  const parsed = parsePsArgs(SORT_OBJECT, args);
  if (!('switches' in parsed)) return { lines: [parsed], status: 1 };
  const columns = table.header[0].trim().split(/\s+/).map((h) => h.toLowerCase());
  const prop = parsed.values.Property?.toLowerCase();
  // Get-Process heads its columns with a unit (`CPU(s)`, `WS(M)`): the property has its own name.
  const wanted = prop !== undefined && !columns.includes(prop) && columns.includes('processname') ? PROCESS_COLUMNS[prop] ?? prop : prop;
  const column = wanted ? columns.indexOf(wanted) : -1;
  // `1,234.50`: the comma of the thousands is not part of the number.
  const cell = (row: string) => (column < 0 ? row : wanted !== prop ? tableCell(row, columns, column).replace(/,/g, '') : tableCell(row, columns, column));
  const rows = table.rows.filter(Boolean);
  const numeric = rows.length > 0 && rows.every((r) => !Number.isNaN(parseFloat(cell(r))));
  const direction = parsed.switches.has('Descending') ? -1 : 1;
  // Groups cannot be compared with each other: without a column, Group-Object's rows keep their order.
  const groups = columns[0] === 'count' && columns[1] === 'name';
  let sorted = groups && !prop ? rows : [...rows].sort((a, b) => direction * compareValues(cell(a), cell(b), numeric));
  if (parsed.values.Top !== undefined) sorted = sorted.slice(0, parseInt(parsed.values.Top, 10) || 0);
  else if (parsed.values.Bottom !== undefined) sorted = sorted.slice(Math.max(0, sorted.length - (parseInt(parsed.values.Bottom, 10) || 0)));
  return { lines: outLines([...(table.lead ? [''] : []), ...table.header, ...sorted, ...(table.trail ? [''] : [])]) };
}

/**
 * A command that reads standard input (the right side of `|`, or `< file`).
 * Commands that do not read it run as usual; unknown readers pass the text through.
 */
function withStdin(input: string[], run: () => CommandOutput): CommandOutput {
  const outer = { stdinQueue, stdinQueueOpen };
  stdinQueue = [...input];
  stdinQueueOpen = stdinOpenEnded;
  try { return run(); } finally { ({ stdinQueue, stdinQueueOpen } = outer); }
}

/** `… | LC_ALL=C sort`: the variables are set for this command only. */
function withVariables(state: TerminalState, words: string[], run: (state: TerminalState, rest: string) => CommandOutput): CommandOutput {
  const first = words.findIndex((w) => !/^[A-Za-z_]\w*=/.test(w));
  if (first < 0) return { lines: [], newState: state, status: 0 };
  const during = { ...state.envVars, ...Object.fromEntries(words.slice(0, first).map((w) => [w.slice(0, w.indexOf('=')), w.slice(w.indexOf('=') + 1)])) };
  const result = run({ ...state, envVars: during }, words.slice(first).map(shellQuote).join(' '));
  return { ...result, newState: { ...result.newState, envVars: state.envVars } };
}

function runFilter(state: TerminalState, text: string, stdin: string, env: TerminalEnv): CommandOutput {
  // Its words are expanded when each command runs, not before.
  if (env !== 'windows' && startsBlock(text)) return withStdin(stdin === '' ? [] : stdin.split('\n'), () => runSimple(state, text, env));
  const parts = parseArgs(text, expansionVars(state, env));
  state = withSubstituted(state);
  if (env !== 'windows' && /^[A-Za-z_]\w*=/.test(parts[0] ?? '') && parts.length > 1) return withVariables(state, parts, (during, rest) => runFilter(during, rest, stdin, env));
  const cmd = (parts[0] ?? '').toLowerCase();
  // Linux tells `WC` from `wc`.
  if (env === 'linux' && parts[0] && cmd !== parts[0]) return withStdin(stdin === '' ? [] : stdin.split('\n'), () => runSimple(state, text, env));
  const otherSystem = env === 'windows' ? unixOnWindows(parts[0] ?? '', state) : powerShellOnUnix(parts[0] ?? '', state);
  if (otherSystem) return otherSystem;
  const args = parts.slice(1);
  const help = printHelp(cmd, args, env, stdoutIsTerminal) ?? shortHelp(cmd, args, env);
  if (help) return readManual(help, state);
  const wrong = env === 'windows' ? wrongName(text) : null;
  if (wrong) return { lines: [{ text: `${wrong.cmdlet}: ${wrong.message}`, type: 'error' }], newState: state, status: 1 };
  const unplayed = unplayedOption(cmd, args, env);
  if (unplayed) return { lines: unplayed, newState: state, status: 1 };
  const flags = args.filter((a) => a.startsWith('-'));
  const operands = args.filter((a) => !a.startsWith('-'));
  const input = stdin === '' ? [] : stdin.split('\n');
  const same = (lines: OutputLine[], s: TerminalState = state): CommandOutput => ({ lines, newState: s });
  // What PowerShell's object cmdlets read: their script block as typed, and whether rows or plain text come in.
  const afterName = text.trim().replace(/^\S+/, '');
  const isTable = stdinIsObjects || framedTable(input).header.length > 0;
  const sortObject = () => psSortByBlock(afterName, input, isTable) ?? psSortObject(args, input);

  switch (cmd) {
    case 'wc': {
      if (env !== 'windows') return runTextTool(state, 'wc', args, stdin, env);
      const { lines, words, bytes } = textCounts(stdin);
      if (flags.some((f) => f.includes('l'))) return same(outLines([String(lines)]));
      if (flags.some((f) => f.includes('w'))) return same(outLines([String(words)]));
      if (flags.some((f) => f.includes('c'))) return same(outLines([String(bytes)]));
      return same(outLines([`${lines} ${words} ${bytes}`]));
    }

    case 'grep':
      return { ...cmdGrep(state, args, env, stdin), newState: state };

    case 'select-string':
    case 'sls':
    case 'findstr': {
      // Select-String ignores case by default; findstr only with /I.
      const whole = cmd === 'findstr' ? args.find((a) => /^\/c:/i.test(a))?.slice(3) : undefined;
      const pattern = whole ?? psParam(args, '-pattern') ?? args.find((a) => !a.startsWith('-') && !(cmd === 'findstr' && a.startsWith('/'))) ?? '';
      const ignoreCase = cmd === 'findstr' ? args.some((a) => a.toLowerCase() === '/i') : !args.some((a) => /^-ca/i.test(a));
      const several = cmd === 'findstr' ? undefined : patternList(text, pattern);
      // `-SimpleMatch`: a dot or a bracket is only itself.
      const simple = cmd !== 'findstr' && args.some((a) => /^-si(m(p(l(e(m(a(t(ch?)?)?)?)?)?)?)?)?$/i.test(a));
      const sought = (several ?? [pattern]).map((p) => (simple ? p.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&') : p));
      const compiled = grepPattern(sought, { dialect: 'js', ignoreCase });
      if (!compiled.ok) return same([{ text: `${cmd === 'findstr' ? 'findstr' : 'Select-String'}: ${compiled.error}`, type: 'error' }]);
      const regex = new RegExp(compiled.source, compiled.flags);
      if (!input.every((line) => affordsPattern(compiled.source, line.length))) return { ...same([{ text: 'Ce motif peut demander un temps énorme sur ce texte : ce terminal d\'entraînement ne l\'essaie pas. Écrivez-le plus simplement.', type: 'info' }]), status: 2 };
      const invert = cmd !== 'findstr' && args.some((a) => /^-notm(a(t(ch?)?)?)?$/i.test(a));
      const matches = input.filter((line) => regex.test(line) !== invert);
      // `-Quiet`: True, and nothing at all when no line of the pipe matches.
      if (cmd !== 'findstr' && args.some((a) => /^-q(u(i(et?)?)?)?$/i.test(a))) return same(outLines(matches.length ? ['True'] : []));
      return { ...same(outLines(matches)), status: matches.length ? 0 : 1 };
    }

    case 'base64':
    case 'sha256sum':
    case 'shasum':
    case 'strings':
    case 'xxd':
      // GNU coreutils; PowerShell has neither (it uses [Convert] and Get-FileHash).
      if (env !== 'windows') return runTextTool(state, cmd, args, stdin, env);
      return runSimple(state, text, env);

    case 'sort':
    case 'uniq':
    case 'cut':
      // Under PowerShell, sort is Sort-Object; uniq and cut do not exist there.
      if (env !== 'windows') return runTextTool(state, cmd, args, stdin, env);
      if (cmd !== 'sort') return runSimple(state, text, env);
      return { ...sortObject(), newState: state };

    case 'sort-object':
      return { ...sortObject(), newState: state };

    case 'foreach-object':
    case 'foreach':
    case '%': {
      if (env !== 'windows') return runSimple(state, text, env);
      const result = psForEachObject(afterName, input, isTable);
      return { lines: result.lines, newState: state, status: result.status };
    }

    case 'get-unique':
    case 'gu': {
      const result = psGetUnique(args, input);
      return { lines: result.lines, newState: state, status: result.status };
    }

    case 'format-hex':
    case 'fhx': {
      const { lines } = runFormatHex(args, input, readerFor(state, env), (p) => displayPathForEnv(resolvePath(state, p), 'windows'));
      for (const line of lines) charge(line.text);
      return same(lines);
    }

    case 'group-object':
    case 'group': {
      const scriptBlock = scriptBlockNote('Group-Object', args);
      if (scriptBlock) return same(scriptBlock);
      const result = psGroupLines(args, input);
      return { lines: result.lines, newState: state, status: result.status };
    }

    case 'head':
    case 'tail': {
      const result = runHeadTail(cmd, args, stdin, readerFor(state, env), env, stdinOpenEnded);
      return { lines: result.lines, newState: state, status: result.status, openEnded: result.openEnded };
    }

    case 'select':
    case 'select-object': {
      // `select` is its alias, in PowerShell only.
      if (cmd === 'select' && env !== 'windows') return runSimple(state, text, env);
      // `iwr url | Select-Object -ExpandProperty Content`: the text of the page.
      if (/^-exp\w*$/i.test(args[0] ?? '') && args[1]?.toLowerCase() === 'content' && /^StatusCode\s+: \d/.test(input[0] ?? '')) {
        const page = input.slice(input.findIndex((l) => l.startsWith('Content ')));
        return same(outLines(page.map((l, i) => (i ? l : l.replace(/^Content\s+: /, '')))));
      }
      // A table keeps its title and the blank lines around it; only its rows are picked.
      const grouped = groupedRows(input);
      if (grouped && args.some((a) => /^-(u|e|p)/i.test(a) || !/^-|^\d+$/.test(a))) {
        return same([{ text: 'Ici, Select-Object choisit des lignes avec -First, -Last et -Skip, pas des propriétés de cet objet.', type: 'info' }]);
      }
      const table = framedTable(input);
      const { lead, header, trail } = table;
      const framed = header.length > 0;
      // Plain lines keep their blank lines: only a table's frame is set aside.
      const rows = grouped ? grouped.map((_, i) => String(i)) : framed ? table.rows : input;
      const first = psParam(args, '-first');
      const last = psParam(args, '-last');
      const skip = parseInt(psParam(args, '-skip') ?? '0', 10) || 0;
      let picked = rows.slice(skip);
      // -Last picks before -Unique (`-Unique -Last 1` is the last line); -First after it.
      if (last !== undefined && first === undefined) picked = picked.slice(Math.max(0, picked.length - (parseInt(last, 10) || 0)));
      // -Unique keeps the first of each line, case included (-CaseInsensitive ignores it).
      if (args.some((a) => /^-u(n(i(q(ue?)?)?)?)?$/i.test(a))) {
        const caseInsensitive = args.some((a) => /^-caseinsensitive$/i.test(a));
        const key = (l: string) => (caseInsensitive ? l.toLowerCase() : l);
        picked = picked.filter((line, i) => picked.findIndex((other) => key(other) === key(line)) === i);
      }
      if (first !== undefined) picked = picked.slice(0, parseInt(first, 10) || 0);
      if (grouped) {
        const kept = picked.map((i) => grouped[Number(i)]);
        const text = kept.flatMap((r, i) => [...(r.head === kept[i - 1]?.head ? [] : ['', ...r.head]), r.row]);
        return same(outLines(text.length ? [...text, ''] : []));
      }
      return same(outLines([...(framed && lead ? [''] : []), ...header, ...picked, ...(framed && trail ? [''] : [])]));
    }

    case 'measure-object':
    case 'measure': {
      // Rows of a table, not its titles; a blank line of a file is a string like another.
      const table = framedTable(input);
      // `ls -Recurse | tee liste.txt | measure`: the folders named above the rows are no rows.
      const files = input.some((l) => /^ {4}Directory: /.test(l)) ? input.filter((l) => /^[dl-][a-z-]{4,5}\s+\d/.test(l)) : null;
      const objects = files ?? groupedRows(input) ?? (table.header.length ? table.rows.filter((l) => l.trim() !== '') : null);
      const items = input.filter((l) => l.trim() !== '');
      const count = objects ? objects.length : input.length;
      const lower = flags.map((f) => f.toLowerCase());
      if (lower.some((f) => ['-line', '-word', '-character'].includes(f))) {
        // PowerShell 7.6's table (21 December 2026): a column that was not asked for stays empty,
        // and the line ends are not characters.
        const cell = (flag: string, value: number, width: number) => (lower.includes(flag) ? String(value) : '').padStart(width);
        const words = stdin.split(/\s+/).filter(Boolean).length;
        const characters = input.reduce((sum, l) => sum + [...l].length, 0);
        return same(outLines([
          '',
          'Lines Words Characters Property',
          '----- ----- ---------- --------',
          `${cell('-line', items.length, 5)} ${cell('-word', words, 5)} ${cell('-character', characters, 10)}`.trimEnd(),
          '',
        ]));
      }
      // `Get-ChildItem … | Measure-Object Length -Sum`: the sizes arrive one per line, `-` for a folder.
      if (stdinIsObjects && measuresLength(text)) {
        const sizes = input.filter((l) => /^\d+$/.test(l)).map(Number);
        const sum = sizes.reduce((a, b) => a + b, 0);
        // `-Average`, `-Max`…: the other results asked for in the same command.
        const also = (name: string, value: number) => (text.split(/\s+/).some((w) => w.length > 2 && `-${name}`.startsWith(w.toLowerCase())) ? psNumber(value) : '');
        const rows = [['Count', sizes.length], ['Average', also('average', sum / sizes.length)], ['Sum', sum], ['Maximum', also('maximum', sizes.reduce((a, b) => Math.max(a, b), 0))], ['Minimum', also('minimum', sizes.reduce((a, b) => Math.min(a, b), Infinity))], ['StandardDeviation', ''], ['Property', 'Length']];
        return same(sizes.length ? outLines(['', ...rows.map(([k, v]) => `${String(k).padEnd(17)} : ${v}`), '']) : []);
      }
      // PowerShell 7.6's list (1 October 2026): a blank line, then every property, empty ones included.
      return same(outLines(['', `Count             : ${count}`, ...['Average', 'Sum', 'Maximum', 'Minimum', 'StandardDeviation', 'Property'].map((p) => `${p.padEnd(17)} : `), '']));
    }

    case 'tee':
    case 'tee-object': {
      // Under PowerShell, `tee` is Tee-Object.
      if (cmd === 'tee' && env !== 'windows') {
        const targets = teeTargets(args);
        if ('status' in targets) return same(targets.lines);
        const { root, errors } = writeFromPipe(state, targets.files, stdin, targets.append, env, 'tee');
        // It opens its files before it reads: the errors come first.
        return { ...same([...errors, ...outLines(input)], { ...state, root }), openEnded: stdinOpenEnded };
      }
      const append = flags.some((f) => ['-a', '--append', '-append'].includes(f.toLowerCase()));
      const files = cmd === 'tee'
        ? operands
        : [psParam(args, '-filepath', '-path', '-literalpath') ?? (psParam(args, '-variable') ? undefined : operands[0])].filter((f): f is string => !!f);
      const { root, errors } = writeFromPipe(state, files, stdin, append, env);
      return { ...same([...outLines(input), ...errors], { ...state, root }), openEnded: stdinOpenEnded };
    }

    case 'sudo':
      if (env === 'windows' || !args.length || (args[0].startsWith('-') && args[0] !== '-u') || parts[0] !== cmd) return runSimple(state, text, env);
      // The first word is `sudo`, however it is quoted (`"sudo"`, `\\sudo`).
      return cmdSudo(args, state, env, { text: text.trim().replace(/^\S+\s+/, ''), stdin });

    case 'out-file':
    case 'set-content':
    case 'add-content':
    case 'ac':
    // Its lines are made in psRecords.ts, and written here.
    case 'export-csv': {
      const literal = psParam(args, '-literalpath', '-pspath', '-lp');
      // The value of `-Encoding utf8` is not the name of the file.
      const bare = args.filter((a, i) => !a.startsWith('-') && !/^-(?:encoding|width|filter|include|exclude|credential|stream|value|inputobject|delimiter|usequotes|quotefields)$/i.test(args[i - 1] ?? ''));
      const file = literal ?? psParam(args, '-filepath', '-path') ?? bare[0];
      if (!file) return same([{ text: `${parts[0]}: indiquez un fichier, par exemple ${parts[0]} sortie.txt`, type: 'error' }]);
      const has = (name: string) => flags.some((f) => f.toLowerCase() === name);
      const append = cmd === 'add-content' || cmd === 'ac' || has('-append');
      const cmdlet = cmd === 'out-file' ? 'Out-File' : cmd === 'export-csv' ? 'Export-Csv' : append ? 'Add-Content' : 'Set-Content';
      const content = /Content$/.test(cmdlet);
      const missing = content && !literal && /[*?[]/.test(file) && !expandWindowsPath(state, file).length;
      if (has('-whatif') && !missing) {
        const one = (f: string) => (content ? whatIf(cmdlet.replace('-', ' '), `Path: ${displayPathForEnv(resolvePath(state, f), env)}`) : whatIf('Output to File', f));
        return same((content && !literal ? expandWindowsPath(state, file) : [file]).map(one));
      }
      const files = content && !literal && /[*?[]/.test(file) ? expandWindowsPath(state, file) : [file];
      if (!files.length) return { ...same([{ text: `${cmdlet}: An object at the specified path ${file} does not exist, or has been filtered by the -Include or -Exclude parameter.`, type: 'error' }]), status: 1 };
      if (cmdlet === 'Out-File' && !append && has('-noclobber') && getNode(state.root, resolvePath(state, file))) return { ...same([{ text: `Out-File: The file '${displayPathForEnv(resolvePath(state, file), env)}' already exists.`, type: 'error' }]), status: 1 };
      const { root, errors } = writeFromPipe(state, files, has('-nonewline') && cmdlet !== 'Export-Csv' ? input.join('') : stdin, append, env, cmdlet);
      // Each value is written to every file before the next one: it comes out as many times.
      const passed = content && has('-passthru') ? input.flatMap((line) => files.map(() => line)) : [];
      return same([...errors, ...outLines(passed)], { ...state, root });
    }

    case 'out-null':
      return same([]);

    case 'kill':
    case 'stop-process':
    case 'spps': {
      // On Windows `kill` is an alias of Stop-Process; bash's kill does not read its input.
      if (cmd === 'kill' && env !== 'windows') return runSimple(state, text, env);
      // The processes arrive through the pipe (`Get-Process node | Stop-Process`). Nothing is printed on success.
      let next = state;
      const lines: OutputLine[] = [];
      for (const row of input) {
        // A row of Get-Process (four figures, Id, SI, then the name) or a bare Id (`| Select-Object -ExpandProperty Id`).
        const id = row.match(/^\s*\d+(?:\s+[\d,]+\.\d\d){3}\s+(\d+)\s+\d+\s+\S+\s*$/)?.[1] ?? row.match(/^\s*(\d+)\s*$/)?.[1];
        if (!id) continue;
        const result = stopProcess(id, next, 'stop-process');
        next = result.newState;
        lines.push(...result.lines);
      }
      return same(lines, next);
    }

    case 'cat':
      if (env !== 'windows') {
        const result = runCat(args, stdin, readerFor(state, env), stdinOpenEnded);
        return { lines: result.lines, newState: state, status: result.status, openEnded: result.openEnded };
      }
      return operands.length ? runSimple(state, text, env) : same(outLines(input));

    case 'get-content':
    case 'gc':
      // With a file argument they read the file and ignore standard input.
      return operands.length ? runSimple(state, text, env) : same(outLines(input));

    case 'where-object':
    case 'where':
    case '?': {
      if (env !== 'windows' && cmd !== 'where-object') return runSimple(state, text, env);
      const result = psWhereObject(afterName, input, isTable);
      return { lines: result.lines, newState: state, status: result.status };
    }

    case 'set-netfirewallrule':
    case 'enable-netfirewallrule':
    case 'disable-netfirewallrule':
    case 'remove-netfirewallrule': {
      if (env !== 'windows') return runSimple(state, text, env);
      const { lines, state: after } = pipedFirewallRule(state, cmd, args, input);
      return same(lines, after);
    }

    case 'disable-netadapter':
    case 'enable-netadapter': {
      if (env !== 'windows') return runSimple(state, text, env);
      const { lines, state: after } = pipedNetAdapter(state, cmd, args, input);
      return same(lines, after);
    }

    case 'ssh-keygen': {
      // `ssh-keyscan … | ssh-keygen -lf -`: the keys come through the pipe.
      const parsed = keygenOptions(args);
      if (!('opts' in parsed) || !parsed.opts.l || parsed.opts.f !== '-') return runSimple(state, text, env);
      const found = fingerprintLines(stdin, parsed.opts.v !== undefined);
      return found ? same(outLines(found)) : { ...same([{ text: '(stdin) is not a public key file.', type: 'error' }]), status: 255 };
    }

    case 'diff':
      if (env === 'windows') return runSimple(state, text, env);
      return runDiffTool(state, args, stdin, env);

    case 'format-list':
    case 'fl': {
      const events = env === 'windows' && stdinIsObjects ? groupedRows(input) : null;
      const names = (psParam(args, '-property') ?? args.filter((a) => !a.startsWith('-')).join(',')).split(',').map((n) => n.trim()).filter(Boolean);
      const list = events && listEvents(state, events.map((r) => r.row), names);
      return same(outLines(list?.length ? list : input));
    }

    case 'less':
    case 'more':
      return readManual(runPager(cmd, args, stdin, readerFor(state, env), env, stdoutIsTerminal), state);

    case 'jq':
      // Absent, or not installed yet: the shell says so.
      if (env === 'windows' || missingPackage(cmd, state, env)) return runSimple(state, text, env);
      return { ...jqResult(args, stdin, state, env), newState: state };

    case 'format-table':
    case 'ft':
    case 'out-host':
    case 'oh':
    case 'out-string':
      if (env === 'windows' && /^(?:out-host|oh)$/.test(cmd) && args.some((a) => /^-p(?:a(?:g(?:i(?:ng?)?)?)?)?$/i.test(a))) return readManual(runPager('more', [], stdin, readerFor(state, env), env, stdoutIsTerminal), state);
      // Displayed as received: the simulator does not filter objects.
      return same(outLines(input));

    case 'claude':
      // `git diff | claude "…"`: the lessons teach the pattern; the tool runs on the learner's machine.
      return same([{ text: `(claude reçoit ${input.length} ligne(s) par le pipe — Claude Code n'est pas simulé dans ce terminal, essayez-le sur votre machine.)`, type: 'info' }]);

    case 'xargs': {
      if (env === 'windows') return runSimple(state, text, env);
      const runner = commandRunner(state, env);
      const result = runXargs(args, stdin, runner.deps);
      return { lines: result.lines, newState: { ...state, root: runner.state().root, processes: runner.state().processes, ...keptOf(runner.state()) }, status: result.status };
    }

    case 'sed':
    case 'awk':
      return env === 'windows' ? runSimple(state, text, env) : runLineEditor(state, cmd, args, stdin, env);

    case 'tr':
      if (env === 'windows') return runSimple(state, text, env);
      return { ...runTr(args, stdin), newState: state };

    default:
      // A command that does not read standard input runs as usual (`echo x | mkdir d`);
      // a script, a function or `read` finds the lines in the queue.
      return withStdin(input, () => runSimple(state, text, env));
  }
}

/** The exit status of a command: its own, or 1 as soon as it printed an error. */
const statusOf = (r: CommandOutput): number => r.status ?? (r.lines.some((l) => l.type === 'error') ? 1 : 0);

/** What the `$(…)` of the command being run gave: one run each, even when its words are read twice. */
interface Substitutions {
  done: Map<string, string>;
  errors: OutputLine[];
  status?: number;
  /** What they changed outside their subshell (files, processes), not yet handed to the command. */
  changed?: Pick<TerminalState, 'root' | 'git' | 'otherRepos' | 'crontabRemoved' | 'processes'>;
}
const newSubstitutions = (): Substitutions => ({ done: new Map(), errors: [] });
let substitutions = newSubstitutions();
let substitutionDepth = 0;
const MAX_SUBSTITUTION_DEPTH = 8;

/** The state with what the `$(…)` of the command changed: `X=$(touch f)` creates the file. Handed over once. */
function withSubstituted(state: TerminalState): TerminalState {
  const { changed } = substitutions;
  if (!changed) return state;
  substitutions.changed = undefined;
  return { ...state, ...changed };
}

/** Runs the command of a `$(…)` in a subshell: its output becomes text, its errors go to the screen. */
function runSubstitution(state: TerminalState, command: string, env: TerminalEnv): string {
  const known = substitutions.done.get(command);
  if (known !== undefined) return known;
  if (substitutionDepth >= MAX_SUBSTITUTION_DEPTH) throw new ExpansionError('Trop de $(…) imbriqués pour ce terminal d\'entraînement.', true);
  const outer = { substitutions, stdoutIsTerminal, stdoutIsFormatted, stdinOpenEnded, jump, loopDepth };
  const start = { ...state, ...substitutions.changed };
  substitutions = newSubstitutions();
  stdoutIsTerminal = false;
  stdoutIsFormatted = false;
  stdinOpenEnded = false;
  loopDepth = 0;
  substitutionDepth++;
  let result: CommandOutput;
  let inner: OutputLine[] = [];
  try {
    // `$(<f)` is `$(cat f)`, said faster.
    result = command.trim() ? runLine(start, command.trim().replace(/^<\s*(?=\S+$)/, 'cat '), env) : { lines: [], newState: start };
    inner = substitutions.errors;
  } finally {
    substitutionDepth--;
    ({ substitutions, stdoutIsTerminal, stdoutIsFormatted, stdinOpenEnded, loopDepth } = outer);
    if (loopTurns <= MAX_LOOP_TURNS) jump = outer.jump;
  }
  const toScreen = (l: OutputLine) => l.type === 'error' || l.type === 'info' || Boolean(l.stderr);
  const text = charge(result.lines.filter((l) => !toScreen(l)).map((l) => l.text).join('\n').replace(/\n+$/, ''));
  substitutions.done.set(command, text);
  substitutions.errors.push(...inner, ...result.lines.filter(toScreen));
  substitutions.status = statusOf(result);
  const { root, git, processes } = result.newState;
  if (root !== state.root || git !== state.git || processes !== state.processes || result.newState.crontabRemoved !== state.crontabRemoved) {
    substitutions.changed = { root, ...keptOf(result.newState), ...(processes ? { processes } : {}) };
  }
  return text;
}

/** `Measure-Object Length -Sum`, in any order (`measure -Sum -Property Length`). */
const measuresLength = (stage: string): boolean =>
  /^\s*measure(?:-object)?\s/i.test(stage) && /\slength(?=\s|$)/i.test(stage) && /\s-s(?:um?)?(?=\s|$)/i.test(stage);

/** Runs `a | b | c` with its redirections; `status` is the one of the last command. */
function runPipeline(state: TerminalState, stages: Stage[], env: TerminalEnv): PipelineResult {
  let s = state;
  let screen: OutputLine[] = [];
  let piped: string | undefined;
  let pipedOpen = false;
  let screenOpen = false;
  let status = 0;
  let clear = false;

  if (env === 'windows') {
    // PowerShell reads the whole line first: a mistake in it, and nothing runs.
    for (const { text } of stages) {
      const mistake = psReadMistake(text);
      if (mistake) return { lines: [{ text: mistake, type: 'error' }], newState: state, status: 1, clear, openEnded: false };
      const replace = stages.length > 1 ? readPsReplace(text) : null;
      if (replace && 'refused' in replace) return { lines: runSimple(state, text, env).lines, newState: state, status: 1, clear, openEnded: false };
    }
  }

  // A `(` without quotes stops bash before Starship: `success_symbol [>](blue)`.
  const styled = env === 'linux' && stages.find((stage) => /^starship\s/.test(stage.text));
  if (styled && [styled.text, ...styled.redirects.map((r) => (r.kind === 'file' ? r.raw : ''))].some((text) => /\(/.test(text.replace(/\\.|'[^']*'|"[^"]*"|\$\([^)]*\)/g, '')))) {
    return { lines: [syntaxError("syntax error near unexpected token `('", env)], newState: state, status: 2, clear, openEnded: false };
  }

  // Objects from Get-ChildItem & co. stay objects through Sort-Object or
  // Select-Object, until a cmdlet turns them into text.
  let upstreamObjects = false;
  // `Get-ChildItem -Name | Sort-Object > liste.txt`: PowerShell opens the last file before it lists.
  if (env === 'windows' && stages.length > 1 && LISTING.test(stages[0].text.trim())) {
    const last = stages[stages.length - 1];
    const into = last.redirects.find((r) => r.kind === 'file' && r.fd !== 2);
    const name = into?.kind === 'file' ? into.target : writtenBy(last.text.trim());
    const target = name && !isNullDevice(name, env) ? checkWritable(state, name, env) : null;
    if (target && 'path' in target && !getNode(state.root, target.path)) state = { ...state, root: writeFileAt(state.root, target.path, '', false, false, state.umask) };
  }
  for (let i = 0; i < stages.length; i++) {
    const stage = stages[i];
    const isLast = i === stages.length - 1;
    // Every command of a pipeline starts in the caller's directory and variables;
    // only the files written by earlier commands are shared.
    const base: TerminalState = i === 0 ? state : { ...state, root: s.root, ...keptOf(s), ...(s.processes ? { processes: s.processes } : {}) };
    const fds: Record<Fd, Sink> = { 1: isLast ? { kind: 'screen', fd: 1 } : { kind: 'pipe' }, 2: { kind: 'screen', fd: 2 } };
    const files = new Map<string, OpenFile>();
    let openError: OutputLine | undefined;

    for (const r of stage.redirects) {
      if (r.kind === 'dup') {
        fds[r.fd] = fds[r.to];
        continue;
      }
      const named = redirectTarget(base, r.raw, r.target, env);
      if ('error' in named) { openError = named.error; break; }
      let sink: Sink;
      if (isNullDevice(named.target, env)) {
        sink = { kind: 'null' };
      } else {
        const target = checkWritable(base, named.target, env);
        if ('error' in target) { openError = target.error; break; }
        const key = target.path.join('/');
        if (!files.has(key)) files.set(key, { path: target.path, typed: named.target, append: r.append, chunks: [] });
        sink = { kind: 'file', key };
      }
      if (r.fd === 'both') { fds[1] = sink; fds[2] = sink; } else fds[r.fd] = sink;
    }

    // The shell empties a file it redirects to before the command runs: `sort f > f` loses f.
    let start = base;
    // bash expands `$(…)` first, so `echo "$(cat f)" > f` keeps f: such a command is left as it is.
    // A new file is there too: `ls > liste.txt` finds its own name in the list.
    if (!openError && !/\$\(|`/.test(stage.text)) {
      for (const f of files.values()) {
        if (getNode(start.root, f.path) ? !f.append && env !== 'windows' : true) start = { ...start, root: writeFileAt(start.root, f.path, '', false, false, start.umask) };
      }
    }

    let stdin = piped;
    // Errors of the commands inside this stage's `$(…)` go to the screen, before its own output.
    const outerSubstitutions = substitutions;
    substitutions = newSubstitutions();
    if (!openError && stage.stdinFile !== undefined) {
      const named = redirectTarget(base, stage.stdinRaw ?? stage.stdinFile, stage.stdinFile, env);
      if ('error' in named) openError = named.error;
      else {
        const node = getNode(start.root, resolvePath(start, named.target));
        const path = resolvePath(start, named.target);
        if (closedOnTheWay(start, path, env) || (node?.type === 'file' && readRefused(start, node, env))) openError = openFailure(named.target, 'Permission denied', env);
        else if (node?.type === 'file') stdin = charge(node.content);
        else openError = openFailure(named.target, node ? 'Is a directory' : 'No such file or directory', env);
      }
    }

    if (!openError && stage.stdinText !== undefined) stdin = charge(parseArgs(stage.stdinText, { ...expansionVars(start, env), glob: undefined, oneWord: true }).join(' '));

    const openEnded = pipedOpen && stage.stdinFile === undefined && stage.stdinText === undefined;
    piped = '';
    pipedOpen = false;
    if (openError) {
      substitutions = outerSubstitutions;
      // Like bash: a redirection that cannot be opened stops this command only.
      screen.push(openError);
      status = 1;
      continue;
    }

    const outerTerminal = stdoutIsTerminal;
    const outerFormatted = stdoutIsFormatted;
    const outerSizes = stdoutIsSizes;
    const nextCmd = isLast ? '' : (stages[i + 1].text.trim().split(/\s+/)[0] ?? '').toLowerCase();
    stdoutIsTerminal = outerTerminal && fds[1].kind === 'screen';
    stdoutIsFormatted = outerFormatted && (fds[1].kind !== 'pipe' || FORMATTING_CMDLETS.has(nextCmd));
    stdoutIsSizes = env === 'windows' && fds[1].kind === 'pipe' && measuresLength(stages[i + 1].text);
    const stageCmd = (stage.text.trim().split(/\s+/)[0] ?? '').toLowerCase();
    stdinIsObjects = env === 'windows' && i > 0 && upstreamObjects;
    if (OBJECT_CMDLETS.has(stageCmd)) upstreamObjects = true;
    else if (!OBJECT_PASSING_CMDLETS.has(stageCmd)) upstreamObjects = false;
    const outerOpenEnded = stdinOpenEnded;
    const outerPipeline = inPipeline;
    inPipeline ||= stages.length > 1;
    stdinOpenEnded = openEnded;
    let result: CommandOutput;
    try {
      result = stdin !== undefined && stage.text !== '' ? runFilter(start, stage.text, stdin, env) : runSimple(start, stage.text, env);
    } catch (e) {
      // zsh prepares a program's words in a process of its own: only that command fails.
      if (!(e instanceof NoMatchError) || (env !== 'windows' && startsBlock(stage.text)) || SHELL_BUILTINS.has(stageCmd) || DOUBLE_BUILTINS.has(stageCmd)) throw e;
      result = { lines: [syntaxError(e.message, env)], newState: base, status: 1 };
    } finally {
      stdoutIsTerminal = outerTerminal;
      stdoutIsFormatted = outerFormatted;
      stdoutIsSizes = outerSizes;
      stdinIsObjects = false;
      stdinOpenEnded = outerOpenEnded;
      inPipeline = outerPipeline;
      screen.push(...substitutions.errors);
      substitutions = outerSubstitutions;
    }
    if (result.clear) { screen = []; clear = true; }
    status = statusOf(result);
    // A subshell: its `exit` or its `break` stays in it.
    if (stages.length > 1 && loopTurns <= MAX_LOOP_TURNS) jump = null;

    // What runs inside something else keeps its stream, for a `2>` or a `|` around it.
    const nested = env !== 'windows' && scriptDepth + substitutionDepth + blockDepth > 0;
    const toPipe: string[] = [];
    for (const line of result.lines) {
      // Simulator notes are for the learner, never part of a stream.
      // Write-Host output goes to the host, past any `>` or `|`.
      const onError = line.type === 'error' || line.stderr;
      const sink = (line.type === 'info' && !line.stderr) || (result.toHost && !onError) ? { kind: 'screen' as const, fd: undefined } : fds[onError ? 2 : 1];
      if (sink.kind === 'screen') screen.push(!nested || !sink.fd || (sink.fd === 2) === Boolean(onError) ? line : sink.fd === 2 ? { ...line, stderr: true } : { text: line.text, type: 'output' });
      else if (sink.kind === 'pipe') toPipe.push(line.text);
      else if (sink.kind === 'file') files.get(sink.key)!.chunks.push(line.text);
    }
    piped = toPipe.join('\n');
    pipedOpen = Boolean(result.openEnded);
    screenOpen = pipedOpen && isLast && fds[1].kind === 'screen';

    s = result.newState;
    for (const f of files.values()) s = { ...s, root: writeFileAt(s.root, f.path, f.chunks.join('\n'), f.append, f.chunks.length > 0 && !result.openEnded, s.umask) };
  }

  // Each command of a real pipeline runs in a subshell: only what it changes outside
  // the shell stays, files on disk and processes of the machine (`… | Stop-Process`).
  // zsh runs the last one in the shell itself: `… | read x` keeps `x`.
  const newState = stages.length > 1 && shellOf(env) !== 'macos' ? afterSubshell(state, s) : s;
  return { lines: screen, newState, status, clear, openEnded: screenOpen };
}

/** What a subshell leaves behind it: the machine, not its variables nor its folder. */
const afterSubshell = (before: TerminalState, s: TerminalState): TerminalState =>
  ({ ...before, root: s.root, ...keptOf(s), ...(s.processes ? { processes: s.processes } : {}), ...(s.firewallRules ? { firewallRules: s.firewallRules } : {}), ...(s.sudoAuthenticated ? { sudoAuthenticated: true } : {}) });

// ─── Tasks in the background (commands/jobs.ts, commands/psJobs.ts) ───────────

/** Seconds spent in `sleep` by the line, or by the task being run. */
let slept = 0;
/** A task runs in a shell of its own: it sees no other task, and cannot wait for itself. */
let taskDepth = 0;
let pieceDepth = 0;
const MAX_PIECES = 50;
/** Tasks belong to the terminal: a script or a `$(…)` runs `a &` like any other command. */
const hasTasks = () => scriptDepth === 0 && substitutionDepth === 0 && functionDepth === 0 && blockDepth === 0 && taskDepth === 0;

/** Pieces of a line, one after the other, some of them sent to the background. */
function oneByOne(state: TerminalState, pieces: { text: string; background: boolean }[], env: TerminalEnv): CommandOutput {
  let s = state;
  let lines: OutputLine[] = [];
  let clear = false;
  let open = false;
  // `alias b='b & b'`: each piece reads its aliases again.
  if (pieceDepth >= MAX_PIECES) throw new TooManyCommands();
  for (const { text, background } of pieces) {
    pieceDepth++;
    let r: CommandOutput;
    try {
      r = background ? launch(s, text, env) : runLine(s, text, env);
    } finally {
      pieceDepth--;
    }
    if (r.clear) { lines = []; clear = true; }
    lines = appendOutput(lines, open && !r.clear, r.lines);
    if (r.lines.length || r.clear) open = Boolean(r.openEnded);
    s = { ...r.newState, lastStatus: statusOf(r) };
    if (jump) break;
  }
  return { lines, newState: s, status: s.lastStatus, clear: clear || undefined, openEnded: open || undefined };
}

interface TaskRun { state: TerminalState; lines: OutputLine[]; status: number; seconds: number; rest?: string; from: string; clear?: boolean }

/** Runs a list until its first pause (`sleep 5 && echo fini`): what follows waits for the end of it. */
function runUntilPause(start: TerminalState, text: string, env: TerminalEnv): TaskRun {
  const windows = env === 'windows';
  const parts: ListPart[] = windows ? psSplit(text, ';').filter((t) => t.trim()).map((t, i) => ({ op: i ? ';' : null, text: t.trim() })) : splitList(text, env) ?? [{ op: null, text }];
  const joined = (from: number) => parts.slice(from).map((p, i) => (i ? `${p.op} ${p.text}` : p.text)).join(' ');
  const run: TaskRun = { state: start, lines: [], status: 0, seconds: 0, from: text };
  for (const [i, part] of parts.entries()) {
    if ((part.op === '&&' && run.status !== 0) || (part.op === '||' && run.status === 0) || !part.text) continue;
    const pause = windows ? psPause(part.text) : pauseOf(part.text);
    if (pause !== undefined) {
      const next = parts[i + 1];
      // `true && …`: what follows still depends on how the pause ended.
      const rest = next ? `${windows ? '' : `true ${next.op} `}${joined(i + 1)}` : undefined;
      return { ...run, status: 0, seconds: run.seconds + pause, rest, from: joined(i) };
    }
    const before = slept;
    const r = runLine(run.state, part.text, env);
    run.seconds += slept - before;
    slept = before;
    run.lines = r.clear ? r.lines : [...run.lines, ...r.lines];
    run.clear ||= r.clear;
    run.status = statusOf(r);
    run.state = { ...r.newState, lastStatus: run.status };
    if (jump) break;
  }
  return run;
}

/** Runs a part of a task with the tasks of the terminal out of its sight, then puts them back. */
function inTask(state: TerminalState, text: string, env: TerminalEnv): TaskRun {
  const { list, ps, psGiven, bang, foreground } = jobsOf(state);
  taskDepth++;
  try {
    const ran = runUntilPause(withJobs(state, { list: [], ps: [], foreground: undefined }), text, env);
    const alive = new Set(processesOf(ran.state).map((p) => p.pid));
    // `sleep 9 && kill 4101 &` stops the process of another task all the same.
    const kept = list.map((j) => (isOver(j) || alive.has(j.pid) ? j : { ...j, signal: 15, late: true }));
    return { ...ran, state: withJobs(ran.state, { list: kept, ps, psGiven, bang, foreground }) };
  } finally {
    taskDepth--;
  }
}

/** What a task leaves behind it, the tasks it stopped included. The clock is the terminal's: time in a task is not time here. */
const afterTask = (before: TerminalState, after: TerminalState): TerminalState => withJobs({ ...afterSubshell(before, after), jobs: after.jobs }, { clock: jobsOf(before).clock });

/** `command &`: a task with its number, its process, and what it writes at once. */
function launch(state: TerminalState, text: string, env: TerminalEnv): CommandOutput {
  if (!hasTasks()) {
    const r = runLine(state, text, env);
    return { lines: r.lines, newState: afterSubshell(state, r.newState), status: 0 };
  }
  const full = tooManyJobs(jobsOf(state).list.length);
  if (full) return { lines: [full], newState: state, status: 1 };
  const { state: started, job } = newJob(state, text, env);
  const ran = inTask(started, text, env);
  let s = afterTask(started, ran.state);
  const over = ran.seconds === 0 && ran.rest === undefined;
  if (over) s = endProcess(s, job.pid);
  const kept: SimJob = { ...job, command: env === 'macos' ? ran.from : text, ends: jobsOf(s).clock + ran.seconds, exit: ran.status, ...(ran.rest !== undefined && { rest: ran.rest }), ...(over && { status: ran.status, late: true }) };
  s = withJobs(s, { list: [...jobsOf(s).list, kept], bang: job.pid });
  return { lines: [{ text: `[${job.id}] ${job.pid}`, type: 'output', stderr: true }, ...ran.lines], newState: s, status: 0 };
}

const isPastLimits = (e: unknown): boolean => e instanceof TooManyCommands || e instanceof LineTooLarge || e instanceof FilesystemTooLarge;

/** What waited for a pause; past the limits of a line it stops there, and is not run again. */
function runRest(state: TerminalState, cwd: string[], rest: string, env: TerminalEnv): TaskRun {
  try {
    const ran = inTask({ ...state, cwd }, rest, env);
    if (ran.state.root !== state.root && tooManyNodes(ran.state.root)) throw new FilesystemTooLarge();
    return { ...ran, state: afterTask(state, ran.state) };
  } catch (e) {
    if (!isPastLimits(e)) throw e;
    return { state, lines: [{ text: "Ce terminal d'entraînement s'arrête là : la tâche en arrière-plan en fait trop.", type: 'error' }], status: 1, seconds: 0, from: rest };
  }
}

/** Ends the tasks whose time has come, and runs what they had left. */
function settleTasks(state: TerminalState, env: TerminalEnv): { state: TerminalState; lines: OutputLine[] } {
  let s = state;
  const lines: OutputLine[] = [];
  for (;;) {
    const { clock, list } = jobsOf(s);
    const [job] = list.filter((j) => isRunning(s, j) && j.ends <= clock).sort((a, b) => a.ends - b.ends);
    if (job) {
      const ran = job.rest === undefined ? null : runRest(s, job.cwd, job.rest, env);
      if (ran) { s = ran.state; lines.push(...ran.lines); }
      if (ran && (ran.seconds > 0 || ran.rest !== undefined)) s = changeJob(s, job.pid, { ends: job.ends + ran.seconds, rest: ran.rest, exit: ran.status });
      else s = changeJob(endProcess(s, job.pid), job.pid, { status: ran?.status ?? job.exit ?? 0, rest: undefined });
      continue;
    }
    const ps = psJobs(s).find((j) => j.state === 'Running' && j.ends <= clock);
    if (!ps) return { state: s, lines };
    const ran = ps.rest === undefined ? null : runRest({ ...s, shellVars: undefined, psVars: undefined }, ps.cwd, ps.rest, env);
    if (ran) s = afterTask(s, ran.state);
    const goesOn = ran !== null && (ran.seconds > 0 || ran.rest !== undefined);
    s = setPsJobs(s, psJobs(s).map((j) => (j.id !== ps.id ? j : { ...j, out: [...j.out, ...(ran?.lines ?? [])], rest: ran?.rest, ends: j.ends + (ran?.seconds ?? 0), state: goesOn ? 'Running' : 'Completed' })));
  }
}

const psJobHost = (env: TerminalEnv): PsJobHost => ({
  run: (state, text) => {
    const { state: after, ...ran } = inTask({ ...state, shellVars: undefined, psVars: undefined }, text, env);
    return { ...ran, state: afterTask(state, after) };
  },
  until: (state, clock) => settleTasks(passTime(state, clock - jobsOf(state).clock), env).state,
});

/** `fg`: a task that ends soon ends at once; a longer one holds the terminal. */
function bringBack(state: TerminalState, args: string[], env: TerminalEnv): CommandOutput {
  if (!hasTasks()) return { lines: [shellError(env, 'fg', 'no job control')], newState: state, status: 1 };
  const { job, lines, newState, status } = takeJob(state, args, env);
  if (!job) return { lines, newState, status };
  const back = finishTask(newState, job, env);
  return { ...back, lines: [...lines, ...back.lines] };
}

/** A task in the foreground, in its own shell: played to its end, or until a pause long enough to hold the terminal. */
function finishTask(state: TerminalState, task: SimJob, env: TerminalEnv): CommandOutput {
  let s = state;
  let job = task;
  const lines: OutputLine[] = [];
  for (;;) {
    const left = Math.max(0, job.ends - jobsOf(s).clock);
    if (left > SHORT_PAUSE) return { lines: [...lines, heldNote(job, env)], newState: withJobs(s, { foreground: job }), status: 0 };
    const done = settleTasks(passTime(withJobs(s, { list: [...jobsOf(s).list, job] }), left), env);
    lines.push(...done.lines);
    const now = jobsOf(done.state).list.find((j) => j.pid === job.pid);
    s = withJobs(done.state, { list: jobsOf(done.state).list.filter((j) => j.pid !== job.pid) });
    if (!now || !isRunning(done.state, now)) return { lines, newState: s, status: now?.status ?? 0 };
    job = now;
  }
}

/** `wait`, `wait %1`, `wait 4101`: the time goes by until these tasks are over. */
function waitFor(state: TerminalState, args: string[], env: TerminalEnv): CommandOutput {
  const errors: OutputLine[] = [];
  const pids = args.flatMap((arg) => {
    const job = arg.startsWith('%') ? findJob(state, arg) : jobsOf(state).list.find((j) => String(j.pid) === arg);
    if (!job) errors.push(arg.startsWith('%') ? noSuchJob('wait', arg, env) : { text: `${env === 'macos' ? '' : 'bash: '}wait: pid ${arg} is not a child of this shell`, type: 'error' });
    return job ? [job.pid] : [];
  });
  let s = state;
  const lines: OutputLine[] = [];
  for (;;) {
    const running = jobsOf(s).list.filter((j) => isRunning(s, j) && (!args.length || pids.includes(j.pid)));
    if (!running.length) break;
    const done = settleTasks(passTime(s, Math.max(...running.map((j) => j.ends)) - jobsOf(s).clock), env);
    s = done.state;
    lines.push(...done.lines);
  }
  const last = jobsOf(s).list.find((j) => j.pid === pids[pids.length - 1]);
  return { lines: [...errors, ...lines], newState: s, status: errors.length ? 127 : last?.signal ? 128 + last.signal : last?.status ?? 0 };
}

/** A long pause on the line: the prompt does not come back, and what follows it (`sleep 600 && ls`) waits. */
function holdTerminal(state: TerminalState, code: string, env: TerminalEnv): CommandOutput | null {
  const pause = env === 'windows' ? psPause : pauseOf;
  // The body of a loop or of a function is not a list of the line itself.
  const parts = /[{(]|\b(?:do|then|function)\b/.test(code) || /(?<!&)&(?!&)/.test(code) ? [code] : env === 'windows' ? psSplit(code, ';') : splitList(code, env)?.map((p) => p.text) ?? [code];
  if (!parts.some((p) => (pause(p.trim()) ?? 0) > SHORT_PAUSE)) return null;
  let run = runUntilPause(state, code, env);
  let lines = run.lines;
  let clear = run.clear;
  while (run.rest !== undefined && run.seconds <= SHORT_PAUSE) {
    run = runUntilPause(passTime(run.state, run.seconds), run.rest, env);
    lines = run.clear ? run.lines : [...lines, ...run.lines];
    clear ||= run.clear;
  }
  // `false && sleep 600`: the pause never came.
  if (run.seconds <= SHORT_PAUSE) return finished({ lines, newState: run.state, status: run.status, clear });
  const held = (env === 'windows' ? psSplit(run.from, ';')[0] : splitList(run.from, env)?.[0].text ?? run.from).trim();
  const { state: started, job } = newJob(run.state, held, env);
  const foreground: SimJob = { ...job, id: 0, ends: jobsOf(started).clock + run.seconds, rest: run.rest };
  return finished({ lines: [...lines, heldNote(foreground, env)], newState: withJobs(started, { foreground }), status: 0, clear });
}

/**
 * A line, or Enter, while a command holds the terminal: only the time goes by, until the end of the command.
 * A line typed is never run, and the note says so even when the pause ends on it: an exercise must not count it.
 */
function whileHeld(state: TerminalState, held: SimJob, typed: string, env: TerminalEnv): CommandOutput {
  const early = settleTasks(passTime(state, LINE_SECONDS), env);
  const before = [...early.lines, ...(typed ? [heldNote(held, env)] : [])];
  if (held.ends > jobsOf(early.state).clock) return { lines: before, newState: early.state, status: 0 };
  const alone = withJobs(early.state, { foreground: undefined });
  const free = { ...endProcess(alone, held.pid), lastStatus: 0 };
  let next: CommandOutput = { lines: [], newState: free, status: 0 };
  try {
    if (held.id) next = finishTask(alone, held, env);
    else if (held.rest !== undefined) next = holdTerminal(free, held.rest, env) ?? runLine(free, held.rest, env);
    if (next.newState.root !== free.root && tooManyNodes(next.newState.root)) throw new FilesystemTooLarge();
  } catch (e) {
    if (!isPastLimits(e)) throw e;
    // The pause is over all the same: the terminal must not stay held by it.
    next = { lines: [{ text: "Ce terminal d'entraînement s'arrête là : la ligne lance trop de commandes.", type: 'error' }], newState: free, status: 1 };
  }
  const told = foregroundOf(next.newState) ? { lines: [], state: next.newState } : tellJobs(reapJobs(next.newState), env);
  return { ...next, lines: [...before, ...next.lines, ...told.lines], newState: told.state };
}

/** One line typed in the terminal: the tasks move on before it, and say so after it. */
function runTyped(state: TerminalState, code: string, env: TerminalEnv): CommandOutput {
  slept = 0;
  const early = settleTasks(passTime(state, LINE_SECONDS), env);
  // The tasks had their own budget: what they used is not taken from the line.
  if (early.lines.length) { charged = visits = commandsRun = loopTurns = loopLines = 0; jump = null; resetPatternWork(); }
  const r = code ? holdTerminal(early.state, code, env) ?? runLine(early.state, code, env) : { lines: [], newState: early.state, status: state.lastStatus ?? 0 };
  if (!r.newState.jobs) return r;
  const after = settleTasks(passTime(r.newState, slept), env);
  const told = tellJobs(reapJobs(after.state), env);
  return { ...r, lines: [...early.lines, ...r.lines, ...after.lines, ...told.lines], newState: told.state };
}

function syntaxError(message: string, terminal: TerminalEnv): OutputLine {
  const env = shellOf(terminal);
  if (env !== 'macos') return { text: env === 'windows' ? `ParserError: ${message}` : `bash: ${message}`, type: 'error' };
  // zsh's words for the same mistakes.
  const near = /^syntax error near unexpected token `(.*)'$/.exec(message)?.[1];
  const quote = /looking for matching `(.)'$/.exec(message)?.[1];
  const text = /division by 0/.test(message) ? 'zsh: division by zero' : near ? `zsh: parse error near \`${near === 'newline' ? '\\n' : near}'` : quote && quote !== ')' ? `zsh: unmatched ${quote}` : `zsh: ${message}`;
  return { text, type: 'error' };
}

/** Output added after what is on the screen: `echo -n a; echo b` prints `ab` on one line. */
function appendOutput(screen: OutputLine[], open: boolean, lines: OutputLine[]): OutputLine[] {
  const last = screen[screen.length - 1];
  if (!open || last?.type !== 'output' || lines[0]?.type !== 'output') return [...screen, ...lines];
  const parts = lines[0].parts ? { parts: [{ text: last.text }, ...lines[0].parts] } : {};
  return [...screen.slice(0, -1), { ...last, text: last.text + lines[0].text, ...parts }, ...lines.slice(1)];
}

/**
 * The note for a line the simulator cannot run, looked for in EVERY command of
 * the line: `X=1; if [ … ]; then rm -r d; fi` must not run its `rm`.
 */
function unsupportedSyntax(line: string, env: TerminalEnv): OutputLine | null {
  if (env === 'windows') return null;
  // A text typed over several lines (`<< EOF`), or a command read like a file (`<(sort a)`).
  if (/<<|(?:^|\s)<\(/.test(line.replace(/\\.|'[^']*'|"[^"]*"|\$\(\(.*?\)\)|<<</g, ' '))) return UNSUPPORTED_BLOCK_NOTE;
  const parsed = parseCommandLine(line, env);
  if (!parsed.ok) return null;
  for (const { stages } of parsed.list) {
    for (const stage of stages) {
      // `[[ a` without its `]]`.
      const cut = !/\s\]\]$/.test(stage.text);
      if (/^\[\[(\s|$)/.test(stage.text) && cut) return DOUBLE_BRACKET_NOTE;
    }
  }
  return null;
}

/**
 * `exit` inside a script or a `$(…)`, `return` inside a function, `break` and `continue`
 * inside a loop: sets the jump and gives its status. Null when `text` is another command.
 */
function jumpStatus(state: TerminalState, text: string, env: TerminalEnv): number | null {
  const word = /^(exit|return|break|continue)(?=\s|$)/.exec(text)?.[1];
  if (!word) return null;
  if (word === 'exit' ? scriptDepth === 0 && substitutionDepth === 0 && !(inPipeline && loopDepth + functionDepth > 0) : env === 'windows' || (word === 'return' ? returnDepth === 0 : loopDepth === 0)) return null;
  const asked = parseArgs(text, expansionVars(state, env))[1];
  if (word === 'break' || word === 'continue') {
    jump = { kind: word, levels: Math.min(Math.max(Number(asked) || 1, 1), loopDepth) };
    return 0;
  }
  jump = { kind: word as 'exit' | 'return' };
  if (asked === undefined) return state.lastStatus ?? 0;
  return /^-?\d+$/.test(asked) ? ((Number(asked) % 256) + 256) % 256 : 2;
}

const UNSUPPORTED_BLOCK_NOTE: OutputLine = { text: "Cette écriture (case, select, ((…)), (…), << ou & dans une boucle) n'est pas simulée dans ce terminal d'entraînement. Elle fonctionne dans un vrai terminal.", type: 'info' };
const UNFINISHED_BLOCK_NOTE: OutputLine = { text: 'La commande n\'est pas finie : une boucle se termine par done, une condition par fi, une fonction par }. Un vrai terminal attendrait la suite ; ici, écrivez tout sur une seule ligne.', type: 'info' };
const TOO_MANY_TURNS_NOTE: OutputLine = { text: `Ce terminal d'entraînement arrête la boucle après ${MAX_LOOP_TURNS} tours, sa limite. Si elle devait s'arrêter plus tôt, vérifiez sa condition.`, type: 'info' };

const TOO_MANY_LINES_NOTE: OutputLine = { text: `Ce terminal d'entraînement arrête la boucle : elle a déjà affiché plus de ${MAX_LOOP_LINES} lignes.`, type: 'info' };
const TOO_DEEP_NOTE: OutputLine = { text: "Ce terminal d'entraînement s'arrête là : trop de boucles, de conditions ou de fonctions s'appellent les unes les autres.", type: 'info' };

/** A mistake in the loops and conditions of a line, read before anything runs. */
function blockMistake(line: string, env: TerminalEnv): { note: OutputLine; status: number } | null {
  if (env === 'windows') return null;
  const shell = shellOf(env);
  const problem = blockProblem(line, shell);
  if (!problem) return null;
  if ('near' in problem) return { note: syntaxError(`syntax error near unexpected token \`${problem.near}'`, env), status: shell === 'macos' ? 1 : 2 };
  return { note: 'unfinished' in problem ? UNFINISHED_BLOCK_NOTE : UNSUPPORTED_BLOCK_NOTE, status: 1 };
}

/** Runs `for … done`, `if … fi`, `{ …; }`, or learns a function. */
function runCompound(state: TerminalState, text: string, env: TerminalEnv): CommandOutput {
  const block = readBlock(text, shellOf(env));
  if (!block) return { lines: [UNSUPPORTED_BLOCK_NOTE], newState: state, status: 1 };
  if (blockDepth >= MAX_BLOCK_DEPTH) return { lines: [TOO_DEEP_NOTE], newState: state, status: 1 };
  const isLoop = block.kind === 'for' || block.kind === 'while';
  blockDepth++;
  if (isLoop) loopDepth++;
  try {
    return runBlock(state, block, {
      run: (s, command) => {
        const out = runLine(s, command, env);
        // Counted where they are printed, not again in each loop around.
        if (loopDepth > 0 && !startsBlock(command)) loopLines += out.lines.length;
        if (loopLines > MAX_LOOP_LINES && loopTurns <= MAX_LOOP_TURNS) {
          loopTurns = MAX_LOOP_TURNS + 1;
          jump = { kind: 'exit' };
          return { ...out, lines: [...out.lines, TOO_MANY_LINES_NOTE] };
        }
        if (!jump && stopsScript(statusOf(out))) jump = { kind: 'exit' };
        return out;
      },
      words: (s, raw) => parseArgs(raw ?? '"$@"', expansionVars(s, env)),
      assign: withVariable,
      define: (s, name, body) => {
        const functions = s.shellFunctions ?? {};
        if (own(functions, name) === undefined && Object.keys(functions).length >= MAX_SHELL_VARS) return s;
        return { ...s, shellFunctions: { ...functions, [name]: charge(body) } };
      },
      jump: () => jump,
      setJump: (next) => { jump = next; },
      turn: () => {
        if (++loopTurns <= MAX_LOOP_TURNS) return null;
        const first = jump === null;
        jump = { kind: 'exit' };
        return first ? TOO_MANY_TURNS_NOTE : null;
      },
      asTest: (run) => {
        testDepth++;
        try { return run(); } finally { testDepth--; }
      },
      append: appendOutput,
    });
  } finally {
    blockDepth--;
    if (isLoop) loopDepth--;
  }
}

const READS_STDIN = new Set(['cat', 'sort', 'uniq', 'wc', 'head', 'tail', 'cut']);
/** Whether a command is given no file: it reads what comes in. */
function readsStdin(cmd: string, args: string[]): boolean {
  const operands = args.filter((a) => !a.startsWith('-') && !/^\d+$/.test(a));
  return cmd === 'grep' ? operands.length === 1 && !args.some((a) => /^-\w*[rRef]|^--r/.test(a)) : READS_STDIN.has(cmd) && !operands.length;
}
const isPositional = (name: string): boolean => /^(?:[1-9#@*]|@list)$/.test(name);

/** Calls a function of bash or zsh: its arguments and its `local` variables last as long as it does. */
function runShellFunction(name: string, body: string, args: string[], state: TerminalState, env: TerminalEnv): CommandOutput {
  if (functionDepth >= MAX_FUNCTION_DEPTH) return { lines: [shellError(shellOf(env), name, 'trop de fonctions imbriquées (limite du simulateur)')], newState: state, status: 1 };
  const outer = { loopDepth };
  const caller = Object.entries(state.shellVars ?? {});
  loopDepth = 0;
  functionDepth++;
  returnDepth++;
  localVars.push(new Map());
  try {
    const kept = Object.fromEntries(caller.filter(([k]) => !isPositional(k)));
    const result = runCompound({ ...state, shellVars: { ...kept, ...positionalVars(args) } }, body, env);
    if (jump?.kind === 'return') jump = null;
    const shellVars = new Map(Object.entries(result.newState.shellVars ?? {}).filter(([k]) => !isPositional(k)));
    for (const [k, v] of caller) if (isPositional(k)) shellVars.set(k, v);
    const envVars = new Map(Object.entries(result.newState.envVars));
    for (const [k, before] of localVars[localVars.length - 1]) {
      if (before.shell === undefined) shellVars.delete(k); else shellVars.set(k, before.shell);
      if (before.env === undefined) envVars.delete(k); else envVars.set(k, before.env);
    }
    return { ...result, newState: { ...result.newState, shellVars: Object.fromEntries(shellVars), envVars: Object.fromEntries(envVars) } };
  } finally {
    localVars.pop();
    returnDepth--;
    functionDepth--;
    loopDepth = outer.loopDepth;
  }
}

/** `local x=$1 y`: like an assignment, the value is one word, and the caller gets its own `x` back. */
function runLocal(state: TerminalState, rest: string, env: TerminalEnv): CommandOutput {
  const scope = localVars[localVars.length - 1];
  if (!scope) return { lines: shellOf(env) === 'macos' ? [] : [{ text: 'bash: local: can only be used in a function', type: 'error' }], newState: state, status: shellOf(env) === 'macos' ? 0 : 1 };
  let s = state;
  for (const word of rawWords(rest)) {
    const name = /^[A-Za-z_]\w*/.exec(word)?.[0];
    if (!name) continue;
    if (!scope.has(name)) scope.set(name, { shell: own(s.shellVars ?? {}, name), env: own(s.envVars, name) });
    s = word.includes('=') ? unixAssignment(s, word, env)?.newState ?? s : withVariable(s, name, '');
  }
  return { lines: [], newState: s, status: 0 };
}

/** `read -r a b`: the next line of the pipe or of the `<` file, cut at the characters of `IFS`. */
function runRead(state: TerminalState, args: string[]): CommandOutput {
  if (!stdinQueue) return { lines: [{ text: "Ce terminal d'entraînement ne pose pas de question pendant une commande. Donnez la valeur en argument ($1), ou par un pipe : echo Ada | ./script.sh", type: 'info' }], newState: state, status: 1 };
  const names: string[] = [];
  for (let i = 0; i < args.length; i++) {
    if (/^-\w*[pdntu]$/.test(args[i])) i++;
    else if (!args[i].startsWith('-')) names.push(args[i]);
  }
  if (!names.length) names.push('REPLY');
  const line = stdinQueue.shift();
  const ifs = own(state.envVars, 'IFS') ?? own(state.shellVars ?? {}, 'IFS') ?? ' \t\n';
  const isSpace = /^\s+$/.test(ifs);
  let rest = isSpace ? (line ?? '').trim() : line ?? '';
  let s = state;
  names.forEach((name, i) => {
    let value = rest;
    if (i < names.length - 1) {
      const at = [...rest].findIndex((c) => ifs.includes(c));
      value = at < 0 ? rest : rest.slice(0, at);
      rest = at < 0 ? '' : rest.slice(at + 1);
      if (isSpace) rest = rest.trimStart();
    }
    s = withVariable(s, name, value);
  });
  return { lines: [], newState: s, status: line === undefined || (stdinQueueOpen && !stdinQueue.length) ? 1 : 0 };
}

/** A full command line: `a && b; c | d > f`. */
/** `plain`: a line the PowerShell reader has already looked at. */
function runLine(state: TerminalState, asTyped: string, env: TerminalEnv, plain = false): CommandOutput {
  let typed = env === 'windows' ? fullNames(asTyped) : asTyped;
  if (env === 'windows' && !plain) {
    const statements = psSplit(typed, ';');
    if (statements.length > 1 && statements.some(mentionsJobs)) return finished(oneByOne(state, statements.filter((one) => one.trim()).map((text) => ({ text: text.trim(), background: false })), env));
    const { answer, line: read } = runPsJobs(state, typed.trim(), psJobHost(env));
    if (answer) return finished({ lines: answer.lines, newState: answer.newState, status: answer.status });
    typed = read;
  }
  const defined = env === 'windows' && !plain ? definePsFunction(typed, state) : null;
  if (defined) return defined.rest ? runLine(defined.state, defined.rest, env) : finished({ lines: [], newState: defined.state, status: 0 });
  const posh = env === 'windows' ? startPosh(typed, state, promptToolDeps(state, env)) : null;
  if (posh) return finished(posh);
  if (env === 'windows' && !plain && (needsPsRun(typed) || usesPsValues(typed, holdsPsValue(state)) || callsPs(state, typed))) {
    const result = runPsLine(state, typed, env);
    if (result) return finished(result);
  }
  // The commands inside a loop or a condition expand their aliases when they run.
  const line = env !== 'windows' && startsBlock(typed) ? typed : expandAliases(typed, state, env);
  const mistake = blockMistake(line, env);
  if (mistake) return finished({ lines: [mistake.note], newState: state, status: mistake.status });
  const unsupported = unsupportedSyntax(line, env);
  if (unsupported) return finished({ lines: [unsupported], newState: state, status: 1 });
  const groups = env === 'windows' ? null : splitBackground(line, env);
  if (groups && 'near' in groups) return finished({ lines: [syntaxError(`syntax error near unexpected token \`${groups.near}'`, env)], newState: state, status: env === 'macos' ? 1 : 2 });
  if (groups) return finished(oneByOne(state, groups, env));
  const parsed = parseCommandLine(line, env);
  if (!parsed.ok) return finished({ lines: [syntaxError(parsed.error, env)], newState: state, status: env === 'macos' ? 1 : 2 });
  let s = state;
  let screen: OutputLine[] = [];
  let status = 0;
  let clear = false;
  let open = false;
  /** The last command to fail was followed by a `&&`, or its status was turned over by `!`. */
  let allowed = false;
  const outer = { substitutions, stdoutIsTerminal, stdoutIsFormatted, stdinOpenEnded, stdinIsObjects };
  try {
    // Plain command: exactly the historical path, character for character.
    if (isPlainCommand(parsed.list) && !(env !== 'windows' && /^!\s/.test(line))) {
      substitutions = newSubstitutions();
      failureAllowed = false;
      const left = jumpStatus(state, line, env);
      if (left !== null) return finished({ lines: [], newState: state, status: left });
      const result = runSimple(state, line, env);
      // `if …; then false && x; fi`: what was allowed inside a block still is after it, unlike a function.
      if (!startsBlock(line)) failureAllowed = false;
      return finished(substitutions.errors.length ? { ...result, status: statusOf(result), lines: [...substitutions.errors, ...result.lines] } : result);
    }
    for (const [index, item] of parsed.list.entries()) {
      if (item.op === '&&' && status !== 0) { allowed = true; continue; }
      if (item.op === '||' && status === 0) continue;
      allowed = false;
      const poshHere = env === 'windows' && !item.stages.some((stage) => stage.redirects.length) ? startPosh(item.stages.map((stage) => stage.text).join(' | '), s, promptToolDeps(s, env)) : null;
      if (poshHere) { screen = [...screen, ...poshHere.lines]; s = { ...poshHere.newState, lastStatus: 0 }; status = 0; open = false; continue; }
      const left = item.stages.length === 1 ? jumpStatus(s, item.stages[0].text, env) : null;
      if (left !== null) { status = left; break; }
      const negated = env !== 'windows' && /^!\s/.test(item.stages[0].text);
      // `f || …`, `! f`: a condition, inside the function as well.
      const next = parsed.list[index + 1]?.op;
      const isTest = negated || next === '&&' || next === '||';
      if (isTest) testDepth++;
      let r: PipelineResult;
      try {
        r = runPipeline(s, negated ? [{ ...item.stages[0], text: item.stages[0].text.slice(1).trim() }, ...item.stages.slice(1)] : item.stages, env);
      } finally {
        if (isTest) testDepth--;
      }
      if (item.stages.length === 1 && env !== 'windows' && startsBlock(item.stages[0].text)) allowed = failureAllowed;
      if (negated) { r.status = r.status ? 0 : 1; allowed = true; }
      if (r.clear) { screen = []; clear = true; }
      screen = appendOutput(screen, open && !r.clear, r.lines);
      if (r.lines.length || r.clear) open = r.openEnded;
      status = r.status;
      s = { ...r.newState, lastStatus: status };
      if (jump) break;
    }
    failureAllowed = allowed;
    return finished({ lines: screen, newState: s, clear: clear || undefined, status, openEnded: open || undefined });
  } catch (e) {
    if (!(e instanceof ExpansionError)) throw e;
    // `$((1/0))`: the line stops there, what was already done stays.
    const error: OutputLine = e.note ? { text: e.message, type: 'info' } : syntaxError(e.message, env);
    return finished({ lines: [...screen, error], newState: s, clear: clear || undefined, status: 1 });
  } finally {
    ({ substitutions, stdoutIsTerminal, stdoutIsFormatted, stdinOpenEnded, stdinIsObjects } = outer);
  }
}

/** The result with its status kept for `$?`. */
function finished(r: CommandOutput): CommandOutput {
  const status = statusOf(r);
  return { ...r, status, newState: { ...r.newState, lastStatus: status } };
}

// ─── Help & Man (env-aware) ───────────────────────────────────────────────────

type CmdHelp = {
  synopsis: string;
  description: string;
  options?: string[];
  examples?: Partial<Record<TerminalEnv, string[]>>;
};

const CMD_HELP: Record<string, CmdHelp> = {
  pwd: {
    synopsis: 'pwd',
    description: 'Affiche le chemin absolu du répertoire courant.',
    examples: {
      linux: ['pwd  →  /home/user/Documents'],
      macos: ['pwd  →  /Users/user/Documents'],
      windows: ['Get-Location  →  C:\\Users\\user\\Documents', 'gl           (alias court)'],
    },
  },
  ls: {
    synopsis: 'ls [-la] [chemin]',
    description: 'Liste le contenu d\'un répertoire.',
    options: ['-l  format long (permissions, taille, date)', '-a  inclure les fichiers cachés'],
    examples: {
      linux: ['ls', 'ls -lh', 'ls Documents/'],
      macos: ['ls', 'ls -lh', 'ls -G  (couleurs)'],
      windows: ['Get-ChildItem', 'dir', 'gci -Hidden  (fichiers cachés)'],
    },
  },
  cd: {
    synopsis: 'cd [répertoire]',
    description: 'Change le répertoire courant. Sans argument, retourne dans ~.',
    options: ['..   répertoire parent', '~    répertoire home', '/    racine'],
    examples: {
      linux: ['cd projets', 'cd ..', 'cd ~', 'cd /tmp'],
      macos: ['cd projets', 'cd ..', 'cd ~', 'cd /private/tmp'],
      windows: ['Set-Location Documents', 'sl ..', 'cd ~'],
    },
  },
  mkdir: {
    synopsis: 'mkdir [-p] nom',
    description: 'Crée un ou plusieurs répertoires.',
    options: ['-p  crée les répertoires parents si nécessaire'],
    examples: {
      linux: ['mkdir projets', 'mkdir -p a/b/c'],
      macos: ['mkdir projets', 'mkdir -p a/b/c'],
      windows: ['New-Item -ItemType Directory -Name projets', 'md projets'],
    },
  },
  touch: {
    synopsis: 'touch fichier',
    description: 'Crée un fichier vide ou met à jour sa date.',
    examples: {
      linux: ['touch notes.txt', 'touch a.txt b.txt'],
      macos: ['touch notes.txt'],
      windows: ['New-Item -ItemType File -Name notes.txt', 'ni notes.txt'],
    },
  },
  cat: {
    synopsis: 'cat fichier [fichier2...]',
    description: 'Affiche le contenu d\'un ou plusieurs fichiers.',
    examples: {
      linux: ['cat notes.txt', 'cat a.txt b.txt'],
      macos: ['cat notes.txt'],
      windows: ['Get-Content notes.txt', 'gc notes.txt'],
    },
  },
  echo: {
    synopsis: 'echo texte',
    description: 'Affiche du texte dans le terminal. Supporte la redirection.',
    examples: {
      linux: ['echo "Bonjour"', 'echo "texte" > fichier.txt'],
      macos: ['echo "Bonjour"', 'echo "texte" > fichier.txt'],
      windows: ['Write-Host "Bonjour"', 'Write-Output "texte"'],
    },
  },
  rm: {
    synopsis: 'rm [-r] fichier',
    description: 'Supprime un fichier ou un répertoire.',
    options: ['-r  suppression récursive d\'un répertoire'],
    examples: {
      linux: ['rm notes.txt', 'rm -r dossier/'],
      macos: ['rm notes.txt', 'rm -r dossier/'],
      windows: ['Remove-Item notes.txt', 'del notes.txt', 'Remove-Item -Recurse dossier'],
    },
  },
  cp: {
    synopsis: 'cp [-r] source destination',
    description: 'Copie un fichier ou répertoire.',
    options: ['-r  copie récursive d\'un répertoire'],
    examples: {
      linux: ['cp a.txt b.txt', 'cp -r src/ dst/'],
      macos: ['cp a.txt b.txt', 'cp -r src/ dst/'],
      windows: ['Copy-Item a.txt b.txt', 'copy a.txt b.txt'],
    },
  },
  mv: {
    synopsis: 'mv source destination',
    description: 'Déplace ou renomme un fichier.',
    examples: {
      linux: ['mv a.txt b.txt', 'mv a.txt dossier/'],
      macos: ['mv a.txt b.txt'],
      windows: ['Move-Item a.txt b.txt', 'move a.txt b.txt'],
    },
  },
  grep: {
    synopsis: 'grep [-ni] motif fichier',
    description: 'Recherche les lignes correspondant à un motif dans un fichier.',
    options: ['-n  afficher les numéros de lignes', '-i  ignorer la casse'],
    examples: {
      linux: ['grep "erreur" log.txt', 'grep -ni "TODO" script.sh'],
      macos: ['grep "erreur" log.txt', 'grep -in "TODO" script.sh'],
      windows: ['Select-String "erreur" log.txt', 'sls -Pattern "TODO" -Path script.ps1'],
    },
  },
  sort: {
    synopsis: 'sort [-nr] fichier',
    description: 'Trie les lignes d\'un fichier ou d\'un pipe.',
    options: ['-n  trier comme des nombres', '-r  ordre inverse'],
    examples: {
      linux: ['sort noms.txt', 'sort -rn scores.txt'],
      macos: ['sort noms.txt', 'sort -rn scores.txt'],
      windows: ['Get-Content noms.txt | Sort-Object', 'gc scores.txt | Sort-Object { [int]$_ } -Descending'],
    },
  },
  python: {
    synopsis: 'python3 fichier.py [arguments]',
    description: 'Lance un programme Python. Ici, c\'est le vrai Python : il se charge au premier programme.',
    options: ['-c  lancer le texte qui suit', '--version  afficher la version'],
    examples: {
      linux: ['python3 total.py', 'python3 -c "print(6 * 7)"'],
      macos: ['python3 total.py', 'python3 -c "print(6 * 7)"'],
      windows: ['python total.py', 'python -c "print(6 * 7)"'],
    },
  },
  uniq: {
    synopsis: 'uniq [-c] fichier',
    description: 'Fusionne les lignes identiques qui se suivent (triez d\'abord).',
    options: ['-c  compter chaque ligne'],
    examples: {
      linux: ['sort villes.txt | uniq', 'sort villes.txt | uniq -c'],
      macos: ['sort villes.txt | uniq', 'sort villes.txt | uniq -c'],
    },
  },
  cut: {
    synopsis: 'cut -d séparateur -f N fichier',
    description: 'Extrait une colonne de chaque ligne.',
    options: ['-d  le caractère qui sépare les colonnes', '-f  le numéro de la colonne'],
    examples: {
      linux: ['cut -d , -f 1 clients.csv', "cut -d ';' -f 2 prix.csv"],
      macos: ['cut -d , -f 1 clients.csv', "cut -d ';' -f 2 prix.csv"],
    },
  },
  sed: {
    synopsis: "sed 's/ancien/nouveau/g' fichier",
    description: 'Remplace du texte dans chaque ligne.',
    options: ['-i.bak  modifie le fichier et garde l\'ancien', '-n      n\'affiche que les lignes demandées avec p', '-E      motifs étendus : +, ?, |, ( )'],
    examples: {
      linux: ["sed 's/euros/EUR/g' prix.txt", "sed -i.bak 's/euros/EUR/g' prix.txt"],
      macos: ["sed 's/euros/EUR/g' prix.txt", "sed -i.bak 's/euros/EUR/g' prix.txt"],
      windows: ["(Get-Content prix.txt) -replace 'euros', 'EUR'"],
    },
  },
  awk: {
    synopsis: "awk -F séparateur '{ print $1 }' fichier",
    description: 'Choisit des colonnes, filtre des lignes et calcule.',
    options: ['-F  le caractère qui sépare les colonnes', '$1  la première colonne ; NR le numéro de la ligne'],
    examples: {
      linux: ["awk -F, '{ print $1 }' clients.csv", "awk -F, '{ total += $2 } END { print total }' clients.csv"],
      macos: ["awk -F, '{ print $1 }' clients.csv", "awk -F, '{ total += $2 } END { print total }' clients.csv"],
      windows: ['Import-Csv clients.csv | Select-Object nom'],
    },
  },
  diff: {
    synopsis: 'diff ancien nouveau',
    description: 'Montre ce qui change entre deux fichiers.',
    examples: {
      linux: ['diff avant.txt apres.txt', 'diff -u avant.txt apres.txt'],
      macos: ['diff avant.txt apres.txt', 'diff -u avant.txt apres.txt'],
      windows: ['Compare-Object (Get-Content avant.txt) (Get-Content apres.txt)'],
    },
  },
  find: {
    synopsis: 'find dossier -name motif',
    description: 'Cherche des fichiers et des dossiers dans toute une arborescence.',
    options: ['-name  le nom à chercher (* remplace n\'importe quoi)', '-type f  les fichiers seulement'],
    examples: {
      linux: ['find . -name "*.txt"', 'find . -type f -name "*.md"'],
      macos: ['find . -name "*.txt"', 'find . -type f -name "*.md"'],
      windows: ['Get-ChildItem -Recurse -Filter *.txt'],
    },
  },
  base64: {
    synopsis: 'base64 [-d] fichier',
    description: 'Encode un fichier en texte Base64, ou le décode.',
    options: ['-d  décoder : retrouver le texte d\'origine'],
    examples: {
      linux: ['base64 notes.txt', 'base64 -d secret.b64'],
      macos: ['base64 notes.txt', 'base64 -d secret.b64'],
    },
  },
  sha256sum: {
    synopsis: 'sha256sum fichier',
    description: 'Calcule l\'empreinte d\'un fichier : elle change dès qu\'un caractère change.',
    examples: {
      linux: ['sha256sum notes.txt'],
      macos: ['shasum -a 256 notes.txt'],
      windows: ['Get-FileHash notes.txt'],
    },
  },
  head: {
    synopsis: 'head [-n N] fichier',
    description: 'Affiche les premières lignes d\'un fichier (10 par défaut).',
    options: ['-n N  afficher les N premières lignes'],
    examples: {
      linux: ['head notes.txt', 'head -n 5 notes.txt'],
      macos: ['head notes.txt', 'head -n 5 notes.txt'],
      windows: ['Get-Content notes.txt -TotalCount 10', 'gc notes.txt | Select-Object -First 5'],
    },
  },
  tail: {
    synopsis: 'tail [-n N] fichier',
    description: 'Affiche les dernières lignes d\'un fichier (10 par défaut).',
    options: ['-n N  afficher les N dernières lignes'],
    examples: {
      linux: ['tail notes.txt', 'tail -n 5 notes.txt'],
      macos: ['tail notes.txt', 'tail -n 5 notes.txt'],
      windows: ['Get-Content notes.txt -Tail 10', 'gc notes.txt | Select-Object -Last 5'],
    },
  },
  wc: {
    synopsis: 'wc [-lwc] fichier',
    description: 'Compte les lignes, mots et octets d\'un fichier.',
    options: ['-l  lignes seulement', '-w  mots seulement', '-c  octets seulement'],
    examples: {
      linux: ['wc notes.txt', 'wc -l notes.txt'],
      macos: ['wc notes.txt', 'wc -l notes.txt'],
      windows: ['(Get-Content notes.txt).Count  # lignes', 'gc notes.txt | Measure-Object -Word'],
    },
  },
  chmod: {
    synopsis: 'chmod mode fichier',
    description: 'Change les permissions d\'un fichier ou répertoire.',
    options: ['755  rwxr-xr-x (exécutable)', '644  rw-r--r-- (lecture)', '600  rw------- (toi seul)', '+x  ajouter l\'exécution', 'u g o  le propriétaire, le groupe, les autres ; + ajoute un droit, - le retire'],
    examples: {
      linux: ['chmod 755 script.sh', 'chmod +x script.sh', 'chmod g-w notes.txt'],
      macos: ['chmod 755 script.sh', 'chmod +x script.sh', 'chmod g-w notes.txt'],
      windows: ['# Permissions gérées via ACL sous Windows', 'icacls fichier.txt /grant User:F'],
    },
  },
  whoami: {
    synopsis: 'whoami',
    description: 'Affiche le nom de l\'utilisateur courant.',
    examples: {
      linux: ['whoami  →  user'],
      macos: ['whoami  →  user'],
      windows: ['whoami', '$env:USERNAME'],
    },
  },
  ps: {
    synopsis: 'ps [aux]',
    description: 'Liste les processus en cours d\'exécution.',
    options: ['aux  afficher tous les processus avec détails'],
    examples: {
      linux: ['ps', 'ps aux', 'ps aux | grep node'],
      macos: ['ps', 'ps aux', 'ps aux | grep node'],
      windows: ['Get-Process', 'gps', 'Get-Process node'],
    },
  },
  kill: {
    synopsis: 'kill PID',
    description: 'Arrête un processus à partir de son numéro.',
    examples: {
      linux: ['kill 2048  (SIGTERM)', 'kill -9 2048  (SIGKILL)'],
      macos: ['kill 2048', 'kill -9 2048'],
      windows: ['Stop-Process -Id 2048', 'Stop-Process -Name node'],
    },
  },
  history: {
    synopsis: 'history',
    description: 'Affiche l\'historique des commandes de la session.',
    examples: {
      linux: ['history', 'history | grep cd'],
      macos: ['history', 'history | grep cd'],
      windows: ['Get-History', 'history'],
    },
  },
  clear: {
    synopsis: 'clear',
    description: 'Efface l\'écran du terminal.',
    examples: {
      linux: ['clear'],
      macos: ['clear'],
      windows: ['Clear-Host', 'cls', 'clear'],
    },
  },
  man: {
    synopsis: 'man commande',
    description: 'Affiche l\'aide d\'une commande. Équivalent de "help <commande>".',
    examples: {
      linux: ['man cp', 'man grep'],
      macos: ['man cp', 'man grep'],
      windows: ['Get-Help Copy-Item', 'help ls'],
    },
  },
  brew: {
    synopsis: 'brew install|update|list [paquet]',
    description: 'Gestionnaire de paquets Homebrew (macOS).',
    examples: {
      macos: ['brew install wget', 'brew update', 'brew list'],
    },
  },
  winget: {
    synopsis: 'winget install|list [paquet]',
    description: 'Gestionnaire de paquets Windows (winget).',
    examples: {
      windows: ['winget install git', 'winget list'],
    },
  },
  open: {
    synopsis: 'open fichier|dossier|URL',
    description: 'Ouvre un fichier, dossier ou URL avec l\'application par défaut (macOS).',
    examples: {
      macos: ['open notes.txt', 'open .', 'open https://example.com'],
    },
  },
  chown: {
    synopsis: 'chown [user][:group] fichier...',
    description: 'Change le propriétaire et/ou le groupe d\'un fichier (requiert sudo).',
    examples: {
      linux: ['sudo chown alice Documents/notes.txt', 'sudo chown alice:devs Documents/notes.txt', 'sudo chown -R user:user projets/'],
      macos: ['sudo chown alice Documents/notes.txt', 'sudo chown -R user:staff projets/'],
    },
  },
  sudo: {
    synopsis: 'sudo commande [args...]',
    description: 'Exécute une commande avec les droits superutilisateur (root). Principe du moindre privilège.',
    options: [
      '-i  : ouvrir un shell root interactif',
      '-l  : lister les commandes autorisées',
      '-s  : shell root sans changer de répertoire',
    ],
    examples: {
      linux: ['sudo apt update', 'sudo chmod 600 ~/.ssh/id_rsa', 'sudo -i'],
      macos: ['sudo launchctl list', 'sudo dscacheutil -flushcache', 'sudo -i'],
    },
  },
  top: {
    synopsis: 'top',
    description: 'Affiche les processus en temps réel avec leur consommation CPU/mémoire. q=quitter, k=kill, M=tri mémoire.',
    examples: {
      linux: ['top', 'htop'],
      macos: ['top', 'top -o cpu'],
      windows: ['Get-Process | Sort-Object CPU -Descending | Select-Object -First 10'],
    },
  },
  tee: {
    synopsis: 'tee [-a] fichier...',
    description: 'Lit stdin et écrit simultanément vers stdout et vers un fichier. -a pour ajouter.',
    examples: {
      linux: ['ls -la | tee liste.txt', 'npm run build 2>&1 | tee build.log', 'cat fichier | tee -a log.txt'],
      macos: ['ls -la | tee liste.txt', 'make install 2>&1 | tee install.log'],
      windows: ['Get-ChildItem | Tee-Object -FilePath liste.txt', 'npm run build | Tee-Object -FilePath build.log'],
    },
  },
  jobs: {
    synopsis: 'jobs',
    description: 'Liste les tâches lancées en arrière-plan dans ce terminal, avec leur numéro et leur état.',
    examples: {
      linux: ['jobs', 'jobs -l  # avec le PID'],
      macos: ['jobs', 'jobs -l  # avec le PID'],
      windows: ['Get-Job', 'Start-Job { Start-Sleep 90 }'],
    },
  },
  export: {
    synopsis: 'export [NOM[=VALEUR]]',
    description: 'Définit ou affiche les variables d\'environnement exportées.',
    examples: {
      linux: ['export VILLE=Liège', 'export PATH=$PATH:/opt/bin', 'export'],
      macos: ['export VILLE=Liège', 'export NODE_ENV=development', 'export'],
    },
  },
  env: {
    synopsis: 'env',
    description: 'Affiche toutes les variables d\'environnement.',
    examples: {
      linux: ['env', 'env | grep PATH'],
      macos: ['env', 'env | grep USER'],
      windows: ['Get-ChildItem Env:', 'Get-ChildItem Env: | Where-Object { $_.Name -eq "PATH" }'],
    },
  },
  printenv: {
    synopsis: 'printenv [NOM...]',
    description: 'Affiche la valeur d\'une ou plusieurs variables d\'environnement.',
    examples: {
      linux: ['printenv PATH', 'printenv USER HOME', 'printenv'],
      macos: ['printenv PATH', 'printenv SHELL'],
    },
  },
  source: {
    synopsis: 'source fichier ou . fichier',
    description: 'Exécute un fichier de configuration dans le shell courant (recharge .bashrc, .zshrc, etc.).',
    examples: {
      linux: ['source ~/.bashrc', '. ~/.profile'],
      macos: ['source ~/.zshrc', '. ~/.profile'],
    },
  },
  crontab: {
    synopsis: 'crontab [-l] [-e] [-r]',
    description: 'Gère les tâches planifiées (cron jobs). -l liste, -e édite, -r supprime.',
    examples: {
      linux: ['crontab -l', 'crontab -e'],
      macos: ['crontab -l', 'crontab -e'],
    },
  },
  ss: {
    synopsis: 'ss [-tulnp]',
    description: 'Liste les ports ouverts et les connexions en cours.',
    examples: {
      linux: ['ss -tln', 'sudo ss -tlnp'],
    },
  },
  ip: {
    synopsis: 'ip [-br] a  |  ip route',
    description: 'Montre les adresses de la machine et le chemin vers l\'extérieur.',
    examples: {
      linux: ['ip -br a', 'ip route'],
    },
  },
  nmcli: {
    synopsis: 'nmcli networking on|off',
    description: 'Dit si le réseau est allumé, le coupe ou le rétablit.',
    examples: {
      linux: ['nmcli networking', 'nmcli networking off', 'nmcli device'],
    },
  },
  networksetup: {
    synopsis: 'networksetup -option carte',
    description: 'Les réglages du réseau d\'un Mac. Coupe ou rallume le Wi-Fi.',
    examples: {
      macos: ['networksetup -listallhardwareports', 'networksetup -setairportpower en0 off'],
    },
  },
  ufw: {
    synopsis: 'ufw status | allow 8080 | enable | disable',
    description: 'Le pare-feu d\'Ubuntu : choisit les ports visibles de l\'extérieur.',
    examples: {
      linux: ['sudo ufw status', 'sudo ufw allow 8080/tcp', 'sudo ufw enable'],
    },
  },
  ping: {
    synopsis: 'ping hôte',
    description: 'Teste si une machine répond sur le réseau.',
    examples: {
      linux: ['ping -c 4 example.com'],
      macos: ['ping -c 4 example.com'],
      windows: ['ping -n 4 example.com'],
    },
  },
  curl: {
    synopsis: 'curl adresse',
    description: 'Envoie une requête à une adresse web et affiche la réponse.',
    examples: {
      linux: ['curl https://example.com'],
      macos: ['curl https://example.com'],
      windows: ['curl https://example.com'],
    },
  },
  wget: {
    synopsis: 'wget adresse',
    description: 'Télécharge le fichier d\'une adresse web.',
    examples: {
      linux: ['wget https://example.com/fichier.txt'],
      macos: ['wget https://example.com/fichier.txt'],
    },
  },
  nslookup: {
    synopsis: 'nslookup nom',
    description: 'Demande au DNS l\'adresse IP d\'un nom.',
    examples: {
      linux: ['nslookup wikipedia.org'],
      macos: ['nslookup wikipedia.org'],
      windows: ['nslookup wikipedia.org'],
    },
  },
  dig: {
    synopsis: 'dig nom [type]',
    description: 'Interroge le DNS en détail.',
    options: ['TXT  les textes publiés par le domaine (sans type : son adresse)'],
    examples: {
      linux: ['dig example.com', 'dig example.com TXT'],
      macos: ['dig example.com', 'dig example.com TXT'],
    },
  },
  ssh: {
    synopsis: 'ssh utilisateur@serveur',
    description: 'Ouvre un terminal sur une machine distante, de façon chiffrée.',
    examples: {
      linux: ['ssh user@example.com'],
      macos: ['ssh user@example.com'],
      windows: ['ssh user@example.com'],
    },
  },
  scp: {
    synopsis: 'scp source destination',
    description: 'Copie un fichier vers ou depuis une machine distante.',
    examples: {
      linux: ['scp notes.txt user@example.com:/tmp/'],
      macos: ['scp notes.txt user@example.com:/tmp/'],
      windows: ['scp notes.txt user@example.com:/tmp/'],
    },
  },
  git: {
    synopsis: 'git commande',
    description: 'Enregistre l\'historique d\'un projet.',
    examples: {
      linux: ['git status', 'git log --oneline', 'git switch main'],
      macos: ['git status', 'git log --oneline', 'git switch main'],
      windows: ['git status', 'git log --oneline', 'git switch main'],
    },
  },
  'ssh-keyscan': {
    synopsis: 'ssh-keyscan [-t type] serveur',
    description: 'Copie la clé publique qu\'un serveur SSH présente.',
    options: ['| ssh-keygen -lf -  calcule son empreinte'],
    examples: {
      linux: ['ssh-keyscan -t ed25519 serveur.example.com', 'ssh-keyscan -t ed25519 serveur.example.com | ssh-keygen -lf -'],
      macos: ['ssh-keyscan -t ed25519 serveur.example.com', 'ssh-keyscan -t ed25519 serveur.example.com | ssh-keygen -lf -'],
    },
  },
  lsof: {
    synopsis: 'lsof -i [:port]',
    description: 'Montre quel programme occupe un port.',
    examples: {
      linux: ['lsof -i :3000'],
      macos: ['lsof -i :3000', 'lsof -iTCP -sTCP:LISTEN -P -n'],
    },
  },
  who: {
    synopsis: 'who [-H] [-b]',
    description: 'Liste les sessions ouvertes sur la machine.',
    examples: {
      linux: ['who', 'who -b'],
      macos: ['who', 'who -b'],
    },
  },
  last: {
    synopsis: 'last [-n nombre] [compte]',
    description: 'Affiche l\'historique des connexions.',
    examples: {
      linux: ['last', 'last -n 3'],
      macos: ['last', 'last -n 3'],
    },
  },
  journalctl: {
    synopsis: 'journalctl [-u service] [-n lignes]',
    description: 'Affiche les journaux du système (systemd).',
    examples: {
      linux: ['sudo journalctl -n 5', 'sudo journalctl -u cron', 'sudo journalctl --since today'],
    },
  },
  apt: {
    synopsis: 'apt update | install nom',
    description: 'Installe, met à jour ou retire un logiciel (Ubuntu, Debian).',
    examples: { linux: ['sudo apt update', 'sudo apt install htop', 'apt list --upgradable', 'sudo apt remove tree'] },
  },
  adduser: {
    synopsis: 'adduser compte',
    description: 'Crée un compte et son dossier personnel.',
    examples: { linux: ['sudo adduser lea', 'getent passwd lea', 'sudo deluser lea'] },
  },
  sysadminctl: {
    synopsis: 'sysadminctl -addUser nom',
    description: 'Crée ou supprime un compte sur un Mac.',
    examples: { macos: ['sudo sysadminctl -addUser lea -fullName "Lea Petit" -password -', 'dscl . -read /Users/lea', 'sudo sysadminctl -deleteUser lea'] },
  },
  usermod: {
    synopsis: 'usermod -aG groupe compte',
    description: 'Modifie un compte : ses groupes, son blocage.',
    options: ['-aG  ajoute un groupe sans retirer les autres', '-L   bloque le mot de passe (-U le débloque)'],
    examples: { linux: ['sudo addgroup atelier', 'sudo usermod -aG compta lea', 'groups lea'] },
  },
  dseditgroup: {
    synopsis: 'dseditgroup -o action nom',
    description: 'Crée un groupe sur un Mac, y ajoute un compte.',
    examples: { macos: ['sudo dseditgroup -o create atelier', 'sudo dseditgroup -o edit -a lea -t user compta', 'dseditgroup -o checkmember -m lea compta'] },
  },
  passwd: {
    synopsis: 'passwd [-l|-u] [compte]',
    description: 'Change un mot de passe, bloque un compte.',
    examples: { linux: ['passwd', 'sudo passwd -l lea', 'sudo passwd -S lea'], macos: ['passwd'] },
  },
  getent: {
    synopsis: 'getent passwd|group [nom]',
    description: 'Affiche la fiche d\'un compte ou d\'un groupe.',
    examples: { linux: ['getent passwd lea', 'getent group sudo'] },
  },
  nano: {
    synopsis: 'nano fichier',
    description: 'Ouvre un fichier pour le modifier. Ctrl+O enregistre, Ctrl+X quitte.',
    examples: { linux: ['nano Documents/notes.txt', 'nano +12 Documents/notes.txt'], macos: ['nano Documents/notes.txt'] },
  },
  vim: {
    synopsis: 'vim fichier',
    description: 'Ouvre un fichier : i pour écrire, Échap puis :wq pour enregistrer et quitter.',
    examples: { linux: ['vim Documents/notes.txt', 'vim +12 Documents/notes.txt'], macos: ['vim Documents/notes.txt'] },
  },
  edit: {
    synopsis: 'edit fichier',
    description: 'Ouvre un fichier pour le modifier. Ctrl+S enregistre, Ctrl+Q quitte.',
    examples: { windows: ['edit Documents\\notes.txt'] },
  },
  systemctl: {
    synopsis: 'systemctl action [service]',
    description: 'Lit, démarre, arrête ou active un service (systemd).',
    examples: { linux: ['systemctl status cron', 'systemctl --failed', 'sudo systemctl restart cron'] },
  },
  launchctl: {
    synopsis: 'launchctl list | kickstart',
    description: 'Liste les services de macOS, ou en relance un.',
    examples: { macos: ['sudo launchctl list', 'sudo launchctl kickstart -k system/com.openssh.sshd'] },
  },
  uptime: {
    synopsis: 'uptime',
    description: 'Dit depuis quand la machine tourne, et sa charge.',
    examples: { linux: ['uptime', 'uptime -p'], macos: ['uptime'] },
  },
  free: {
    synopsis: 'free [-h]',
    description: 'Affiche la mémoire installée, prise et disponible.',
    examples: { linux: ['free -h'] },
  },
  sysctl: {
    synopsis: 'sysctl -n réglage',
    description: 'Lit un réglage du système, comme la mémoire installée.',
    examples: { macos: ['sysctl -n hw.memsize', 'sysctl -n hw.ncpu'] },
  },
  strings: {
    synopsis: 'strings [-n longueur] fichier',
    description: 'Affiche le texte lisible d\'un fichier binaire.',
    examples: {
      linux: ['strings Documents/notes.txt'],
      macos: ['strings Documents/notes.txt'],
    },
  },
  xxd: {
    synopsis: 'xxd [-l octets] [-p] [-r] fichier',
    description: 'Affiche les octets d\'un fichier en hexadécimal.',
    examples: {
      linux: ['xxd Documents/notes.txt', 'echo 73616c7574 | xxd -r -p'],
      macos: ['xxd Documents/notes.txt'],
    },
  },
  du: {
    synopsis: 'du [-h] [-s] [dossier]',
    description: 'Mesure la place que prend un dossier.',
    examples: { linux: ['du -sh Documents', 'du -h projets'], macos: ['du -sh Documents', 'du -h projets'] },
  },
  df: {
    synopsis: 'df [-h] [dossier]',
    description: 'Affiche la place libre sur le disque.',
    examples: { linux: ['df -h', 'df -h .'], macos: ['df -h', 'df -h .'] },
  },
  tar: {
    synopsis: 'tar -czf archive.tar.gz dossier',
    description: 'Crée, liste ou extrait une archive.',
    examples: {
      linux: ['tar -czf docs.tar.gz Documents', 'tar -tzf docs.tar.gz', 'tar -xzf docs.tar.gz'],
      macos: ['tar -czf docs.tar.gz Documents', 'tar -tzf docs.tar.gz', 'tar -xzf docs.tar.gz'],
      windows: ['tar -czf docs.tar.gz Documents', 'tar -tzf docs.tar.gz', 'tar -xzf docs.tar.gz'],
    },
  },
  zip: {
    synopsis: 'zip [-r] archive.zip fichiers',
    description: 'Crée une archive zip.',
    examples: { linux: ['zip -r docs.zip Documents'], macos: ['zip -r docs.zip Documents'] },
  },
  unzip: {
    synopsis: 'unzip [-l] [-d dossier] archive.zip',
    description: 'Liste ou extrait une archive zip.',
    examples: { linux: ['unzip -l docs.zip', 'unzip docs.zip -d copie'], macos: ['unzip -l docs.zip', 'unzip docs.zip -d copie'] },
  },
  uname: {
    synopsis: 'uname [-a]',
    description: 'Affiche les informations du système (nom, version, architecture).',
    examples: {
      linux: ['uname', 'uname -a'],
    },
  },
  date: {
    synopsis: 'date',
    description: 'Affiche la date et l\'heure courante.',
    examples: {
      linux: ['date'],
      macos: ['date'],
    },
  },
  'compress-archive': {
    synopsis: 'Compress-Archive chemin archive.zip [-Force] [-Update]',
    description: 'Range des fichiers ou un dossier dans une archive zip. D\'abord ce qu\'on range, puis le nom de l\'archive.',
    examples: { windows: ['Compress-Archive photos photos.zip', 'Compress-Archive photos photos.zip -Force'] },
  },
  'expand-archive': {
    synopsis: 'Expand-Archive archive.zip [dossier] [-Force]',
    description: 'Sort les fichiers d\'une archive zip, dans le dossier que vous nommez.',
    examples: { windows: ['Expand-Archive photos.zip copie'] },
  },
  'get-psdrive': {
    synopsis: 'Get-PSDrive [nom]',
    description: 'Affiche les lecteurs de la machine, avec la place prise et la place libre.',
    examples: { windows: ['Get-PSDrive', 'Get-PSDrive C'] },
  },
  pbcopy: {
    synopsis: 'pbcopy / pbpaste',
    description: 'Copie stdin vers / colle depuis le presse-papiers (macOS).',
    examples: {
      macos: ['echo "texte" | pbcopy', 'pbpaste'],
    },
  },
};

/** One line per command of this system, for `whatis` and `apropos`. */
/** Programs a Mac does not have, although their help shows a Linux example. */
const NOT_ON_MAC = new Set(['ss', 'ip', 'ufw', 'journalctl', 'apt', 'adduser', 'usermod', 'getent', 'systemctl', 'free']);

const descriptions = (env: TerminalEnv): Descriptions => [
  ...Object.entries(CMD_HELP)
    .filter(([name, entry]) => (entry.examples?.[env] ?? entry.examples?.linux) && !(env === 'macos' && NOT_ON_MAC.has(name)))
    .map(([name, entry]) => [name, entry.description] as const),
  ...[...UNIX_HELP.values()]
    .filter((entry) => (entry.envs === 'both' || entry.envs === env) && !CMD_HELP[entry.name])
    .map((entry) => [entry.name, entry.description] as const),
];

/** The cmdlets the list of `help` names, spelled as PowerShell spells them. */
const listedCmdlets = (): string[] => [...new Set([
  ...(getHelpText('windows').match(/\b[A-Z][a-z]+-[A-Z][A-Za-z]+\b/g) ?? []),
  ...[...WINDOWS_HELP.values()].map((h) => h.name).filter((name) => /^[A-Z][a-z]+-[A-Z]/.test(name)),
])].sort();

// Alias map: maps PS cmdlet names / aliases back to CMD_HELP keys
const CMD_HELP_ALIASES: Record<string, string> = {
  'get-location': 'pwd', 'gl': 'pwd',
  'set-location': 'cd', 'sl': 'cd',
  'get-childitem': 'ls', 'gci': 'ls', 'dir': 'ls',
  'get-content': 'cat', 'gc': 'cat',
  'new-item': 'touch', 'ni': 'touch',
  'copy-item': 'cp', 'cpi': 'cp', 'copy': 'cp',
  'move-item': 'mv', 'mi': 'mv', 'move': 'mv',
  'remove-item': 'rm', 'ri': 'rm', 'del': 'rm', 'erase': 'rm',
  'write-host': 'echo', 'write-output': 'echo',
  'get-process': 'ps', 'gps': 'ps',
  'stop-process': 'kill', 'spps': 'kill', 'taskkill': 'kill',
  'select-string': 'grep', 'sls': 'grep',
  'sort-object': 'sort', 'compare-object': 'diff', 'get-filehash': 'sha256sum', 'shasum': 'sha256sum',
  'clear-host': 'clear', 'cls': 'clear', 'md': 'mkdir',
  'tee-object': 'tee',
};

/** Nouns written with two capitals, which the rule below would flatten. */
const CASED: Record<string, string> = { 'get-childitem': 'Get-ChildItem', 'get-filehash': 'Get-FileHash' };

function toPascalCase(s: string): string {
  return CASED[s] ?? s.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join('-');
}

function getHelpText(env: TerminalEnv = 'linux'): string {
  // Reverse alias map: CMD_HELP key → list of PS aliases (insertion order preserved)
  const reverseAliases: Record<string, string[]> = {};
  for (const [alias, key] of Object.entries(CMD_HELP_ALIASES)) {
    (reverseAliases[key] ??= []).push(alias);
  }

  const COL = 28;
  // Commands whose bash synopsis would be misleading in Windows context —
  // they are covered by the specialByEnv.windows entries instead. A command
  // PowerShell does not have (UNIX_ONLY) is listed only under its cmdlet name.

  const cmdLines: string[] = [];
  for (const [key, entry] of Object.entries(CMD_HELP)) {
    if (!entry.examples?.[env]) continue;
    let synopsis: string;
    if (env === 'windows') {
      const aliases = reverseAliases[key] ?? [];
      const fullName = aliases.find((a) => a.includes('-'));
      const shortAlias = aliases.find((a) => !a.includes('-'));
      if (!fullName && UNIX_ONLY.has(key)) continue;
      synopsis = fullName
        ? shortAlias ? `${toPascalCase(fullName)} (${shortAlias})` : toPascalCase(fullName)
        : entry.synopsis;
    } else {
      synopsis = entry.synopsis;
    }
    cmdLines.push(`  ${synopsis.length < COL - 1 ? synopsis.padEnd(COL) : `${synopsis}  `}${entry.description}`);
  }

  const specialByEnv: Record<TerminalEnv, string[]> = {
    linux: [
      `  ${'commande > fichier'.padEnd(COL)}Écrire le résultat dans un fichier (>> pour ajouter)`,
      `  ${'commande1 | commande2'.padEnd(COL)}Donner le résultat de l'une à l'autre`,
      `  ${'less fichier'.padEnd(COL)}Lire un long fichier page par page (q pour quitter)`,
      `  ${"tr 'a' 'b'".padEnd(COL)}Remplacer des caractères dans le texte reçu par un pipe`,
      `  ${'man [commande]'.padEnd(COL)}Manuel d'une commande`,
      `  ${'help [commande]'.padEnd(COL)}Aide sur une commande`,
      `  ${'about'.padEnd(COL)}Informations sur le projet`,
      `  ${'hall-of-fame'.padEnd(COL)}Liste des contributeurs`,
    ],
    macos: [
      `  ${'commande > fichier'.padEnd(COL)}Écrire le résultat dans un fichier (>> pour ajouter)`,
      `  ${'commande1 | commande2'.padEnd(COL)}Donner le résultat de l'une à l'autre`,
      `  ${'less fichier'.padEnd(COL)}Lire un long fichier page par page (q pour quitter)`,
      `  ${"tr 'a' 'b'".padEnd(COL)}Remplacer des caractères dans le texte reçu par un pipe`,
      `  ${'help [commande]'.padEnd(COL)}Aide sur une commande`,
      `  ${'about'.padEnd(COL)}Informations sur le projet`,
    ],
    windows: [
      `  ${'Import-Csv / Export-Csv'.padEnd(COL)}Lire ou écrire un tableau CSV`,
      `  ${'Measure-Object (measure)'.padEnd(COL)}Compter les lignes, les mots ou les caractères`,
      `  ${'Get-PSDrive C'.padEnd(COL)}Afficher la place libre sur le disque`,
      `  ${'Get-Service'.padEnd(COL)}Lister les services (Start-Service, Stop-Service, Restart-Service)`,
      `  ${'Get-ComputerInfo'.padEnd(COL)}Afficher la fiche du poste : système, mémoire, durée`,
      `  ${'Test-NetConnection'.padEnd(COL)}Tester une machine, ou un port avec -Port`,
      `  ${'Get-LocalUser'.padEnd(COL)}Lister les comptes (New-LocalUser, Disable-LocalUser, Remove-LocalUser)`,
      `  ${'Add-LocalGroupMember'.padEnd(COL)}Mettre un compte dans un groupe (New-LocalGroup, Get-LocalGroupMember)`,
      `  ${'Compress-Archive'.padEnd(COL)}Créer une archive zip (Expand-Archive pour l'ouvrir)`,
      `  ${'more fichier'.padEnd(COL)}Lire un long fichier page par page (q pour quitter)`,
      `  ${'icacls'.padEnd(COL)}Afficher ou modifier les droits d'un fichier`,
      `  ${'$env:VAR = "val"'.padEnd(COL)}Définir une variable d'environnement`,
      `  ${'Get-ChildItem Env:'.padEnd(COL)}Lister toutes les variables d'env`,
      `  ${'Start-Job { ... }'.padEnd(COL)}Lancer un job en arrière-plan`,
      `  ${'Get-Job / Stop-Job'.padEnd(COL)}Gérer les jobs PowerShell`,
      `  ${'help [commande]'.padEnd(COL)}Aide sur une commande`,
      `  ${'about'.padEnd(COL)}Informations sur le projet`,
    ],
  };

  const HEADERS: Record<TerminalEnv, string> = {
    linux:   'Commandes disponibles — Linux / bash:',
    macos:   'Commandes disponibles — macOS / zsh:',
    windows: 'Commandes disponibles — PowerShell / Windows:',
  };

  const TIPS: Record<TerminalEnv, string> = {
    linux: `─────────────────────────────────────────────────────────────
💡 Dans un vrai terminal Linux, cherche de l'aide avec :
  man <commande>       # manuel complet (q pour quitter)
  man bash             # les pipes, les redirections, les opérateurs
  <commande> --help    # aide rapide
  whatis <commande>    # description en une ligne
  apropos <mot-clé>    # trouver une commande par description`,
    macos: `─────────────────────────────────────────────────────────────
💡 Dans un vrai terminal macOS, cherche de l'aide avec :
  man <commande>       # manuel complet (q pour quitter)
  man zsh              # les pipes, les redirections, les opérateurs
  <commande> --help    # souvent, la syntaxe seulement
  whatis <commande>    # description en une ligne
  apropos <mot-clé>    # trouver une commande par description`,
    windows: `─────────────────────────────────────────────────────────────
💡 Dans un vrai PowerShell, cherche de l'aide avec :
  Get-Help <commande>   # aide complète (ex: Get-Help Get-ChildItem)
  Get-Help about_Redirection  # les redirections ; about_Pipelines, about_Operators
  <commande> -?         # aide rapide
  Get-Command           # lister toutes les commandes disponibles
  Get-Member            # explorer les propriétés et méthodes d'un objet`,
  };

  return [HEADERS[env], ...cmdLines, ...specialByEnv[env], '', TIPS[env]].join('\n');
}

/** Commands whose real program answers `--help`, and that have no full manual here yet: the short help, not an error that sends back to `--help`. */
const SHORT_HELP = new Set(['awk', 'base64', 'chgrp', 'chmod', 'chown', 'cut', 'df', 'diff', 'du', 'env', 'find', 'gzip', 'head', 'id', 'killall', 'less', 'more', 'ln', 'ps', 'rmdir', 'sed', 'sort', 'source', 'tail', 'tar', 'tee', 'umask', 'uniq', 'wc']);

function shortHelp(cmd: string, args: string[], env: TerminalEnv): ManualAnswer | null {
  if (env === 'windows') {
    if (!SLASH_HELP.has(cmd) || args[0] !== '/?') return null;
  } else {
    if (!SHORT_HELP.has(cmd)) return null;
    const end = args.indexOf('--');
    if (!(end < 0 ? args : args.slice(0, end)).includes('--help')) return null;
  }
  const lines = getCmdHelp(cmd, env);
  return lines ? { lines: lines.map((l) => ({ ...l, type: stdoutIsTerminal ? l.type : 'output' as const })), status: 0 } : null;
}

function getCmdHelp(cmdName: string, env: TerminalEnv = 'linux', typed = cmdName): OutputLine[] | null {
  const key = CMD_HELP_ALIASES[cmdName] ?? cmdName;
  const entry = CMD_HELP[key];
  if (!entry) {
    if (env === 'windows') {
      const windows = WINDOWS_HELP.get(cmdName);
      return windows ? lessonHelpLines(windows) : null;
    }
    const unix = UNIX_HELP.get(cmdName);
    return unix && (unix.envs === 'both' || unix.envs === env) ? lessonHelpLines(unix) : null;
  }

  // Under PowerShell, a cmdlet keeps its name: the bash syntax and options are another program's.
  // `ls` is one of them there: Get-ChildItem, with none of the options of the Unix program.
  const cmdlet = env === 'windows' && ((key !== cmdName && (cmdName.includes('-') || cmdName === 'sls')) || own(PS_ALIASES, cmdName) !== undefined);
  const lines: OutputLine[] = [
    { text: cmdlet ? typed : `${key.toUpperCase()} — ${entry.synopsis}`, type: 'info' },
    { text: '', type: 'output' },
    { text: entry.description, type: 'output' },
  ];

  // `help grep` on Windows explains the command, and says it is not there.
  const instead = env === 'windows' ? UNIX_ONLY.get(cmdName) : undefined;
  if (instead !== undefined) lines.push({ text: '', type: 'output' }, unixHint(cmdName, instead));

  if (entry.options?.length && !cmdlet) {
    lines.push({ text: '', type: 'output' });
    lines.push({ text: 'Options :', type: 'info' });
    entry.options.forEach((o) => lines.push({ text: `  ${o}`, type: 'output' }));
  }

  const envExamples = entry.examples?.[env] ?? entry.examples?.linux;
  if (envExamples?.length) {
    lines.push({ text: '', type: 'output' });
    lines.push({ text: 'Exemples :', type: 'info' });
    envExamples.forEach((e) => lines.push({ text: `  ${showAccount(e, currentAccount())}`, type: 'output' }));
  }

  return lines;
}

/** `help X` for a command that only has its short page (commands/lessonHelp.ts). */
function lessonHelpLines({ name, syntax, description, examples }: LessonHelp): OutputLine[] {
  const out = (text: string): OutputLine => ({ text, type: 'output' });
  const title = (text: string): OutputLine => ({ text, type: 'info' });
  return [
    title(name), out(''), out(description), out(''), title('Syntaxe :'), out(`  ${syntax}`),
    ...(examples.length ? [out(''), title('Exemples :'), ...examples.map((e) => out(`  ${e}`))] : []),
    ...(SLASH_HELP.has(name) ? [out(''), out(`Ce n'est pas une cmdlet : sous un vrai Windows, son aide s'ouvre avec « ${name} /? ».`)] : []),
  ];
}

// ─── Main Command Processor ───────────────────────────────────────────────────

export function processCommand(state: TerminalState, input: string, env: TerminalEnv = 'linux', programs: readonly PythonResult[] = []): CommandOutput {
  if (lineDepth > 0) return processLine(state, input, env);
  const { command, sessions } = splitKeys(input);
  editorKeys = sessions;
  openedEditor = null;
  openedManuals = [];
  pythonResults = [...programs];
  pythonAsked = null;
  pythonRan = undefined;
  const typed = processTyped(state, command, env);
  const result = pythonRan ? { ...typed, newState: { ...typed.newState, python: pythonRan } } : typed;
  // The first of the two the line stopped at: what follows it ran for nothing, and runs again.
  if (pythonAsked) return { ...result, python: pythonAsked };
  if (openedEditor) return { ...result, editor: openedEditor };
  return openedManuals.length ? { ...result, manuals: openedManuals } : result;
}

/** What the Python programs of the line gave, in order (commands/python.ts). */
let pythonResults: PythonResult[] = [];
/** The program the line stopped at: nobody ran it yet. */
let pythonAsked: PythonRequest | null = null;
/** The last program of the line, wherever it ran: behind a pipe, in a script. */
let pythonRan: TerminalState['python'];

/** What was pressed in the editors that the line opens, one list for each (editor/keys.ts). */
let editorKeys: string[][] = [];
/** The editor the line leaves open: no keys came with it. */
let openedEditor: Session | null = null;
/** The manuals the line opens in the reader. */
let openedManuals: ManualPage[] = [];
const MAX_MANUALS = 20;

/** What a manual gives the line: its text, or a page that waits for the reader. */
function readManual({ lines, status, page }: ManualAnswer, state: TerminalState): CommandOutput {
  if (page && openedManuals.length < MAX_MANUALS) openedManuals.push(page);
  return { lines, newState: state, status };
}

function processTyped(state: TerminalState, input: string, env: TerminalEnv): CommandOutput {
  // A line run by another one (a script) is already in the session's view.
  // After the line: the repository around the directory it ends in is the current one.
  const settle = (result: CommandOutput): CommandOutput => {
    const newState = activateRepo(result.newState);
    return newState === result.newState ? result : { ...result, newState };
  };
  if (env !== 'macos' && !state.account) return settle(processLine(state, input, env));
  const view = toSession(state, env);
  // `/home/user`, copied from a lesson or a hint, is the learner's own folder.
  const line = state.account ? renameInCommand(input, LESSON_ACCOUNT, state.account) : input;
  const result = inSession(state, env, () => processLine(view, line, env));
  const newState = fromSession(result.newState, state, view, env);
  // `history` lists what was typed, not the path it stands for.
  if (line !== input) newState.commandHistory = newState.commandHistory.map((c, i, all) => (i === all.length - 1 && c === line.trim() ? input.trim() : c));
  return settle({ ...result, newState });
}

/** Where the accounts live: `/Users` on a Mac. */
const accountsDir = (env: TerminalEnv) => (env === 'macos' ? 'Users' : 'home');

/** The state as this session shows it: the Mac's `/Users`, then the learner's own name. */
function toSession(state: TerminalState, env: TerminalEnv): TerminalState {
  return toAccountView(env === 'macos' ? toMacView(state) : state, accountsDir(env));
}

function fromSession(result: TerminalState, before: TerminalState, view: TerminalState, env: TerminalEnv): TerminalState {
  if (env !== 'macos') return fromAccountView(result, before, view, 'home');
  const macBefore = toMacView(before);
  const mac = fromAccountView(result, macBefore, view, 'Users');
  // Without an account the view is the Mac view itself.
  return fromMacView(mac, before, before.account ? macBefore : view);
}

function inSession<T>(state: TerminalState, env: TerminalEnv, run: () => T): T {
  const wasHome = homePath;
  const name = accountOf(state);
  homePath = [accountsDir(env), name];
  try {
    return runAs(name, run);
  } finally {
    homePath = wasHome;
  }
}

function processLine(state: TerminalState, input: string, env: TerminalEnv): CommandOutput {
  let trimmed = input.trim();
  let expandedFrom: OutputLine | null = null;
  const held = lineDepth === 0 ? foregroundOf(state) : undefined;
  if (held && isHeldKey(trimmed, env)) return pressWhileHeld(state, held, trimmed, env);
  const ignored = held ? trimmed : '';
  if (held) trimmed = '';

  // Bash history expansion: `!!` is the previous command (`sudo !!`), outside single quotes.
  if (env !== 'windows' && hasHistoryBang(trimmed)) {
    const previous = state.commandHistory[state.commandHistory.length - 1];
    if (previous === undefined) return { lines: [env === 'macos' ? { text: 'zsh: event not found: !', type: 'error' } : shellError(env, '!!', 'event not found')], newState: state };
    trimmed = expandHistoryBang(trimmed, previous);
    // Bash prints the expanded line before running it.
    expandedFrom = { text: trimmed, type: 'info' };
  }

  // Ubuntu's .bashrc sets HISTCONTROL=ignoreboth, the simulator's .zshrc hist_ignore_space and hist_ignore_dups:
  // a line typed with a leading space, or the same as the one before, stays out of the history.
  // PowerShell keeps everything.
  const unrecorded = env !== 'windows' && (/^\s/.test(input) || state.commandHistory[state.commandHistory.length - 1] === trimmed);
  const newHistory = trimmed && !unrecorded ? [...state.commandHistory, trimmed] : state.commandHistory;
  const newState: TerminalState = { ...state, commandHistory: newHistory };

  // History keeps the line as typed, comment included; only the code before `#` runs.
  // A trailing `;` ends the list with nothing after it (`echo c;`, `echo c;# note`); `\;` stays (find -exec).
  const stripped = stripComment(trimmed, env).replace(env === 'windows' ? /(?<!`);\s*$/ : /(?<!\\);\s*$/, '').trimEnd();
  // `(Get-PSReadLineOption).HistorySavePath`: where PSReadLine keeps its history file. `Get-Date -?` opens its help.
  const code = env === 'windows' ? stripped.replace(/'[^']*'|\$psitem\b/gi, (m) => (m[0] !== '$' ? m : stripped.includes('{') ? '$_' : '')).replace(/\(\s*get-psreadlineoption\s*\)\.historysavepath\b/gi, psReadLineHistory()).replace(/^([\w-]+)\s+-\?$/, 'Get-Help $1').replace(/^([\w-]+)\s[^|;&'"`]*(?<=\s)-\?(?=\s|$)[^|;&'"`]*$/, (line, name: string) => (manualId(name, env) ? `Get-Help ${name}` : line)) : stripped;
  if (!code && !(lineDepth === 0 && hasJobs(state))) return { lines: expandedFrom ? [expandedFrom] : [], newState };
  const wasWindows = windowsPaths;
  windowsPaths = env === 'windows';
  let result: CommandOutput;
  // A line can run others (`sudo`, `xargs`, scripts): they share its budget.
  if (lineDepth === 0) { charged = visits = commandsRun = loopTurns = loopLines = 0; jump = null; resetPatternWork(); }
  lineDepth++;
  try {
    result = held ? whileHeld(newState, held, ignored, env) : lineDepth === 1 ? runTyped(newState, code, env) : runLine(newState, code, env);
    // Checked after the line too: past the limit, not even `rm` could copy the files any more.
    if (lineDepth === 1 && result.newState.root !== state.root && tooManyNodes(result.newState.root)) throw new FilesystemTooLarge();
  } catch (e) {
    const text = e instanceof TooManyCommands ? "Ce terminal d'entraînement s'arrête là : la ligne lance trop de commandes."
      : e instanceof LineTooLarge ? "Ce terminal d'entraînement s'arrête là : la commande produit trop de texte."
      : e instanceof FilesystemTooLarge ? `Ce terminal d'entraînement s'arrête à ${MAX_FS_NODES} fichiers et dossiers : rien n'a été changé.` : null;
    if (text === null || lineDepth > 1) throw e;
    // Nothing the line did is kept: half-written files would be harder to explain.
    result = finished({ lines: [{ text, type: 'error' }], newState, status: 1 });
  } finally {
    lineDepth--;
    windowsPaths = wasWindows;
  }
  return expandedFrom && !result.clear ? { ...result, lines: [expandedFrom, ...result.lines] } : result;
}

/** `!!` outside single quotes. */
function hasHistoryBang(line: string): boolean {
  return splitSingleQuoted(line).some((part, i) => i % 2 === 0 && part.includes('!!'));
}

function expandHistoryBang(line: string, previous: string): string {
  return splitSingleQuoted(line).map((part, i) => (i % 2 === 0 ? part.split('!!').join(previous) : `'${part}'`)).join('');
}

/** Even indexes: outside single quotes; odd indexes: the quoted text, quotes removed. */
function splitSingleQuoted(line: string): string[] {
  return line.split("'");
}

/** PowerShell aliases whose cmdlet behaves differently from the Unix command of the same name. */
const PS_ALIASES: Record<string, string> = {
  ls: 'get-childitem',
  cp: 'copy-item',
  mv: 'move-item',
  rm: 'remove-item',
  rmdir: 'remove-item',
  rd: 'remove-item',
  cd: 'set-location',
  chdir: 'set-location',
  mkdir: 'md',
  cat: 'get-content',
  type: 'get-content',
  history: 'get-history',
  h: 'get-history',
};

/** PowerShell cmdlets that only work on piped input, by every name they answer to. */
const INPUT_CMDLETS = new Map<string, PsCmdlet>([
  ['sort', SORT_OBJECT], ['sort-object', SORT_OBJECT], ['get-unique', GET_UNIQUE], ['gu', GET_UNIQUE],
  ['group-object', GROUP_OBJECT], ['group', GROUP_OBJECT],
]);

/** A script of the learner in a folder of PATH: its name is enough to run it. System programs hold no `#!` here. */
function programInPath(name: string, state: TerminalState, env: TerminalEnv): string | null {
  for (const folder of (varsForEnv(state.envVars, env).PATH ?? '').split(':').filter((f) => f.startsWith('/'))) {
    const path = `${folder.replace(/\/$/, '')}/${name}`;
    const node = getNode(state.root, resolvePath(state, path));
    if (node?.type === 'file' && node.content.startsWith('#!') && ownerCanExecute(node.permissions)) return path;
  }
  return null;
}

/** The command name as typed (not lower-cased): that is what a real shell repeats. */
/** A program Ubuntu knows but this machine does not have: the shell names the package. */
function packageMissing(typed: string, name: string, state: TerminalState, env: TerminalEnv): CommandOutput {
  const texts = env === 'macos' ? [`zsh: command not found: ${typed}`] : [`Command '${typed}' not found, but can be installed with:`, `sudo apt install ${name}`];
  return { lines: texts.map((text) => ({ text, type: 'error' as const })), newState: state, status: 127 };
}

/** What `which` can find. */
const KNOWN_PROGRAMS = new Set([
  'python3',
  ...COMPLETION_COMMANDS, ...ACCOUNT_TOOLS, 'apt', 'apt-get', 'apt-cache', 'getent', 'sort', 'uniq', 'cut', 'diff', 'find', 'xargs', 'nmcli', 'networksetup', 'curl', 'wget', 'ssh', 'ssh-keygen', 'scp', 'ping', 'dig', 'nslookup',
  'tree', 'jq', 'cowsay', 'sl', 'nginx', 'nano', 'vim', 'vi', 'sh', 'bash', 'pgrep', 'pkill', 'killall', 'umask', 'less', 'more', 'tr', 'which', 'test', '[', 'true', 'false', 'cron', 'sshd', 'rsync',
]);

/** What follows the name in the example given to a cmdlet typed without a pipe. */
const PIPE_EXAMPLE: Record<string, string> = {
  'measure-object': '', measure: '',
  'select-object': ' Name', select: ' Name', 'where-object': ' Length -gt 100', where: ' Length -gt 100', '?': ' Length -gt 100', 'foreach-object': ' Name', foreach: ' Name', '%': ' Name',
};

const withState = ({ state, ...result }: TextToolResult & { state: TerminalState }): CommandOutput => ({ ...result, newState: state });

function commandNotFound(typed: string, state: TerminalState): CommandOutput {
  const real = realWord(typed, windowsPaths ? 'windows' : onMac() ? 'macos' : 'linux');
  if (real) return { lines: [real], newState: state, status: 1 };
  const lines: OutputLine[] = [{ text: `${typed}: commande introuvable. Tapez 'help' pour la liste des commandes.`, type: 'error' }];
  // Copied from an example together with its prompt: `$ git config --list`.
  if (typed === '$') lines.push({ text: 'Le `$` du début est l\'invite de l\'exemple : ne le recopiez pas, tapez seulement la commande.', type: 'info' });
  return { lines, newState: state, status: 127 };
}

const DOUBLE_BRACKET_NOTE: OutputLine = { text: "Cette écriture de [[ … ]] n'est pas simulée dans ce terminal d'entraînement. Il connaît ==, !=, -eq, -f et les autres tests simples, reliés par && ou ||.", type: 'info' };

/** Runs `test` on words already expanded; `cmd` is the name shown in its errors. */
function testResult(cmd: string, operands: string[], state: TerminalState, env: TerminalEnv): CommandOutput {
  const mine = (node: FSNode) => node.owner === state.user || runningAsRoot;
  if (operands.length === 3 && /^-(?:nt|ot|ef)$/.test(operands[1])) {
    return { lines: [{ text: `L'option ${operands[1]} de ${cmd} n'est pas simulée dans ce terminal d'entraînement.`, type: 'info' }], newState: state, status: 2 };
  }
  const { status, error, zshError } = runTest(operands, {
    node: (p) => (closedOnTheWay(state, resolvePath(state, p), env) ? null : getNode(state.root, resolvePath(state, p))),
    allowed: (node, right) => (right === 'w' ? !writeRefused(state, node, env) : right === 'r' ? !readRefused(state, node, env)
      : node.permissions[mine(node) ? 3 : 9] === 'x'),
  });
  return { lines: error ? [{ text: shellOf(env) === 'macos' ? zshError ?? `${cmd}: ${error}` : `bash: ${cmd}: ${error}`, type: 'error' }] : [], newState: state, status };
}

/** `[[ … ]]`: its words are neither split nor matched against files; the right side of `==` is a pattern. */
function doubleBracket(state: TerminalState, line: string, env: TerminalEnv): CommandOutput {
  const all = rawWords(line).slice(1, -1);
  if (all.some((w) => /^[()<>]$/.test(w))) return { lines: [DOUBLE_BRACKET_NOTE], newState: state, status: 2 };
  // `a && b || c`: `&&` holds tighter, and what is already settled is not looked at.
  let result: CommandOutput = { lines: [], newState: state, status: 1 };
  for (const either of splitWords(all, '||')) {
    for (const both of splitWords(either, '&&')) {
      result = oneComparison(state, both, env);
      if (result.status !== 0) break;
    }
    if (result.status !== 1) break;
  }
  return result;
}

function splitWords(words: string[], separator: string): string[][] {
  const parts: string[][] = [[]];
  for (const w of words) {
    if (w === separator) parts.push([]);
    else parts[parts.length - 1].push(w);
  }
  return parts;
}

function oneComparison(state: TerminalState, raw: string[], env: TerminalEnv): CommandOutput {
  const expansion = { ...expansionVars(state, env), glob: undefined };
  const words = raw.map((w) => parseArgs(w, expansion).join(' '));
  const at = words[0] === '!' && words.length > 3 ? 1 : 0;
  const op = raw[at + 1];
  const right = raw[at + 2] ?? '';
  const isPattern = raw.length === at + 3 && ['=', '==', '!='].includes(op) && /[*?[]/.test(right);
  if (raw.includes('=~') || (isPattern && /["'\\[]/.test(right))) return { lines: [DOUBLE_BRACKET_NOTE], newState: state, status: 2 };
  if (!isPattern) return testResult('[[', words, state, env);
  const matches = nameGlob(words[at + 2]).test(words[at]) === (op !== '!=');
  return { lines: [], newState: state, status: matches === (at === 0) ? 0 : 1 };
}

const unixHint = (typed: string, instead: string): OutputLine =>
  ({ text: `${typed} est une commande d'Unix, absente de PowerShell. L'équivalent : ${instead}`, type: 'info' });

/** `grep` typed in PowerShell: not found, like on a real Windows, with its equivalent. Null for any other command. */
function unixOnWindows(typed: string, state: TerminalState): CommandOutput | null {
  const instead = UNIX_ONLY.get(typed.toLowerCase());
  if (instead === undefined) return null;
  const missing = commandNotFound(typed, state);
  return { ...missing, lines: [...missing.lines, unixHint(typed, instead)] };
}

/** `Get-ChildItem` typed in bash or zsh: not found, with a word on where it lives. Null for any other command. */
function powerShellOnUnix(typed: string, state: TerminalState): CommandOutput | null {
  if (!isPowerShellName(typed.toLowerCase())) return null;
  const missing = commandNotFound(typed, state);
  return { ...missing, lines: [...missing.lines, { text: `${typed} est une commande de Windows (PowerShell), absente de ce shell.`, type: 'info' }] };
}

/** Builtins of bash and zsh whose whole point is the shell itself: status, variables, exact text. */
function unixBuiltin(cmd: string, args: string[], state: TerminalState, env: TerminalEnv): CommandOutput | null {
  switch (cmd) {
    case 'true':
    case ':':
      return { lines: [], newState: state, status: 0 };
    case 'false':
      return { lines: [], newState: state, status: 1 };
    case 'echo':
      return { ...runEcho(args, shellOf(env)), newState: state };
    case 'printf': {
      // `printf -v NAME …` keeps the text in a variable.
      if (args[0] !== '-v' || !/^[A-Za-z_]\w*$/.test(args[1] ?? '')) return { ...runPrintf(args, shellOf(env)), newState: state };
      const r = runPrintf(args.slice(2), shellOf(env));
      const text = r.lines.filter((l) => l.type === 'output').map((l) => l.text).join('\n');
      return { lines: r.lines.filter((l) => l.type !== 'output'), newState: withVariable(state, args[1], r.openEnded || !text ? text : `${text}\n`), status: r.status };
    }
    case 'source':
    case '.':
      if (cmd === 'source' && env === 'linux' && args[0] === '--help') return { newState: state, ...shortHelp(cmd, args, env)!, status: 2 };
      return runSource(cmd, args, state, env);
    case 'alias':
    case 'unalias':
      return runAlias(cmd, args, state, env);
    case 'unset': {
      const names = args.filter((a) => !a.startsWith('-'));
      if (args[0] === '-f') return { lines: [], newState: { ...state, shellFunctions: Object.fromEntries(Object.entries(state.shellFunctions ?? {}).filter(([k]) => !names.includes(k))) } };
      const without = (vars: Record<string, string>) => Object.fromEntries(Object.entries(vars).filter(([k]) => !names.includes(k)));
      return { lines: [], newState: { ...state, envVars: without(state.envVars), shellVars: without(state.shellVars ?? {}) } };
    }
    case 'read':
      return runRead(state, args);
    case 'shift': {
      const list = (own(state.shellVars ?? {}, ARGUMENT_LIST) ?? '').split('\0').slice(1);
      const count = args[0] === undefined ? 1 : Number(args[0]);
      if (!(count >= 0 && count <= list.length)) return { lines: shellOf(env) === 'macos' ? [{ text: 'shift: shift count must be <= $#', type: 'error' }] : [], newState: state, status: 1 };
      const others = Object.fromEntries(Object.entries(state.shellVars ?? {}).filter(([k]) => !isPositional(k)));
      return { lines: [], newState: { ...state, shellVars: { ...others, ...positionalVars(list.slice(count)) } }, status: 0 };
    }
    // Reached outside a loop, a function or a sourced file: inside, `jumpStatus` answered.
    case 'break':
    case 'continue':
      return { lines: [{ text: shellOf(env) === 'macos' ? `${cmd}: not in while, until, select, or repeat loop` : `bash: ${cmd}: only meaningful in a \`for', \`while', or \`until' loop`, type: 'error' }], newState: state, status: shellOf(env) === 'macos' ? 1 : 0 };
    case 'return':
      return shellOf(env) === 'macos' ? { lines: [], newState: state, status: state.lastStatus ?? 0 } : { lines: [{ text: "bash: return: can only `return' from a function or sourced script", type: 'error' }], newState: state, status: 2 };
    case 'export': {
      // `export X` hands an ordinary variable to the programs started from here.
      const shell = state.shellVars ?? {};
      const names = args.map((a) => a.split('=')[0]);
      const words = args.map((a) => (!a.includes('=') && own(shell, a) !== undefined ? `${a}=${shell[a]}` : a));
      const result = handleEnv('export', words, state, env);
      const shellVars = Object.fromEntries(Object.entries(shell).filter(([k]) => !names.includes(k) || own(result.newState.envVars, k) === undefined));
      return { ...result, newState: samePrompt({ ...result.newState, shellVars }, args, env) };
    }
    case 'test':
    case '[': {
      if (cmd === '[' && args[args.length - 1] !== ']') {
        return { lines: [{ text: env === 'macos' ? "[: ']' expected" : "bash: [: missing `]'", type: 'error' }], newState: state, status: 2 };
      }
      const operands = cmd === '[' ? args.slice(0, -1) : args;
      // zsh reads an unquoted `==` as "the path of the command named =".
      if (shellOf(env) === 'macos' && operands[1] === '==') return { lines: [{ text: 'zsh: = not found', type: 'error' }], newState: state, status: 1 };
      return testResult(cmd, operands, state, env);
    }
    default:
      return null;
  }
}

const MAX_SHELL_VARS = 200;

/** The state with a variable set: an exported one stays exported, a new one belongs to this shell only. */
function withVariable(state: TerminalState, name: string, value: string): TerminalState {
  if (Object.prototype.hasOwnProperty.call(state.envVars, name)) return { ...state, envVars: { ...state.envVars, [name]: capValue(value) } };
  const vars = state.shellVars ?? {};
  if (!Object.prototype.hasOwnProperty.call(vars, name) && Object.keys(vars).length >= MAX_SHELL_VARS) return state;
  return { ...state, shellVars: { ...vars, [name]: capValue(value) } };
}

/** In zsh, `PS1` and `PROMPT` are two names of one variable: setting either sets both. */
function samePrompt(state: TerminalState, assigned: string[], env: TerminalEnv): TerminalState {
  const name = env === 'macos' ? assigned.map((w) => /^(PS1|PROMPT)\+?=/.exec(w)?.[1]).filter(Boolean).pop() : undefined;
  const value = name && (own(state.shellVars ?? {}, name) ?? own(state.envVars, name));
  return value === undefined || value === '' || !name ? state : withVariable(state, name === 'PS1' ? 'PROMPT' : 'PS1', value);
}

/** `X=5`, `A=1 B=2`, or `X=5 command` (for that command only); null when the line does not start that way. */
function unixAssignment(state: TerminalState, line: string, env: TerminalEnv): CommandOutput | null {
  const ASSIGN = /^([A-Za-z_]\w*)(\+?)=(.*)$/s;
  if (!ASSIGN.test(line)) return null;
  const words = rawWords(line);
  let s = state;
  let count = 0;
  for (; count < words.length; count++) {
    const m = ASSIGN.exec(words[count]);
    if (!m) break;
    // The value is one word: neither split nor matched against files.
    const vars = { ...expansionVars(s, env), glob: undefined, oneWord: true };
    const value = parseArgs(m[3], { ...vars, vars: vars.vars, env }).join(' ');
    s = withVariable(withSubstituted(s), m[1], (m[2] ? own(vars.vars, m[1]) ?? '' : '') + value);
  }
  if (count === words.length) return { lines: [], newState: samePrompt(s, words, env), status: substitutions.status ?? 0 };
  // `X=5 echo $X` prints the X from before: the words are expanded first.
  const command = parseArgs(words.slice(count).join(' '), expansionVars(state, env)).map(shellQuote).join(' ');
  const names = words.slice(0, count).map((w) => ASSIGN.exec(w)![1]);
  const during = { ...state.envVars };
  for (const n of names) during[n] = own(s.envVars, n) ?? own(s.shellVars ?? {}, n) ?? '';
  const result = runSimple({ ...state, envVars: during }, command, env);
  const after = { ...result.newState.envVars };
  for (const n of names) {
    const before = own(state.envVars, n);
    if (before === undefined) delete after[n];
    else after[n] = before;
  }
  return { ...result, newState: { ...result.newState, envVars: after } };
}

/** PowerShell's `$x = 5`, `$x = "texte"`, and `$x` alone, which prints it. */
function psVariable(state: TerminalState, line: string, env: TerminalEnv): CommandOutput | null {
  const reserved = /^\$(pid|home)\s*=(?!=)/i.exec(line);
  if (reserved) return { lines: [{ text: `Cannot overwrite variable ${reserved[1].toUpperCase()} because it is read-only or constant.`, type: 'error' }], newState: state, status: 1 };
  if (/^\$pid$/i.test(line)) return { lines: outLines([PWSH_PID]), newState: state };
  if (line === '$?') return { lines: outLines([state.lastStatus ? 'False' : 'True']), newState: state };
  const read = /^\$([A-Za-z_]\w*)$/.exec(line);
  if (read) {
    if (PS_AUTOMATIC.has(read[1].toLowerCase()) || /^(home|pwd)$/i.test(read[1])) return null;
    const value = own(state.shellVars ?? {}, `$${read[1].toLowerCase()}`);
    return { lines: value ? outLines(value.split('\n')) : [], newState: state };
  }
  const set = /^\$([A-Za-z_]\w*)\s*=\s*(.+)$/s.exec(line);
  if (!set || PS_AUTOMATIC.has(set[1].toLowerCase())) return null;
  const raw = set[2].trim();
  // Texts and numbers only: a real variable can also hold objects (files, processes…).
  if (!/^(?:"[^"]*"|'[^']*'|-?\d+(?:\.\d+)?)$/.test(raw)) {
    return { lines: [PS_UNSUPPORTED_NOTE], newState: state, status: 1 };
  }
  const value = parseArgs(raw, expansionVars(state, env))[0] ?? '';
  return { lines: [], newState: withVariable(state, `$${set[1].toLowerCase()}`, value) };
}

const starshipInstalled = (state: TerminalState): boolean => getNode(state.root, STARSHIP_PROGRAM.split('/').filter(Boolean))?.type === 'file';

/** One command, without list, pipe or redirection — the shell layer handles those. */
/** Bare words PowerShell really runs: never told they are unknown. */
const PS_BARE_COMMANDS = /^(whoami|hostname|pwd|date|ls|dir|gl|gci|gc|cat|type|ps|gps|h|history|ghy|gcm|cd|sl|tree|more|sort|ipconfig|notepad|help|man)$/i;

/** `Remove-Item vieux.txt -ErrorAction SilentlyContinue` (or `-ea 0`): the same command, its errors shown or not. */
function errorAction(line: string): { line: string; silent: boolean; wrong?: OutputLine } | null {
  if (!/\s-(?:ea|errora\w*)[\s:]/i.test(line)) return null;
  const words = psSplit(line, ' ');
  if (!psCmdlet(words[0] ?? '').includes('-')) return null;
  const at = words.findIndex((w) => /^-(?:ea|errora(?:c(?:t(?:i(?:on?)?)?)?)?)(?::\S+)?$/i.test(w));
  if (at < 0) return null;
  const inside = words[at].includes(':');
  const typed = (inside ? words[at].split(':')[1] : words[at + 1] ?? '').replace(/^(['"])(.*)\1$/, '$2');
  const value = typed.toLowerCase();
  if (!value || ['3', '5', '6', 'inquire', 'suspend', 'break'].includes(value)) return null;
  const silent = ['silentlycontinue', 'ignore', '0', '4'].includes(value);
  const without = words.filter((_, i) => i !== at && (inside || i !== at + 1)).join(' ');
  if (!silent && !['continue', 'stop', '1', '2'].includes(value)) {
    const text = `${psCmdlet(words[0]).replace(/(^|-)[a-z]/g, (l) => l.toUpperCase())}: Cannot bind parameter 'ErrorAction'. Cannot convert value "${typed}" to type "System.Management.Automation.ActionPreference".`;
    return { line: without, silent: false, wrong: { text, type: 'error' } };
  }
  return { line: without, silent };
}

/** A command that does not exist or a parameter badly written: PowerShell says so whatever `-ErrorAction` asks. */
const ALWAYS_SAID = /commande introuvable|parameter cannot be found|is ambiguous|Cannot (?:bind|convert|validate)|Missing an argument|parameters cannot be specified/i;
const withoutErrors = (lines: OutputLine[]): OutputLine[] => lines.filter((l) => l.type !== 'error' || ALWAYS_SAID.test(l.text));

function runSimple(state: TerminalState, typedLine: string, env: TerminalEnv): CommandOutput {
  const asked = env === 'windows' ? errorAction(typedLine) : null;
  if (asked?.wrong) return { lines: [asked.wrong], newState: state, status: 1 };
  const ran = runSimpleLine(state, asked?.line ?? typedLine, env);
  // Nothing is shown, but the command failed all the same: `||` and `$?` know it.
  const result = asked?.silent ? { ...ran, lines: withoutErrors(ran.lines), status: statusOf(ran) } : ran;
  const note = elsewhereNote(result.lines, env);
  return note === null ? result : { ...result, lines: [...result.lines, { text: note, type: 'info' }] };
}

function runSimpleLine(state: TerminalState, typedLine: string, env: TerminalEnv): CommandOutput {
  if (++commandsRun > commandLimit) throw new TooManyCommands();
  let newState = state;
  // `env X=5 bash script.sh` runs the command with X set for it alone, as `X=5 bash script.sh` does.
  const trimmed = env === 'windows' ? typedLine : typedLine.replace(/^env\s+(?=[A-Za-z_]\w*=(?:"[^"]*"|'[^']*'|[^\s"'])*\s+\S)/, '');
  // Only redirections (`> vide.txt`): the shell has done the work.
  if (!trimmed) return { lines: [], newState, status: 0 };
  const extra = env === 'windows' && /^(?:add|set)-content\s/i.test(trimmed) ? wordAfterQuote(trimmed) : undefined;
  if (extra !== undefined) return { lines: [{ text: `${/^add/i.test(trimmed) ? 'Add' : 'Set'}-Content: A positional parameter cannot be found that accepts argument '${extra}'.`, type: 'error' }], newState, status: 1 };
  if (env === 'linux' && isStarshipInit(trimmed) && starshipInstalled(newState)) return { lines: [], newState: startStarship(newState), status: 0 };
  const plugins = env === 'macos' ? pluginList(trimmed) : undefined;
  if (plugins !== undefined) return { lines: [], newState: withVariable(newState, 'plugins', plugins), status: 0 };
  if (env !== 'windows' && startsBlock(trimmed)) return runCompound(newState, trimmed, env);
  if (env !== 'windows' && /^local(?:\s|$)/.test(trimmed)) return runLocal(newState, trimmed.slice(5), env);
  const assigned = env === 'windows' ? psVariable(newState, trimmed, env) : unixAssignment(newState, trimmed, env);
  if (assigned) return assigned;
  if (env !== 'windows' && /^\[\[\s/.test(trimmed)) return doubleBracket(newState, trimmed, env);

  // PowerShell $env: assignment: `$env:VAR = "value"`, or `+=` to append (`$env:Path += ";C:\outils"`).
  // Like PowerShell, an assignment prints nothing.
  const psEnvSet = trimmed.match(/^\$env:([A-Za-z_][A-Za-z0-9_]*)\s*(\+?=)\s*(.*)$/);
  if (psEnvSet) {
    const [, varName, operator, rawValue] = psEnvSet;
    // A bare word is a command to PowerShell, not a text: `$env:X = Hello` fails.
    if (/^[A-Za-z_]\w*$/.test(rawValue) && !PS_BARE_COMMANDS.test(rawValue)) {
      return {
        lines: [
          { text: `${rawValue}: The term '${rawValue}' is not recognized as a name of a cmdlet, function, script file, or executable program.`, type: 'error' },
          { text: `Un texte s'écrit entre guillemets : $env:${varName} = "${rawValue}"`, type: 'info' },
        ],
        newState,
        status: 1,
      };
    }
    // Double quotes expand `$env:X` (`"$env:PATH;C:\outils"`); single quotes keep it literal.
    const shown = varsForEnv(newState.envVars, env);
    const unquoted = rawValue.replace(/^["']|["']$/g, '');
    const varValue = rawValue.startsWith("'")
      ? unquoted
      : unquoted.replace(/\$env:([A-Za-z_][A-Za-z0-9_]*)/g, (_, ref: string) => {
          const k = envKey(shown, ref);
          return Object.prototype.hasOwnProperty.call(shown, k) ? shown[k] : '';
        });
    // Environment variable names are case-insensitive on Windows: `$env:Path` is PATH.
    const existing = envKey(shown, varName);
    const before = Object.prototype.hasOwnProperty.call(shown, existing) ? shown[existing] : '';
    const value = capValue(operator === '+=' ? before + varValue : varValue);
    return { lines: [], newState: { ...newState, envVars: { ...newState.envVars, [existing]: value } } };
  }

  // Handle PowerShell standalone $env:VAR read
  const psEnvGet = trimmed.match(/^\$env:([A-Za-z_][A-Za-z0-9_]*)$/);
  if (psEnvGet) {
    const [, varName] = psEnvGet;
    const shown = varsForEnv(newState.envVars, env);
    const value = own(shown, envKey(shown, varName));
    return {
      lines: value !== undefined
        ? [{ text: value, type: 'output' }]
        : [{ text: `La variable $env:${varName} n'est pas définie.`, type: 'error' }],
      newState,
    };
  }

  if (env === 'windows') {
    // A quoted text alone is an expression: PowerShell prints it (`"Bonjour" > note.txt`).
    if (/^(?:"[^"]*"|'(?:[^']|'')*')$/.test(trimmed)) return runSimple(newState, `Write-Output ${trimmed}`, env);
    // `$HOME` alone prints the home folder.
    if (/^\$home$/i.test(trimmed)) return { lines: [{ text: displayPathForEnv(['home', newState.user], env), type: 'output' }], newState };
    // `$PWD` alone prints what Get-Location does.
    if (/^\$pwd$/i.test(trimmed)) return runSimple(newState, 'Get-Location', env);
    // `$PROFILE` alone prints the path of the profile script, like PowerShell.
    if (/^\$profile$/i.test(trimmed)) {
      return { lines: [{ text: psProfileDisplay(), type: 'output' }], newState };
    }
    // `(Get-Content file) -replace 'old', 'new'` → commands/psReplace.ts.
    const replaced = readPsReplace(trimmed);
    if (replaced && 'refused' in replaced) {
      return { lines: [{ text: replaced.refused === 'method' ? 'Cette écriture marcherait dans un vrai PowerShell. Ce terminal-ci ne connaît que -replace \'ancien\', \'nouveau\'.' : replaced.refused === 'quotes' ? 'Entourez de guillemets simples le texte cherché et son remplaçant : -replace \'ancien\', \'nouveau\'.' : 'Ce terminal d\'entraînement ne remplace que des textes simples, sans répétition ni groupe.', type: 'info' }], newState, status: 1 };
    }
    if (replaced) {
      const path = /^\$profile$/i.test(replaced.path) ? PS_PROFILE_PATH : replaced.path;
      if (!getNode(newState.root, resolvePath(newState, path))) {
        return { lines: [{ text: `Get-Content: Cannot find path '${displayPathForEnv(resolvePath(newState, path), 'windows')}' because it does not exist.`, type: 'error' }], newState, status: 1 };
      }
      const read = cmdCat(newState, [path]);
      return { lines: read.map((l) => (l.type === 'output' ? { ...l, text: charge(replaced.apply(l.text, chargeSize)) } : l)), newState, status: read.some((l) => l.type === 'error') ? 1 : 0 };
    }
    // `(Get-Content file).Count` — number of lines, the PowerShell `wc -l`.
    const psCount = trimmed.match(/^\(\s*(?:get-content|gc|cat)\s+([^|]+?)\s*\)\.count$/i);
    if (psCount) {
      const target = parseArgs(psCount[1], expansionVars(newState, env))
        .map((p) => (/^\$profile$/i.test(p) ? PS_PROFILE_PATH : p));
      const out = cmdCat(newState, target);
      const errors = out.filter((l) => l.type === 'error');
      return { lines: errors.length ? errors : [{ text: String(out.length), type: 'output' }], newState };
    }
    // `(Select-String motif fichier).Count`, `(… | Measure-Object).Count`,
    // `(Get-Content fichier | Select-String motif).Count` — the number of
    // objects the pipeline yields: one per matching line (PowerShell 7.7.1).
    const pipeCount = trimmed.match(/^\(\s*((?:select-string|sls|get-content|gc|cat)\s+.+?)\s*\)\.count$/i);
    if (pipeCount && /select-string|sls|\|/i.test(pipeCount[1])) {
      const inner = pipeCount[1].replace(/\s*\|\s*(?:measure-object|measure)\s*$/i, '');
      const out = processCommand(newState, inner, env).lines;
      const errors = out.filter((l) => l.type === 'error');
      return {
        lines: errors.length ? errors : [{ text: String(out.filter((l) => l.type === 'output').length), type: 'output' }],
        newState,
      };
    }
    // `(Get-ChildItem).Count` — one object per file, the PowerShell `ls | wc -l`.
    const listCount = trimmed.match(/^\(\s*((?:get-childitem|gci|ls|dir)(?:\s[^|;&()]*)?)(?:\|\s*measure(?:-object)?\s*)?\)\.count$/i);
    if (listCount) {
      const out = processCommand(newState, `${listCount[1]} | Measure-Object`, env).lines;
      const errors = out.filter((l) => l.type === 'error');
      const count = out.map((l) => /^Count\s+: (\d+)/.exec(l.text)?.[1]).find((n) => n !== undefined) ?? '0';
      return { lines: errors.length ? errors : [{ text: count, type: 'output' }], newState };
    }
    // `(Get-ChildItem photos -Recurse | Measure-Object Length -Sum).Sum / 1MB`: the size of a folder.
    const sum = trimmed.match(/^\(\s*([^()]+\|\s*measure(?:-object)?\s[^()|]+)\)\.sum(?:\s*\/\s*1([kmg])b)?$/i);
    if (sum && measuresLength(sum[1].slice(sum[1].lastIndexOf('|') + 1))) {
      const out = processCommand(newState, sum[1], env).lines;
      const errors = out.filter((l) => l.type === 'error');
      const total = out.map((l) => /^Sum\s+: (\d+)/.exec(l.text)?.[1]).find((n) => n !== undefined);
      const unit = sum[2] ? 1024 ** ('kmg'.indexOf(sum[2].toLowerCase()) + 1) : 1;
      return { lines: [...errors, ...(total === undefined ? [] : outLines([psNumber(Number(total) / unit)]))], newState, status: errors.length ? 1 : 0 };
    }
    // `[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String("…"))` and its reverse.
    const base64 = runPsBase64(trimmed);
    if (base64) return { lines: base64, newState, status: base64.some((l) => l.type === 'error') ? 1 : 0 };
  }

  if (env === 'windows') {
    const compare = trimmed.match(/^(?:compare-object|compare|diff)(?=\s|$)(.*)$/is);
    if (compare) return runCompareObject(newState, compare[1]);
  }

  // Parse command; variables expand here, once, for every command (`cd $HOME`).
  let parts = parseArgs(trimmed, expansionVars(newState, env));
  newState = withSubstituted(newState);
  // `curl.exe` is how Windows PowerShell 5.1 reaches the real curl (`curl` is an
  // alias of Invoke-WebRequest there); PowerShell 7 resolves both to curl.exe.
  const typed = parts[0]?.toLowerCase();
  const cmd = env === 'windows' && typed === 'curl.exe' ? 'curl' : typed;
  if (env === 'windows') {
    // `$PROFILE` as an argument: a readable path for echo, the file itself otherwise.
    const shown = ['echo', 'write-output', 'write-host'].includes(cmd ?? '');
    parts = parts.map((p) => (/^\$profile$/i.test(p) ? (shown ? psProfileDisplay() : PS_PROFILE_PATH) : p));
  }
  const args = parts.slice(1);
  const written = env === 'windows' ? undefined : own(newState.shellFunctions ?? {}, parts[0] ?? '');
  if (written !== undefined) return runShellFunction(parts[0], written, args, newState, env);

  // Linux looks commands up case-sensitively: `LS` is not `ls`. (macOS disks and
  // PowerShell ignore case; names with a dash are PowerShell cmdlets.)
  // Only bare names: a path (`./README.md`) keeps its case and is a file, not a command.
  if (env === 'linux' && parts[0] !== cmd && !/[-/\\]/.test(parts[0])) return commandNotFound(parts[0], newState);

  // A command without a file, inside `… | while read …` or a function that is piped to, takes the lines that are left.
  if (stdinQueue && readsStdin(cmd ?? '', parts.slice(1))) {
    const rest = stdinQueue.splice(0).join('\n');
    return runFilter(newState, trimmed, rest, env);
  }
  // The line held only an empty expansion (`$UNSET`): nothing to run.
  if (cmd === undefined) return { lines: [], newState, status: substitutions.status ?? 0 };
  if (env === 'windows') {
    const own1 = own(newState.aliases ?? {}, cmd);
    // `Set-Alias x 'Set-Location projets'` is accepted, but no command has that name: it fails here.
    if (own1 !== undefined && /\s/.test(own1)) return commandNotFound(own1, newState);
    const body = own1 === undefined && !isDefaultAlias(cmd) ? own(newState.psFunctions ?? {}, cmd) : undefined;
    if (body !== undefined) return runPsFunction(parts[0], body, args, newState, env);
    if (cmd === '.') return runPsDot(args, newState, env);
    if (cmd === 'prompt') return { lines: outLines([getPrompt(newState, env)]), newState };
    // `-PathType Leaf`: the value of a parameter is not the path. `(Get-Location)` is the current folder.
    const paths = args.filter((a, i) => !/^-[A-Za-z]/.test(a) && !/^-pathtype$/i.test(args[i - 1] ?? ''))
      .map((a) => (/^\((?:get-location|gl|pwd)\)(?:\.path)?$/i.test(a) ? displayPathForEnv(newState.cwd, env) : a));
    if (cmd === 'test-path' && paths[0]) {
      return { lines: outLines([getNode(newState.root, resolvePath(newState, paths[0].replace(/\\/g, '/'))) ? 'True' : 'False']), newState };
    }
    if (cmd === 'test-path' && args.length === 1 && args[0] === '') return { lines: outLines(['False']), newState };
    // `Test-Path $name`, when nothing has that name.
    if (cmd === 'test-path' && !args.length) {
      return { lines: [{ text: "Test-Path: Value cannot be null. (Parameter 'The provided Path argument was null or an empty collection.')", type: 'error' }], newState, status: 1 };
    }
    if (cmd === 'join-path') {
      const parsed = parsePsArgs(JOIN_PATH, args);
      if (!('switches' in parsed)) return { lines: [parsed], newState, status: 1 };
      const { Path, ChildPath, AdditionalChildPath } = parsed.values;
      const missing = Path === undefined ? 'Path' : ChildPath === undefined ? 'ChildPath' : null;
      if (missing) return { lines: [{ text: `Join-Path: Cannot process command because of one or more missing mandatory parameters: ${missing}.`, type: 'error' }], newState, status: 1 };
      const joined = [ChildPath, ...(AdditionalChildPath === undefined ? [] : [AdditionalChildPath])].reduce((left, right) => `${left.replace(/[\\/]$/, '')}\\${right.replace(/^[\\/]/, '')}`, Path);
      return { lines: outLines([joined.replace(/\//g, '\\')]), newState };
    }
    if (cmd === 'split-path' && paths[0]) {
      const at = paths[0].replace(/[\\/]+$/, '').search(/[\\/][^\\/]*$/);
      const parent = paths[0].slice(0, Math.max(at, 0));
      return { lines: outLines([args.some((a) => /^-l/i.test(a)) ? paths[0].slice(at + 1) : /^[A-Za-z]:$/.test(parent) ? `${parent}\\` : parent]), newState };
    }
    const aliased = runPsAlias(cmd, args, newState);
    if (aliased) return aliased;
  }
  const special = env === 'windows' ? unixOnWindows(parts[0], newState) : powerShellOnUnix(parts[0], newState) ?? unixBuiltin(cmd, args, newState, env);
  if (special) return special;

  // The macOS firewall has no short name: it is started by its path.
  if (env === 'macos' && parts[0] === SOCKET_FILTER) {
    const { state: after, ...result } = runMacFirewall(newState, args, runningAsRoot);
    return { ...result, newState: after };
  }

  if (env !== 'windows' && args[0] === '-c' && ['bash', 'sh', 'zsh'].includes(parts[0])) return runInline(newState, args, parts[0], env);
  const script = scriptCall(parts, env);
  if (script) return runScript(newState, script, env);
  if (env !== 'windows' && /^-./.test(args[0] ?? '') && ['bash', 'sh', 'zsh'].includes(parts[0])) {
    return { lines: [{ text: `L'option ${args[0]} de ${parts[0]} n'est pas simulée dans ce terminal d'entraînement.`, type: 'info' }], newState, status: 1 };
  }
  // `& "Get-Date"`: runs the command whose name follows. In quotes, its options would be part of the name.
  const named = env === 'windows' && parts[0] === '&' ? /^&\s*(["'])([^"']*\s[^"']*)\1/.exec(trimmed)?.[2] : undefined;
  if (named && /^[\w-]+\s/.test(named)) return { lines: [{ text: `${named}: The term '${named}' is not recognized as a name of a cmdlet, function, script file, or executable program.`, type: 'error' }, { text: `Entre guillemets, seul le nom : & "${named.split(/\s/)[0]}" puis ses options, hors des guillemets.`, type: 'info' }], newState, status: 1 };
  if (env === 'windows' && parts[0] === '&' && /^[A-Za-z]/.test(args[0] ?? '')) return runSimpleLine(newState, trimmed.replace(/^&\s*(?:(["'])([^"']*)\1)?/, '$2'), env);

  // Dependencies for Windows/macOS alias handler
  // The rights of the files are checked for an ordinary account only: the other lessons run as administrator.
  const judged = newState.standardAccount ? env : undefined;
  const winDeps: WindowsCmdDeps = {
    patterns: (typed) => patternList(trimmed, typed), itemPaths: (words) => itemPaths(trimmed, words),
    cmdPwd, currentFolder: (s, e) => absolutePath(s.cwd, e), cmdCd, cmdLs: (s, a) => cmdLs(s, a, env), childItems: cmdChildItem, cmdCat,
    cmdMkdir: (s, a) => cmdMkdir(s, a, judged), cmdTouch: (s, a) => cmdTouch(s, a, judged),
    cmdCp: (s, a) => cmdCp(s, a, judged), cmdMv: (s, a) => cmdMv(s, a, judged), cmdRm: (s, a) => cmdRm(s, a, judged), cmdEcho, cmdGrep: (s, a) => cmdGrep(s, a, env, undefined, 'js').lines, cmdEnv,
    childCount: (s, p) => {
      const node = getNode(s.root, resolvePath(s, p));
      return node?.type === 'directory' ? Object.keys(node.children).length : undefined;
    },
    readFile: (s, p) => {
      const node = getNode(s.root, resolvePath(s, p));
      if (!node) return { error: 'missing' };
      if (closedOnTheWay(s, resolvePath(s, p), env) || readRefused(s, node, env)) return { error: 'denied' };
      return node.type === 'directory' ? { error: 'directory' } : { content: charge(node.content) };
    },
    writeFile: (s, p, content, append, cmdlet) => writeFromPipe(s, [p], content, append, env, cmdlet),
    expandPath: expandWindowsPath,
    resolve: resolvePath,
    winPath: (s, p) => displayPathForEnv(resolvePath(s, p), 'windows'),
    archive: (s, cmdlet, words) => {
      const archive = { ...archiveDeps(s, env), expand: (p: string) => winDeps.expandPath(s, p), winPath: (p: string) => winDeps.winPath(s, p) };
      return applyArchive(s, (cmdlet === 'compress-archive' ? runCompressArchive : runExpandArchive)(words, archive), env);
    },
  };

  if (env === 'windows') {
    // `(Get-FileHash fichier).Hash`: the fingerprint alone, or compared.
    const lines = runGetFileHashValue(trimmed, (text) => parseArgs(text, expansionVars(newState, env)), fileAccess(newState, winDeps));
    if (lines) return { lines, newState, status: lines.some((l) => l.type === 'error') ? 1 : 0 };
  }

  // Without quotes, PowerShell runs what is between the parentheses (`/grant Users:(OI)(CI)(RX)`).
  if (env === 'windows' && cmd === 'icacls') {
    const inside = /\(\s*([^\s()]+)[^()]*\)/.exec(trimmed.replace(/"[^"]*"|'[^']*'/g, ''))?.[1];
    if (inside) {
      return {
        lines: [
          { text: `${inside}: The term '${inside}' is not recognized as a name of a cmdlet, function, script file, or executable program.`, type: 'error' },
          { text: 'Check the spelling of the name, or if a path was included, verify that the path is correct and try again.', type: 'error' },
        ],
        newState, status: 1,
      };
    }
  }

  // Under PowerShell these names are aliases of cmdlets: same parameters, same messages.
  if (env === 'windows') {
    // `E:` goes to the key; `C:` comes back to the folder left on the main disk.
    if (DRIVE.test(parts[0].toUpperCase())) {
      const { previousCwd } = newState;
      const back = previousCwd && !DRIVE.test(previousCwd[0] ?? '') ? displayPathForEnv(previousCwd, env) : '~';
      const moved = cmd !== 'c:' ? cmd : DRIVE.test(newState.cwd[0] ?? '') ? back : '.';
      return handleWindows('set-location', [moved], newState, env, winDeps) ?? commandNotFound(parts[0], newState);
    }
    const wrong = /^(?:get-process|gps|ps|stop-process|spps|kill|get-content|gc|cat|type)$/.test(cmd) ? wrongName(trimmed) : null;
    if (wrong) return { lines: [{ text: `${wrong.cmdlet}: ${wrong.message}`, type: 'error' }], newState, status: 1 };
    const unplayed = unplayedOption(cmd, args, env);
    if (unplayed) return { lines: unplayed, newState, status: 1 };
    const cmdlet = PS_ALIASES[cmd];
    if (cmdlet) {
      const result = handleWindows(cmdlet, args, newState, env, winDeps);
      if (result) return result;
    }
  }

  const editor = editorKind(cmd, newState, env);
  const wanted = missingPackage(cmd, newState, env);
  if (wanted) return packageMissing(parts[0], wanted, newState, env);
  const help = printHelp(cmd, args, env, stdoutIsTerminal);
  if (help) return readManual(help, newState);
  const brief = shortHelp(cmd, args, env);
  if (brief) return { ...brief, newState };
  const unplayed = env === 'windows' ? null : unplayedOption(cmd, args, env);
  if (unplayed) return { lines: unplayed, newState, status: 1 };
  if ((cmd === 'sort' || cmd === 'uniq' || cmd === 'cut') && env !== 'windows') return runTextTool(newState, cmd, args, undefined, env);
  if ((cmd === 'sed' || cmd === 'awk') && env !== 'windows') return runLineEditor(newState, cmd, args, undefined, env);
  if ((cmd === 'base64' || cmd === 'sha256sum' || cmd === 'shasum' || cmd === 'strings' || cmd === 'xxd') && env !== 'windows') return runTextTool(newState, cmd, args, undefined, env);
  if (cmd === 'diff' && env !== 'windows') return runDiffTool(newState, args, undefined, env);
  if ((cmd === 'du' || cmd === 'df') && env !== 'windows') return { ...(cmd === 'du' ? runDu : runDf)(args, diskDeps(newState, env)), newState };
  // Windows has shipped tar.exe since Windows 10; zip and unzip are not there.
  if (cmd === 'tar' || (cmd === 'tar.exe' && env === 'windows')) return applyArchive(newState, runTar(args, archiveDeps(newState, env)), env);
  if ((cmd === 'zip' || cmd === 'unzip') && env !== 'windows') return applyArchive(newState, (cmd === 'zip' ? runZip : runUnzip)(args, archiveDeps(newState, env)), env);
  if ((cmd === 'find' || cmd === 'xargs') && env !== 'windows') {
    const runner = commandRunner(newState, env);
    const result = cmd === 'find' ? runFind(args, runner.deps) : runXargs(args, undefined, runner.deps);
    // The commands they start are other processes: only the files they change come back.
    return { lines: result.lines, newState: { ...newState, root: runner.state().root, ...keptOf(runner.state()) }, status: result.status };
  }
  if (cmd === 'rmdir' && env !== 'windows') return cmdRmdir(newState, args, env);
  if (cmd === 'find' && env === 'windows') {
    // In PowerShell, find is Windows' find.exe, a text search: a Linux-style call fails, exit 2.
    // Captured on a French Windows: `find . -name "*.md"` takes *.md for a file to search
    // (« Fichier introuvable - *.md »); other forms give « FIND : format incorrect de paramètre ».
    const nameAt = args.findIndex((a) => /^-i?name$/i.test(a));
    const missing = nameAt >= 0 ? args[nameAt + 1] : undefined;
    return {
      lines: [
        { text: missing ? `File not found - ${missing}` : 'FIND: Parameter format not correct', type: 'error' },
        { text: "Dans PowerShell, find est find.exe, l'outil de recherche de texte de Windows. Pour chercher des fichiers : Get-ChildItem -Recurse -Filter *.txt", type: 'info' },
      ],
      newState,
      status: 2,
    };
  }
  // With nothing piped in, these cmdlets have nothing to sort or group: PowerShell prints nothing
  // (`sort fruits.txt` is Sort-Object -Property fruits.txt), unless a parameter is wrong.
  // A Map, not an object literal: a typed `constructor` must not find Object's own.
  const inputCmdlet = env === 'windows' ? INPUT_CMDLETS.get(cmd) : undefined;
  if (inputCmdlet) {
    const parsed = parsePsArgs(inputCmdlet, args);
    return { lines: 'switches' in parsed ? [] : [parsed], newState };
  }

  if (isPython(cmd, env)) return cmdPython(parts[0], args, newState, env);
  const elsewhere = otherPython(cmd, env);
  if (elsewhere) {
    const missing = commandNotFound(parts[0], newState);
    return { ...missing, lines: [...missing.lines, { text: elsewhere, type: 'info' }] };
  }

  if (editor) return cmdEditor(editor, args, newState, env);
  if (env === 'macos' && ((ACCOUNT_TOOLS.has(cmd) && cmd !== 'passwd') || cmd === 'getent' || cmd === 'apt' || cmd === 'apt-get')) {
    const instead = cmd.startsWith('apt') ? 'brew install tree' : cmd === 'getent' ? 'dscl . -read /Users/lea' : /group|gpasswd|usermod/.test(cmd) ? 'dseditgroup' : 'sysadminctl';
    const missing = commandNotFound(parts[0], newState);
    return { ...missing, lines: [...missing.lines, { text: `${cmd} n'existe que sous Linux. L'équivalent sur macOS : ${instead}`, type: 'info' }] };
  }
  if (env === 'macos' && cmd === 'passwd') return withState({ ...macPasswd(newState, args, runningAsRoot), state: newState });
  if (ACCOUNT_TOOLS.has(cmd) && env === 'linux') return withState(runAccounts(newState, cmd, args, runningAsRoot));

  switch (cmd) {
    case 'pwd':
      return { lines: cmdPwd(newState, env), newState };

    case 'ls': {
      // GNU ls exits with 2 when an operand cannot be read.
      const lines = bsdWords(cmdLs(newState, args, env), env);
      return { lines, newState, status: lines.some((l) => l.type === 'error') ? 2 : 0 };
    }

    case 'cd': {
      const { lines, newCwd } = cmdCd(newState, args, env);
      if (newCwd) newState = { ...newState, cwd: newCwd, previousCwd: newState.cwd };
      return { lines, newState };
    }

    case 'mkdir': {
      const { lines: said, newRoot } = cmdMkdir(newState, args, env);
      const lines = bsdWords(said, env);
      if (newRoot) newState = { ...newState, root: newRoot };
      return { lines, newState };
    }

    case 'touch': {
      const { lines, newRoot } = cmdTouch(newState, args, env);
      if (newRoot) newState = { ...newState, root: newRoot };
      return { lines: bsdWords(lines, env), newState };
    }

    case 'cat':
      return { ...runCat(args, undefined, readerFor(newState, env)), newState };

    case 'echo':
      // `echo` is Write-Output: one object per argument, so one line each.
      return { lines: args.flatMap((a) => cmdEcho([a])), newState };

    // ── Environment & scripts → commands/env.ts ───────────────────────────────
    case 'export':
    case 'env':
    case 'printenv':
    case 'source':
    case '.':
    case 'crontab':
      return handleEnv(cmd, args, newState, env);

    case 'chown':
    case 'chgrp': {
      if (env === 'windows') return { lines: [{ text: `${cmd} n'est pas disponible sur Windows. Utilisez icacls ou takeown.`, type: 'info' }], newState };
      const { lines, newRoot } = cmdChown(cmd, args, newState, env);
      if (newRoot) newState = { ...newState, root: newRoot };
      return { lines, newState };
    }

    // ── The machine and its services → machine.ts, systemctl.ts, launchctl.ts ──
    case 'systemctl':
    case 'launchctl': {
      const home = cmd === 'systemctl' ? 'linux' : 'macos';
      if (env !== home) {
        const missing = commandNotFound(parts[0], newState);
        if (env === 'windows') return missing;
        return { ...missing, lines: [...missing.lines, { text: cmd === 'systemctl' ? "systemctl n'existe que sous Linux. L'équivalent sur macOS : sudo launchctl list" : "launchctl n'existe que sur macOS. L'équivalent sous Linux : systemctl", type: 'info' }] };
      }
      const { state: after, ...result } = (cmd === 'systemctl' ? runSystemctl : runLaunchctl)(newState, args, runningAsRoot);
      return { ...result, newState: after };
    }

    case 'uptime':
      return env === 'windows' ? commandNotFound(parts[0], newState) : { ...runUptime(newState, args, env), newState };
    case 'free':
    case 'hostnamectl':
      return env === 'linux' ? { ...(cmd === 'free' ? runFree : runHostnamectl)(newState, args), newState } : commandNotFound(parts[0], newState);
    case 'lsb_release':
    case 'resolvectl':
      return env === 'linux' ? { ...(cmd === 'resolvectl' ? runResolvectl(newState, args) : runLsbRelease(args)), newState } : commandNotFound(parts[0], newState);
    case 'scutil':
      return env === 'macos' ? { ...runScutil(newState, args), newState } : commandNotFound(parts[0], newState);
    case 'alias':
    case 'service': {
      // PowerShell tries an unknown name again with `Get-` in front (about_Command_Precedence).
      if (env === 'windows') return runSimpleLine(newState, `Get-${trimmed}`, env);
      // The old name of the tool, still there on Ubuntu: `service cups start` hands over to systemctl.
      if (env !== 'linux') return commandNotFound(parts[0], newState);
      const { state: after, ...result } = runSystemctl(newState, args.length > 1 ? [args[1], args[0]] : ['list-units'], runningAsRoot);
      return { ...result, newState: after };
    }
    case 'sw_vers':
      return env === 'macos' ? { ...runSwVers(args), newState } : commandNotFound(parts[0], newState);
    case 'sysctl': {
      // Linux has the program, without the settings of a Mac (message of procps 4.0.4).
      const macKey = env === 'linux' ? args.find((a) => /^hw\.\w+$/.test(a)) : undefined;
      if (macKey) {
        return {
          lines: [
            { text: `sysctl: cannot stat /proc/sys/${macKey.replace('.', '/')}: No such file or directory`, type: 'error' },
            { text: macKey === 'hw.memsize' ? `${macKey} est un réglage de macOS. L'équivalent sous Linux : free -h` : `${macKey} est un réglage de macOS.`, type: 'info' },
          ],
          newState,
          status: 1,
        };
      }
      if (env === 'linux') return { lines: [{ text: 'sysctl existe sous Linux, mais ce terminal ne le simule pas.', type: 'info' }], newState, status: 1 };
      return env === 'macos' ? { ...runSysctl(newState, args), newState } : commandNotFound(parts[0], newState);
    }

    case 'ss':
    case 'journalctl':
      if (env === 'macos') {
        const missing = commandNotFound(parts[0], newState);
        const instead = cmd === 'ss' ? 'lsof -i -P -n' : 'log show --last 1h';
        return { ...missing, lines: [...missing.lines, { text: `${cmd} n'existe que sous Linux. L'équivalent sur macOS : ${instead}`, type: 'info' }] };
      }
      return { ...(cmd === 'ss' ? runSs : runJournalctl)(newState, args, runningAsRoot), newState };

    case 'tree':
    case 'cowsay':
    case 'sl':
      if (env === 'windows') return commandNotFound(parts[0], newState);
      if (cmd === 'tree') {
        return { ...runTree(args, {
          at: (path) => resolvePath(newState, path), look: (path) => getNode(newState.root, path), refused: (node) => readRefused(newState, node, env),
          list: (node) => (node.type === 'directory' ? Object.keys(node.children).sort((a, b) => a.replace(/^\./, '').localeCompare(b.replace(/^\./, ''))) : []),
        }), newState };
      }
      return { ...(cmd === 'sl' ? runSl() : runCowsay(args)), newState };

    case 'which':
    case 'command': {
      if (env === 'windows' || (cmd === 'command' && args[0] !== '-v')) return commandNotFound(parts[0], newState);
      return { ...runWhich(cmd, cmd === 'command' ? args.slice(1) : args, newState, env, (name) => KNOWN_PROGRAMS.has(name)), newState };
    }

    case 'ip':
    case 'ufw': {
      if (env !== 'linux') {
        const missing = commandNotFound(parts[0], newState);
        const instead = cmd === 'ip' ? 'ifconfig' : `${SOCKET_FILTER} --getglobalstate`;
        return { ...missing, lines: [...missing.lines, { text: `${cmd} n'existe que sous Linux. L'équivalent sur macOS : ${instead}`, type: 'info' }] };
      }
      if (cmd === 'ip') {
        const switched = runIpLinkSet(newState, args, runningAsRoot);
        return switched ? withState(switched) : { ...runIp(newState, args), newState };
      }
      const { state: after, ...result } = runUfw(newState, args, runningAsRoot);
      return { ...result, newState: after };
    }

    case 'ifconfig':
    case 'route':
      if (env === 'windows' && cmd === 'route') return { lines: [{ text: 'route print n\'est pas simulé ici. La passerelle est aussi dans : ipconfig', type: 'info' }], newState, status: 0 };
      if (env === 'macos') {
        const switched = cmd === 'ifconfig' ? runIfconfigSet(newState, args, runningAsRoot) : undefined;
        return switched ? withState(switched) : { ...(cmd === 'route' ? runRoute : runIfconfig)(newState, args), newState };
      }
      return { ...commandNotFound(parts[0], newState), lines: [...commandNotFound(parts[0], newState).lines, { text: `${cmd} n'est plus installé d'office sous Linux. L'équivalent : ${cmd === 'route' ? 'ip route' : 'ip a'}`, type: 'info' }] };

    case 'nmcli':
    case 'networksetup': {
      if (env === (cmd === 'nmcli' ? 'linux' : 'macos')) return withState((cmd === 'nmcli' ? runNmcli : runNetworksetup)(newState, args));
      const missing = commandNotFound(parts[0], newState);
      const text = env === 'macos' ? "nmcli n'existe que sous Linux. L'équivalent sur macOS : networksetup -listallhardwareports" : env === 'windows' ? "networksetup n'existe que sous macOS. L'équivalent sous Windows : Get-NetAdapter" : "networksetup n'existe que sous macOS. L'équivalent sous Linux : nmcli device";
      return { ...missing, lines: [...missing.lines, { text, type: 'info' }] };
    }

    case 'ipconfig':
      return env === 'linux' ? commandNotFound(parts[0], newState) : { ...runIpconfig(newState, args, env), newState };

    case 'log':
      if (env !== 'macos') return commandNotFound(parts[0], newState);
      return { lines: [{ text: "Le journal de macOS (log show) n'est pas simulé ici : il compte des millions de lignes. Pour apprendre à lire un journal, passez le terminal sous Linux.", type: 'info' }], newState, status: 0 };

    case 'lsof':
      return { ...runLsof(newState, args, runningAsRoot), newState };

    case 'who':
    case 'last':
      return { ...(cmd === 'who' ? runWho : runLast)(newState, args, env), newState };

    case 'sshd': {
      if (env === 'windows') return commandNotFound(parts[0], newState);
      return { ...runSshd(newState, args, runningAsRoot), newState };
    }

    case 'sudo': {
      if (env === 'windows') return { lines: [{ text: 'sudo n\'est pas disponible sur Windows. Utilisez "Exécuter en tant qu\'administrateur" ou Start-Process -Verb RunAs.', type: 'info' }], newState };
      return cmdSudo(args, newState, env);
    }

    case 'top':
    case 'htop':
      return { lines: cmdTop(newState), newState };

    case 'jobs':
      if (env === 'windows') return commandNotFound(parts[0], newState);
      return cmdJobs(newState, args, env);

    case 'bg':
      if (env === 'windows') return commandNotFound(parts[0], newState);
      return cmdBg(newState, args, env);

    case 'fg':
      if (env === 'windows') return commandNotFound(parts[0], newState);
      return bringBack(newState, args, env);

    case 'wait':
      if (env === 'windows') return commandNotFound(parts[0], newState);
      return waitFor(newState, args, env);

    case 'sleep':
    case 'start-sleep': {
      if (env !== 'windows' && cmd === 'start-sleep') return commandNotFound(parts[0], newState);
      const mistake = env === 'windows' ? null : sleepMistake(args, env);
      if (mistake) return { lines: mistake, newState, status: 1 };
      const seconds = env === 'windows' ? psPause(trimmed) : sleepSeconds(args);
      if (seconds === undefined) return { lines: [{ text: `Start-Sleep: Cannot process command because of one or more missing mandatory parameters: Seconds.`, type: 'error' }], newState, status: 1 };
      // The time goes by at once; the line, or its task, counts it.
      slept += seconds;
      return { lines: [], newState, status: 0 };
    }

    case 'tee':
    case 'tee-object':
      return { lines: cmdTee(args), newState };

    // In a block or behind a pipe: the same road as a line of its own.
    case 'get-job':
    case 'receive-job':
    case 'wait-job':
    case 'stop-job':
    case 'remove-job':
    case 'start-job':
      return (env === 'windows' && runPsJobs(newState, trimmed, psJobHost(env)).answer) || commandNotFound(parts[0], newState);

    case 'rm': {
      const { lines, newRoot } = cmdRm(newState, args, env);
      if (newRoot) newState = { ...newState, root: newRoot };
      return { lines: bsdWords(lines, env), newState };
    }

    case 'cp': {
      const { lines, newRoot } = cmdCp(newState, args, env);
      if (newRoot) newState = { ...newState, root: newRoot };
      return { lines, newState };
    }

    case 'mv': {
      const { lines, newRoot, newCwd } = cmdMv(newState, args, env);
      if (newRoot) newState = { ...newState, root: newRoot };
      if (newCwd) newState = { ...newState, cwd: newCwd };
      return { lines, newState };
    }

    case 'grep': {
      // Exit 1 when nothing matched, so `grep x f || …` works.
      return { ...cmdGrep(newState, args, env), newState };
    }

    case 'head':
    case 'tail': {
      const result = runHeadTail(cmd, args, undefined, readerFor(newState, env), env);
      return { lines: result.lines, newState, status: result.status, openEnded: result.openEnded };
    }

    case 'wc':
      if (env !== 'windows') return runTextTool(newState, 'wc', args, undefined, env);
      return { lines: cmdWc(newState, args), newState };

    case 'chmod': {
      const { lines, newRoot, failed } = cmdChmod(newState, args, env);
      if (newRoot) newState = { ...newState, root: newRoot };
      return { lines, newState, status: failed ?? true ? 1 : 0 };
    }

    case 'umask': {
      if (env === 'windows') return commandNotFound(parts[0], newState);
      const { umask, ...result } = runUmask(args, newState.umask, shellOf(env) === 'macos');
      return { ...result, newState: umask === undefined ? newState : { ...newState, umask } };
    }

    case 'whoami':
      if (env === 'windows' && args.some((a) => /^\/(priv|groups|all)$/i.test(a))) {
        return { lines: whoamiDetails(args[0].toLowerCase(), newState.user).map((text) => ({ text, type: 'output' as const })), newState };
      }
      if (env === 'linux' && args[0]?.startsWith('-') && args[0] !== '-') return { lines: invalidOption('whoami', args[0]), newState, status: 1 };
      // Under sudo the command runs as root: that is what `sudo whoami` demonstrates.
      return { lines: [{ text: runningAsRoot ? 'root' : newState.user, type: 'output' }], newState };

    case 'id':
    case 'groups':
      if (env === 'windows') return commandNotFound(parts[0], newState);
      return { ...(cmd === 'id' ? runId : runGroups)(args, newState, env, runningAsRoot), newState };

    case 'brew':
      if (env !== 'macos') return commandNotFound(parts[0], newState);
      return withState(runBrew(newState, args, runningAsRoot));

    case 'sysadminctl':
    case 'dseditgroup':
    case 'dscl':
      if (env !== 'macos') return commandNotFound(parts[0], newState);
      if (cmd === 'dscl') return { ...runDscl(newState, args), newState };
      return withState((cmd === 'dseditgroup' ? runDseditgroup : runSysadminctl)(newState, args, runningAsRoot));

    case 'nginx':
      if (env !== 'linux') return commandNotFound(parts[0], newState);
      return { ...runNginx(newState, args, runningAsRoot), newState };

    case 'getent':
      if (env !== 'linux') return commandNotFound(parts[0], newState);
      return { ...runGetent(args, newState), newState };

    case 'hostname':
      if (args[0] === '-I' && env === 'linux') return { lines: [{ text: `${ownAddresses(newState).join(' ')} `, type: 'output' }], newState };
      return { lines: [{ text: newState.hostname, type: 'output' }], newState };

    case 'date': {
      // `date +"%Y-%m-%d"` formats; without a format, the C-locale default of GNU and BSD date.
      const format = args.find((a) => a.startsWith('+'));
      const unknown = env === 'linux' ? args.find((a) => /^-[^-]/.test(a) && !/^-[uRIdfr]/.test(a)) : undefined;
      if (unknown) return { lines: invalidOption('date', unknown), newState, status: 1 };
      return { lines: [{ text: strftime(new Date(), format ? format.slice(1) : '%a %b %e %H:%M:%S %Z %Y'), type: 'output' }], newState };
    }

    case 'uname':
      if (env === 'macos') {
        return { lines: [{ text: args.includes('-a') ? `Darwin ${newState.hostname} 23.0.0 Darwin Kernel Version 23.0.0 arm64` : 'Darwin', type: 'output' }], newState };
      }
      if (env === 'windows') {
        return { lines: [{ text: `uname: commande non disponible. Utilisez 'Get-ComputerInfo' sous PowerShell.`, type: 'error' }], newState };
      }
      {
        // Ubuntu 24.04's kernel, as /etc/os-release says which Ubuntu this is.
        const release = activityOf(newState).kernel;
        const unknown = args.find((a) => /^-[^-]/.test(a) && !/^-[asnrvmpio]+$/.test(a));
        if (unknown) return { lines: invalidOption('uname', unknown.replace(/^-[asnrvmpio]*/, '-')), newState, status: 1 };
        const flags = args.filter((a) => /^-[a-z]+$/.test(a)).join('');
        if (flags.includes('a')) {
          return { lines: [{ text: `Linux ${newState.hostname} ${release} #${/-(\d+)/.exec(release)?.[1] ?? '1'}-Ubuntu SMP x86_64 x86_64 x86_64 GNU/Linux`, type: 'output' }], newState };
        }
        // Whatever the order typed, uname prints: system, host, release, machine.
        const parts: [string, string][] = [['s', 'Linux'], ['n', newState.hostname], ['r', release], ['m', 'x86_64']];
        const text = parts.filter(([flag]) => flags.includes(flag)).map(([, part]) => part).join(' ') || 'Linux';
        return { lines: [{ text, type: 'output' }], newState };
      }

    case 'history': {
      // In PowerShell, `history` is an alias of Get-History.
      if (env === 'windows') return handleWindows('get-history', args, newState, env, winDeps) ?? { lines: [], newState };
      // Oh My Zsh shows the whole history, zsh alone the last 16 lines.
      const result = runHistory(newState.commandHistory, args.length === 0 && env === 'macos' && omzLoaded(newState) ? ['1'] : args, env);
      if (result.history) newState = { ...newState, commandHistory: result.history };
      return { lines: result.lines, newState, status: result.status };
    }

    case 'ps': {
      // In PowerShell 7, `ps` is an alias of Get-Process, not the Unix ps.
      if (env === 'windows') return handleWindows('get-process', args, newState, env, winDeps) ?? { lines: [], newState };
      // `--sort` belongs to the ps of Linux (procps); macOS sorts with a pipe.
      if (env === 'macos' && args.some((a) => a.startsWith('--'))) return { lines: [{ text: 'ps: illegal option -- -', type: 'error' }], newState, status: 1 };
      if (env === 'linux') return psLinux(args, newState);
      const picked = psOfAccount(args, newState) ?? psColumns(args, newState);
      if (picked) return picked;
      const titled = (lines: string[]): CommandOutput => ({ lines: outLines(lines), newState });
      // `ps -f` alone keeps to this terminal, `ps -ef` shows them all.
      if (args.length === 1 && /^-(?:[eA]f|f[eA]?)$/.test(args[0])) return titled(psFull(newState, `ps ${args[0]}`).filter((l) => args[0] !== '-f' || !/ \?{1,2} +\d/.test(l)));
      // `ps aux`, `ps -aux`; on macOS `-r` sorts by processor.
      const letters = args.filter((a) => /^-?[a-z]+$/.test(a)).join('');
      const long = ['a', 'u', 'x'].every((letter) => letters.includes(letter));
      const typed = ['ps', ...args].join(' ');
      const rows = psRows(newState, long, typed, /[rm]/.test(letters) ? (letters.includes('m') ? '--sort=-%mem' : '--sort=-%cpu') : args.join(' '));
      // `ps` alone keeps to this terminal.
      return titled(args.some((a) => !a.startsWith('--')) ? rows : rows.filter((l) => !/^ *\d+ \?/.test(l)));
    }

    case 'apt':
    case 'apt-get':
    case 'apt-cache':
      // Debian / Ubuntu package manager: Linux only.
      if (env !== 'linux') return commandNotFound(parts[0], newState);
      return withState(runApt(newState, cmd, args, runningAsRoot));

    case 'killall':
      if (env === 'windows') return commandNotFound(parts[0], newState);
      return cmdKillall(env === 'macos' ? macSignals(args) : args, newState, runningAsRoot);

    case 'pgrep':
    case 'pidof':
      // macOS has no pidof.
      if (env === 'windows' || (cmd === 'pidof' && env === 'macos')) return commandNotFound(parts[0], newState);
      return { ...runPidSearch(cmd, args, newState), newState };

    case 'basename':
    case 'dirname':
      if (env === 'windows') return commandNotFound(parts[0], newState);
      return { ...runPathName(cmd, args), newState };

    case 'less':
    case 'more':
      // PowerShell has no less; `more` is a program of Windows.
      if (cmd === 'less' && env === 'windows') return commandNotFound(parts[0], newState);
      return readManual(runPager(cmd, args, undefined, readerFor(newState, env), env, stdoutIsTerminal), newState);

    case 'jq':
      // Not a program of Windows: it comes from winget, which has no jq here.
      if (env === 'windows') return commandNotFound(parts[0], newState);
      return { ...jqResult(args, undefined, newState, env), newState };

    case 'tr':
      if (env === 'windows') return commandNotFound(parts[0], newState);
      return { lines: [{ text: "tr attend du texte : donnez-lui la sortie d'une autre commande (cat notes.txt | tr ';' ',') ou un fichier (tr ';' ',' < notes.txt).", type: 'info' }], newState };

    case 'pkill':
      if (env === 'windows') return commandNotFound(parts[0], newState);
      return cmdPkill(env === 'macos' ? macSignals(args) : args, newState, runningAsRoot);

    case 'kill': {
      // PowerShell's `kill` is an alias of Stop-Process.
      if (env === 'windows') {
        return handleWindows('stop-process', args, newState, env, winDeps) ?? { lines: [], newState };
      }
      if (env === 'macos' && args[0] === '-l' && args.length === 1) return { lines: [{ text: MAC_SIGNALS, type: 'output' }], newState };
      // zsh takes `--help` for the name of a signal.
      if (env === 'macos' && args[0] === '--help') return { lines: ['kill: unknown signal: SIG-HELP', MAC_NO_SIGNAL].map((text) => ({ text, type: 'error' as const })), newState, status: 1 };
      if (env === 'macos' && args[0] === '-L') return { lines: ['kill: unknown signal: SIGL', MAC_NO_SIGNAL].map((text) => ({ text, type: 'error' as const })), newState, status: 1 };
      if (env === 'macos' && args[0] === '-l') return { lines: macSignalNames(args.slice(1)), newState };
      // bash reads `-sigterm` as `-s igterm`.
      const glued = /^-(?:(s)([A-Za-z].*)|(n)(\d+))$/.exec(args[0] ?? '')?.filter(Boolean);
      const killed = cmdKill(env === 'macos' ? macSignals(args) : glued ? [`-${glued[1]}`, glued[2], ...args.slice(1)] : args, newState, runningAsRoot);
      return shellOf(env) === 'macos' ? { ...killed, lines: killed.lines.map(zshKillLine).flatMap((l) => (l.text.startsWith('kill: unknown signal') ? [l, { ...l, text: MAC_NO_SIGNAL }] : [l])) } : killed;
    }

    case 'clear':
      return { lines: [], clear: true, newState };

    case 'help': {
      const paged = env === 'windows' && args.length ? getHelp(args, stdoutIsTerminal, true) : null;
      if (paged) return readManual(paged, newState);
      if (args.length) {
        const target = args[0].toLowerCase();
        const helpLines = getCmdHelp(target, env, args[0]);
        const full = env !== 'windows' && manualId(target, env) !== undefined ? [{ text: '', type: 'output' as const }, { text: `Manuel complet, avec toutes les options : man ${target}`, type: 'info' as const }] : [];
        if (helpLines) return { lines: [...helpLines, ...full], newState };
        const keyword = env === 'windows' ? undefined : KEYWORD_HELP.get(target);
        if (keyword) return { lines: lessonHelpLines(keyword), newState };
        return { lines: [{ text: `help: pas d'aide disponible pour '${args[0]}'`, type: 'error' }, ...topicHint(args[0], env)], newState };
      }
      return {
        lines: getHelpText(env).split('\n').map((t) => ({ text: t, type: 'output' as const })),
        newState,
      };
    }

    case 'man': {
      // PowerShell's `man` is another name of its help.
      if (env === 'windows') return runSimpleLine(newState, trimmed.replace(/^man\b/i, args.length ? 'help' : 'Get-Help'), env);
      const { name, section, language } = manTarget(args, env);
      if (!name) return { lines: [{ text: 'man: quelle commande voulez-vous ?', type: 'error' }], newState };
      if (/^-./.test(name)) return { ...notSimulated('man', name), newState, status: 1 };
      if (section) return { lines: [{ text: `man: la section ${section} du manuel n'est pas simulée dans ce terminal d'entraînement, seulement les commandes (section 1).`, type: 'info' }], newState, status: 1 };
      const target = name.toLowerCase();
      const manual = openManual(target, env, stdoutIsTerminal, language);
      if (manual) return readManual(manual, newState);
      const manLines = getCmdHelp(target, env, name);
      // In a pipe, every line is the page, titles included.
      if (manLines) return { lines: stdoutIsTerminal ? manLines : manLines.map((l) => ({ ...l, type: 'output' as const })), newState };
      // man-db's own status for a page that does not exist.
      return { lines: [{ text: `man: pas de page de manuel pour '${name}'`, type: 'error' }, ...topicHint(name, env)], newState, status: env === 'linux' ? 16 : 1 };
    }

    case 'whatis':
    case 'apropos': {
      if (env === 'windows') return commandNotFound(parts[0], newState);
      const answer = (cmd === 'whatis' ? whatis : apropos)(args.filter((a) => !a.startsWith('-')), descriptions(env));
      return { lines: answer.lines, newState, status: answer.status };
    }

    case 'get-command':
    case 'gcm': {
      if (env !== 'windows') return commandNotFound(parts[0], newState);
      const answer = getCommand(args, listedCmdlets());
      return { lines: answer.lines, newState, status: answer.status };
    }

    case 'get-help': {
      if (env !== 'windows') return commandNotFound(parts[0], newState);
      const full = args.length ? getHelp(args, stdoutIsTerminal, false) : null;
      if (full) return readManual(full, newState);
      const name = args.find((a) => !a.startsWith('-'));
      if (!name) return { lines: getHelpText(env).split('\n').map((t) => ({ text: t, type: 'output' as const })), newState };
      const entry = CMD_HELP[CMD_HELP_ALIASES[name.toLowerCase()] ?? name.toLowerCase()];
      if (!entry) {
        const windows = WINDOWS_HELP.get(name.toLowerCase());
        if (windows) return { lines: lessonHelpLines(windows), newState };
        return { lines: [{ text: `Get-Help: Get-Help could not find ${name} in a help file in this session.`, type: 'error' }, ...topicHint(name, env)], newState, status: 1 };
      }
      // PowerShell's layout: NAME, SYNOPSIS (one sentence), then EXAMPLES with -Examples.
      // The name as typed: the simulator does not know every cmdlet's official casing.
      // The help entries carry a bash syntax line (`ls [-la]`), so it is not shown here.
      const lines = ['NAME', `    ${name}`, '', 'SYNOPSIS', `    ${entry.description}`, ''];
      if (args.some((a) => a.toLowerCase() === '-examples')) {
        lines.push('EXAMPLES', ...(entry.examples?.windows ?? entry.examples?.linux ?? []).map((e) => `    ${e}`));
      } else {
        lines.push('REMARKS', `    Aide abrégée du simulateur. Pour des exemples, tapez « Get-Help ${name} -Examples ».`);
      }
      return { lines: lines.map((text) => ({ text, type: 'output' as const })), newState };
    }

    case 'exit':
    case 'logout':
      return { lines: [{ text: 'logout', type: 'output' }], newState };

    case 'about':
      return {
        lines: [
          { text: '╔══════════════════════════════════════════════════╗', type: 'info' },
          { text: '║           Terminal Learning  v0.1.0              ║', type: 'info' },
          { text: '╠══════════════════════════════════════════════════╣', type: 'info' },
          { text: '║  Application interactive d\'apprentissage         ║', type: 'info' },
          { text: '║  du terminal pour débutants.                     ║', type: 'info' },
          { text: '║                                                  ║', type: 'info' },
          { text: '║  Licence   : MIT                                 ║', type: 'info' },
          { text: '║  Auteur    : Thierry Vanmeeteren                 ║', type: 'info' },
          { text: '║  GitHub    : github.com/thierryvm/TerminalLearning ║', type: 'info' },
          { text: '║  Live      : terminallearning.dev        ║', type: 'info' },
          { text: '║                                                  ║', type: 'info' },
          { text: '║  Stack     : React 18 · Vite 6 · Tailwind 4     ║', type: 'info' },
          { text: '╚══════════════════════════════════════════════════╝', type: 'info' },
        ],
        newState,
      };

    case 'hall-of-fame':
      return {
        lines: [
          { text: '╔══════════════════════════════════════════════════╗', type: 'info' },
          { text: '║           Hall of Fame — Contributeurs           ║', type: 'info' },
          { text: '╠══════════════════════════════════════════════════╣', type: 'info' },
          { text: '║  Aucun contributeur pour le moment.              ║', type: 'info' },
          { text: '║  Star le repo GitHub pour soutenir le projet.    ║', type: 'info' },
          { text: '╚══════════════════════════════════════════════════╝', type: 'info' },
        ],
        newState,
      };


    // ── GitHub CLI: talks to github.com with your account, nothing to simulate faithfully ──
    case 'gh':
      return {
        lines: [{ text: "gh (GitHub CLI) n'est pas simulé dans ce terminal : il agit sur votre compte GitHub. Installez-le sur votre ordinateur (https://cli.github.com), puis connectez-vous avec gh auth login.", type: 'info' }],
        newState,
        status: 1,
      };

    // ── Network & SSH (Module 8) → commands/network.ts ──────────────────────
    case 'ssh-keygen':
      return cmdSshKeygen(newState, args, env);

    case 'ping':
    case 'curl':
    case 'wget':
    case 'invoke-webrequest':
    case 'iwr':
    case 'invoke-restmethod':
    case 'irm':
    case 'nslookup':
    case 'dig':
    case 'resolve-dnsname':
    case 'ssh':
    case 'ssh-copy-id':
    case 'ssh-keyscan':
    case 'scp':
      return handleNetwork(cmd, args, newState, env, networkIO(env));

    // ── Git (Modules 9 & 10) → commands/git.ts ───────────────────────────────
    case 'git': {
      // `git init <dir>` creates the directory and initialises the repository inside it.
      // The value of `-b main` or `--template dir` is not the directory.
      let initAt = -1;
      if (args[0]?.toLowerCase() === 'init') {
        for (let i = 1; i < args.length && initAt < 0; i++) {
          if (['-b', '--initial-branch', '--template', '--separate-git-dir', '--object-format'].includes(args[i])) i++;
          else if (!args[i].startsWith('-')) initAt = i;
        }
      }
      const initDir = initAt > 0 ? args[initAt] : undefined;
      if (initDir) {
        const made = cmdMkdir(newState, ['-p', initDir]);
        if (!made.newRoot) return { lines: made.lines, newState };
        const inside = { ...newState, root: made.newRoot, cwd: resolvePath(newState, initDir) };
        const r = handleGit(inside, args.filter((_, i) => i !== initAt), env);
        return { ...r, newState: { ...r.newState, cwd: newState.cwd } };
      }
      return handleGit(newState, args, env, (p) => resolvePath(newState, p));
    }

    // ── IA (Module 11) → commands/ai.ts ──────────────────────────────────────
    case 'ai-help':
      return handleAiHelp(args, newState);

    // ── Prompt tools a lesson installed → commands/promptTools.ts ─────────────
    case 'starship':
      if (env !== 'linux' || !starshipInstalled(newState)) return commandNotFound(parts[0], newState);
      return runStarship(args, newState, promptToolDeps(newState, env));
    case 'git_prompt_info':
      if (env !== 'macos' || !omzLoaded(newState)) return commandNotFound(parts[0], newState);
      return { lines: gitPart(newState) ? [{ text: gitPart(newState), type: 'output' }] : [], newState };
    case 'omz':
      if (env !== 'macos' || !omzLoaded(newState)) return commandNotFound(parts[0], newState);
      return runOmz(args, newState, promptToolDeps(newState, env));
    case 'oh-my-posh':
      if (env !== 'windows' || !poshInstalled(newState)) return commandNotFound(parts[0], newState);
      return runPosh(args, newState, promptToolDeps(newState, env));

    // ── Windows/macOS aliases & platform commands → commands/windows.ts ───────
    default: {
      const winResult = handleWindows(cmd, args, newState, env, winDeps);
      if (winResult !== null) return winResult;
      // These exist: without a pipe in front, they have nothing to read.
      if (env === 'windows' && Object.prototype.hasOwnProperty.call(PIPE_EXAMPLE, cmd)) {
        return { lines: [{ text: `${parts[0]} attend des lignes par le pipe. Par exemple : Get-ChildItem | ${parts[0]}${PIPE_EXAMPLE[cmd]}`, type: 'info' }], newState };
      }
      if (cmd === 'netstat') {
        const missing = commandNotFound(parts[0], newState);
        const instead = env === 'macos' ? 'Le netstat de macOS n\'est pas simulé ici. Pour les ports ouverts, utilisez lsof.' : 'netstat n\'est plus installé d\'office sous Linux. La commande qui le remplace s\'appelle ss.';
        return { ...missing, lines: [...missing.lines, { text: instead, type: 'info' }] };
      }
      const program = env === 'windows' ? null : programInPath(parts[0], newState, env);
      if (program) return runScript(newState, { invoked: program, file: program, requireExec: true, args }, env);
      return commandNotFound(parts[0], newState);
    }
  }
}

provideShell({ run: processCommand, prompt: customPrompt });
