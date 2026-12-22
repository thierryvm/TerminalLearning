/**
 * Engine and exercises behind web-ligne-de-commande, durcir-une-machine and
 * rapport-pentest. Expected values: nginx 1.24.0, curl 8.5 and OpenSSH 9.6p1
 * on Ubuntu 24.04, captured on 21 December 2026.
 */
import { describe, expect, it } from 'vitest';
import { curriculum, type EnvId, type Exercise } from '@/app/data/curriculum';
import { progressExercise } from '@/app/data/exerciseSteps';
import { createInitialState, processCommand, type TerminalState } from '@/app/data/terminalEngine';

const exerciseOf = (id: string): Exercise => {
  const found = curriculum.find((m) => m.id === 'securite-offensive')?.lessons.find((l) => l.id === id)?.exercise;
  if (!found) throw new Error(id);
  return found;
};
const startOf = (id: string, env: EnvId): TerminalState => exerciseOf(id).setup?.apply(createInitialState(env), env) ?? createInitialState(env);

function run(env: EnvId, start: TerminalState, cmds: string[]) {
  let state = start;
  let last = processCommand(state, 'pwd', env);
  for (const c of cmds) { last = processCommand(state, c, env); state = last.newState; }
  return { texts: last.lines.map((l) => l.text), types: last.lines.map((l) => l.type), status: last.status, state };
}

/** Plays an exercise: the step reached after the commands, and the last advice. */
function play(id: string, env: EnvId, cmds: string[]) {
  const exercise = exerciseOf(id);
  let state = startOf(id, env);
  let index = 0;
  let warn: string | undefined;
  for (const command of cmds) {
    const { lines, newState } = processCommand(state, command, env);
    const ctx = { command, env, lines, state: newState, prevState: state };
    state = newState;
    index = progressExercise(exercise, index, ctx).index;
    warn = exercise.steps?.[index]?.warn?.(ctx);
  }
  return { index, warn };
}

const URL = 'http://boulangerie.example';
const WEB = 'web-ligne-de-commande';
const HARDEN = 'durcir-une-machine';
const REPORT = 'rapport-pentest';

describe('curl on the client site', () => {
  const site = startOf(WEB, 'linux');
  it('prints the headers of nginx, with the length on the disk', () => {
    const { texts, status } = run('linux', site, [`curl -I ${URL}/robots.txt`]);
    expect(texts.filter((t) => !t.startsWith('Date:'))).toEqual([
      'HTTP/1.1 200 OK', 'Server: nginx/1.24.0 (Ubuntu)', 'Content-Type: text/plain', 'Content-Length: 41', 'Connection: keep-alive', 'Accept-Ranges: bytes', '',
    ]);
    expect(status).toBe(0);
  });
  it('answers 404, 403 and 301 like nginx', () => {
    expect(run('linux', site, [`curl ${URL}/nope`]).texts).toEqual([
      '<html>', '<head><title>404 Not Found</title></head>', '<body>', '<center><h1>404 Not Found</h1></center>', '<hr><center>nginx/1.24.0 (Ubuntu)</center>', '</body>', '</html>',
    ]);
    expect(run('linux', site, [`curl -sI ${URL}/nope`]).texts).toContain('Content-Length: 162');
    expect(run('linux', site, [`curl -I ${URL}/backup/`]).texts[0]).toBe('HTTP/1.1 403 Forbidden');
    expect(run('linux', site, [`curl -I ${URL}/backup`]).texts).toEqual(expect.arrayContaining(['HTTP/1.1 301 Moved Permanently', 'Content-Length: 178', `Location: ${URL}/backup/`]));
    expect(run('linux', site, [`curl -s -o /dev/null -w "%{http_code}\\n" ${URL}/nope`]).texts).toEqual(['404']);
    expect(run('linux', site, [`curl -f ${URL}/nope`])).toMatchObject({ texts: ['curl: (22) The requested URL returned error: 404'], status: 22 });
  });
  it('never leaves the published folder, and hides what the server cannot read', () => {
    expect(run('linux', site, [`curl -I ${URL}/../../../etc/passwd`]).texts[0]).toContain('404');
    expect(run('linux', site, [`curl -I ${URL}/constructor`]).texts[0]).toContain('404');
    expect(run('linux', site, ['sudo chmod 000 /var/www/site/robots.txt', `curl -I ${URL}/robots.txt`]).texts[0]).toContain('403');
    const php = run('linux', site, ['echo "<?php secret" | sudo tee /var/www/site/a.php', `curl ${URL}/a.php`]);
    expect(php.texts).toEqual([]);
  });
  it('listens on http only, and leaves other hosts alone', () => {
    expect(run('linux', site, ['curl https://boulangerie.example'])).toMatchObject({ types: ['error'], status: 7 });
    expect(run('linux', site, ['curl http://boulangerie.example.org']).texts[0]).toContain('"status":"ok"');
    expect(run('linux', createInitialState(), [`curl ${URL}`]).texts[0]).toContain('"status":"ok"');
  });
  it('gives the same answers to wget and Invoke-WebRequest', () => {
    expect(run('linux', site, [`wget ${URL}/nope`])).toMatchObject({ status: 8 });
    expect(run('linux', site, [`wget ${URL}/robots.txt`, 'cat robots.txt']).texts).toEqual(['User-agent: *', 'Disallow: /backup/site.sql']);
    expect(run('windows', startOf(WEB, 'windows'), [`Invoke-WebRequest ${URL}/nope`]).texts).toContain('404 Not Found');
  });
});

