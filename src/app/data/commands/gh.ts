/**
 * `gh pr`, the part of GitHub CLI a review needs: create, list, view, diff,
 * checkout and review, on the pull requests of the simulated repository
 * (GitState.pulls). Nothing leaves the page. The texts are those of gh 2.108,
 * read in its source (pkg/cmd/pr) on 28 December 2026. Any other gh command
 * says it is not played.
 */
import type { CommandOutput, GitState, OutputLine, PullRequest, TerminalState } from './types';
import { handleGit } from './git';
import { logOrder } from './gitHistory';
import { projectAt } from './gitProjects';

const NOT_PLAYED = "gh (GitHub CLI) agit sur votre compte GitHub. Ce terminal n'en joue que les Pull Requests d'un dépôt fictif : gh pr create, list, view, diff, checkout et review. Pour le reste, installez-le sur votre ordinateur (https://cli.github.com), puis connectez-vous avec gh auth login.";

type Env = 'linux' | 'macos' | 'windows';
type Resolve = (path: string) => string[];

/** The options of each subcommand: `=` marks the ones followed by a value. */
const OPTIONS: Record<string, Record<string, string>> = {
  create: { t: 'title=', b: 'body=', B: 'base=', f: 'fill' },
  list: {},
  view: { c: 'comments' },
  diff: {},
  checkout: {},
  review: { a: 'approve', r: 'request-changes', c: 'comment', b: 'body=' },
};

interface Parsed { flags: Map<string, string>; words: string[]; problem?: string; unplayed?: string }

function parse(sub: string, args: string[]): Parsed {
  const known = OPTIONS[sub];
  const names = Object.values(known);
  const out: Parsed = { flags: new Map(), words: [] };
  for (let i = 0; i < args.length; i++) {
    const long = args[i].match(/^--([a-z-]+)(?:=([\s\S]*))?$/);
    const short = long ? null : args[i].match(/^-([A-Za-z])=?([\s\S]*)$/);
    if (!long && !short) {
      if (/^-./.test(args[i])) return { ...out, unplayed: args[i] };
      out.words.push(args[i]);
      continue;
    }
    const letter = short?.[1] ?? '';
    const spec = long ? names.find((n) => n.replace('=', '') === long[1]) : Object.prototype.hasOwnProperty.call(known, letter) ? known[letter] : undefined;
    if (!spec) return { ...out, unplayed: args[i] };
    if (!spec.endsWith('=')) { out.flags.set(spec, ''); continue; }
    const attached = long ? long[2] : short![2] || undefined;
    if (attached === undefined && i + 1 >= args.length) {
      return { ...out, problem: long ? `flag needs an argument: --${long[1]}` : `flag needs an argument: '${letter}' in -${letter}` };
    }
    out.flags.set(spec.slice(0, -1), attached ?? args[++i]);
  }
  return out;
}

const pad = (rows: string[][]): string[] => {
  const widths = rows[0].map((_, c) => Math.max(...rows.map((r) => r[c].length)));
  return rows.map((r) => r.map((cell, c) => (c === r.length - 1 ? cell : cell.padEnd(widths[c]))).join('  '));
};
const plural = (n: number, word: string): string => `${n} ${word}${n === 1 ? '' : 's'}`;

/** What the server holds, a branch this clone never fetched included. */
function serverRefs(g: GitState): Record<string, string> {
  const project = projectAt(g.remotes.origin ?? '');
  const theirs = Object.fromEntries(Object.entries(project?.branches ?? {}).map(([name, hash]) => [`origin/${name}`, hash]));
  return { ...theirs, ...g.remoteRefs, ...g.remoteServer };
}

/** Commits of `head` that `base` lacks, the latest first. */
function ahead(g: GitState, base: string, head: string): { hash: string; message: string }[] {
  const objects = g.objects ?? {};
  const refs = serverRefs(g);
  const tips = [refs[`origin/${base}`], refs[`origin/${head}`]];
  if (!tips[1]) return [];
  const known = new Set(tips[0] ? logOrder(objects, [tips[0]]).map((c) => c.hash) : []);
  return logOrder(objects, [tips[1]]).filter((c) => !known.has(c.hash));
}

const REVIEWED: Record<string, { state: 'APPROVED' | 'CHANGES_REQUESTED' | 'COMMENTED'; said: string; shown: string; status: string }> = {
  approve: { state: 'APPROVED', said: '✓ Approved', shown: 'Approved', status: 'approved' },
  'request-changes': { state: 'CHANGES_REQUESTED', said: '+ Requested changes to', shown: 'Changes requested', status: 'requested changes' },
  comment: { state: 'COMMENTED', said: '- Reviewed', shown: 'Commented', status: 'commented' },
};
const reviewText = (state: string) => Object.values(REVIEWED).find((r) => r.state === state)!;

