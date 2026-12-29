import { beforeAll, describe, expect, it } from 'vitest';
import { createInitialState, processCommand } from '@/app/data/terminalEngine';
import type { TerminalEnv, TerminalState } from '@/app/data/terminalEngine';
import { onSystem, optionNames } from '@/app/data/manual/layout';
import { loadManuals } from '@/app/data/manual/loader';
import type { Manual, UnixManual } from '@/app/data/manual/types';
import real from './fixtures/manualPrograms.json';

/**
 * What the ✓ of git, tar, curl, ssh and scp promises. Each marked option of git
 * and tar is played in the same folder as on the real program, git 2.43 and
 * GNU tar 1.35, and must say the same thing. The sites and machines of curl,
 * ssh and of a remote repository are made up here: there, the option must be
 * accepted, and change something when it should.
 */
const files = import.meta.glob<Manual>('../app/data/manual/pages/*.ts', { import: 'default', eager: true });
const page = (name: string) => Object.values(files).find((p): p is UnixManual => p.kind === 'unix' && p.name === name)!;
const played = (name: string, env: TerminalEnv = 'linux') => onSystem(page(name).plays, env)!.split(' ').filter(Boolean);
const follow = (env: TerminalEnv, lines: string[], from = createInitialState(env)): TerminalState => lines.reduce((state, line) => processCommand(state, line, env).newState, from);

/** Commit ids and dates change at each run. Notes of the simulator (`info`) are not the program's words. */
const said = (state: TerminalState, line: string, env: TerminalEnv = 'linux') => processCommand(state, line, env).lines.filter((l) => l.type !== 'info')
  .flatMap((l) => l.text.split('\n')).map((l) => l.replace(/\b[0-9a-f]{7,40}\b/g, 'H').replace(/^( ?)Date: .*/, '$1Date: D').replace(/\/home\/user/g, '~').trimEnd());

type Plays = Record<string, [line: string, said: string[]]>;
/** Tried below, on a remote repository. */
const REMOTE: Record<string, string> = {
  'git-clone': '-b --branch --depth --single-branch -q --quiet', 'git-fetch': '-q --quiet -p --prune --all', 'git-pull': '-r --rebase --no-rebase --ff-only --no-edit',
  'git-push': '-u --set-upstream -q --quiet -f --force --force-with-lease', 'git-branch': '-u --set-upstream-to --unset-upstream', 'git-checkout': '-t --track', 'git-switch': '-t --track',
};
/** Tried in manualTerminal.test.tsx: they open a page or tell a version. */
const PAGES = ['-h', '--help', '-v', '--version'];

describe('git', () => {
  const place = follow('linux', real.place);
  const git = real.git as unknown as Record<string, Plays>;
  const all = Object.keys(files).map((path) => /(git(?:-[a-z-]+)?)\.ts$/.exec(path)?.[1]).filter((name): name is string => Boolean(name));

  it.each(all)('%s: every ✓ has its line', (name) => {
    const elsewhere = [...(REMOTE[name] ?? '').split(' '), ...(name === 'git' ? PAGES : [])];
    expect(played(name).filter((o) => !git[name]?.[o] && !elsewhere.includes(o))).toEqual([]);
  });

  it.each(Object.entries(git).flatMap(([name, lines]) => Object.entries(lines).map(([option, play]) => [name, option, ...play] as const)))('%s %s', (_name, _option, line, answer) => {
    expect(said(place, line).join('\n').trimEnd(), line).toEqual(answer.join('\n').trimEnd());
  });
});

