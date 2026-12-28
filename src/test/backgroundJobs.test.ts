/**
 * Background tasks in the practice terminal (commands/jobs.ts, commands/psJobs.ts).
 * The expected lines were read on real shells on 28 December 2026: bash 5.2 and
 * zsh 5.9 in a pseudo-terminal, PowerShell 7.7. Only the process numbers differ.
 */
import { describe, expect, it } from 'vitest';
import { createInitialState, processCommand, type TerminalState } from '../app/data/terminalEngine';
import type { TerminalEnv } from '../app/data/commands/types';
import type { Exercise } from '../app/data/curriculum';
import { foregroundOf, jobsOf, MAX_JOBS } from '../app/data/commands/jobs';
import { processesOf } from '../app/data/commands/processes';
import { replayExercise } from '../lib/verify/replayExercise';

/** Types the lines one after the other: what the last one printed, and the state it left. */
function play(env: TerminalEnv, ...typed: string[]): { state: TerminalState; said: string[]; types: string[]; status?: number } {
  let state = createInitialState(env);
  let out = processCommand(state, '', env);
  for (const line of typed) {
    out = processCommand(state, line, env);
    state = out.newState;
  }
  return { state, said: out.lines.map((l) => l.text), types: out.lines.map((l) => l.type), status: out.status };
}

const names = (state: TerminalState) => processesOf(state).map((p) => p.name);

describe('bash: tasks in the background', () => {
  it('gives the task its number and its process, and the prompt back', () => {
    const { said, state } = play('linux', 'sleep 600 &');
    expect(said).toEqual(['[1] 4101']);
    expect(names(state)).toContain('sleep');
    expect(foregroundOf(state)).toBeUndefined();
  });

  it('lists the tasks, the current one marked +, the one before -', () => {
    expect(play('linux', 'jobs').said).toEqual([]);
    expect(play('linux', 'sleep 600 &', 'sleep 700 &', 'sleep 800 > /dev/null 2>&1 &', 'jobs').said).toEqual([
      '[1]   Running                 sleep 600 &',
      '[2]-  Running                 sleep 700 &',
      '[3]+  Running                 sleep 800 > /dev/null 2>&1 &',
    ]);
  });

  it('stops a task by its number, and says so after the next line', () => {
    expect(play('linux', 'sleep 600 &', 'kill %1').said).toEqual([]);
    const after = play('linux', 'sleep 600 &', 'kill %1', '');
    expect(after.said).toEqual(['[1]+  Terminated              sleep 600']);
    expect(names(after.state)).not.toContain('sleep');
    expect(play('linux', 'sleep 600 &', 'kill %1', '', 'jobs').said).toEqual([]);
  });

  it('says that a task is over, then forgets it', () => {
    expect(play('linux', 'sleep 1 &', 'echo salut').said).toEqual(['salut', '[1]+  Done                    sleep 1']);
    expect(play('linux', 'ls /nope &', 'echo y').said).toEqual(['y', '[1]+  Exit 2                  ls /nope']);
  });

  it('refuses a task that does not exist', () => {
    expect(play('linux', 'kill %1').said).toEqual(['bash: kill: %1: no such job']);
    expect(play('linux', 'fg').said).toEqual(['bash: fg: current: no such job']);
    expect(play('linux', 'bg %4').said).toEqual(['bash: bg: %4: no such job']);
  });

  it('gives the number of the last task in $!', () => {
    expect(play('linux', 'echo "[$!]"').said).toEqual(['[]']);
    expect(play('linux', 'sleep 600 &', 'echo $!').said).toEqual(['4101']);
  });

  it('runs what follows a pause in the task, in its own shell', () => {
    const ended = play('linux', 'sleep 8 && echo fini > fin.txt &', '', '', '');
    expect(play('linux', 'sleep 8 && echo fini > fin.txt &', 'ls fin.txt').types).toEqual(['error']);
    expect(ended.state.root).not.toEqual(createInitialState('linux').root);
    // `cd` in a task does not move the terminal.
    expect(play('linux', 'cd Documents &').state.cwd).toEqual(createInitialState('linux').cwd);
  });
});

