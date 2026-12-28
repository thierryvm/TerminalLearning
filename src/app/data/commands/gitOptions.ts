/**
 * The options of git, read before the command runs. Ignoring one in silence
 * would lie: `git rm --dry-run` would delete the file. An option that git has
 * and this terminal does not play stops the line and says so; a misspelt one
 * gets git's own error. log, show, push, pull and the others that sort out
 * their options themselves are not here. manualOptions.test.ts holds these
 * lists to those of the manuals.
 */
import type { OutputLine } from './types';

/** `here`: played, or without effect here. `real`: git has them. `=`: a value follows. `?`: a value can be stuck to it. */
const OPTIONS: Record<string, { here: string; real: string }> = {
  init: {
    here: 'q quiet b= initial-branch=',
    real: 'bare shared? template= separate-git-dir= object-format= ref-format=',
  },
  status: {
    here: 's short b branch porcelain? long u? untracked-files? ahead-behind',
    real: 'show-stash v verbose ignored? ignore-submodules? z column? no-column no-ahead-behind renames no-renames find-renames?',
  },
  add: {
    here: 'A all u update n dry-run v verbose f force no-ignore-removal p patch i interactive no-warn-embedded-repo',
    real: 'no-all ignore-removal U= unified= inter-hunk-context= e edit N intent-to-add chmod= resolved renormalize refresh ignore-errors ignore-missing sparse ' +
      'pathspec-from-file= pathspec-file-nul',
  },
  rm: {
    here: 'r f force cached q quiet',
    real: 'n dry-run ignore-unmatch sparse pathspec-from-file= pathspec-file-nul',
  },
  restore: {
    here: 's= source= S staged W worktree q quiet ours theirs p patch m merge',
    real: 'U= unified= inter-hunk-context= conflict= ignore-unmerged overlay no-overlay ignore-skip-worktree-bits recurse-submodules no-recurse-submodules ' +
      'progress no-progress pathspec-from-file= pathspec-file-nul',
  },
  commit: {
    here: 'm= message= a all q quiet v verbose allow-empty no-edit n no-verify verify status no-status no-gpg-sign amend',
    real: 'e edit dry-run p patch U= unified= inter-hunk-context= allow-empty-message F= file= t= template= C= reuse-message= c= reedit-message= fixup= squash= ' +
      'author= date= reset-author s signoff no-signoff trailer= S? gpg-sign? no-post-rewrite cleanup= i include o only u? untracked-files? short branch long ' +
      'porcelain z null pathspec-from-file= pathspec-file-nul',
  },
  diff: {
    here: 'staged cached stat name-only name-status numstat shortstat U? unified= p u patch color? no-color no-ext-diff',
    real: 's no-patch compact-summary summary word-diff? color-words? word-diff-regex= color-moved? no-color-moved color-moved-ws= no-color-moved-ws w ignore-' +
      'all-space b ignore-space-change ignore-space-at-eol ignore-cr-at-eol ignore-blank-lines I? ignore-matching-lines= check ws-error-highlight= diff-' +
      'filter= S? G? pickaxe-regex pickaxe-all find-object= M? find-renames? no-renames rename-empty no-rename-empty C? find-copies? find-copies-harder B? ' +
      'break-rewrites? D irreversible-delete l? minimal patience histogram anchored= diff-algorithm= indent-heuristic no-indent-heuristic W function-context ' +
      'inter-hunk-context= R relative? no-relative a text binary full-index abbrev? raw patch-with-raw patch-with-stat X= dirstat? cumulative dirstat-by-' +
      'file? z O? skip-to= rotate-to= output= output-indicator-new= output-indicator-old= output-indicator-context= submodule? ignore-submodules? src-prefix= ' +
      'dst-prefix= no-prefix default-prefix line-prefix= ext-diff textconv no-textconv ita-invisible-in-index max-depth= merge-base no-index exit-code quiet ' +
      '1 2 3 base ours theirs 0',
  },
  'check-ignore': {
    here: 'v verbose n non-matching q quiet',
    real: 'no-index stdin z',
  },
  fetch: {
    here: 'q quiet p prune all progress no-progress v verbose 4 6 ipv4 ipv6',
    real: 'no-all t tags dry-run f force set-upstream depth= deepen= shallow-since= shallow-exclude= unshallow update-shallow a append atomic porcelain k keep j= ' +
      'jobs= prefetch refmap= negotiation-tip= negotiation-restrict= negotiation-include= negotiate-only filter= upload-pack= o= server-option= show-forced-' +
      'updates no-show-forced-updates n no-tags P prune-tags multiple refetch stdin u update-head-ok write-fetch-head no-write-fetch-head auto-maintenance ' +
      'no-auto-maintenance auto-gc no-auto-gc write-commit-graph no-write-commit-graph recurse-submodules? no-recurse-submodules recurse-submodules-default= ' +
      'submodule-prefix=',
  },
  clone: {
    here: 'b= branch= depth= single-branch q quiet progress v verbose',
    real: 'no-single-branch o= origin= recurse-submodules? recursive? shallow-submodules no-shallow-submodules remote-submodules no-remote-submodules n no-checkout no-tags ' +
      'tags revision= shallow-since= shallow-exclude= reject-shallow no-reject-shallow filter= also-filter-submodules sparse c= config= j= jobs= bare mirror ' +
      'l local no-hardlinks s shared reference= reference-if-able= dissociate separate-git-dir= ref-format= template= server-option= u= upload-pack= bundle-' +
      'uri=',
  },
  stash: {
    here: 'm= message= q quiet p patch u include-untracked stat',
    real: 'no-include-untracked a all k keep-index no-keep-index S staged U= unified= inter-hunk-context= index only-untracked label-ours= label-theirs= label-' +
      'base= print to-ref= pathspec-from-file= pathspec-file-nul',
  },
  reset: {
    here: 'soft hard mixed merge keep q quiet',
    real: 'N intent-to-add p patch U= unified= inter-hunk-context= refresh no-refresh recurse-submodules no-recurse-submodules pathspec-from-file= pathspec-file-' +
      'nul',
  },
  rebase: {
    here: 'continue abort skip quit i interactive root no-autostash no-stat',
    real: 'edit-todo show-current-patch onto= keep-base autosquash no-autosquash autostash x= exec= reschedule-failed-exec no-reschedule-failed-exec r rebase-' +
      'merges? no-rebase-merges update-refs no-update-refs f force-rebase no-ff fork-point no-fork-point empty= keep-empty no-keep-empty reapply-cherry-picks ' +
      'no-reapply-cherry-picks allow-empty-message signoff trailer= S? gpg-sign? no-gpg-sign committer-date-is-author-date reset-author-date ignore-date m ' +
      'merge s= strategy= X= strategy-option= apply whitespace= C= ignore-whitespace verify no-verify stat n q quiet v verbose rerere-autoupdate no-rerere-' +
      'autoupdate',
  },
};

