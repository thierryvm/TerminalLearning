import { describe, expect, it } from 'vitest';
import { withAccount } from '@/app/data/commands/account';
import { createInitialState, processCommand, type TerminalEnv } from '@/app/data/terminalEngine';

/** Expected values captured in GNU bash 5.2 on Ubuntu 24.04, as an ordinary account. */
function run(env: TerminalEnv, ...commands: string[]): string {
  let state = createInitialState(env);
  let text = '';
  for (const command of commands) {
    const out = processCommand(state, command, env);
    state = out.newState;
    text = out.lines.map((l) => l.text).join('\n');
  }
  return text.replace(/^\[sudo\] password for .*\n?/, '');
}

describe('system files of the simulated machine', () => {
  it('lists /etc and says which Linux this is', () => {
    expect(run('linux', 'ls /etc')).toBe('hostname  hosts  os-release  passwd  shadow  shells');
    expect(run('linux', 'cat /etc/os-release')).toContain('ID=ubuntu');
    expect(run('linux', 'cd /etc', 'cat hostname')).toBe('terminal-lab');
    expect(run('linux', 'grep bash /etc/passwd')).toBe('root:x:0:0:root:/root:/bin/bash\nuser:x:1000:1000:user:/home/user:/bin/bash');
  });

  it('keeps /root, the password file and the settings closed to the learner', () => {
    expect(run('linux', 'ls /root')).toBe("ls: cannot open directory '/root': Permission denied");
    expect(run('linux', 'cd /root')).toBe('bash: cd: /root: Permission denied');
    expect(run('linux', 'cat /etc/shadow')).toBe('cat: /etc/shadow: Permission denied');
    expect(run('linux', 'echo a > /etc/hosts')).toBe('bash: /etc/hosts: Permission denied');
    expect(run('linux', 'rm /etc/hosts')).toBe("rm: cannot remove '/etc/hosts': Permission denied");
  });

  it('gives a Mac its hosts file, and Windows none of this', () => {
    expect(run('macos', 'cat /etc/hosts')).toContain('broadcasthost');
    expect(run('macos', 'ls /root')).toBe('ls: /root: No such file or directory');
    expect(createInitialState('windows').root.children.etc).toBeUndefined();
  });
});

describe('system files stay true to the machine', () => {
  it('follows a lesson that renames the machine', () => {
    const state = withAccount({ ...createInitialState('linux'), hostname: 'accueil-02' }, undefined);
    expect(processCommand(state, 'cat /etc/hostname', 'linux').lines[0].text).toBe('accueil-02');
    expect(processCommand(state, 'grep accueil /etc/hosts', 'linux').lines[0].text).toBe('127.0.1.1 accueil-02');
  });

  it('lists the same accounts in /etc/shadow as in /etc/passwd', () => {
    expect(run('linux', 'sudo useradd -m lea', 'sudo grep lea /etc/shadow')).toBe('lea:!:19800:0:99999:7:::');
    expect(run('linux', 'sudo useradd -m lea', 'sudo userdel lea', 'sudo grep lea /etc/shadow')).toBe('');
  });

  it('shows the learner their own name in /etc/shadow', () => {
    const state = withAccount(createInitialState('linux'), 'thierry');
    expect(processCommand(state, 'sudo grep thierry /etc/shadow', 'linux').lines.map((l) => l.text).pop()).toBe('thierry:*:19800:0:99999:7:::');
  });
});
