/**
 * The mission « Mon PC est piraté » replayed like a learner would: other right
 * ways, wrong answers, steps in the wrong order, on the three systems.
 */
import { describe, expect, it } from 'vitest';
import { curriculum, type EnvId, type Exercise } from '@/app/data/curriculum';
import { attemptKind } from '@/app/data/exerciseHelp';
import { recoveryFor } from '@/app/data/exerciseRecovery';
import { progressExercise } from '@/app/data/exerciseSteps';
import { LESSON_SOLUTIONS } from '@/app/data/lessonSolutions';
import { createInitialState, getPrompt, processCommand, type TerminalState } from '@/app/data/terminalEngine';

const ID = 'pc-pirate';
const exercise = curriculum.find((m) => m.id === 'securite-reseau')?.lessons.find((l) => l.id === ID)?.exercise as Exercise;
const ALL: EnvId[] = ['linux', 'macos', 'windows'];
const solution = (env: EnvId): string[] => LESSON_SOLUTIONS[`securite-reseau/${ID}`][env] ?? [];
const says = (text: string) => expect.stringContaining(text);

/** Plays the exercise: the step reached, the last advice and what the last command shows. */
function play(env: EnvId, cmds: string[], account?: string) {
  let state: TerminalState = exercise.setup!.apply(createInitialState(env), env);
  if (account) state = { ...state, account };
  let index = 0;
  let warn: string | undefined;
  let shown = '';
  for (const command of cmds) {
    const { lines, newState } = processCommand(state, command, env);
    const ctx = { command, env, lines, state: newState, prevState: state };
    state = newState;
    index = progressExercise(exercise, index, ctx).index;
    warn = exercise.steps?.[index]?.warn?.(ctx);
    shown = lines.map((l) => l.text).join('\n');
  }
  return { index, warn, shown, state, prompt: getPrompt(state, env) };
}

describe('the right ways', () => {
  it.each(ALL)('%s — the answers of the lesson finish it', (env) => {
    expect(play(env, solution(env)).index).toBe(5);
  });
  it('a learner with their own account name finds the same places', () => {
    const [cut, note, stop, move] = solution('linux');
    expect(play('linux', [cut, note, stop, move, 'cp -r photos Documents incident.md /media/lea/CLE-USB/'], 'lea').index).toBe(5);
    expect(play('linux', ['ls /media/lea'], 'lea').shown).toContain('CLE-USB');
    expect(play('linux', ['df -h'], 'lea').shown).toContain('/media/lea/CLE-USB');
  });
  it('Linux: every way to cut the network counts', () => {
    for (const cut of ['nmcli radio wifi off', 'nmcli n off', 'nmcli device disconnect wlan0', 'sudo ip link set wlan0 down', 'sudo ip link set dev wlan0 down']) expect(play('linux', [cut]).index, cut).toBe(1);
  });
  it('macOS: every way to cut the network counts', () => {
    for (const cut of ['networksetup -setnetworkserviceenabled Wi-Fi off', 'sudo ifconfig en0 down']) expect(play('macos', [cut]).index, cut).toBe(1);
  });
  it('Windows: every way to cut the network counts', () => {
    for (const cut of ['Disable-NetAdapter Wi-Fi -Confirm:$false', 'Get-NetAdapter | Disable-NetAdapter', 'Disable-NetAdapter -Name *']) expect(play('windows', [cut]).index, cut).toBe(1);
  });
  it('one line of the list and the time are a good note', () => {
    expect(play('linux', ['nmcli networking off', 'ss -tlnp | grep 5900 > incident.md', 'echo 14h25 >> incident.md']).index).toBe(2);
    expect(play('linux', ['nmcli networking off', 'date > incident.md', 'echo "teleaide, port 5900" >> incident.md']).index).toBe(2);
    expect(play('windows', ['Disable-NetAdapter Wi-Fi', 'echo "14:25 teleaide.exe attend des ordres" > incident.md']).index).toBe(2);
    expect(play('windows', ['Disable-NetAdapter Wi-Fi', 'Get-Date > incident.md', 'echo "teleaide, port 5900" >> incident.md']).index).toBe(2);
  });
  it('an archive on the key is a copy too', () => {
    expect(play('linux', [...solution('linux').slice(0, 4), 'tar -czf /media/user/CLE-USB/donnees.tar.gz photos Documents incident.md']).index).toBe(5);
    expect(play('windows', [...solution('windows').slice(0, 4), 'Compress-Archive photos, Documents, incident.md E:\\donnees.zip']).index).toBe(5);
  });
  it('the note and each folder may be copied in their own command', () => {
    expect(play('macos', [...solution('macos').slice(0, 4), 'cp incident.md /Volumes/CLE-USB', 'cp -r photos /Volumes/CLE-USB', 'cp -r Documents /Volumes/CLE-USB']).index).toBe(5);
    expect(play('windows', [...solution('windows').slice(0, 4), 'cp incident.md E:', 'cp photos E: -Recurse', 'cd E:', 'cp -Recurse C:\\Users\\user\\Documents .'])).toMatchObject({ index: 5, prompt: 'PS E:\\>' });
  });
});

