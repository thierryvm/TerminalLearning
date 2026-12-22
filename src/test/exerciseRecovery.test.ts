/** Lost in another directory, or a file gone: the terminal says how to get back (exerciseRecovery.ts). */
import { describe, it, expect } from 'vitest';
import { curriculum, getLessonById, type EnvId } from '../app/data/curriculum';
import { recoveryFor } from '../app/data/exerciseRecovery';
import { exerciseSteps, progressExercise } from '../app/data/exerciseSteps';
import { stripComment } from '../app/data/commands/shellSyntax';
import { stepAnswer } from '../app/data/lessonSolutions';
import { createInitialState, processCommand } from '../app/data/terminalEngine';

const after = (key: string, env: EnvId, commands: string[]) => {
  const [moduleId, lessonId] = key.split('/');
  const exercise = getLessonById(moduleId, lessonId)!.exercise!;
  const state = commands.reduce((s, c) => processCommand(s, c, env).newState, exercise.setup?.apply(createInitialState(env), env) ?? createInitialState(env));
  return recoveryFor(exercise, 0, stepAnswer(key, env, 0)!, env, state);
};

describe('recoveryFor', () => {
  it.each<[string, EnvId, string[], ReturnType<typeof recoveryFor>]>([
    ['navigation/cd', 'linux', [], null],
    ['navigation/cd', 'linux', ['cd Downloads'], { cd: 'cd ~' }],
    ['fichiers/cp', 'linux', ['cd Documents'], { cd: 'cd ~' }],
    ['fichiers/cp', 'windows', ['cd Documents'], { cd: 'cd ~' }],
    ['fichiers/mv', 'linux', ['mv Documents/rapport.md rapport-final.md'], 'reset'],
    ['fichiers/mkdir', 'linux', ['touch test'], 'reset'],
    ['fichiers/rm', 'linux', ['rm Documents/*'], 'reset'],
  ])('%s [%s] after %j', (key, env, commands, expected) => {
    expect(after(key, env, commands)).toEqual(expected);
  });

  it('never sends away a learner who follows the lesson: the shown answer works at every step', () => {
    const wrong: string[] = [];
    for (const mod of curriculum) for (const lesson of mod.lessons) for (const env of ['linux', 'macos', 'windows'] as const) {
      const { exercise } = lesson;
      if (!exercise) continue;
      let state = exercise.setup?.apply(createInitialState(env), env) ?? createInitialState(env);
      let step = 0;
      while (step < exerciseSteps(exercise).length) {
        const answer = stepAnswer(`${mod.id}/${lesson.id}`, env, step);
        const recovery = answer === undefined ? 'no answer' : recoveryFor(exercise, step, answer, env, state);
        if (recovery || answer === undefined) { wrong.push(`${mod.id}/${lesson.id} ${env} ${step + 1}: ${answer} ${JSON.stringify(recovery)}`); break; }
        const { lines, newState } = processCommand(state, answer, env);
        step = progressExercise(exercise, step, { command: stripComment(answer, env), env, state: newState, prevState: state, lines }).index;
        state = newState;
      }
    }
    expect(wrong).toEqual([]);
  });
});