describe('a command that holds the terminal', () => {
  const HELD = "(Le terminal est occupé par « sleep 600 ». Ctrl+C l'arrête, Ctrl+Z la suspend.)";

  it('takes every line for nothing until Ctrl+C', () => {
    expect(play('linux', 'sleep 600').said).toEqual([HELD]);
    expect(play('linux', 'sleep 600', 'ls').said).toEqual([HELD]);
    const freed = play('linux', 'sleep 600', '^C');
    expect(freed.said).toEqual(['^C']);
    expect(freed.status).toBe(130);
    expect(names(freed.state)).not.toContain('sleep');
    expect(play('linux', 'sleep 600', '^C', 'jobs').said).toEqual([]);
  });

  it('suspends it with Ctrl+Z, then lets it move on with bg', () => {
    expect(play('linux', 'sleep 600', '^Z').said).toEqual(['^Z', '[1]+  Stopped                 sleep 600']);
    expect(play('linux', 'sleep 600', '^Z', 'bg').said).toEqual(['[1]+ sleep 600 &']);
    expect(play('linux', 'sleep 600', '^Z', 'bg', 'jobs').said).toEqual(['[1]+  Running                 sleep 600 &']);
  });

  it('brings a task back with fg', () => {
    expect(play('linux', 'sleep 600 &', 'fg %1').said).toEqual(['sleep 600', HELD]);
    expect(play('linux', 'sleep 600 &', 'fg %1', '^C', 'jobs').said).toEqual([]);
  });

  it('has no Ctrl+Z in PowerShell', () => {
    const { said, state } = play('windows', 'Start-Sleep 600', '^Z');
    expect(said).toEqual(["(Le terminal est occupé par « Start-Sleep 600 ». Ctrl+C l'arrête.)"]);
    expect(foregroundOf(state)).toBeDefined();
    expect(foregroundOf(play('windows', 'Start-Sleep 600', '^C').state)).toBeUndefined();
  });

  it('does not hold the terminal for a short pause', () => {
    expect(play('linux', 'sleep 3 && echo fini').said).toEqual(['fini']);
  });
});

describe('zsh writes the same things its own way', () => {
  it('jobs, kill, suspend, continue', () => {
    expect(play('macos', 'sleep 600 &', 'jobs').said).toEqual(['[1]  + running    sleep 600']);
    expect(play('macos', 'sleep 600 &', 'kill %1').said).toEqual(['[1]  + terminated  sleep 600']);
    expect(play('macos', 'sleep 600', '^Z').said).toEqual(['^Z', 'zsh: suspended  sleep 600']);
    expect(play('macos', 'sleep 600', '^Z', 'bg').said).toEqual(['[1]  + continued  sleep 600']);
    expect(play('macos', 'echo $!').said).toEqual(['0']);
  });
});

describe('PowerShell jobs', () => {
  const row = (said: string[]) => said.filter((t) => /^\d/.test(t)).map((t) => t.split(/\s+/).slice(0, 5).join(' '));

  it('starts, lists, stops and removes a job', () => {
    expect(play('windows', 'Get-Job').said).toEqual([]);
    expect(row(play('windows', 'Start-Job { Start-Sleep 600 }').said)).toEqual(['1 Job1 BackgroundJob Running True']);
    const start = 'Start-Job { Start-Sleep 600 }';
    expect(row(play('windows', start, 'Stop-Job -Id 1', 'Get-Job').said)).toEqual(['1 Job1 BackgroundJob Stopped False']);
    expect(play('windows', start, 'Stop-Job -Id 1', 'Remove-Job -Id 1', 'Get-Job').said).toEqual([]);
    expect(play('windows', start, 'Remove-Job 1').said[0]).toMatch(/^Remove-Job: The command cannot remove the job with the job ID 1 because the job is not finished\./);
  });

  it('gives the numbers 1, 3, 5: each job has a child', () => {
    expect(row(play('windows', 'Start-Job { Start-Sleep 600 }', 'Start-Job -Name copie { Start-Sleep 600 }', 'Get-Job').said)).toEqual([
      '1 Job1 BackgroundJob Running True', '3 copie BackgroundJob Running True',
    ]);
  });

  it('gives what the job wrote once, by its number or by the variable that keeps it', () => {
    const start = '$j = Start-Job { Start-Sleep 1; "fini" }';
    expect(play('windows', start).said).toEqual([]);
    expect(play('windows', start, '', 'Receive-Job $j').said).toEqual(['fini']);
    expect(play('windows', start, '', 'Receive-Job -Id 1', 'Receive-Job -Id 1').said).toEqual([]);
    expect(play('windows', start, 'Receive-Job $j -Wait').said).toEqual(['fini']);
  });
});

