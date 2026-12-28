import { describe, expect, it } from 'vitest';
import { curriculum } from '@/app/data/curriculum';
import { progressExercise } from '@/app/data/exerciseSteps';
import { messyDownloads } from '@/app/data/lessonSetup';
import { createInitialState, processCommand, type TerminalState } from '@/app/data/terminalEngine';

const exerciseOf = (id: string) => curriculum.flatMap((m) => m.lessons).find((l) => l.id === id)!.exercise!;
const ENVS = ['linux', 'macos', 'windows'] as const;

/** Types the commands one after the other and returns what the lesson says after the last one. */
function play(id: string, env: (typeof ENVS)[number], commands: string[]): { index: number; advice: string; state: TerminalState } {
  const exercise = exerciseOf(id);
  let state = exercise.setup?.apply(createInitialState(env), env) ?? createInitialState(env);
  let index = 0;
  let advice = '';
  for (const command of commands) {
    const prevState = state;
    const { lines, newState } = processCommand(prevState, command, env);
    state = newState;
    const progress = progressExercise(exercise, index, { command, env, state, prevState, lines });
    index = progress.index;
    advice = progress.messages.map((m) => m.text).join('\n');
  }
  return { index, advice, state };
}

describe.each(ENVS)('mistakes found by the beginner runs (%s)', (env) => {
  const sorted = ['mkdir Downloads/factures Downloads/photos', 'mv Downloads/*.pdf Downloads/factures', 'mv Downloads/*.jpg Downloads/photos', 'cd Downloads'];

  it('says where a file renamed by mistake went, and lets the mission go on', () => {
    const lost = play('mission-fichiers', env, [...sorted, 'mv notes-reunion.txt Documents']);
    expect(lost.advice).toContain('`Downloads/Documents`');
    expect(lost.advice).not.toContain('a disparu');
    const repaired = play('mission-fichiers', env, [...sorted, 'mv notes-reunion.txt Documents', 'mv Documents notes-reunion.txt', 'mv notes-reunion.txt ../Documents']);
    expect(repaired.index).toBe(4);
  });

  it('still says a deleted file is gone', () => {
    expect(play('mission-fichiers', env, [...sorted, 'rm notes-reunion.txt']).advice).toContain('a disparu');
  });

  it('never asks to delete a system folder', () => {
    const exercise = exerciseOf('arborescence');
    const start = exercise.setup!.apply(createInitialState(env), env);
    const last = exercise.steps![exercise.steps!.length - 1];
    expect(last.instruction).toContain('temporaire');
    expect(last.instruction).not.toContain('Downloads');
    expect(processCommand(start, 'cd temporaire', env).newState.cwd).toContain('temporaire');
  });
});

describe('the files of mission-fichiers', () => {
  it('each hold something different, so that a renamed one can be told apart', () => {
    const state = messyDownloads.apply(createInitialState('linux'), 'linux');
    const listed = processCommand(state, 'cat Downloads/*', 'linux').lines.map((l) => l.text);
    expect(new Set(listed).size).toBe(listed.length);
  });
});
