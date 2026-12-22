import { describe, expect, it } from 'vitest';
import { createInitialState, processCommand, type TerminalEnv } from '@/app/data/terminalEngine';

const run = (command: string, env: TerminalEnv = 'linux') => {
  const result = processCommand(createInitialState(env), command, env);
  return { text: result.lines.map((l) => l.text).join('\n'), status: result.status };
};

describe('network commands on a name that cannot exist', () => {
  // Messages and exit codes captured from curl 8.5, wget 1.21 and OpenSSH 9.6.
  it.each([
    ['ping nimporte.quoi', 'ping: nimporte.quoi: Name or service not known', 2],
    ['ping 999.999.1.1', 'Name or service not known', 2],
    ['curl http://serveur-inexistant', 'curl: (6) Could not resolve host: serveur-inexistant', 6],
    ['curl htps://api.github.com', 'curl: (1) Protocol "htps" not supported', 1],
    ['curl https://api.github.com -o', 'curl: option -o: requires parameter', 2],
    ['wget http://nimporte.invalid/a', 'wget: unable to resolve host address ‘nimporte.invalid’', 4],
    ['ssh bob@nimporte.invalid', 'ssh: Could not resolve hostname nimporte.invalid: Name or service not known', 255],
    ['ssh-copy-id bob@nimporte.invalid', 'Could not resolve hostname nimporte.invalid', 1],
  ])('%s', (command, message, status) => {
    const result = run(command);
    expect(result.text).toContain(message);
    expect(result.status).toBe(status);
  });

  it('closes scp after the ssh error', () => {
    const state = processCommand(createInitialState('linux'), 'touch a', 'linux').newState;
    const result = processCommand(state, 'scp a bob@nimporte.invalid:/tmp', 'linux');
    expect(result.lines.map((l) => l.text)).toEqual(['ssh: Could not resolve hostname nimporte.invalid: Name or service not known', 'scp: Connection closed']);
  });

  it('keeps quiet with curl -s', () => {
    expect(run('curl -s http://nimporte.invalid')).toEqual({ text: '', status: 6 });
  });

  it('words it the way each system does', () => {
    expect(run('Invoke-WebRequest http://nimporte.invalid', 'windows').text).toContain('No such host is known. (nimporte.invalid:80)');
    expect(run('ssh bob@nimporte.invalid', 'windows').text).toContain('No such host is known.');
    expect(run('ssh bob@nimporte.invalid', 'macos').text).toContain('nodename nor servname provided, or not known');
  });

  it.each([
    'ping google.com', 'ping localhost', 'ping 8.8.8.8', 'ping wikipedia.fr',
    'curl https://api.github.com', 'curl localhost:3000', 'wget https://example.com/a.zip',
    'ssh user@serveur', 'ssh user@hostname', 'ssh -p 2222 user@serveur.example.com', 'nslookup example.com',
  ])('still answers %s', (command) => {
    expect(run(command).text).not.toMatch(/resolve|not known|NXDOMAIN|can't find/);
  });
});

describe('real commands keep working', () => {
  const output = (command: string) => processCommand(createInitialState(), command, 'linux').lines.map((l) => l.text).join('\n');

  it.each([
    'curl --connect-timeout 5 --retry 3 https://example.com',
    'curl -D headers.txt -r 0-99 https://example.com',
    'wget -r -l 2 -nc https://example.com',
    'ssh -vp 2222 user@serveur',
    'ssh pi@raspberrypi.local',
    'ping -c 1 ::1',
    'curl http://[::1]:3000',
    'curl http://mon-pc.lan',
  ])('%s', (command) => {
    expect(output(command)).not.toMatch(/resolve|Name or service/i);
  });

  it('creates ~/.ssh for a key saved straight into it', () => {
    expect(output('ssh-keygen -f /home/user/.ssh/perso -N ""')).toContain("Created directory '/home/user/.ssh'.\nYour identification has been saved in /home/user/.ssh/perso");
  });
});
