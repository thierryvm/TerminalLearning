/**
 * `gh pr` (commands/gh.ts). The expected texts are those of gh 2.108, read in
 * its source (pkg/cmd/pr), never taken from our own output.
 */
import { describe, expect, it } from 'vitest';
import { createInitialState, processCommand } from '../app/data/terminalEngine';
import type { TerminalEnv, TerminalState } from '../app/data/commands/types';

const CLONED = ['git clone https://github.com/org/bibliotheque.git', 'cd bibliotheque'];
const REPO = 'org/bibliotheque';

function play(commands: string[], env: TerminalEnv = 'linux'): { state: TerminalState; text: string; status?: number; types: string[] } {
  let state = createInitialState(env);
  let last = { text: '', status: undefined as number | undefined, types: [] as string[] };
  for (const command of commands) {
    const r = processCommand(state, command, env);
    state = r.newState;
    last = { text: r.lines.map((l) => l.text).join('\n'), status: r.status, types: r.lines.map((l) => l.type) };
  }
  return { state, ...last };
}
const inRepo = (...commands: string[]) => play([...CLONED, ...commands]);
const MINE = ['git switch -c essai', 'echo "Tarifs" > tarifs.html', 'git add .', 'git commit -m "feat: tarifs"'];

describe('reading a pull request', () => {
  it.each(['linux', 'macos', 'windows'] as TerminalEnv[])('lists the open ones on %s', (env) => {
    expect(play([...CLONED, 'gh pr list'], env).text).toBe([
      '', `Showing 1 of 1 open pull request in ${REPO}`, '',
      'ID  TITLE                          BRANCH          CREATED AT',
      '#2  feat: commence la page agenda  feature/agenda  about 1 day ago',
    ].join('\n'));
  });

  it('shows one, by number, #number, address or branch', () => {
    const shown = inRepo('gh pr view 2').text;
    expect(shown.split('\n').slice(0, 3)).toEqual([
      `feat: commence la page agenda ${REPO}#2`,
      'Open • karim wants to merge 1 commit into main from feature/agenda • about 1 day ago',
      '+4 -0 • No checks',
    ]);
    expect(shown).toContain(`View this pull request on GitHub: https://github.com/${REPO}/pull/2`);
    for (const name of ['"#2"', `https://github.com/${REPO}/pull/2`, 'feature/agenda']) expect(inRepo(`gh pr view ${name}`).text).toBe(shown);
  });

  it('gives the same diff as git between the two branches', () => {
    expect(inRepo('gh pr diff 2').text).toBe(inRepo('git diff origin/main...origin/feature/agenda').text);
    expect(inRepo('gh pr diff 2').text).toContain('+<p>Dimanche 25 janvier');
  });

  it('brings its branch, then comes back to it', () => {
    const there = inRepo('gh pr checkout 2');
    expect(there.state.git?.branch).toBe('feature/agenda');
    expect(there.state.git?.upstream?.['feature/agenda']).toBe('origin/feature/agenda');
    expect(inRepo('gh pr checkout 2', 'git switch main', 'gh pr checkout 2').state.git?.branch).toBe('feature/agenda');
  });

  it('works from a clone of main alone, which never saw that branch', () => {
    const only = ['git clone --single-branch https://github.com/org/bibliotheque.git', 'cd bibliotheque'];
    expect(play([...only, 'gh pr diff 2']).text).toContain('+<p>Dimanche 25 janvier');
    expect(play([...only, 'gh pr checkout 2', 'cat agenda.html']).text).toContain('Dimanche 25 janvier');
  });

  it.each([
    ['gh pr view 9', 'GraphQL: Could not resolve to a PullRequest with the number of 9. (repository.pullRequest)'],
    ['gh pr view', 'no pull requests found for branch "main"'],
    ['gh pr diff rien', 'no pull requests found for branch "rien"'],
  ])('%s', (command, message) => {
    expect(inRepo(command)).toMatchObject({ text: message, status: 1 });
  });
});

describe('reviewing', () => {
  it.each([
    ['--approve', '✓ Approved pull request', 'APPROVED', 'user approved'],
    ['-r -b "Le dimanche est fermé"', '+ Requested changes to pull request', 'CHANGES_REQUESTED', 'user requested changes'],
    ['--comment --body="Une question"', '- Reviewed pull request', 'COMMENTED', 'user commented'],
  ])('%s', (flags, said, state, shown) => {
    const r = inRepo(`gh pr review 2 ${flags}`);
    expect(r.text).toBe(`${said} ${REPO}#2`);
    expect(r.state.git?.pulls?.[0].reviews.map((v) => v.state)).toEqual([state]);
    expect(inRepo(`gh pr review 2 ${flags}`, 'gh pr view 2').text).toContain(`${shown} (Member) • 0m • Newest comment`);
  });

  it.each([
    ['', '--approve, --request-changes, or --comment required when not running interactively'],
    ['-b texte', '--body unsupported without --approve, --request-changes, or --comment'],
    ['-a -r', 'need exactly one of --approve, --request-changes, or --comment'],
    ['--request-changes', 'body cannot be blank for request-changes review'],
    ['-c -b ""', 'body cannot be blank for comment review'],
    ['-r -b', "flag needs an argument: 'b' in -b"],
  ])('refuses %j', (flags, message) => {
    const r = inRepo(`gh pr review 2 ${flags}`);
    expect(r).toMatchObject({ text: message, status: 1 });
    expect(r.state.git?.pulls?.[0].reviews).toEqual([]);
  });
});

