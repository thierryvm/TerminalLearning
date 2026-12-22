import { describe, expect, it } from 'vitest';
import { getLessonById, type EnvId } from '../app/data/curriculum';
import { exerciseSteps, progressExercise } from '../app/data/exerciseSteps';
import { stripComment } from '../app/data/commands/shellSyntax';
import { createInitialState, processCommand } from '../app/data/terminalEngine';

function run(env: EnvId, commands: string[]) {
  let state = createInitialState(env);
  let text = '';
  for (const command of commands) {
    const result = processCommand(state, command, env);
    state = result.newState;
    text = result.lines.map((l) => l.text).join('\n');
  }
  return { state, text };
}

function play(key: string, env: EnvId, commands: string[]) {
  const [moduleId, lessonId] = key.split('/');
  const exercise = getLessonById(moduleId, lessonId)!.exercise!;
  let state = exercise.setup?.apply(createInitialState(env), env) ?? createInitialState(env);
  let step = 0;
  let said = '';
  let text = '';
  for (const command of commands) {
    const { lines, newState } = processCommand(state, command, env);
    const result = progressExercise(exercise, step, { command: stripComment(command, env), env, state: newState, prevState: state, lines });
    step = result.index;
    state = newState;
    said = result.messages.map((m) => m.text).join('\n');
    text = lines.map((l) => l.text).join('\n');
  }
  return { step, total: exerciseSteps(exercise).length, said, text };
}

describe('journal and comparison answers that were too easy', () => {
  it('refuses a ranking that mixes addresses with times and ports', () => {
    const result = play('journaux/force-brute', 'linux', [
      'grep -c "Failed password" journaux/ssh.log',
      'grep "Failed password" journaux/ssh.log | grep -oE "[0-9.]+" | sort | uniq -c | sort -rn',
    ]);
    expect(result.step).toBe(1);
    expect(result.said).toContain('mélange');
  });

  it('refuses a report that lists every address, account and time', () => {
    const result = play('journaux/mission-enquete', 'linux', ['echo "192.0.2.200 198.51.100.140 192.168.1.44" > incident.md']);
    expect(result.step).toBe(0);
    expect(result.said).toContain('tranche');
  });

  it.each<[EnvId, string]>([
    ['linux', 'diff config-apres.txt config-avant.txt'],
    ['windows', 'Compare-Object (Get-Content config-apres.txt) (Get-Content config-avant.txt)'],
  ])('refuses a backwards comparison (%s)', (env, command) => {
    const result = play('lecture/diff', env, ['cd Documents', command]);
    expect(result.step).toBe(0);
    expect(result.said).toContain('envers');
  });
});

describe('honest reports still pass', () => {
  it.each([
    'echo "198.51.100.140 (pas 192.0.2.200 ni 192.168.1.44), compte claire, pas root ni admin, à 03:47, pas 01:05 ni 08:30" > incident.md',
    'echo "Accepted password for user claire from 198.51.100.140 at 03:47, root failed" > incident.md',
  ])('%s', (command) => {
    expect(play('journaux/mission-enquete', 'linux', [command, command, command]).step).toBe(3);
  });

  it('refuses the three bare lists', () => {
    const notes = ['echo 198.51.100.140 > incident.md', 'echo "root admin claire user" >> incident.md'];
    expect(play('journaux/mission-enquete', 'linux', notes).step).toBe(1);
  });
});

describe('the PowerShell script step', () => {
  it('asks for bash, and says why', () => {
    const direct = play('variables/scripts', 'windows', ['cd projets', './script.sh']);
    expect(direct.step).toBe(1);
    expect(direct.said).toContain('bash');
    expect(play('variables/scripts', 'windows', ['cd projets', 'bash script.sh']).step).toBe(2);
    expect(play('variables/scripts', 'linux', ['cd projets', './script.sh']).step).toBe(2);
  });
});

describe('the terminal matches what the lessons say', () => {
  it('sends as many pings as asked', () => {
    expect(run('linux', ['ping -c 4 example.com']).text).toContain('4 packets transmitted');
    expect(run('windows', ['ping -n 2 example.com']).text).toContain('Sent = 2');
    expect(run('windows', ['ping -t example.com']).text).toContain('Ctrl+C');
    expect(run('linux', ['ping -c 500 example.com']).text).toContain('10 packets transmitted');
  });

  it('has help for the network commands and git', () => {
    for (const name of ['ping', 'curl', 'wget', 'nslookup', 'dig', 'ssh', 'scp', 'git']) {
      expect(run('linux', [`man ${name}`]).text, name).not.toContain('pas de page');
    }
  });

  it('shuts the owner out after chmod 000', () => {
    expect(run('linux', ['chmod 000 Documents/notes.txt', 'cat Documents/notes.txt']).text).toContain('Permission denied');
  });

  it('empties a file redirected onto itself, as the shell does', () => {
    expect(run('linux', ['grep -v a Documents/notes.txt > Documents/notes.txt', 'cat Documents/notes.txt']).text).toBe('');
    expect(run('linux', ['echo plus >> Documents/notes.txt', 'cat Documents/notes.txt']).text).toContain('plus');
  });

  it('keeps a file rewritten from its own content', () => {
    expect(run('linux', ['cd Documents', 'echo "$(cat notes.txt)" > notes.txt', 'cat notes.txt']).text).toContain('Mes notes');
  });

  it('does not leave a broken terminal after `sudo rm -rf /*`', () => {
    const { state, text } = run('linux', ['sudo rm -rf /*']);
    expect(text).toContain('effacerait tout le système');
    expect(state.root).toEqual(createInitialState('linux').root);
  });

  it('knows the kernel and the groups', () => {
    expect(run('linux', ['uname -r']).text).toBe('6.8.0-49-generic');
    expect(run('linux', ['uname -rs']).text).toBe('Linux 6.8.0-49-generic');
    expect(run('linux', ['groups']).text).toContain('sudo');
  });

  it('keeps /etc/shadow from a simple account in the reconnaissance lesson', () => {
    expect(play('securite-offensive/reconnaissance', 'linux', ['cat /etc/shadow']).text).toContain('Permission denied');
    expect(play('securite-offensive/reconnaissance', 'linux', ['sudo cat /etc/shadow']).text).toContain('root:*:');
  });
});