describe('curl: grouped options and refusals', () => {
  const site = startOf(WEB, 'linux');
  it('reads grouped options, follows a redirection, refuses a DELETE', () => {
    expect(run('linux', site, [`curl -so f.txt ${URL}/robots.txt`, 'cat f.txt']).texts).toEqual(['User-agent: *', 'Disallow: /backup/site.sql']);
    expect(run('linux', site, [`curl -sIL ${URL}/backup`]).texts.filter((t) => t.startsWith('HTTP'))).toEqual(['HTTP/1.1 301 Moved Permanently', 'HTTP/1.1 403 Forbidden']);
    expect(run('linux', site, [`curl -XDELETE -i ${URL}/robots.txt`]).texts[0]).toBe('HTTP/1.1 405 Not Allowed');
    expect(run('linux', site, [`curl -sfI ${URL}/nope`]).texts[0]).toBe('HTTP/1.1 404 Not Found');
    expect(run('linux', site, ['sudo chown root /var/www/site/backup', 'sudo chmod 700 /var/www/site/backup', `curl -I ${URL}/backup/site.sql`]).texts[0]).toContain('403');
    expect(run('linux', site, ['wget https://boulangerie.example']).types).toEqual(['error']);
  });
});

describe('echo | sudo tee, and sshd', () => {
  const start = startOf(HARDEN, 'linux');
  const FILE = '/etc/ssh/sshd_config.d/10-durcir.conf';
  const setting = (name: string, cmds: string[]) => run('linux', start, [...cmds, `sudo sshd -T | grep ${name}`]).texts.filter((t) => t.startsWith(name));
  it('writes as root what the pipe holds', () => {
    const { state, texts } = run('linux', start, ['echo "PermitRootLogin no" | sudo tee /etc/ssh/x', 'ls -l /etc/ssh/x']);
    expect(texts[0]).toMatch(/root\s+root/);
    expect(run('linux', state, ['cat /etc/ssh/x']).texts).toEqual(['PermitRootLogin no']);
    expect(run('linux', start, ['echo x | tee /etc/ssh/x']).types).toContain('error');
    expect(run('linux', start, ['echo b | sudo grep b']).texts).toContain('b');
  });
  it('asks for the password once', () => {
    expect(run('linux', start, ['echo a | sudo tee /etc/ssh/x', 'echo b | sudo tee -a /etc/ssh/x']).texts).toEqual(['b']);
  });
  it('lets the first value read win', () => {
    expect(setting('permitrootlogin', [])).toEqual(['permitrootlogin yes']);
    expect(setting('permitrootlogin', [`echo "PermitRootLogin no" | sudo tee ${FILE}`])).toEqual(['permitrootlogin no']);
    expect(setting('permitrootlogin', ['echo "PermitRootLogin no" | sudo tee /etc/ssh/sshd_config.d/x.txt'])).toEqual(['permitrootlogin yes']);
    expect(setting('permitrootlogin', ['echo "PermitRootLogin no" | sudo tee -a /etc/ssh/sshd_config'])).toEqual(['permitrootlogin yes']);
    expect(setting('permitrootlogin', ['echo "PermitRootLogin yes" | sudo tee /etc/ssh/sshd_config.d/05-a.conf', `echo "PermitRootLogin no" | sudo tee ${FILE}`])).toEqual(['permitrootlogin yes']);
  });
  it('reads comments, quotes, capitals and Match like OpenSSH', () => {
    for (const line of ['PermitRootLogin no # why', 'PermitRootLogin No', 'PermitRootLogin=no', 'permitrootlogin   no']) {
      expect(setting('permitrootlogin', [`echo "${line}" | sudo tee ${FILE}`]), line).toEqual(['permitrootlogin no']);
    }
    expect(setting('permitrootlogin', [`echo 'PermitRootLogin "no"' | sudo tee ${FILE}`])).toEqual(['permitrootlogin no']);
    expect(setting('permitrootlogin', [`echo "Match User bob" | sudo tee ${FILE}`, `echo "PermitRootLogin no" | sudo tee -a ${FILE}`])).toEqual(['permitrootlogin yes']);
    expect(run('linux', start, [`echo "StrictModes yes" | sudo tee ${FILE}`, 'sudo sshd -t']).texts).toEqual([]);
  });
  it('never loops: a folder that includes itself, sudo in quotes', () => {
    const { state, texts } = run('linux', start, [`echo "Include /etc/ssh/sshd_config.d/*.conf" | sudo tee ${FILE}`, 'sudo sshd -t']);
    expect(texts).toEqual(['Too many recursive configuration includes']);
    expect(exerciseOf(HARDEN).steps?.[1].warn?.({ command: 'ls', env: 'linux', lines: [], state, prevState: state })).toContain('sshd -t');
    for (const sudo of ['"sudo"', '\\sudo', "'sudo'"]) {
      expect(run('linux', start, [`echo a | ${sudo} tee /etc/ssh/z`, 'cat /etc/ssh/z']).texts, sudo).toEqual(['a']);
    }
    expect(run('linux', start, ['echo a | SUDO tee /etc/ssh/z']).types).toEqual(['error']);
  });
  it('refuses a wrong value or a wrong name, with the messages of OpenSSH', () => {
    expect(run('linux', start, [`echo "PermitRootLogin non" | sudo tee ${FILE}`, 'sudo sshd -t'])).toMatchObject({ texts: [`${FILE} line 1: unsupported option "non".`], status: 255 });
    expect(run('linux', start, [`echo "PermitRooLogin no" | sudo tee ${FILE}`, 'sudo sshd -t']).texts).toEqual([
      `${FILE}: line 1: Bad configuration option: PermitRooLogin`, `${FILE}: terminating, 1 bad configuration options`,
    ]);
    expect(run('linux', start, ['sshd -T']).texts).toEqual(['sshd: no hostkeys available -- exiting.']);
    expect(run('linux', start, ['sudo -k', 'sudo sshd -t']).types).not.toContain('error');
  });
});