describe('what the learner sees', () => {
  it.each(ALL)('%s — the intruder still shows after the cut', (env) => {
    const look = env === 'linux' ? 'ss -tlnp' : env === 'macos' ? 'lsof -i -P -n' : 'Get-NetTCPConnection -State Listen';
    expect(play(env, [solution(env)[0], look]).shown).toContain('5900');
    expect(play(env, [...solution(env).slice(0, 3), look]).shown).not.toContain('5900');
  });
  it('Windows names the program behind the number', () => {
    expect(play('windows', ['Get-Process -Id 3120']).shown).toContain('teleaide');
    expect(play('windows', ['Get-Process -Id 1044']).shown).toContain('svchost');
  });
  it('nothing goes out any more', () => {
    expect(play('linux', ['nmcli networking off', 'curl https://example.com']).shown).toContain('Could not resolve host');
  });
});

describe('the wrong turns', () => {
  it('stopping the program first is too early', () => {
    expect(play('linux', ['kill 3120'])).toMatchObject({ index: 0, warn: says('arrêté, mais trop tôt') });
    expect(play('linux', ['kill 9999'])).toMatchObject({ index: 0, warn: says('D\'abord le réseau') });
    expect(play('linux', ['ip link set wlan0 down'])).toMatchObject({ index: 0, warn: says('sudo') });
  });
  it('but it is no dead end', () => {
    const [cut, note, stop] = solution('linux');
    expect(play('linux', [stop, cut, note]).index).toBe(3);
  });
  it('the note names the wrong program, or forgets the time', () => {
    const noted = (text: string) => play('linux', ['nmcli networking off', `echo "${text}" > incident.md`]);
    expect(noted('14:25 photosync')).toMatchObject({ index: 1, warn: says('est à vous') });
    expect(noted('14:25 cupsd')).toMatchObject({ index: 1, warn: says('du système') });
    expect(noted('teleaide')).toMatchObject({ index: 1, warn: says('manque l\'heure') });
    expect(noted('teleaide 0.0.0.0:5900')).toMatchObject({ index: 1, warn: says('manque l\'heure') });
    expect(noted('14:25')).toMatchObject({ index: 1, warn: says('nom du programme') });
    expect(play('linux', ['nmcli networking off', 'ss -tnlp > incident.md'])).toMatchObject({ index: 1, warn: says('tout le résultat') });
  });
  it.each(ALL)('%s — the network comes back on', (env) => {
    const on = { linux: 'nmcli networking on', macos: 'networksetup -setairportpower en0 on', windows: 'Enable-NetAdapter Wi-Fi' }[env];
    const [cut, note, stop] = solution(env);
    expect(play(env, [cut, on, note])).toMatchObject({ index: 1, warn: says('rallumé') });
    expect(play(env, [cut, note, on, stop])).toMatchObject({ index: 2, warn: says('rallumé') });
    expect(play(env, [cut, note, on, stop, cut]).index).toBe(3);
  });
  it('the note is erased before the end', () => {
    const [cut, note, stop] = solution('linux');
    expect(play('linux', [cut, note, 'rm incident.md', stop])).toMatchObject({ index: 2, warn: says('ne dit plus') });
  });
  it('the startup file is deleted, misplaced, or taken with another', () => {
    const start = solution('linux').slice(0, 3);
    const FILE = '.config/autostart/teleaide.desktop';
    expect(play('linux', [...start, `rm ${FILE}`])).toMatchObject({ index: 3, warn: says('Réinitialiser') });
    expect(play('linux', [...start, `mv ${FILE} quarantaine`])).toMatchObject({ index: 3, warn: says('devenu un fichier') });
    expect(play('linux', [...start, `mv ${FILE} .`])).toMatchObject({ index: 3, warn: says('a changé de place') });
    expect(play('linux', [...start, `mv ${FILE} .`, 'mkdir quarantaine', 'mv teleaide.desktop quarantaine']).index).toBe(4);
    expect(play('linux', [...start, 'mkdir quarantaine', `cp ${FILE} quarantaine`])).toMatchObject({ index: 3, warn: says('encore au démarrage') });
    expect(play('linux', [...start, 'mkdir quarantaine', 'mv .config/autostart/* quarantaine'])).toMatchObject({ index: 3, warn: says('photosync') });
  });
  it.each(ALL)('%s — the file of photosync renamed goes back with the advice', (env) => {
    const start = solution(env).slice(0, 3);
    const own = { linux: '~/.config/autostart/photosync.desktop', macos: '~/Library/LaunchAgents/com.photosync.agent.plist', windows: '"~\\AppData\\Roaming\\Microsoft\\Windows\\Start Menu\\Programs\\Startup\\photosync.cmd"' }[env];
    const slip = [...start, `mv ${own} ~/quarantaine`];
    const { index, warn } = play(env, slip);
    expect({ index, warn }).toMatchObject({ index: 3, warn: says('celui de photosync') });
    const back = /`(mv [^`]+)`/.exec(warn ?? '')?.[1] ?? '';
    expect(play(env, [...slip, back, solution(env)[3]]).index).toBe(4);
  });
  it('an empty file named quarantaine is not the file of the intruder', () => {
    for (const [env, make] of [['linux', 'touch quarantaine'], ['windows', 'New-Item quarantaine']] as const) {
      const start = [...solution(env).slice(0, 3), make];
      expect(play(env, start)).toMatchObject({ index: 3, warn: says('est un fichier, pas un dossier') });
      expect(play(env, [...start, 'rm quarantaine', solution(env)[3]]).index).toBe(4);
    }
  });
  it('what is deleted for good is said, with the way out', () => {
    expect(play('linux', [...solution('linux').slice(0, 3), 'rm .config/autostart/photosync.desktop'])).toMatchObject({ index: 3, warn: says('photos, est supprimé. Cliquez sur « Réinitialiser »') });
    expect(play('linux', [...solution('linux').slice(0, 4), 'rm -r photos', 'cp -r Documents incident.md /media/user/CLE-USB/'])).toMatchObject({ index: 4, warn: says('n\'existe plus, ni sur le PC') });
    expect(play('linux', [...solution('linux').slice(0, 4), 'mv photos Documents incident.md /media/user/CLE-USB/']).index).toBe(5);
  });
  it('a time is written in many ways, and `ps` does not write it for you', () => {
    const noted = (cmd: string) => play('linux', ['nmcli networking off', `${cmd} > incident.md`]).index;
    for (const time of ['14h', '14 h', '14 heures', '14 heures 30', '2 PM', '2:20 pm', '14h20', '14:20']) expect(noted(`echo "teleaide, ${time}"`), time).toBe(2);
    for (const no of ['14 hommes', 'port 5900', 'pid 3120 h']) expect(noted(`echo "teleaide, ${no}"`), no).toBe(1);
    for (const ps of ['ps aux', 'ps -ef', 'ps -e']) expect(noted(`${ps} | grep teleaide`), ps).toBe(1);
  });
  it.each(ALL)('%s — the whole home folder takes the intruder along', (env) => {
    const key = { linux: '/media/user/CLE-USB', macos: '/Volumes/CLE-USB', windows: 'E:\\' }[env];
    const all = env === 'windows' ? `Copy-Item C:\\Users\\user\\* ${key} -Recurse` : `cp -r ~/* ${key}`;
    expect(play(env, [...solution(env).slice(0, 4), all])).toMatchObject({ index: 4, warn: says('`Downloads`') });
    const clean = env === 'windows' ? 'Remove-Item E:\\Downloads, E:\\quarantaine -Recurse' : `rm -r ${key}/Downloads ${key}/quarantaine`;
    expect(play(env, [...solution(env).slice(0, 4), all, clean]).index).toBe(5);
  });
  it('the wrong program is stopped, or the right one too early', () => {
    const [cut, note, stop] = solution('linux');
    expect(play('linux', [cut, note, 'kill 2304'])).toMatchObject({ index: 2, warn: says('un programme à vous') });
    expect(play('linux', [cut, stop, 'ss -tlnp'])).toMatchObject({ index: 1, warn: says('avant de le noter') });
  });
  it.each(ALL)('%s — a quarantine made inside the startup folder', (env) => {
    const steps = {
      linux: ['cd .config/autostart', 'mkdir quarantaine', 'mv teleaide.desktop quarantaine'],
      macos: ['cd Library/LaunchAgents', 'mkdir quarantaine', 'mv com.teleaide.agent.plist quarantaine'],
      windows: ['cd "$env:APPDATA\\Microsoft\\Windows\\Start Menu\\Programs\\Startup"', 'mkdir quarantaine', 'Move-Item teleaide.cmd quarantaine'],
    }[env];
    const start = solution(env).slice(0, 3);
    expect(play(env, [...start, ...steps])).toMatchObject({ index: 3, warn: says('à l\'intérieur du dossier de démarrage') });
    expect(play(env, [...start, ...steps, 'mv quarantaine ~']).index).toBe(4);
  });
  it('a copy that brings nothing', () => {
    expect(play('windows', [...solution('windows').slice(0, 4), 'Copy-Item photos, Documents E:\\'])).toMatchObject({ index: 4, warn: says('Aucun de vos fichiers') });
    expect(play('linux', [...solution('linux').slice(0, 4), 'cp -r photos Documents CLE-USB'])).toMatchObject({ index: 4, warn: says('Aucun de vos fichiers') });
  });
  it('half a copy is not a copy', () => {
    expect(play('linux', [...solution('linux').slice(0, 4), 'cp -r photos /media/user/CLE-USB'])).toMatchObject({ index: 4, warn: says('manque les documents') });
    expect(play('linux', [...solution('linux').slice(0, 4), 'cp photos/mariage.jpg /media/user/CLE-USB'])).toMatchObject({ index: 4, warn: says('pas complète') });
  });
});

/** What two beginners met on 26 December 2026. */
describe('a beginner on the right way is never sent back', () => {
  const STARTUP = { linux: '.config/autostart', macos: 'Library/LaunchAgents', windows: '"AppData\\Roaming\\Microsoft\\Windows\\Start Menu\\Programs\\Startup"' };
  it.each(ALL)('%s — the shown answer works from another folder, and with the folder already made', (env) => {
    const answers = solution(env);
    for (const [step, before] of [[1, ['cd Documents']], [3, ['mkdir quarantaine']], [3, [`cd ${STARTUP[env]}`, 'mkdir ~/quarantaine']], [4, [`cd ${STARTUP[env]}`]]] as Array<[number, string[]]>) {
      const { index, state } = play(env, [...answers.slice(0, step), ...before]);
      expect(index, before.join()).toBe(step);
      expect(recoveryFor(exercise, step, answers[step], env, state), before.join()).toBeNull();
    }
  });
  it.each(ALL)('%s — checking that the network is cut is no failed try', (env) => {
    const answers = solution(env);
    const { state } = play(env, [answers[0]]);
    const checks = env === 'windows' ? ['ping example.com', 'curl https://example.com', 'Resolve-DnsName example.com', 'Get-NetTCPConnection -State Established'] : ['ping -c 1 example.com', 'curl https://example.com', 'dig example.com'];
    for (const command of checks) {
      const { lines, newState } = processCommand(state, command, env);
      expect(attemptKind({ command, answer: answers[1], env, prevState: state, state: newState, lines }), command).toBe('look');
    }
  });
  it('the network back on is said once, then at each action', () => {
    const [cut] = solution('linux');
    expect(play('linux', [cut, 'nmcli networking on', 'ls']).warn).toBeUndefined();
    expect(play('linux', [cut, 'nmcli networking on', 'mkdir quarantaine']).warn).toContain('rallumé');
  });
  it('the time replaced the name', () => {
    expect(play('linux', ['nmcli networking off', 'echo teleaide > incident.md', 'date > incident.md'])).toMatchObject({ index: 1, warn: says('le nom a disparu') });
    expect(play('windows', ['Disable-NetAdapter Wi-Fi', 'echo teleaide > incident.md', 'Get-Date > incident.md'])).toMatchObject({ index: 1, warn: says('le nom a disparu') });
  });
  it.each(ALL)('%s — the renamed file gets its name back with the command given', (env) => {
    const start = solution(env).slice(0, 3);
    const file = { linux: 'teleaide.desktop', macos: 'com.teleaide.agent.plist', windows: 'teleaide.cmd' }[env];
    const lost = [...start, `cd ${STARTUP[env]}`, `mv ${file} quarantaine`];
    const { index, warn } = play(env, lost);
    expect(index).toBe(3);
    const back = /`(mv [^`]+quarantaine[^`]+)`/.exec(warn ?? '')?.[1] ?? '';
    expect(play(env, [...lost, back, 'mkdir ~/quarantaine', `mv ${file} ~/quarantaine`]).index).toBe(4);
    // From the home folder too: that is where the learner goes next.
    expect(play(env, [...lost, 'cd ~', back, 'mkdir quarantaine', solution(env)[3]]).index).toBe(4);
    const atHome = [...start, `cd ${STARTUP[env]}`, `mv ${file} ~/quarantaine`];
    const fromHome = /`(mv [^`]+quarantaine[^`]+)`/.exec(play(env, atHome).warn ?? '')?.[1] ?? '';
    expect(play(env, [...atHome, fromHome, 'mkdir ~/quarantaine', `mv ~/${file} ~/quarantaine`]).index).toBe(4);
  });
  it.each(ALL)('%s — the note is evidence: it leaves the PC too', (env) => {
    const start = solution(env).slice(0, 4);
    const key = { linux: '/media/user/CLE-USB', macos: '/Volumes/CLE-USB', windows: 'E:\\' }[env];
    const folders = env === 'windows' ? 'Copy-Item -Recurse ~\\photos E:\\; Copy-Item -Recurse ~\\Documents E:\\' : `cp -r photos Documents ${key}`;
    expect(play(env, [...start, `cp incident.md ${key}`])).toMatchObject({ index: 4, warn: says('Votre note est sur la clé') });
    expect(play(env, [...start, folders])).toMatchObject({ index: 4, warn: says('Il manque votre note') });
    expect(play(env, [...start, folders, `cp incident.md ${key}`]).index).toBe(5);
  });
  it('one of the learner\'s programs is stopped before the note, or named in it', () => {
    expect(play('macos', [solution('macos')[0], 'kill 2210'])).toMatchObject({ index: 1, warn: says('un programme à vous') });
    const mixed = [solution('macos')[0], 'echo firefox > incident.md', 'echo teleaide >> incident.md'];
    expect(play('macos', mixed)).toMatchObject({ index: 1, warn: says('réécrit toute la note') });
    expect(play('macos', [...mixed, 'echo teleaide > incident.md', 'date >> incident.md']).index).toBe(2);
  });
  it('no scheduled task looks like a second intruder', () => {
    expect(play('linux', ['crontab -l']).shown).toBe('no crontab for user');
  });
  it('Windows: the card of the example, the empty folder, the wrong place', () => {
    expect(play('windows', ['Disable-NetAdapter -Name "Ethernet"'])).toMatchObject({ index: 0, warn: says('Get-NetAdapter') });
    const start = solution('windows').slice(0, 4);
    expect(play('windows', [...start, 'Copy-Item Pictures E:\\ -Recurse'])).toMatchObject({ index: 4, warn: says('est vide') });
    expect(play('windows', [...start, 'cd Downloads', 'Copy-Item photos E:\\ -Recurse'])).toMatchObject({ index: 4, warn: says('cd ~') });
  });
});
