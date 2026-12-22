/**
 * The home folder of a Mac is /Users/user, not /home/user. Expected values were
 * captured in zsh 5.9 (22 December 2026) with an account whose home is /Users/user.
 */
import { describe, it, expect } from 'vitest';
import { createInitialState, displayPathForEnv, getPrompt, getTabCompletions, processCommand, type TerminalEnv, type TerminalState } from '../app/data/terminalEngine';
import { validateCp } from '../app/data/validators';

function run(commands: string[], env: TerminalEnv = 'macos', start = createInitialState()): { state: TerminalState; text: string } {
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
    [['echo $HOME ~/documents'], '/Users/user /Users/user/documents'],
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
    expect(Object.keys(state.root.children).sort()).toEqual(['home', 'tmp']);
    expect(state.cwd).toEqual(['home', 'user']);
    expect(state.previousCwd).toEqual(['home', 'user', 'projets']);
    expect(state.git?.repoPath).toEqual(['home', 'user', 'projets']);
    expect(state.envVars.HOME).toBe('/home/user');
    // A command that only reads leaves the very same files.
    expect(run(['ls'], 'macos', state).state.root).toBe(state.root);
    // The same session read by the two other systems.
    expect(run(['pwd'], 'linux', state).text).toBe('/home/user');
    expect(run(['pwd'], 'windows', state).text).toBe('C:\\Users\\user');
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
    expect(validateCp('cp /Users/user/documents/notes.txt documents/notes-copy.txt', 'macos')).toBe(true);
  });
});
