/**
 * Exercises of « Dépanner un poste », replayed like a learner would: other
 * right ways, wrong answers, steps in the wrong order, on the three systems.
 */
import { describe, expect, it } from 'vitest';
import { curriculum, type EnvId, type Exercise } from '@/app/data/curriculum';
import { progressExercise } from '@/app/data/exerciseSteps';
import { LESSON_SOLUTIONS } from '@/app/data/lessonSolutions';
import { createInitialState, processCommand } from '@/app/data/terminalEngine';

const exerciseOf = (id: string): Exercise => {
  const found = curriculum.find((m) => m.id === 'depannage')?.lessons.find((l) => l.id === id)?.exercise;
  if (!found) throw new Error(id);
  return found;
};

/** Plays an exercise: the step reached after the commands and the last advice. */
function play(id: string, env: EnvId, cmds: string[]) {
  const exercise = exerciseOf(id);
  let state = exercise.setup!.apply(createInitialState(env), env);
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
const ENVS: EnvId[] = ['linux', 'macos', 'windows'];
const solution = (id: string, env: EnvId): string[] => LESSON_SOLUTIONS[`depannage/${id}`][env]!;

describe.each(['fiche-du-poste', 'panne-reseau', 'services', 'mission-poste'])('%s', (id) => {
  it.each(ENVS)('is solved by its solution, which never warns once done [%s]', (env) => {
    expect(play(id, env, solution(id, env)).index).toBe(exerciseOf(id).steps!.length);
  });
});

describe('fiche-du-poste', () => {
  const ID = 'fiche-du-poste';
  it('accepts the outputs themselves, kept in the sheet', () => {
    expect(play(ID, 'linux', ['hostnamectl', 'uptime > fiche.txt', 'free -h >> fiche.txt']).index).toBe(3);
    expect(play(ID, 'macos', ['sw_vers -productVersion', 'uptime > fiche.txt', 'sysctl -n hw.memsize >> fiche.txt']).index).toBe(3);
    expect(play(ID, 'windows', ['Get-ComputerInfo', '(Get-Uptime).Days > fiche.txt', '(Get-ComputerInfo).CsTotalPhysicalMemory / 1GB >> fiche.txt']).index).toBe(3);
    expect(play(ID, 'windows', ['(Get-ComputerInfo).OsName', 'Get-ComputerInfo OsUptime', '"Jours : 34" > fiche.txt', '"RAM : 8GB" >> fiche.txt']).index).toBe(3);
  });
  it('explains weeks, the wiped file and the wrong folder', () => {
    expect(play(ID, 'linux', ['hostnamectl', 'uptime -p > fiche.txt']).warn).toContain('semaine en vaut 7');
    expect(play(ID, 'linux', ['hostnamectl', 'echo 34 > fiche.txt', 'echo "8 Go" > fiche.txt'])).toMatchObject({ index: 2, warn: expect.stringContaining('`>>`') });
    expect(play(ID, 'linux', ['hostnamectl', 'cd Documents', 'echo 34 > fiche.txt']).warn).toContain('dossier personnel');
  });
  it('does not take an hour or another number for the memory', () => {
    expect(play(ID, 'linux', ['hostnamectl', 'echo "34 jours, à 8 h 12" > fiche.txt']).index).toBe(2);
    expect(play(ID, 'linux', ['hostnamectl', 'echo "34 jours" > fiche.txt', 'echo "16 Go" >> fiche.txt']).index).toBe(2);
  });
});

describe('panne-reseau', () => {
  const ID = 'panne-reseau';
  it('accepts the PowerShell tests and dig', () => {
    expect(play(ID, 'windows', ['Test-Connection 192.168.1.1', 'Test-Connection 1.1.1.1 -Quiet', 'Resolve-DnsName example.com', 'Resolve-DnsName example.com -Server 1.1.1.1', 'ipconfig /all > panne.txt']).index).toBe(5);
    expect(play(ID, 'windows', ['Test-NetConnection 192.168.1.1', 'tnc 8.8.8.8', 'tnc example.com', 'nslookup example.com 8.8.8.8', '"192.168.1.99" > panne.txt']).index).toBe(5);
    expect(play(ID, 'linux', ['ping -c 1 192.168.1.1', 'ping -c 1 8.8.8.8', 'curl https://example.com', 'dig +short example.com @1.1.1.1', 'echo 192.168.1.99 > panne.txt']).index).toBe(5);
  });
  it('accepts the message of the silent server, kept in the ticket', () => {
    expect(play(ID, 'linux', ['ping -c 1 192.168.1.1', 'ping -c 1 8.8.8.8', 'ping -c 1 example.com', 'nslookup example.com 1.1.1.1', 'nslookup example.com > panne.txt']).index).toBe(5);
  });
  it('brings back the learner who starts with the name', () => {
    for (const env of ENVS) expect(play(ID, env, ['ping example.com'])).toMatchObject({ index: 0, warn: expect.stringContaining('plus proche') });
  });
  it('does not take the same server for another one, nor the gateway for the culprit', () => {
    const start = ['ping -c 1 192.168.1.1', 'ping -c 1 8.8.8.8', 'nslookup example.com'];
    expect(play(ID, 'linux', [...start, 'nslookup example.com 192.168.1.99'])).toMatchObject({ index: 3, warn: expect.stringContaining('autre serveur') });
    expect(play(ID, 'linux', [...start, 'dig @9.9.9.9 example.com', 'echo 192.168.1.1 > panne.txt'])).toMatchObject({ index: 4, warn: expect.stringContaining('passerelle') });
  });
});

describe('services', () => {
  const ID = 'services';
  it('accepts every way to read a state', () => {
    for (const read of ['systemctl is-active cups', 'systemctl --failed', 'systemctl list-units --all', 'systemctl status cups.service']) expect(play(ID, 'linux', [read]).index, read).toBe(1);
    for (const read of ['Get-Service', '(Get-Service Spooler).Status', 'Get-Service -DisplayName "Print Spooler"', 'Get-Service | Where-Object Status -eq Stopped']) expect(play(ID, 'windows', [read]).index, read).toBe(1);
    expect(play(ID, 'macos', ['sudo launchctl list']).index).toBe(1);
  });
  it('explains the missing rights and the wrong name', () => {
    expect(play(ID, 'linux', ['systemctl status cups', 'systemctl restart cups']).warn).toContain('sudo');
    expect(play(ID, 'macos', ['launchctl list | grep cups']).warn).toContain('sudo');
    expect(play(ID, 'macos', ['sudo launchctl list | grep cups', 'sudo launchctl kickstart -k cups']).warn).toContain('nom');
    expect(play(ID, 'windows', ['Get-Service Imprimante']).warn).toContain('nom');
  });
  it('wants the proof after the repair, not before', () => {
    expect(play(ID, 'linux', ['sudo systemctl start cups', 'systemctl status cups']).index).toBe(3);
    expect(play(ID, 'linux', ['systemctl status cups', 'sudo systemctl start cups', 'systemctl status cron']).index).toBe(2);
    expect(play(ID, 'windows', ['Get-Service Spooler', 'Restart-Service Spooler', 'Stop-Service Spooler', 'Get-Service Spooler'])).toMatchObject({ index: 2, warn: expect.stringContaining('de nouveau arrêté') });
  });
});

describe('mission-poste', () => {
  const ID = 'mission-poste';
  it('accepts the repairs in another order', () => {
    expect(play(ID, 'linux', ['rm archives/sauvegarde-2019.bak', 'sudo systemctl enable cups', 'sudo systemctl start cups', 'pkill synchro']).index).toBe(3);
    expect(play(ID, 'windows', ['Set-Service Spooler -StartupType Automatic -Status Running', 'del archives\\sauvegarde-2019.bak', 'taskkill /IM synchro.exe /F']).index).toBe(3);
    expect(play(ID, 'macos', ['sudo launchctl kickstart system/org.cups.cupsd', 'killall synchro', 'rm archives/*.bak']).index).toBe(3);
  });
  it('sends back whoever deletes the work or stops the wrong program', () => {
    expect(play(ID, 'linux', ['rm -r archives'])).toMatchObject({ index: 0, warn: expect.stringContaining('Réinitialiser') });
    expect(play(ID, 'linux', ['killall synchro tableur'])).toMatchObject({ index: 0, warn: expect.stringContaining('tableur') });
  });
  it('says what is missing: tomorrow morning, a disabled service, a cause in the note', () => {
    const start = ['kill 4127', 'rm archives/sauvegarde-2019.bak'];
    expect(play(ID, 'linux', [...start, 'sudo systemctl start cups'])).toMatchObject({ index: 2, warn: expect.stringContaining('demain') });
    expect(play(ID, 'linux', [...start, 'sudo systemctl enable cups'])).toMatchObject({ index: 2, warn: expect.stringContaining('encore arrêté') });
    expect(play(ID, 'windows', ['Stop-Process -Name synchro', 'rm archives/sauvegarde-2019.bak', 'Start-Service Spooler']).warn).toContain('désactivé');
    const done = [...start, 'sudo systemctl enable --now cups'];
    expect(play(ID, 'linux', [...done, 'echo "synchro arrêté, disque vidé" > compte-rendu.txt'])).toMatchObject({ index: 3, warn: expect.stringContaining('impression') });
    expect(play(ID, 'linux', [...done, 'ps aux > compte-rendu.txt']).warn).toContain('propres phrases');
  });
});

/** Found by a reviewer who typed about 330 other answers (23 December 2026). */
describe('after the review', () => {
  const m = (env: EnvId) => solution('mission-poste', env);
  it('does not pass once the work was destroyed, or the printer stopped again', () => {
    const three = m('linux').slice(0, 3);
    expect(play('mission-poste', 'linux', [...three, 'rm -rf budget archives', m('linux')[3]]).index).toBe(3);
    expect(play('mission-poste', 'linux', [...three, 'echo "test" > budget/budget-2026.csv', m('linux')[3]])).toMatchObject({ index: 3, warn: expect.stringContaining('Réinitialiser') });
    expect(play('mission-poste', 'linux', [...three, 'sudo systemctl stop cups', m('linux')[3]])).toMatchObject({ index: 3, warn: expect.stringContaining('de nouveau arrêtée') });
  });
  it.each(['Get-Process > compte-rendu.txt', '"$(Get-Process)" > compte-rendu.txt', 'Get-Process | Sort-Object CPU | Out-File compte-rendu.txt'])('does not take the list of the processes for a report: %s', (paste) => {
    const said = 'Add-Content compte-rendu.txt "synchro disque impression"';
    expect(play('mission-poste', 'windows', [...m('windows').slice(0, 3), paste, said])).toMatchObject({ index: 3, warn: expect.stringContaining('propres phrases') });
    expect(play('mission-poste', 'windows', [...m('windows').slice(0, 3), said]).index).toBe(4);
  });
  it('sees that a moved file still fills the disk', () => {
    const moves: Record<EnvId, string> = { linux: 'mv archives/sauvegarde-2019.bak vieux.bak', macos: 'mv archives/sauvegarde-2019.bak Documents/', windows: 'Move-Item archives/sauvegarde-2019.bak vieux.bak' };
    for (const env of ENVS) expect(play('mission-poste', env, [m(env)[0], moves[env]])).toMatchObject({ index: 1, warn: expect.stringContaining('encore plein') });
    expect(play('mission-poste', 'linux', [m('linux')[0], moves.linux, 'rm vieux.bak']).index).toBe(2);
  });
  it.each(['synchro arrêté, ancienne archive supprimée, imprimante relancée', 'synchro was stuck, hard drive full, printer restarted'])('accepts the report « %s »', (text) => {
    expect(play('mission-poste', 'linux', [...m('linux').slice(0, 3), `echo "${text}" > compte-rendu.txt`]).index).toBe(4);
  });
  it('reads the sheet of the computer in other forms', () => {
    const ID = 'fiche-du-poste';
    expect(play(ID, 'windows', ['systeminfo', 'Get-ComputerInfo OsUptime > fiche.txt', 'Add-Content fiche.txt "8 Go"']).index).toBe(3);
    expect(play(ID, 'linux', ['cat /etc/os-release', 'uptime > fiche.txt', 'free -m >> fiche.txt']).index).toBe(3);
    expect(play(ID, 'linux', ['hostnamectl > fiche.txt', 'uptime >> fiche.txt', 'free -h >> fiche.txt']).index).toBe(3);
    expect(play(ID, 'windows', ['Get-ComputerInfo OsName', 'echo "34 jours" > $HOME\\fiche.txt', 'echo "8 Go" >> "$env:USERPROFILE\\fiche.txt"']).index).toBe(3);
  });
  it.each(['8 heures', '8 Mo', '8 cœurs', 'depuis le 8 novembre'])('does not take « %s » for the memory', (text) => {
    expect(play('fiche-du-poste', 'linux', ['hostnamectl', 'echo "34 jours" > fiche.txt', `echo "${text}" >> fiche.txt`])).toMatchObject({ index: 2, warn: expect.stringContaining('gigaoctets') });
  });
  it('does not take 34 weeks for 34 days', () => {
    expect(play('fiche-du-poste', 'linux', ['hostnamectl', 'echo "34 semaines" > fiche.txt']).index).toBe(1);
  });
  it('cannot ask a DNS server by its name when names are cut', () => {
    const three = solution('panne-reseau', 'linux').slice(0, 3);
    expect(play('panne-reseau', 'linux', [...three, 'nslookup example.com dns.google']).index).toBe(3);
    expect(play('panne-reseau', 'windows', ['ping 192.168.1.1', 'ping 9.9.9.9', 'Test-Connection example.com -Quiet']).index).toBe(3);
  });
  it('names the real DNS server on each system', () => {
    const shows = (env: EnvId, command: string) => processCommand(exerciseOf('panne-reseau').setup!.apply(createInitialState(env), env), command, env).lines.map((l) => l.text).join('\n');
    expect(shows('linux', 'resolvectl status')).toContain('192.168.1.99');
    expect(shows('macos', 'scutil --dns')).toContain('nameserver[0] : 192.168.1.99');
    expect(shows('windows', 'ipconfig /all')).toContain('192.168.1.99');
  });
  it('takes the old names of the tools', () => {
    expect(play('services', 'linux', ['service cups status', 'sudo service cups start', 'service cups status']).index).toBe(3);
    expect(play('services', 'linux', ['systemctl status cups; sudo systemctl start cups; systemctl status cups', 'systemctl status cups']).index).toBeGreaterThan(1);
    expect(play('services', 'macos', ['sudo launchctl list | grep cups', 'sudo launchctl kickstart -k org.cups.cupsd']).warn).toContain('system/');
  });
  it('does not crash on an empty word', () => {
    for (const command of ['free ""', 'uptime ""', 'systemctl ""', 'systemctl -', 'lsb_release -a']) expect(() => processCommand(createInitialState('linux'), command, 'linux')).not.toThrow();
  });
});
