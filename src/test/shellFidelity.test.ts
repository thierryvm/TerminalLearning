import { describe, it, expect } from 'vitest';
import { processCommand, createInitialState } from '@/app/data/terminalEngine';

type Env = 'linux' | 'windows';

function play(env: Env, ...commands: string[]) {
  let state = createInitialState(env);
  let text = '';
  for (const command of commands) {
    const result = processCommand(state, command, env);
    state = result.newState;
    text = result.lines.map((l) => l.text).join('\n');
  }
  return text;
}

describe('answers a beginner should be able to trust', () => {
  it('crontab -r removes the tasks', () => {
    expect(play('linux', 'crontab -r', 'crontab -l')).toBe('no crontab for user');
  });

  it('grep without a file shows a usage that has a pattern', () => {
    expect(play('linux', 'grep important')).toContain('grep motif fichier.txt');
  });

  it('sudo -u root runs the command as root, and sudo su announces no root session', () => {
    expect(play('linux', 'sudo -u root whoami')).toContain('root');
    expect(play('linux', 'echo x | sudo -u root tee f.txt')).not.toContain('commande introuvable');
    expect(play('linux', 'sudo su')).toContain("n'ouvre pas de session root");
  });

  it('Select-String speaks for itself when something is missing', () => {
    expect(play('windows', 'Select-String important')).toMatch(/^Select-String:/);
    expect(play('windows', 'Select-String "(a|" Documents\\notes.txt')).toMatch(/^Select-String:/);
  });

  it('refuses a parameter without its value', () => {
    expect(play('windows', 'Get-Content Documents\\rapport.md -TotalCount')).toContain("Missing an argument for parameter 'TotalCount'");
  });

  it('lists the privileges of the session with whoami /priv', () => {
    expect(play('windows', 'whoami /priv')).toContain('SeChangeNotifyPrivilege');
  });

  it('shows Windows variables under PowerShell, and the ones the learner sets', () => {
    const shown = play('windows', '$env:DEMO = "1"', 'Get-ChildItem Env:');
    expect(shown).toContain('USERPROFILE');
    expect(shown).toContain('DEMO');
    expect(shown).not.toContain('/bin/bash');
  });

  it('has help for the commands the lessons teach', () => {
    for (const name of ['sort', 'uniq', 'cut', 'diff', 'find', 'sha256sum']) {
      expect(play('linux', `help ${name}`)).not.toContain('pas d\'aide');
    }
    expect(play('windows', 'help Select-String')).toMatch(/^Select-String\n/);
  });

  it('keeps a removed crontab removed through a pipe or a script, but not with sudo', () => {
    expect(play('linux', 'crontab -r | cat', 'crontab -l')).toBe('no crontab for user');
    expect(play('linux', 'echo "crontab -r" > s.sh', 'bash s.sh', 'crontab -l')).toBe('no crontab for user');
    expect(play('linux', 'sudo crontab -r', 'crontab -l')).toContain('backup.sh');
  });

  it('keeps Unix variables out of PowerShell for a learner with their own name', () => {
    const state = { ...createInitialState('windows'), account: 'zed' };
    const shown = processCommand(state, 'Get-ChildItem Env:', 'windows').lines.map((l) => l.text).join('\n');
    expect(shown).toContain('USERPROFILE');
    expect(shown).not.toContain('HOME ');
    expect(shown).not.toMatch(/^USER /m);
  });
});