describe('Windows: firewall profiles and Select-String -NotMatch', () => {
  const start = startOf(HARDEN, 'windows');
  it('changes the profiles that are named, and only them', () => {
    const { state } = run('windows', start, ['Set-NetFirewallProfile -Profile Domain,Public -Enabled True -LogBlocked True']);
    expect(state.firewall).toEqual({ Public: { enabled: true, logBlocked: true }, Domain: { enabled: true, logBlocked: true } });
    expect(run('windows', start, ['Get-NetFirewallProfile']).texts.filter((t) => t.startsWith('Name'))).toHaveLength(3);
  });
  it('refuses what PowerShell refuses, and never claims a change it did not make', () => {
    expect(run('windows', start, ['Set-NetFirewallProfile -Name Publik -Enabled True']).types).toEqual(['error']);
    expect(run('windows', start, ['Set-NetFirewallProfile -Name Public -Enabled oui']).types).toEqual(['error']);
    expect(run('windows', start, ['Set-NetFirewallProfile -Name Public -Enabled True -WhatIf'])).toMatchObject({ types: ['info'], state: { firewall: { Public: { enabled: false } } } });
    expect(run('linux', createInitialState(), ['Get-NetFirewallProfile']).types).toEqual(['error', 'info']);
  });
  it('keeps the lines without the word', () => {
    const files = ['echo a > n.txt', 'echo secret >> n.txt'];
    expect(run('windows', createInitialState(), [...files, 'Get-Content n.txt | Select-String -NotMatch secret']).texts).toEqual(['a']);
    expect(run('windows', createInitialState(), [...files, 'Select-String -Path n.txt -Pattern secret -NotMatch']).texts).toEqual(['n.txt:1:a']);
  });
});