describe('git with a remote repository', () => {
  const url = 'https://github.com/lea/site.git';
  const cloned = follow('linux', [`git clone ${url}`, 'cd site', 'git push -q origin main:dev']);
  const ahead = follow('linux', ['git commit --allow-empty -m Suite'], cloned);

  it.each([
    [`git clone -b develop ${url} b; cd b; git branch --show-current`, ["Cloning into 'b'...", 'develop']], [`git clone --branch=develop ${url} b; cd b; git branch --show-current`, ["Cloning into 'b'...", 'develop']],
    [`git clone --depth 1 ${url} b`, ["Cloning into 'b'..."]], [`git clone --single-branch ${url} b`, ["Cloning into 'b'..."]], [`git clone -q ${url} b`, []], [`git clone --quiet ${url} b`, []],
    ['git fetch -q', []], ['git fetch --quiet', []], ['git fetch -p', []], ['git fetch --prune', []], ['git fetch --all', []],
    ...['-r', '--rebase', '--no-rebase', '--ff-only', '--no-edit'].map((o): [string, string[]] => [`git pull ${o}`, ['Already up to date.']]),
    ['git branch --unset-upstream; git branch -vv', ['* main H Initial commit']],
    ['git branch -u origin/dev', ["branch 'main' set up to track 'origin/dev'."]], ['git branch --set-upstream-to=origin/dev', ["branch 'main' set up to track 'origin/dev'."]],
    ...['git checkout -t', 'git checkout --track', 'git switch -t', 'git switch --track'].map((c): [string, string[]] => [`${c} origin/dev`, ["branch 'dev' set up to track 'origin/dev'.", "Switched to a new branch 'dev'"]]),
  ])('%s', (line, answer) => expect(said(cloned, line)).toEqual(answer));

  it.each([
    ['-q', []], ['--quiet', []], ...['-f', '--force', '--force-with-lease'].map((o): [string, string[]] => [o, ['To https://github.com/lea/site.git', '   H..H  main -> main']]),
    ...['-u origin main', '--set-upstream origin main'].map((o): [string, string[]] => [o, ['To https://github.com/lea/site.git', '   H..H  main -> main', "branch 'main' set up to track 'origin/main'."]]),
  ])('git push %s', (option, answer) => expect(said(ahead, `git push ${option}`)).toEqual(answer));

  it('says no as git does to a branch that is not there, or already ours', () => {
    expect(said(cloned, 'git switch --track origin/nope')).toEqual(['fatal: invalid reference: origin/nope']);
    expect(said(cloned, 'git checkout --track origin/nope')).toEqual(["fatal: 'origin/nope' is not a commit and a branch 'nope' cannot be created from it"]);
    expect(said(cloned, 'git switch -t origin/main')).toEqual(["fatal: a branch named 'main' already exists"]);
    expect(said(cloned, 'git switch -t dev')).toEqual(['fatal: missing branch name; try -c']);
  });
});

