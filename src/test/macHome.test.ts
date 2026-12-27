/**
 * The home folder of a Mac is /Users/user, not /home/user. Expected values were
 * captured in zsh 5.9 (22 December 2026) with an account whose home is /Users/user.
 */
import { describe, it, expect } from 'vitest';
import { createInitialState, displayPathForEnv, getPrompt, getTabCompletions, processCommand, type TerminalEnv, type TerminalState } from '../app/data/terminalEngine';
import { curriculum } from '../app/data/curriculum';
import { progressExercise } from '../app/data/exerciseSteps';
import { validateCp } from '../app/data/validators';

function run(commands: string[], env: TerminalEnv = 'macos', start = createInitialState(env)): { state: TerminalState; text: string } {
  let state = start;
  let text = '';
  for (const command of commands) {
    const result = processCommand(state, command, env);
    state = result.newState;
    text = result.lines.map((l) => l.text).join('\n');
  }
  return { state, text };
}

describe('macOS home folder', () => {
  it.each<[string[], string]>([
    [['pwd'], '/Users/user'],
    [['echo $HOME ~/Documents'], '/Users/user /Users/user/Documents'],
    [['printenv HOME'], '/Users/user'],
    [['unset HOME', 'echo ~'], '/Users/user'],
    [['cd ..', 'pwd'], '/Users'],
    [['cd /Users/user/projets', 'pwd'], '/Users/user/projets'],
    [['cd /', 'cd Users/user', 'pwd'], '/Users/user'],
    [['cd /', 'echo User*'], 'Users'],
    [['echo /U*/user'], '/Users/user'],
    [['cp -r /Users /tmp', 'ls /tmp'], 'Users'],
    [['cd /home/user'], 'cd: no such file or directory: /home/user'],
    [['git init essai'], 'Initialized empty Git repository in /Users/user/essai/.git/'],
    [['echo "pwd" > s.sh', 'bash s.sh'], '/Users/user'],
    // zsh shortens the home folder when `cd -` says where it goes, and starts with OLDPWD set.
    [['cd ..', 'cd ~', 'cd -'], '/Users'],
    [['cd projets', 'cd ~', 'cd -'], '~/projets'],
    [['cd -'], '~'],
    [['cd projets', 'cd ..', 'rm -r projets', 'cd -'], 'cd: no such file or directory: /Users/user/projets'],
    [['export HOME=/home/user', 'echo $HOME'], '/home/user'],
  ])('%j → %s', (commands, expected) => {
    expect(run(commands).text).toBe(expected);
  });

  it('every command that names a full path says /Users', () => {
    for (const command of ['ls /', 'find / -maxdepth 2', 'du -d 1 /', 'ssh-keygen -t ed25519 -N ""', 'crontab -l', 'ssh-copy-id user@serveur.example.com']) {
      const { text } = run([command]);
      expect(text, command).toContain('Users');
      expect(text, command).not.toContain('home');
    }
  });

  it('completes /Users with Tab, and not /home', () => {
    const state = createInitialState();
    expect(getTabCompletions('cd /U', state, 'macos')).toEqual(['cd /Users/']);
    expect(getTabCompletions('ls /Users/u', state, 'macos')).toEqual(['ls /Users/user/']);
    expect(getTabCompletions('cd /h', state, 'macos')).toEqual([]);
    expect(getTabCompletions('cd /h', state, 'linux')).toEqual(['cd /home/']);
  });

  it('the prompt outside the home folder names the real folder', () => {
    const { state } = run(['cd ..']);
    expect(displayPathForEnv(state.cwd, 'macos')).toBe('/Users');
    expect(getPrompt(state, 'macos')).toBe('user@terminal-lab /Users %');
  });

  it.each([[[], '~'], [['cd projets'], 'projets'], [['cd /tmp'], '/tmp'], [['cd /'], '/']])('prompt of a new Mac after %j', (commands, folder) => {
    // Apple's /etc/zshrc: PS1="%n@%m %1~ %# ", replayed in zsh 5.9.
    expect(getPrompt(run(commands).state, 'macos')).toBe(`user@terminal-lab ${folder} %`);
  });

  it('the stored state keeps one shape for the three systems', () => {
    const { state } = run(['cd projets', 'git init', 'cd ..', 'touch a.txt']);
    expect(Object.keys(state.root.children).sort()).toEqual(['etc', 'home', 'tmp']);
    expect(state.cwd).toEqual(['home', 'user']);
    expect(state.previousCwd).toEqual(['home', 'user', 'projets']);
    expect(state.git?.repoPath).toEqual(['home', 'user', 'projets']);
    expect(state.envVars.HOME).toBe('/home/user');
    // A command that only reads leaves the very same files.
    expect(run(['ls'], 'macos', state).state.root).toBe(state.root);
    // The same session read by the two other systems.
    expect(run(['pwd'], 'linux', state).text).toBe('/home/user');
    expect(run(['"$PWD"'], 'windows', state).text).toBe('C:\\Users\\user');
  });

  it('a /home made with sudo is not mixed up with /Users', () => {
    const { state } = run(['sudo mkdir /home', 'sudo touch /home/a']);
    expect(run(['ls /home'], 'macos', state).text).toBe('a');
    expect(run(['ls /Users'], 'macos', state).text).toBe('user');
  });

  it('Linux keeps /home', () => {
    expect(run(['cd projets', 'cd ..', 'rm -r projets', 'cd -'], 'linux').text).toBe('bash: cd: /home/user/projets: No such file or directory');
    expect(run(['cd ..', 'pwd'], 'linux').text).toBe('/home');
    expect(run(['cd /Users'], 'linux').text).toContain('No such file or directory');
  });

  it('an answer typed with the full path is accepted', () => {
    expect(validateCp('cp /Users/user/Documents/notes.txt Documents/notes-copy.txt', 'macos')).toBe(true);
  });

  it('the home folder holds the folders of a Mac, capitals first', () => {
    const home = 'Desktop  Documents  Downloads  Library  Movies  Music  Pictures  Public  projets';
    expect(run(['ls']).text).toBe(home);
    expect(run(['touch a.txt', 'echo *']).text).toBe('Desktop Documents Downloads Library Movies Music Pictures Public a.txt projets');
    // Private folders, group `staff`, and a folder's size that grows with its entries (APFS).
    expect(run(['ls -l | grep Doc']).text).toBe('drwx------ 4 user staff    128 Mar 30 10:00 Documents');
    expect(run(['ls -ld /tmp']).text).toBe('drwxrwxrwt 2 root wheel     64 Mar 30 10:00 /tmp');
  });

  it('Linux sorts as its language does and counts its blocks', () => {
    // Replayed with GNU ls and bash in en_US.UTF-8.
    expect(run(['ls -a'], 'linux').text).toBe('.  ..  .bashrc  Documents  Downloads  .profile  projets  .zshrc');
    expect(run(['touch a.txt', 'ls'], 'linux').text).toBe('a.txt  Documents  Downloads  projets');
    expect(run(['ls -l | head -1'], 'linux').text).toBe('total 12');
  });

  it.each(['macos', 'windows'] as const)('%s ignores the case of a name that exists', (env) => {
    expect(run(['cd documents'], env).state.cwd).toEqual(['home', 'user', 'Documents']);
    expect(run(['cat DOCUMENTS/Notes.TXT'], env).text).toContain('Mes notes importantes');
    // A new name keeps the case typed.
    expect(run(['mkdir Essai'], env).state.root.children.home).toHaveProperty('children.user.children.Essai');
  });

  it('macOS: wildcards after a name in the wrong case, and a rename that only changes the case', () => {
    expect(run(['ls documents/*']).text).toBe('documents/notes.txt  documents/rapport.md');
    expect(run(['mkdir documents']).text).toContain('File exists');
    expect(run(['mv projets Projets', 'ls -d P*']).text).toBe('Pictures  Projets  Public');
  });

  it('Linux tells `documents` from `Documents`, and the exercise too', () => {
    const r = run(['cd documents'], 'linux');
    expect(r.text).toBe('bash: cd: documents: No such file or directory');
    expect(r.state.cwd).toEqual(['home', 'user']);
    expect(run(['mkdir documents', 'ls -d *ocuments'], 'linux').text).toBe('documents  Documents');
  });

  it('renaming the current folder by its case only keeps the shell inside', () => {
    expect(run(['cd projets', 'mv ../projets ../Projets', 'ls']).text).toBe('README.md  script.sh');
    expect(run(['cd projets', 'mv ../projets ../Projets', 'pwd']).text).toBe('/Users/user/Projets');
    expect(run(['cd projets', 'cd ..', 'mv projets Projets', 'cd -']).text).toBe('~/Projets');
  });

  it.each(['macos', 'windows'] as const)('%s never keeps two names that differ only by their case', (env) => {
    const { state } = run(['echo a > Notes.txt', 'cp Notes.txt Documents'], env);
    const home = state.root.children.home;
    expect(Object.keys(home.type === 'directory' && home.children.user.type === 'directory' && home.children.user.children.Documents.type === 'directory'
      ? home.children.user.children.Documents.children : {})).toEqual(['notes.txt', 'rapport.md']);
  });

  it('Windows renames a file by its case, not a folder', () => {
    expect(run(['Move-Item Documents/notes.txt Documents/Notes.txt', 'Get-ChildItem Documents -Name'], 'windows').text).toBe('Notes.txt\nrapport.md');
    expect(run(['Move-Item projets Projets'], 'windows').text).toBe('Move-Item: Source and destination path must be different.');
    expect(run(['Move-Item Documents/notes.txt Documents/rapport.md'], 'windows').text).toContain('already exists');
  });

  it.each(['macos', 'windows', 'linux'] as const)('%s: an exercise folder made with a capital', (env) => {
    const exercise = curriculum.flatMap((m) => m.lessons).find((l) => l.id === 'arborescence')!.exercise!;
    const start = createInitialState(env);
    const { lines, newState } = processCommand(start, 'mkdir -p Archives/2026', env);
    const { index } = progressExercise(exercise, 0, { command: 'mkdir -p Archives/2026', env, state: newState, prevState: start, lines });
    expect(index).toBe(env === 'linux' ? 0 : 1);
  });
});
