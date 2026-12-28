/** What a student playing the Git lessons found: the messages must tell where the learner really is. */
import { describe, expect, it } from 'vitest';
import { getLessonById } from '@/app/data/curriculum';
import { attemptKind } from '@/app/data/exerciseHelp';
import { progressExercise } from '@/app/data/exerciseSteps';
import { LESSON_SOLUTIONS } from '@/app/data/lessonSolutions';
import { createInitialState, processCommand, type TerminalState } from '@/app/data/terminalEngine';

const lesson = (module: string, id: string) => {
  const exercise = getLessonById(module, id)!.exercise!;
  const solution = LESSON_SOLUTIONS[`${module}/${id}`]!.all!;
  let state: TerminalState = exercise.setup!.apply(createInitialState('linux'), 'linux');
  let step = 0;
  return (command: string) => {
    const prevState = state;
    const out = processCommand(prevState, command, 'linux');
    const answer = solution[step];
    const progress = progressExercise(exercise, step, { command, env: 'linux', state: out.newState, prevState, lines: out.lines });
    state = out.newState;
    step = progress.index;
    return {
      step,
      said: progress.messages.map((m) => m.text).join('\n'),
      kind: attemptKind({ command, answer, env: 'linux', prevState, state, lines: out.lines, mission: exercise.mission }),
    };
  };
};

describe('mission-git, last step', () => {
  const answers = LESSON_SOLUTIONS['git/mission-git']!.all!;
  const play = () => {
    const run = lesson('git', 'mission-git');
    for (const command of answers.slice(0, -1)) run(command);
    return run;
  };

  it('does not send a learner back to main when they are already there', () => {
    const run = play();
    expect(run('git switch main').kind).toBe('none');
    const { said, kind } = run('git merge feature/equipe');
    expect(said).toContain('supprimer la branche');
    expect(said).not.toContain('vous placer sur');
    expect(kind).toBe('none');
  });
});

describe('open on macOS', () => {
  it('says that no window opens and how to read the file', () => {
    const text = processCommand(createInitialState('macos'), 'open notes.txt', 'macos').lines.map((l) => l.text).join('\n');
    expect(text).toContain('`cat`');
  });
});