describe('tar', () => {
  const place = ['mkdir d', 'echo d > d/d.txt', 'echo a > a.txt', 'echo b > b.md', 'tar -cf x.tar a.txt d'];
  const tar = real.tar as unknown as Plays;

  it('every ✓ has its line, on the three systems', () => {
    for (const env of ['linux', 'macos', 'windows'] as const) expect(played('tar', env).filter((o) => !tar[o] && !['--cd', '--help', '-?'].includes(o)), env).toEqual([]);
  });
  it.each(Object.entries(tar))('%s', (_option, [line, answer]) => expect(said(follow('linux', place), line)).toEqual(answer));
  it.each(played('tar', 'macos').filter((o) => tar[o]))('%s on macOS: not refused', (option) => {
    expect(processCommand(follow('macos', place), tar[option][0], 'macos').lines.filter((l) => /not supported|n'est pas simulée|Usage/.test(l.text))).toEqual([]);
  });
});

describe.each(['linux', 'macos', 'windows'] as const)('curl, ssh and scp on %s', (env) => {
  beforeAll(() => loadManuals(['curl']));
  const site = 'https://example.com';
  const file = env === 'windows' ? "Set-Content a.txt 'a'" : 'echo a > a.txt';
  const place = follow(env, [file]);
  const CURL: Record<string, string> = {
    '-X': `-X POST ${site}`, '--request': `--request DELETE ${site}`, '-d': `-d "nom=Lea" ${site}`, '--data': `--data "nom=Lea" ${site}`, '--data-raw': `--data-raw "nom=Lea" ${site}`, '-F': `-F "f=@a.txt" ${site}`, '--form': `--form "f=@a.txt" ${site}`,
    '-o': `-o page.html ${site}`, '--output': `--output page.html ${site}`, '-O': `-O ${site}/a.html`, '--remote-name': `--remote-name ${site}/a.html`, '-w': `-s -o /dev/null -w "%{http_code}" ${site}`, '--write-out': `-s --write-out "%{http_code}" ${site}`,
    '-h': '-h', '--help': '--help', '-M': '-M', '--manual': '--manual',
  };
  const refused = (line: string) => processCommand(place, line, env).lines.filter((l) => /n'est pas simulée|unknown|try 'curl|ambiguous|introuvable/.test(l.text)).map((l) => l.text);
  const curl = env === 'windows' ? 'curl.exe' : 'curl';

  it('takes every ✓ of curl', () => {
    for (const option of played('curl', env)) expect(refused(`${curl} ${CURL[option] ?? `${option} ${site}`}`), option).toEqual([]);
  });
  it('takes every ✓ of ssh and scp', () => {
    const SSH: Record<string, string> = { '-p': 'ssh -p 22 lea@serveur.example.com', '-i': 'ssh -i ~/.ssh/id_ed25519 lea@serveur.example.com', '-l': 'ssh -l lea serveur.example.com' };
    const SCP: Record<string, string> = { '-r': 'scp -r Documents lea@serveur.example.com:', '-P': 'scp -P 22 a.txt lea@serveur.example.com:', '-i': 'scp -i ~/.ssh/id_ed25519 a.txt lea@serveur.example.com:' };
    expect(played('ssh', env).filter((o) => !SSH[o])).toEqual([]);
    expect(played('scp', env).filter((o) => !SCP[o])).toEqual([]);
    for (const line of [...Object.values(SSH), ...Object.values(SCP)]) expect(refused(line), line).toEqual([]);
  });
});

describe('the options that are read', () => {
  const place = follow('linux', real.place);
  const names = (name: string) => page(name).options.flatMap((o) => optionNames(o[0]).filter((n) => /^--?[\w-]+$/.test(n)));
  const unknown = /unknown (?:option|switch)|invalid option|unrecognized option|ambiguous option/;
  /** `git reset` answers with git's whole usage, `-<number>` is no name; the others are read by their own code. */
  const read = ['git-init', 'git-status', 'git-add', 'git-rm', 'git-restore', 'git-commit', 'git-diff', 'git-check-ignore', 'git-fetch', 'git-clone', 'git-rebase'];

  it.each(read)('%s: no option of its page is called unknown', (name) => {
    const command = name.replace('-', ' ');
    expect(names(name).filter((o) => o !== '--' && processCommand(place, `${command} ${o}`, 'linux').lines.some((l) => unknown.test(l.text)))).toEqual([]);
    expect(processCommand(place, `${command} --zzz`, 'linux').lines.some((l) => unknown.test(l.text))).toBe(true);
  });
  it.each(['curl', 'tar'])('%s: no option of its page is called unknown', (name) => {
    const line = (o: string) => (name === 'tar' ? `tar ${o} -tf x.tar` : `curl ${o}`);
    expect(names(name).filter((o) => processCommand(place, line(o), 'linux').lines.some((l) => unknown.test(l.text) || /is unknown/.test(l.text)))).toEqual([]);
  });
  it('ssh-keygen: its page names every option of the real program, and plays its ✓', () => {
    const letters = names('ssh-keygen').sort().join('').replace(/-/g, '');
    expect([...letters].sort().join('')).toBe('ABCDEFHIKLMNOPQRUVYZabcefghiklmnpqrstuvwyz');
    expect(names('ssh-keygen').filter((o) => processCommand(place, `ssh-keygen ${o} 1`, 'linux').lines.some((l) => /unknown option --/.test(l.text)))).toEqual([]);
    for (const env of ['linux', 'macos', 'windows'] as const) {
      const made = follow(env, ['ssh-keygen -q -t rsa -b 2048 -C lea@atelier -f cle -N ""']);
      expect(processCommand(made, 'ssh-keygen -lvf cle.pub', env).lines[0].text).toMatch(/^2048 SHA256:\S+ lea@atelier \(RSA\)$/);
      expect(played('ssh-keygen', env)).toEqual(['-t', '-b', '-C', '-f', '-N', '-q', '-l', '-v']);
    }
  });
  it('leads from a word to the right page: a key, a pipe, a redirection', async () => {
    await loadManuals(['ssh-keygen', 'about_pipelines']);
    const said = (line: string, env: 'linux' | 'macos' | 'windows') => processCommand(follow(env, []), line, env).lines.map((l) => l.text).join('\n');
    expect(said('ssh-keygen --help', 'linux')).toMatch(/^unknown option -- -\nusage: ssh-keygen \[-q\][\s\S]*man ssh-keygen/);
    expect(said('man pipe', 'linux')).toContain('man bash');
    expect(said('man redirection', 'macos')).toContain('man zsh');
    expect(said('Get-Help pipe', 'windows')).toContain('about_Pipelines');
    expect(said('Get-Help about_*', 'windows')).toContain('Get-Help about_Redirection');
  });
  it.each(['ssh', 'scp'])('%s: no option of its page is called unknown', (name) => {
    expect(names(name).filter((o) => processCommand(place, `${name} ${o} 1 lea@serveur.example.com:a b`, 'linux').lines.some((l) => /unknown option --/.test(l.text)))).toEqual([]);
  });
});