describe('web-ligne-de-commande: out-of-order play', () => {
  const seen = [`curl -I ${URL}`, `curl ${URL}/robots.txt`];
  const dump = `curl ${URL}/backup/site.sql`;
  const DISK = '/var/www/site/backup/site.sql';
  it('wants the proof from the web, not from the disk', () => {
    expect(play(WEB, 'linux', [...seen, `cat ${DISK}`])).toMatchObject({ index: 2, warn: expect.stringContaining('par le web') });
    expect(play(WEB, 'linux', [`curl ${URL}`]).warn).toContain('`-I`');
    expect(play(WEB, 'linux', ['curl -I https://boulangerie.example']).warn).toContain('http://');
  });
  it('does not take a new name, a copy or new rights for a removal', () => {
    for (const cmd of [`sudo mv ${DISK} /var/www/site/old.sql`, `sudo chmod 600 ${DISK}`]) {
      expect(play(WEB, 'linux', [...seen, dump, cmd]), cmd).toMatchObject({ index: 3, warn: expect.stringContaining('ne suffit pas') });
    }
    expect(play(WEB, 'linux', [...seen, dump, `rm ${DISK}`]).warn).toContain('sudo');
    expect(play(WEB, 'linux', [...seen, dump, 'sudo rm -r /var/www/site/backup', `curl -I ${URL}/backup/site.sql`]).index).toBe(5);
    expect(play(WEB, 'linux', [...seen, dump, `sudo mv ${DISK} /var/site.sql`]).index).toBe(4);
  });
  it('helps when the dump was moved, emptied or closed before the proof', () => {
    for (const cmd of [`sudo mv ${DISK} /var/www/site/old.sql`, `sudo chmod 000 ${DISK}`]) {
      expect(play(WEB, 'linux', [...seen, cmd, dump]), cmd).toMatchObject({ index: 2, warn: expect.stringContaining('Réinitialiser') });
    }
    expect(play(WEB, 'linux', [...seen, dump, `echo "" | sudo tee ${DISK}`])).toMatchObject({ index: 3, warn: expect.stringContaining('toujours publié') });
    expect(play(WEB, 'linux', [seen[0], 'echo x | sudo tee /var/www/site/robots.txt', seen[1]]).warn).toContain('Réinitialiser');
  });
  it('still ends when the dump was removed first, and says when the site is gone', () => {
    expect(play(WEB, 'linux', [`sudo rm ${DISK}`, ...seen, dump, 'ls', dump]).index).toBe(5);
    expect(play(WEB, 'linux', ['sudo rm -r /var/www/site']).warn).toContain('Réinitialiser');
    expect(play(WEB, 'windows', ['Remove-Item -Recurse site']).warn).toContain('Réinitialiser');
  });
});