describe('opening one', () => {
  const pushed = [...MINE, 'git push -u origin essai'];

  it('answers with its address, and lists it first', () => {
    expect(inRepo(...pushed, 'gh pr create --title "Les prix" --body "Une page"').text)
      .toBe(`\nCreating pull request for essai into main in ${REPO}\n\nhttps://github.com/${REPO}/pull/3`);
    expect(inRepo(...pushed, 'gh pr create -t "Les prix" -b "Une page"', 'gh pr list').text).toMatch(/2 of 2 open pull requests[\s\S]*#3 {2}Les prix[\s\S]*#2 /);
  });

  it('--fill takes the title of the only commit', () => {
    expect(inRepo(...pushed, 'gh pr create --fill').state.git?.pulls?.[1].title).toBe('feat: tarifs');
  });

  it('counts the uncommitted changes', () => {
    expect(inRepo(...pushed, 'echo x > x.txt', 'gh pr create --fill').text).toMatch(/^Warning: 1 uncommitted change\n/);
  });

  it.each([
    [['gh pr create --fill'], 'head branch "main" is the same as base branch "main", cannot create a pull request'],
    [[...MINE, 'gh pr create --fill'], 'aborted: you must first push the current branch to a remote, or use the --head flag'],
    [[...pushed, 'gh pr create'], 'must provide `--title` and `--body` (or `--fill` or `fill-first` or `--fillverbose`) when not running interactively'],
    [[...pushed, 'gh pr create --fill', 'gh pr create --fill'], `a pull request for branch "essai" into branch "main" already exists:\nhttps://github.com/${REPO}/pull/3`],
    [['git switch -c essai', 'git push -u origin essai', 'gh pr create --fill'], 'pull request create failed: GraphQL: No commits between main and essai (createPullRequest)'],
  ])('%j', (commands, message) => {
    expect(inRepo(...commands)).toMatchObject({ text: message, status: 1 });
  });

  it('nobody approves their own work', () => {
    expect(inRepo(...pushed, 'gh pr create --fill', 'gh pr review 3 -a')).toMatchObject({ text: 'failed to create review: GraphQL: Review Can not approve your own pull request (addPullRequestReview)', status: 1 });
  });
});

describe('what it does not play', () => {
  it.each(['gh', 'gh issue list', 'gh pr merge 2', 'gh pr constructor', 'gh __proto__ x'])('%s says so, and changes nothing', (command) => {
    const before = inRepo();
    const r = processCommand(before.state, command, 'linux');
    expect(r.lines.map((l) => l.type)).toEqual(['info']);
    expect(r.newState.git).toEqual(before.state.git);
  });

  it.each(['gh --help', 'gh pr --help', 'gh pr create --help', 'help gh', 'man gh'])('%s opens the short page', (command) => {
    expect(inRepo(command).text).toContain('gh pr create | list | view');
  });

  it.each([['gh pr list --web', '--web'], ['gh pr review 2 -Z', '-Z'], ['gh pr review 2 --__proto__=x', '--__proto__']])('%s names the option', (command, option) => {
    expect(inRepo(command).text).toContain(`L'option ${option} de gh pr`);
  });

  it('another remote has its own pull requests', () => {
    expect(inRepo('git remote set-url origin https://github.com/user/autre.git', 'gh pr list').text).toBe('no open pull requests in user/autre');
  });

  it('outside a repository, and without a remote', () => {
    expect(play(['gh pr list'])).toMatchObject({ status: 1 });
    expect(play(['gh pr list']).text).toContain('not a git repository');
    expect(play(['git init', 'gh pr list'])).toMatchObject({ text: 'no git remotes found', status: 1 });
  });

  it('a text of the learner stays text', () => {
    const text = '<img src=x onerror=alert(1)>';
    const r = inRepo(`gh pr review 2 -c -b "${text}"`, 'gh pr view 2');
    expect(r.text).toContain(`  ${text}`);
    expect(r.types.every((t) => t === 'output')).toBe(true);
  });
});
