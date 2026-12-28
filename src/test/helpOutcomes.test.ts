import { describe, expect, it } from 'vitest';
import { printedError } from '@/app/data/exerciseSteps';
import { manualsWanted } from '@/app/data/manual/index';
import { createInitialState, processCommand, type TerminalEnv } from '@/app/data/terminalEngine';

/**
 * A line that this terminal stops must not pass an exercise, and a line that
 * asks for help must not do anything else. The pages are not loaded here, as
 * on the server that checks the lessons again.
 */
const play = (lines: string[], env: TerminalEnv = 'linux') => {
  let state = createInitialState(env);
  let last = processCommand(state, '', env);
  for (const line of lines) {
    last = processCommand(state, line, env);
    state = last.newState;
  }
  return { ...last, text: last.lines.map((l) => l.text) };
};

describe('a command this terminal does not play has not done its job', () => {
  it.each([
    'git init && git status -v', 'git status -z', 'git stash export', 'curl -Z https://example.com', 'scp -v Documents/notes.txt user@serveur.example.com:/home/user/',
    'ssh-keygen -t ed25519 -K', 'ssh-keygen -L', 'ssh-keygen -y', 'tar -tf a.tar --utc', 'bash -n script.sh', 'rsync a b',
  ])('%s', (line) => {
    expect(printedError(play(['git init', line]).lines)).toBe(true);
  });
  it('leaves a command that works alone', () => {
    expect(printedError(play(['git init', 'git status -s']).lines)).toBe(false);
  });
});

describe('asking for help runs nothing', () => {
  it.each(['curl --help all -o logo.png https://example.com/logo.png', 'curl -h -I https://example.com'])('%s', (line) => {
    expect(play([line]).text.join('\n')).not.toMatch(/HTTP|% Total/);
    expect(play([line, 'ls logo.png']).status).not.toBe(0);
  });
});

// Real answers of GNU tar 1.35, bsdtar 3.7.2 and PowerShell 7.7.
describe('what beginners type wrong', () => {
  const made = ['mkdir d', 'echo a > d/a', 'tar -cf d.tar d'];
  it('tar takes the beginning of a long name', () => {
    expect(play([...made, 'tar --lis -f d.tar'], 'macos').text).toEqual(['d/', 'd/a']);
    expect(play([...made, 'rm -r d', 'tar --extr -f d.tar', 'cat d/a']).text).toEqual(['a']);
    const two = play([...made, 'tar --verb -tf d.tar']);
    expect([two.text[0], two.status]).toEqual(["tar: option '--verb' is ambiguous; possibilities: '--verbose' '--verbatim-files-from'", 64]);
    expect(play([...made, 'tar --get -tf d.tar'], 'macos').text[0]).toMatch(/Option --get is not supported$/);
    const wrong = play(['tar --hepl']);
    expect([wrong.text[0], wrong.status]).toEqual(["tar: unrecognized option '--hepl'", 64]);
  });
  it('keeps a comma inside quotes in one name', () => {
    expect(play(["Set-Content 'x, y.txt' 'a'", "Get-Item 'x, y.txt'"], 'windows').text.join('\n')).toContain('x, y.txt');
    expect(play(["Set-Content a.txt 'a'", "Set-Content b.txt 'b'", 'Get-Item a.txt, b.txt'], 'windows').text.filter((l) => /[ab]\.txt/.test(l))).toHaveLength(2);
  });
  it('takes a quoted text after & as one name', () => {
    expect(play(['& "mkdir essai"', 'Test-Path essai'], 'windows').text).toEqual(['False']);
    expect(play(['& "Get-Location"'], 'windows').lines.some((l) => l.type === 'error')).toBe(false);
  });
  it('gives a here-string as it is typed, and nothing for $PSItem outside a block', () => {
    expect(play(['cat <<< *']).text).toEqual(['*']);
    expect(play(['X=lea', 'cat <<< "bonjour $X"']).text).toEqual(['bonjour lea']);
    expect(play(['echo "$PSItem"'], 'windows').text.join('')).toBe('');
    expect(play(["'a','b' | ForEach-Object { $PSItem }"], 'windows').text).toEqual(['a', 'b']);
  });
  it('curl says that the address is missing', () => {
    expect(play(['curl -S']).text[0]).toBe('curl: (2) no URL specified');
    expect(play(['curl']).text).toHaveLength(1);
  });
  it('curl reads a letter glued to its value, or to a digit', () => {
    for (const line of ["-s -o/dev/null -w '%{http_code}'", '-m5', '-d"nom=Lea"', '-4s', '-sSL', '--'])
      expect(play([`curl ${line} https://example.com`]).text.join('\n'), line).not.toMatch(/unknown|ambiguous|simulée/);
  });
  it('ssh leaves the words behind the machine to the machine', () => {
    expect(play(['ssh serveur.example.com ls -l /var/www']).text.join('\n')).not.toContain('/var/www@');
    expect(play(['ssh -l lea serveur.example.com']).text.join('\n')).toContain('lea@');
  });
  it('git knows --recursive and the options of stash show', () => {
    expect(play(['git clone --recursive https://github.com/lea/site.git']).text.join('\n')).not.toContain('unknown option');
    expect(play(['git init', 'git stash show --name-only']).text.join('\n')).toMatch(/--name-only de git stash n'est pas simulée/);
  });
  it('bsdtar shows its syntax for a wrong letter', () => {
    const wrong = play(['echo a > a.txt', 'tar -cQf x.tar a.txt'], 'macos');
    expect([wrong.text[0], wrong.status, printedError(wrong.lines)]).toEqual(['Usage:', 1, true]);
  });
  it('keeps the spaces of a variable in a here-string', () => {
    expect(play(["X='a   b'", 'cat <<< $X']).text).toEqual(['a   b']);
  });
  it('PowerShell keeps files as files behind 2>&1', () => {
    const files = ["Set-Content a.txt 'aaa'", "Set-Content b.txt 'b'"];
    expect(play([...files, "Get-ChildItem *.txt 2>&1 | Where-Object { $_.Length -gt 1 } | ForEach-Object { $_.Name }"], 'windows').text).toEqual(['a.txt']);
    expect(play(['(Get-Item absent 2>&1 | Select-String absent).Count'], 'windows').text).toEqual(['1']);
  });
  it('Get-Item takes one path, or a list', () => {
    expect(play(['mkdir "Mon dossier"', 'Get-Item Mon dossier'], 'windows').text.join('')).toContain("A positional parameter cannot be found that accepts argument 'dossier'");
    expect(play(["Set-Content 'x, y.txt' 'a'", "Set-Content a.txt 'a'", "Get-Item 'x, y.txt', a.txt"], 'windows').lines.some((l) => l.type === 'error')).toBe(false);
  });
});

describe('the manuals are fetched for help only', () => {
  it.each(['git commit -m "ajout du log"', 'git branch -m neuf', 'curl -H "Accept: text/html" https://example.com', 'curl -m 5 https://example.com'])('%s', (line) => {
    expect(manualsWanted(line, 'linux')).toEqual([]);
  });
  it.each([['curl -M', 'curl'], ['git commit -h', 'git-commit'], ['tar --help', 'tar'], ['MAN ls', 'ls']])('%s', (line, page) => {
    expect(manualsWanted(line, 'linux')).toContain(page);
  });
});