describe('durcir-une-machine: out-of-order play', () => {
  const FILE = '/etc/ssh/sshd_config.d/10-durcir.conf';
  const read = 'sudo sshd -T | grep permitrootlogin';
  const root = `echo "PermitRootLogin no" | sudo tee ${FILE}`;
  it('explains the redirection, the overwritten file and the refused line', () => {
    expect(play(HARDEN, 'linux', [read, `sudo echo "PermitRootLogin no" > ${FILE}`])).toMatchObject({ index: 1, warn: expect.stringContaining('tee') });
    expect(play(HARDEN, 'linux', [read, root, `echo "PasswordAuthentication no" | sudo tee ${FILE}`])).toMatchObject({ index: 2, warn: expect.stringContaining('sans `-a`') });
    expect(play(HARDEN, 'linux', [read, `echo "PermitRootLogin non" | sudo tee ${FILE}`]).warn).toContain('sshd -t');
    expect(play(HARDEN, 'linux', [read, 'echo "PermitRootLogin no" | sudo tee -a /etc/ssh/sshd_config']).warn).toContain('première lue gagne');
    expect(play(HARDEN, 'linux', [read, 'echo "PermitRootLogin no" | sudo tee /etc/ssh/sshd_config', `echo "PasswordAuthentication no" | sudo tee -a ${FILE}`])).toMatchObject({ index: 1, warn: expect.stringContaining('Include') });
    expect(play(HARDEN, 'linux', [read, 'echo "PermitRootLogin non" | sudo tee /etc/ssh/sshd_config']).warn).toContain('Réinitialiser');
    expect(play(HARDEN, 'linux', ['echo "PermitRootLogin prohibit-password" | sudo tee ' + FILE, read])).toMatchObject({ index: 1, warn: expect.stringContaining('clé') });
    expect(play(HARDEN, 'linux', ['sshd -T']).warn).toContain('sudo');
    expect(play(HARDEN, 'macos', ['sudo rm /etc/ssh/sshd_config']).warn).toContain('Réinitialiser');
  });
  it('accepts the settings written before the reading', () => {
    const both = [root, `echo "PasswordAuthentication no" | sudo tee -a ${FILE}`];
    expect(play(HARDEN, 'macos', [...both, read, 'pwd', 'pwd', 'sudo sshd -T | grep -E "permitroot|passwordauth"']).index).toBe(4);
  });
  it('watches the Public profile on Windows', () => {
    const get = 'Get-NetFirewallProfile -Name Public';
    expect(play(HARDEN, 'windows', [get, 'Set-NetFirewallProfile -Name Private -Enabled True'])).toMatchObject({ index: 1, warn: expect.stringContaining('Public') });
    expect(play(HARDEN, 'windows', ['Get-NetFirewallProfile', 'Set-NetFirewallProfile -All -Enabled True -LogBlocked True', 'pwd', get]).index).toBe(4);
  });
});

describe('rapport-pentest: out-of-order play', () => {
  const sort = 'grep -v Soleil2026 notes.txt > rapport.md';
  it('refuses a report that leaks, or that lost a finding', () => {
    expect(play(REPORT, 'linux', ['cat notes.txt', 'cp notes.txt rapport.md'])).toMatchObject({ index: 1, warn: expect.stringContaining('mot de passe') });
    expect(play(REPORT, 'linux', ['cat notes.txt', 'grep HIGH notes.txt > rapport.md'])).toMatchObject({ index: 1, warn: expect.stringContaining('Il manque') });
    expect(play(REPORT, 'linux', ['cat notes.txt', 'grep -v Soleil2026 notes.txt']).warn).toContain('destination');
    expect(play(REPORT, 'linux', ['cat notes.txt', sort, 'echo "Retest: 3/3" > rapport.md'])).toMatchObject({ index: 2, warn: expect.stringContaining('Il manque') });
  });
  it('says what to do when the notes are gone too early', () => {
    expect(play(REPORT, 'linux', ['rm notes.txt']).warn).toContain('Réinitialiser');
    expect(play(REPORT, 'linux', ['cat notes.txt', sort, 'rm notes.txt', 'echo "Retest: 3/3" >> rapport.md', 'sha256sum rapport.md', 'ls']).index).toBe(5);
  });
  it('measures the report, not the notes, and finds the copies', () => {
    const ready = ['cat notes.txt', sort, 'echo "Retest: 3/3" >> rapport.md'];
    expect(play(REPORT, 'linux', [...ready, 'sha256sum notes.txt'])).toMatchObject({ index: 3, warn: expect.stringContaining('empreinte de vos notes') });
    expect(play(REPORT, 'linux', [...ready, 'sha256sum rapport.md', 'mv notes.txt old.txt'])).toMatchObject({ index: 4, warn: expect.stringContaining('copie') });
    expect(play(REPORT, 'linux', [...ready, 'sha256sum rapport.md', 'mkdir old', 'mv notes.txt old/']).index).toBe(4);
    expect(play(REPORT, 'linux', ['cat notes.txt', sort, 'echo "Contre-visite : 3/3" >> rapport.md']).index).toBe(3);
    expect(play(REPORT, 'linux', ['cat notes.txt', sort, 'echo "ok" >> rapport.md']).warn).toContain('Retest');
  });
});
