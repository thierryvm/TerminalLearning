/** The first lesson: find a command nobody gives (screenshot @thierry, 22/12/2026). */
import { describe, expect, it } from 'vitest';
import { curriculum, type EnvId } from '@/app/data/curriculum';
import { progressExercise } from '@/app/data/exerciseSteps';
import { createInitialState, processCommand } from '@/app/data/terminalEngine';

const exercise = curriculum[0].lessons.find((l) => l.id === 'orientation')!.exercise!;

function play(env: EnvId, commands: string[]) {
  let state = createInitialState();
  let index = 0;
  let warn = '';
  for (const command of commands) {
    const { lines, newState } = processCommand(state, command, env);
    const ctx = { command, env, lines, state: newState, prevState: state };
    state = newState;
    index = progressExercise(exercise, index, ctx).index;
    warn = exercise.steps?.[index]?.warn?.(ctx) ?? '';
  }
  return { index, warn };
}

describe('navigation/orientation', () => {
  it.each<[EnvId, string]>([
    ['linux', 'help mkdir'], ['linux', 'man mkdir'], ['linux', 'mkdir --help'], ['macos', 'HELP mkdir'],
    ['windows', 'help mkdir'], ['windows', 'Get-Help mkdir'], ['windows', 'mkdir -?'], ['windows', 'Get-Help New-Item'],
  ])('[%s] the list, then « %s »', (env, page) => {
    expect(play(env, ['help', page]).index).toBe(2);
  });

  it.each<[EnvId, string[], number, string]>([
    ['linux', ['help ls'], 0, 'tapez le mot tout seul'],
    ['linux', ['ls'], 0, ''],
    ['linux', ['help', 'help touch'], 1, 'autre commande'],
    ['linux', ['help', 'mkdir photos'], 1, 'demandez d\'abord son aide'],
    ['linux', ['help', 'whatis mkdir'], 1, ''],
    ['linux', ['help', 'Get-Help mkdir'], 1, ''],
  ])('[%s] %j stays, with the right advice', (env, commands, step, advice) => {
    const { index, warn } = play(env, commands);
    expect(index).toBe(step);
    expect(warn).toContain(advice);
  });
});
