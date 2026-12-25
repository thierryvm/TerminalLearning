import { describe, expect, it } from 'vitest';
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
  return text;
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
