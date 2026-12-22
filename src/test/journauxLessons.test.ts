/**
 * Exercises of « Journaux et détection », replayed like a learner would: other
 * right ways, wrong answers, steps in the wrong order, on the three systems.
 */
import { describe, expect, it } from 'vitest';
import { curriculum, type EnvId, type Exercise } from '@/app/data/curriculum';
import { progressExercise } from '@/app/data/exerciseSteps';
import { ACCESS_LOG, SSH_LOG } from '@/app/data/journauxSetup';
import { LESSON_SOLUTIONS } from '@/app/data/lessonSolutions';
import { createInitialState, processCommand, type TerminalState } from '@/app/data/terminalEngine';

const exerciseOf = (id: string): Exercise => {
  const found = curriculum.find((m) => m.id === 'journaux')?.lessons.find((l) => l.id === id)?.exercise;
  if (!found) throw new Error(id);
  return found;
};
const startOf = (id: string, env: EnvId): TerminalState => exerciseOf(id).setup?.apply(createInitialState(), env) ?? createInitialState();

function show(id: string, env: EnvId, command: string) {
  const { lines, status } = processCommand(startOf(id, env), command, env);
  return { texts: lines.map((l) => l.text), types: lines.map((l) => l.type), status };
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

const solution = (id: string, env: EnvId): string[] => {
  const s = LESSON_SOLUTIONS[`journaux/${id}`] as Partial<Record<EnvId | 'all', string[]>>;
  return s[env] ?? s.all ?? [];
};
const ALL: EnvId[] = ['linux', 'macos', 'windows'];

describe('lire-un-journal', () => {
  const ID = 'lire-un-journal';
  it('accepts other ways to the same lines', () => {
    expect(play(ID, 'linux', ['sudo journalctl --lines=5']).index).toBe(1);
    expect(play(ID, 'linux', ['sudo journalctl | tail -n 5']).index).toBe(1);
    expect(play(ID, 'linux', ['sudo journalctl -n 5', 'sudo journalctl | grep sshd', 'sudo journalctl -p 3']).index).toBe(3);
    expect(play(ID, 'macos', ['tail -5 journaux/serveur.log', 'cat journaux/serveur.log | grep "sshd"', 'grep -i "failed to start" journaux/serveur.log']).index).toBe(3);
  });
  it('refuses too many, too few, or typed lines', () => {
    expect(play(ID, 'linux', ['sudo journalctl']).index).toBe(0);
    expect(play(ID, 'linux', ['sudo journalctl -n 4']).index).toBe(0);
    expect(play(ID, 'linux', ['sudo journalctl | head -n 5']).index).toBe(0);
    expect(play(ID, 'windows', ['Get-WinEvent -LogName System']).index).toBe(0);
    expect(play(ID, 'windows', ['Get-WinEvent -LogName Security -MaxEvents 5']).index).toBe(0);
  });
  it('lives on the day of the lesson, and reads another date format', () => {
    expect(show(ID, 'linux', 'sudo journalctl --since "1 hour ago"').texts.at(-1)).toContain('New session 42');
    expect(play(ID, 'linux', ['sudo journalctl -n 5 -o short-iso']).index).toBe(1);
    expect(play(ID, 'linux', ['sudo journalctl -n 5 > a.txt']).warn).toBeUndefined();
  });
  it('says what to do without administrator rights, and with too low a level', () => {
    expect(play(ID, 'linux', ['journalctl -n 5']).warn).toContain('droits d\'administrateur');
    expect(play(ID, 'linux', ['sudo journalctl -n 5', 'sudo journalctl -u ssh', 'sudo journalctl -p warning'])).toMatchObject({ index: 2, warn: expect.stringContaining('warning') });
  });
});

describe('connexions', () => {
  const ID = 'connexions';
  it('keeps the proof whatever the way to the file', () => {
    expect(play(ID, 'linux', ['who', 'last | grep deploy', 'last | grep deploy > preuves.txt']).index).toBe(3);
    expect(play(ID, 'macos', ['who', 'last deploy', 'last deploy | tee preuves.txt']).index).toBe(3);
  });
  it('guides from the whole history to one account, and from the table to the list', () => {
    expect(play(ID, 'linux', ['who', 'last'])).toMatchObject({ index: 1, warn: expect.stringContaining('tous les comptes') });
    expect(play(ID, 'windows', ['query user', "Get-WinEvent -FilterHashtable @{ LogName='Security'; Id=4624 }"])).toMatchObject({ index: 1, warn: expect.stringContaining('liste') });
  });
  it('refuses a proof of something else', () => {
    expect(play(ID, 'linux', ['who', 'last deploy', 'date > preuves.txt'])).toMatchObject({ index: 2, warn: expect.stringContaining('historique') });
    for (const fake of ['echo "deploy 203.0.113.66" > preuves.txt', 'who > preuves.txt']) expect(play(ID, 'linux', ['who', 'last deploy', fake]).index).toBe(2);
    expect(play(ID, 'linux', ['who', 'last user']).warn).toContain('pas le bon');
  });
});

describe('force-brute', () => {
  const ID = 'force-brute';
  it('accepts other ways to count and to rank', () => {
    expect(play(ID, 'linux', ['grep "Failed" journaux/ssh.log | wc -l']).index).toBe(1);
    expect(play(ID, 'linux', [solution(ID, 'linux')[0], 'grep Failed journaux/ssh.log | grep -oE "[0-9]+\\.[0-9]+\\.[0-9]+\\.[0-9]+" | sort | uniq -c | sort -nr']).index).toBe(2);
    expect(play(ID, 'windows', ['Select-String "Failed" journaux/ssh.log | Measure-Object']).index).toBe(1);
    for (const count of ['grep -c "Failed password" journaux/*', 'grep -rc "Failed password" journaux', 'grep -o "Failed password" journaux/ssh.log | sort | uniq -c']) expect(play(ID, 'linux', [count]).index, count).toBe(1);
    expect(play(ID, 'linux', ['grep Failed journaux/ssh.log > f.txt', 'wc -l f.txt']).index).toBe(1);
    expect(play(ID, 'windows', [solution(ID, 'windows')[0], "Select-String \"Failed password\" journaux/ssh.log | % { $_.Line.Split(' ')[-4] } | group | sort Count -Descending"]).index).toBe(2);
  });
  it('tells a ranking cut short from a ranking that is missing', () => {
    const [count, rank] = solution(ID, 'linux');
    expect(play(ID, 'linux', [count, `${rank} | head -n 1`])).toMatchObject({ index: 1, warn: expect.stringContaining('manque des adresses') });
  });
  it('refuses a wrong count, a wrong order, and too many lines', () => {
    const [count, rank] = solution(ID, 'linux');
    expect(play(ID, 'linux', ['grep -c ssh journaux/ssh.log']).index).toBe(0);
    expect(play(ID, 'linux', ['echo 22']).index).toBe(0);
    expect(play(ID, 'linux', ['grep "Failed password" journaux/ssh.log'])).toMatchObject({ index: 0, warn: expect.stringContaining('compter') });
    expect(play(ID, 'linux', [count, rank.replace(' | sort -rn', '')])).toMatchObject({ index: 1, warn: expect.stringContaining('classement') });
    expect(play(ID, 'linux', [count, rank, 'grep 203.0.113.66 journaux/ssh.log'])).toMatchObject({ index: 2, warn: expect.stringContaining('deux filtres') });
  });
  it('sends back to the start when the log is lost', () => {
    expect(play(ID, 'linux', ['rm journaux/ssh.log'])).toMatchObject({ index: 0, warn: expect.stringContaining('Réinitialiser') });
  });
});

describe('journal-web', () => {
  const ID = 'journal-web';
  it('guides towards the pages really sent, then towards every visitor', () => {
    const [rank, sent] = solution(ID, 'linux');
    expect(play(ID, 'linux', [rank, 'grep 203.0.113.66 journaux/access.log'])).toMatchObject({ index: 1, warn: expect.stringContaining('404') });
    expect(play(ID, 'linux', [rank, 'grep \'" 200 \' journaux/access.log'])).toMatchObject({ index: 1, warn: expect.stringContaining('visiteurs') });
    expect(play(ID, 'linux', [rank, sent, 'grep site.sql journaux/access.log | grep 203.0.113.66'])).toMatchObject({ index: 2, warn: expect.stringContaining('tout le monde') });
  });
  it('takes a path as a pattern in PowerShell', () => {
    expect(show(ID, 'windows', 'Get-Content journaux/access.log | Select-String "/backup/site.sql"').texts.filter(Boolean)).toHaveLength(2);
  });
  it('is right that the dump also left the day before', () => {
    const taken = ACCESS_LOG.split('\n').filter((l) => l.includes('/backup/site.sql'));
    expect(taken.map((l) => l.split(' ')[0])).toEqual(['198.51.100.23', '203.0.113.66']);
  });
});

describe('mission-enquete', () => {
  const ID = 'mission-enquete';
  it('accepts the three facts at once, in any order, then the seals', () => {
    expect(play(ID, 'linux', ['echo "03:47 claire 198.51.100.140" > incident.md', 'cd journaux', 'sha256sum ssh.log access.log > ../empreintes.txt']).index).toBe(4);
    expect(play(ID, 'linux', ['sha256sum journaux/* > empreintes.txt', 'echo "198.51.100.140 claire 3h47" > incident.md', 'cat incident.md']).index).toBe(4);
  });
  it('explains the wrong suspects', () => {
    expect(play(ID, 'linux', ['echo 192.0.2.200 > incident.md'])).toMatchObject({ index: 0, warn: expect.stringContaining('bruit') });
    expect(play(ID, 'linux', ['echo 192.168.1.44 > incident.md'])).toMatchObject({ index: 0, warn: expect.stringContaining('interne') });
  });
  it('sees a wiped note, a failed time and a missing seal', () => {
    const [who, account, time] = solution(ID, 'linux');
    expect(play(ID, 'linux', [who, 'echo claire > incident.md']).warn).toContain('`>` remplace');
    expect(play(ID, 'linux', [who, 'echo "Compte : claire, vers trois heures" > incident.md', 'echo 03:47 >> incident.md'])).toMatchObject({ index: 1, warn: expect.stringContaining('n\'est plus') });
    expect(play(ID, 'linux', [who, account, time, `echo 198.51.100.140 > incident.md`, 'sha256sum journaux/* > empreintes.txt'])).toMatchObject({ index: 3, warn: expect.stringContaining('n\'est plus') });
    expect(play(ID, 'linux', [who, account, 'echo 03:46 >> incident.md'])).toMatchObject({ index: 2, warn: expect.stringContaining('échec') });
    expect(play(ID, 'linux', [who, account, time, 'sha256sum journaux/ssh.log > empreintes.txt'])).toMatchObject({ index: 3, warn: expect.stringContaining('autre journal') });
  });
  it('refuses a copy of the log, and finds a file written in the wrong folder', () => {
    for (const copy of ['cp journaux/ssh.log incident.md', 'cat journaux/* > incident.md', 'grep Accepted journaux/ssh.log > incident.md']) {
      expect(play(ID, 'linux', [copy]), copy).toMatchObject({ index: 0, warn: expect.stringContaining('copie du journal') });
    }
    expect(play(ID, 'linux', ['cd journaux', 'echo 198.51.100.140 > incident.md'])).toMatchObject({ index: 0, warn: expect.stringContaining('dossier personnel') });
    expect(play(ID, 'linux', ['echo "198.51.100.140 est entré, 192.0.2.200 a seulement insisté" > incident.md']).index).toBe(1);
  });
  it('never prints the answer of an exercise in the instructions or the hints', () => {
    const text = JSON.stringify(exerciseOf(ID).steps) + exerciseOf(ID).instruction + exerciseOf(ID).hint;
    for (const answer of ['198.51.100.140', 'claire', '03:47']) expect(text).not.toContain(answer);
  });
});

describe('every exercise ends on every system, and not before its last command', () => {
  for (const id of ['lire-un-journal', 'connexions', 'force-brute', 'journal-web', 'mission-enquete']) {
    it.each(ALL)(`${id} [%s]`, (env) => {
      const steps = exerciseOf(id).steps?.length;
      const cmds = solution(id, env);
      expect(play(id, env, cmds).index).toBe(steps);
      expect(play(id, env, cmds.slice(0, -1)).index).toBeLessThan(steps ?? 0);
    });
  }
});

describe('the PowerShell pieces the module needs', () => {
  it('takes one word of each line, from the start or from the end', () => {
    const first = show('force-brute', 'windows', "Get-Content journaux/ssh.log -Tail 1 | ForEach-Object { ($_ -split ' ')[8] }");
    expect(first.texts).toEqual([SSH_LOG.trim().split('\n').at(-1)?.split(' ')[8]]);
    expect(show('force-brute', 'windows', "Get-Content journaux/ssh.log -Tail 1 | % { $_.Split(' ')[-1] }").texts).toEqual([SSH_LOG.trim().split('\n').at(-1)?.split(' ').at(-1)]);
  });
  it('still shows a page through less, everywhere', () => {
    expect(show('force-brute', 'linux', 'cat journaux/ssh.log | less').texts).toHaveLength(24);
    expect(show('force-brute', 'windows', 'cat journaux/ssh.log | less').texts).toHaveLength(24);
  });
  it('ignores case with -split, not with .Split()', () => {
    expect(show('force-brute', 'windows', "echo aXbxc | % { ($_ -split 'x')[1] }").texts).toEqual(['b']);
    expect(show('force-brute', 'windows', "echo aXbxc | % { $_.Split('x')[1] }").texts).toEqual(['c']);
  });
  it('lists only the properties asked for, and cuts a long group at four', () => {
    const list = show('connexions', 'windows', "Get-WinEvent -FilterHashtable @{ LogName='Security'; Id=4625 } -MaxEvents 1 | Format-List Id, TimeCreated").texts;
    expect(list.filter(Boolean)).toEqual(['Id          : 4625', 'TimeCreated : 12/14/2026 2:30:28 AM']);
    expect(show('journal-web', 'windows', "cat journaux/access.log | % { ($_ -split ' ')[8] } | group").texts.join()).toContain('{200, 200, 200, 200…}');
  });
  it('says what it cannot do instead of running a script block', () => {
    const { texts } = show('force-brute', 'windows', 'Get-Content journaux/ssh.log | ForEach-Object { Remove-Item $_ }');
    expect(texts).toEqual([expect.stringContaining('Ici, ForEach-Object sait seulement')]);
  });
  it('lays out events like PowerShell 7 does', () => {
    const { texts } = show('connexions', 'windows', "Get-WinEvent -FilterHashtable @{ LogName='Security'; Id=4625 } -MaxEvents 1 | Format-List");
    expect(texts.join('\n')).toContain('Message      : An account failed to log on.\n\n               Logon Type:              10');
  });
});
