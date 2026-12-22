import { describe, it, expect } from 'vitest';
import { createInitialState, displayPathForEnv, processCommand } from '@/app/data/terminalEngine';
import {
  DEMO_HOST,
  EXERCISE_DEMO,
  EXERCISE_LESSON,
  SEQUENCES,
  SYSTEM_DEMOS,
  TUTOR_DEMO,
} from '@/app/components/landing/terminalSequences';
import { curriculum } from '@/app/data/curriculum';
import { exerciseSteps } from '@/app/data/exerciseSteps';
import { scriptNotExecutable } from '@/app/data/lessonSetup';
import { LANDING_COPY } from '@/app/i18n/landing';
import type { SelectedEnvironment } from '@/app/context/EnvironmentContext';

// The home page demo must show what the visitor gets when typing the same commands in a lesson.
describe('home page terminal demo — replayed in the practice terminal', () => {
  it('shows the machine name of the practice terminal', () => {
    const { user, hostname } = createInitialState();
    expect(`user@${DEMO_HOST}`).toBe(`${user}@${hostname}`);
  });

  it.each<SelectedEnvironment>(['linux', 'macos', 'windows'])('%s: same answers, colours and folders', (env) => {
    let state = createInitialState();
    for (const step of SEQUENCES[env]) {
      const result = processCommand(state, step.command, env);
      expect(result.lines, step.command).toEqual(step.output.map((line) => ({ ...line, type: 'output' })));
      state = result.newState;
      if (step.into !== undefined) {
        expect(displayPathForEnv(state.cwd, env)).toBe(env === 'windows' ? `C:\\Users\\user\\${step.into}` : `~/${step.into}`);
      }
    }
  });
});

describe('home page showreel — replayed in the practice terminal', () => {
  it.each<SelectedEnvironment>(['linux', 'macos', 'windows'])('systems scene, %s: same answer', (env) => {
    const { command, output } = SYSTEM_DEMOS[env];
    expect(processCommand(createInitialState(), command, env).lines).toEqual(output.map((line) => ({ ...line, type: 'output' })));
  });

  it('exercise scene: each command passes the matching step of the real lesson', () => {
    const lessons = curriculum.find((m) => m.id === EXERCISE_LESSON.moduleId)!.lessons;
    // The scene counts one finished lesson in the module.
    expect(lessons[0].id).toBe(EXERCISE_LESSON.lessonId);
    const steps = exerciseSteps(lessons[0].exercise!);
    expect(EXERCISE_DEMO).toHaveLength(steps.length);
    let state = createInitialState();
    EXERCISE_DEMO.forEach((demo, i) => {
      expect(displayPathForEnv(state.cwd, 'linux')).toBe(demo.dir);
      expect(steps[i].check?.({ state, env: 'linux' } as never)).toBe(false);
      const result = processCommand(state, demo.command, 'linux');
      expect(result.lines, demo.command).toEqual(demo.output.map((line) => ({ ...line, type: 'success' })));
      state = result.newState;
      expect(steps[i].check?.({ state, env: 'linux' } as never)).toBe(true);
      // Same wording as the lesson; the scene only cuts the end of long steps.
      expect(steps[i].instruction.replace(/`/g, '')).toContain(LANDING_COPY.fr.reel.exercise.steps[i]);
    });
  });

  it('tutor scene: the script is refused, and the rights to read do show why', () => {
    const state = scriptNotExecutable.apply(createInitialState());
    expect(processCommand(state, TUTOR_DEMO.command, 'linux').lines).toEqual(TUTOR_DEMO.output.map((line) => ({ ...line, type: 'error' })));
    expect(processCommand(state, TUTOR_DEMO.check, 'linux').lines[0].text).toMatch(/^-rw-r--r-- /);
  });
});