describe('what an & is not', () => {
  it.each([
    ['echo "a & b"', ['a & b']],
    ["echo 'a & b'", ['a & b']],
    ['echo a \\& b', ['a & b']],
    ['echo a && echo b', ['a', 'b']],
    ['ls nope 2>&1 | wc -l', ['1']],
    ['ls nope |& wc -l', ['1']],
    ['echo a &> sortie.txt', []],
  ])('%s', (line, said) => {
    const r = play('linux', line);
    expect(r.said.map((t) => t.trim())).toEqual(said);
    expect(jobsOf(r.state).list).toEqual([]);
  });

  it('cuts an address typed without quotes, as a real shell does', () => {
    expect(play('linux', 'curl https://example.com/?a=1&b=2').said[0]).toBe('[1] 4101');
  });

  it('keeps the PowerShell call operator', () => {
    expect(jobsOf(play('windows', '& "Get-Location"').state).list).toEqual([]);
  });
});

describe('limits: the server replays these lines', () => {
  it('stops at a number of tasks', () => {
    const { said, state } = play('linux', ...Array.from({ length: MAX_JOBS + 5 }, () => 'sleep 600 &'));
    expect(jobsOf(state).list).toHaveLength(MAX_JOBS);
    expect(said[0]).toMatch(/s'arrête à 20 tâches/);
    const ps = play('windows', ...Array.from({ length: MAX_JOBS + 5 }, () => 'Start-Job { Start-Sleep 600 }'));
    expect(ps.said[0]).toMatch(/s'arrête à 20 tâches/);
  });

  it('does not start a task from a task without end', () => {
    const before = Date.now();
    play('linux', 'f() { sleep 1 & f; }', 'f &', '', '');
    play('linux', 'for i in $(seq 1 500); do sleep 600 & done');
    expect(Date.now() - before).toBeLessThan(3000);
  });
});

describe('the server plays Ctrl+C, Ctrl+Z and Enter like the page', () => {
  const exercise = (check: (state: TerminalState, command: string) => boolean): Exercise => ({
    instruction: '', hint: '', successMessage: '',
    steps: [{ instruction: '', hint: '', check: ({ state, command }) => check(state, command) }],
  });
  const freed = exercise((state, command) => command === 'pwd' && !foregroundOf(state) && !names(state).includes('sleep'));

  it('frees the terminal', () => {
    expect(replayExercise(freed, 'linux', ['sleep 600', 'pwd'])).toMatchObject({ ok: false });
    expect(replayExercise(freed, 'linux', ['sleep 600', '^C', 'pwd'])).toMatchObject({ ok: true, completedAt: 2 });
  });

  it('gives Enter alone its time, and judges nothing on it', () => {
    expect(replayExercise(freed, 'linux', ['sleep 12 &', 'pwd'])).toMatchObject({ ok: false });
    expect(replayExercise(freed, 'linux', ['sleep 12 &', '', '', '', 'pwd'])).toMatchObject({ ok: true, completedAt: 4 });
    expect(replayExercise(exercise(() => true), 'linux', ['', ''])).toMatchObject({ ok: false });
  });
});