/** `m= quiet U?`: each name, and whether a value goes with it. */
export const parseOptionList = (list: string) => new Map(list.split(' ').map((o) => [o.replace(/[=?]$/, ''), /[=?]$/.exec(o)?.[0] ?? '']));
/** `git stash show` takes the options of `git diff`. */
const ALL_OPTIONS = { ...OPTIONS, 'stash show': { here: 'u include-untracked p patch stat', real: `only-untracked no-include-untracked ${OPTIONS.diff.here} ${OPTIONS.diff.real}` } };
const TABLES = Object.fromEntries(Object.entries(ALL_OPTIONS).map(([command, { here, real }]) => [command, { here: parseOptionList(here), all: parseOptionList(`${here} ${real}`) }]));

/** The option a word stands for: itself, or the only one it is the beginning of. Two names: git cannot tell. */
export function longName(typed: string, all: ReadonlyMap<string, string>, shortened: boolean): string | [string, string] | undefined {
  if (all.has(typed) && typed.length > 1) return typed;
  const starts = shortened && typed ? [...all.keys()].filter((name) => name.length > 1 && name.startsWith(typed)) : [];
  return starts.length > 1 ? [starts[0], starts[1]] : starts[0];
}

export type GitOptions = { args: string[] } | { lines: OutputLine[]; status: number };