export function handleGh(state: TerminalState, args: string[], env: Env, resolve: Resolve): CommandOutput {
  const fail = (status: number, ...lines: string[]): CommandOutput => ({ lines: lines.map((text) => ({ text, type: 'error' })), newState: state, status });
  const show = (lines: string[], newState = state): CommandOutput => ({ lines: lines.map((text) => ({ text, type: 'output' })), newState });
  const notPlayed: CommandOutput = { lines: [{ text: NOT_PLAYED, type: 'info' }], newState: state, status: 1 };

  const [group, sub = '', ...rest] = args;
  if (group !== 'pr' || !Object.prototype.hasOwnProperty.call(OPTIONS, sub)) return notPlayed;
  const { flags, words, problem, unplayed } = parse(sub, rest);
  if (unplayed) return { lines: [{ text: `L'option ${unplayed.split('=')[0]} de gh pr ${sub} n'est pas simulée ici.`, type: 'info' }], newState: state, status: 1 };
  if (problem) return fail(1, problem);
  if (sub === 'create' && !flags.has('fill') && !(flags.has('title') && flags.has('body'))) {
    return fail(1, 'must provide `--title` and `--body` (or `--fill` or `fill-first` or `--fillverbose`) when not running interactively');
  }

  const status = handleGit(state, ['status', '--porcelain'], env, resolve);
  const g = state.git;
  if (!g || status.status === 128) return fail(1, 'failed to run git: fatal: not a git repository (or any of the parent directories): .git', '');
  if (!Object.keys(g.remotes).length) return fail(1, 'no git remotes found');
  const repo = (g.remotes.origin ?? '').match(/^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)([^/]+\/[^/]+?)(?:\.git)?\/?$/)?.[1];
  if (!repo) return notPlayed;
  const pulls = (g.pulls ?? []).filter((p) => p.repo === repo);
  const elsewhere = (g.pulls ?? []).filter((p) => p.repo !== repo);
  const keep = (next: PullRequest[]): TerminalState => ({ ...state, git: { ...g, pulls: [...elsewhere, ...next] } });
  const url = (n: number): string => `https://github.com/${repo}/pull/${n}`;
  /** The repository as the server sees it, to compare two branches of it. */
  const online: TerminalState = { ...state, git: { ...g, remoteRefs: serverRefs(g) } };
  const diffOf = (pr: PullRequest): OutputLine[] => handleGit(online, ['diff', `origin/${pr.base}...origin/${pr.branch}`], env, resolve).lines;

  if (sub === 'list') {
    if (!pulls.length) return fail(0, `no open pull requests in ${repo}`);
    return show(['', `Showing ${pulls.length} of ${plural(pulls.length, 'open pull request')} in ${repo}`, '',
      ...pad([['ID', 'TITLE', 'BRANCH', 'CREATED AT'], ...[...pulls].reverse().map((p) => [`#${p.number}`, p.title, p.branch, p.opened])])]);
  }

  if (sub === 'create') {
    const base = flags.get('base') ?? 'main';
    const refs = serverRefs(g);
    if (g.branch === base) return fail(1, `head branch "${g.branch}" is the same as base branch "${base}", cannot create a pull request`);
    const tip = g.refs?.[g.branch];
    if (!tip || refs[`origin/${g.branch}`] !== tip) return fail(1, 'aborted: you must first push the current branch to a remote, or use the --head flag');
    const already = pulls.find((p) => p.branch === g.branch && p.base === base);
    if (already) return fail(1, `a pull request for branch "${g.branch}" into branch "${base}" already exists:`, url(already.number));
    if (!refs[`origin/${base}`]) return fail(1, 'pull request create failed: GraphQL: Base ref must be a branch (createPullRequest)');
    const commits = ahead(g, base, g.branch);
    if (!commits.length) return fail(1, `pull request create failed: GraphQL: No commits between ${base} and ${g.branch} (createPullRequest)`);
    const number = Math.max(0, ...pulls.map((p) => p.number)) + 1;
    const title = flags.get('title') ?? (commits.length === 1 ? commits[0].message.split('\n')[0] : g.branch.replace(/[-_]/g, ' '));
    if (!title.trim()) return fail(1, 'pull request create failed: GraphQL: Title can\'t be blank (createPullRequest)');
    const dirty = status.lines.length;
    return show([
      ...(dirty ? [`Warning: ${plural(dirty, 'uncommitted change')}`] : []),
      '', `Creating pull request for ${g.branch} into ${base} in ${repo}`, '', url(number),
    ], keep([...pulls, { repo, number, title, body: flags.get('body') ?? '', author: state.user, branch: g.branch, base, opened: 'less than a minute ago', reviews: [] }]));
  }

  const asked = words[0]?.replace(/^#/, '').replace(/^https:\/\/github\.com\/[^/]+\/[^/]+\/pull\/(\d+)\/?$/, '$1');
  if (!asked && sub === 'checkout') return notPlayed;
  const pr = asked ? pulls.find((p) => String(p.number) === asked || p.branch === asked) : pulls.find((p) => p.branch === g.branch);
  if (!pr) {
    return fail(1, asked && /^\d+$/.test(asked)
      ? `GraphQL: Could not resolve to a PullRequest with the number of ${asked}. (repository.pullRequest)`
      : `no pull requests found for branch "${asked ?? g.branch}"`);
  }

  if (sub === 'diff') return { lines: diffOf(pr), newState: state };

  if (sub === 'checkout') {
    const fetched: TerminalState = { ...state, git: { ...g, remoteRefs: { ...g.remoteRefs, [`origin/${pr.branch}`]: serverRefs(g)[`origin/${pr.branch}`] } } };
    if (!g.refs?.[pr.branch]) return handleGit(fetched, ['checkout', '-b', pr.branch, '--track', `origin/${pr.branch}`], env, resolve);
    const there = handleGit(fetched, ['checkout', pr.branch], env, resolve);
    if (there.status || there.newState.git?.branch !== pr.branch) return there;
    const forward = handleGit(there.newState, ['merge', '--ff-only', `origin/${pr.branch}`], env, resolve);
    return { ...forward, lines: [...there.lines, ...forward.lines] };
  }

  if (sub === 'review') {
    const kinds = Object.keys(REVIEWED).filter((k) => flags.has(k));
    const body = flags.get('body') ?? '';
    if (kinds.length > 1) return fail(1, 'need exactly one of --approve, --request-changes, or --comment');
    if (!kinds.length) return fail(1, body ? '--body unsupported without --approve, --request-changes, or --comment' : '--approve, --request-changes, or --comment required when not running interactively');
    if (!body && kinds[0] !== 'approve') return fail(1, `body cannot be blank for ${kinds[0]} review`);
    if (pr.author === state.user && kinds[0] !== 'comment') {
      return fail(1, `failed to create review: GraphQL: Review Can not ${kinds[0] === 'approve' ? 'approve' : 'request changes on'} your own pull request (addPullRequestReview)`);
    }
    const reviewed: PullRequest = { ...pr, reviews: [...pr.reviews, { author: state.user, state: REVIEWED[kinds[0]].state, body }] };
    return show([`${REVIEWED[kinds[0]].said} pull request ${repo}#${pr.number}`], keep(pulls.map((p) => (p === pr ? reviewed : p))));
  }

  const changed = diffOf(pr).flatMap((l) => l.text.split('\n'));
  const count = (sign: string): number => changed.filter((l) => l.startsWith(sign) && !l.startsWith(sign.repeat(3))).length;
  const last = pr.reviews[pr.reviews.length - 1];
  const seen = flags.has('comments') ? pr.reviews : pr.reviews.slice(-1);
  const hidden = pr.reviews.length - seen.length;
  return show([
    `${pr.title} ${repo}#${pr.number}`,
    `Open • ${pr.author} wants to merge ${plural(ahead(g, pr.base, pr.branch).length, 'commit')} into ${pr.base} from ${pr.branch} • ${pr.opened}`,
    `+${count('+')} -${count('-')} • No checks`,
    ...(last ? [`Reviewers: ${last.author} (${reviewText(last.state).shown})`] : []),
    '', ...(pr.body ? pr.body.split('\n').map((l) => (l ? `  ${l}` : l)) : ['  No description provided']), '',
    ...(hidden > 0 ? [`———————— Not showing ${plural(hidden, 'comment')} ————————`, '', ''] : []),
    ...seen.flatMap((r, i) => [`${r.author} ${reviewText(r.state).status} (Member) • 0m${i === seen.length - 1 ? ' • Newest comment' : ''}`, '', `  ${r.body || 'No body provided'}`, '']),
    ...(hidden > 0 ? ['Use --comments to view the full conversation'] : []),
    `View this pull request on GitHub: ${url(pr.number)}`,
  ]);
}