/** The words after `git status`, with abbreviated names in full (`--sho`), or what stops the line. */
export function readGitOptions(command: string, args: string[]): GitOptions {
  if (!Object.prototype.hasOwnProperty.call(TABLES, command) || (command === 'stash' && args[0] === 'list')) return { args };
  const { here, all } = TABLES[command === 'stash' && args[0] === 'show' ? 'stash show' : command];
  const unplayed = (option: string): GitOptions => ({ lines: [{ text: `L'option ${option} de git ${command} n'est pas simulée dans ce terminal d'entraînement.`, type: 'info' }], status: 1 });
  // `git reset` has its own answer, with the whole usage of git.
  const wrong = (said: string): GitOptions => (command === 'reset' ? { args } : {
    lines: [{ text: `error: ${said}`, type: 'error' }, { text: `Les options de git ${command} : git ${command} -h`, type: 'info' }], status: 129,
  });
  const out: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--') return { args: [...out, ...args.slice(i)] };
    if (!/^-./.test(arg)) { out.push(arg); continue; }
    if (arg.startsWith('--')) {
      const [typed, value] = arg.slice(2).split(/=(.*)/s, 2) as [string, string | undefined];
      const found = longName(typed, all, command !== 'diff');
      if (Array.isArray(found)) return wrong(`ambiguous option: ${typed} (could be --${found[0]} or --${found[1]})`);
      // git accepts `--no-` in front of most of its options.
      if (!found) return typed.startsWith('no-') && all.has(typed.slice(3)) ? unplayed(`--${typed}`) : wrong(command === 'diff' ? `invalid option: --${typed}` : `unknown option \`${typed}'`);
      if (!here.has(found)) return unplayed(`--${found}`);
      out.push(value === undefined ? `--${found}` : `--${found}=${value}`);
      if (all.get(found) === '=' && value === undefined && i + 1 < args.length) out.push(args[++i]);
      continue;
    }
    out.push(arg);
    for (let at = 1; at < arg.length; at++) {
      const letter = arg[at];
      if (!all.has(letter)) return wrong(command === 'diff' ? `invalid option: ${arg}` : `unknown switch \`${letter}'`);
      if (!here.has(letter)) return unplayed(`-${letter}`);
      if (!all.get(letter)) continue;
      // The rest of the word is its value; the next word when there is none.
      if (all.get(letter) === '=' && at === arg.length - 1 && i + 1 < args.length) out.push(args[++i]);
      break;
    }
  }
  return { args: out };
}

/** Before the command: `git --no-pager log`. Nothing opens a reader here, so these change nothing. */
const NO_EFFECT = new Set(['-P', '--no-pager', '-p', '--paginate', '--no-optional-locks']);
const GLOBALS = parseOptionList('c= config-env= git-dir= work-tree= bare namespace= exec-path? html-path man-path info-path literal-pathspecs glob-pathspecs noglob-pathspecs icase-pathspecs ' +
  'no-replace-objects no-lazy-fetch no-advice list-cmds= attr-source=');

/** How many words to skip in front of the command, or what stops the line. */
export function readGitGlobals(args: string[]): number | { lines: OutputLine[]; status: number } {
  let at = 0;
  while (NO_EFFECT.has(args[at])) at++;
  const option = args[at] ?? '';
  if (!/^-./.test(option) || /^(?:-v|--version|-h|--help|-C)$/.test(option)) return at;
  if (GLOBALS.has(option.replace(/^--?/, '').split('=')[0])) return { lines: [{ text: `L'option ${option.split('=')[0]} de git n'est pas simulée dans ce terminal d'entraînement.`, type: 'info' }], status: 1 };
  return { lines: [{ text: `unknown option: ${option}`, type: 'error' }, { text: 'Les options de git : git help git', type: 'info' }], status: 129 };
}
