/**
 * curriculumEnvAwareness.test.ts
 *
 * Guards the multi-environment correctness of the curriculum at three levels:
 *
 *  1. STRUCTURAL — auto-runs on every exercise (past + future).
 *     Catches typos in env keys, missing hintByEnv siblings, empty fields, etc.
 *
 *  2. SAFETY CONTRACTS — validate() must never throw and must reject garbage/
 *     injection inputs on every env. Auto-discovers all exercises.
 *
 *  3. ENV DIFFERENTIATION — exercises whose instructionByEnv.X differs from
 *     the default must have a validate() that actually behaves differently
 *     per env, not just display-different text (the "illusion" bug).
 *
 *  4. SPOT-CHECKS — concrete assertions per lesson × env to pin exact accepted
 *     and rejected commands. Added manually when a lesson is created/modified.
 *
 * Design principle: sections 1 and 2 require NO changes when you add a lesson.
 * Sections 3 and 4 need a new entry per lesson that introduces env-specific
 * commands. The TODO comments mark exactly where to add them.
 */

import { describe, it, expect } from 'vitest';
import { exerciseTexts } from '../app/data/exerciseSteps';
import { curriculum } from '../app/data/curriculum';
import type { EnvId, Exercise } from '../app/data/curriculum';
import { createInitialState, processCommand, type TerminalState } from '../app/data/terminalEngine';
import { exerciseSteps, progressExercise } from '../app/data/exerciseSteps';
import type { OutputLine } from '../app/data/commands/types';

// ─── Shared fixtures ─────────────────────────────────────────────────────────

const VALID_ENV_IDS: EnvId[] = ['linux', 'macos', 'windows'];

/** All lessons flattened with their parent module id. */
const ALL_LESSONS = curriculum.flatMap((m) =>
  m.lessons.map((l) => ({ ...l, moduleId: m.id }))
);

/** All lessons that have an exercise. */
const ALL_EXERCISES = ALL_LESSONS.filter((l) => l.exercise != null).map((l) => ({
  lessonId: l.id,
  moduleId: l.moduleId,
  exercise: l.exercise!,
}));

/** Lookup helper — returns the exercise, or throws a clear error. */
function exercise(moduleId: string, lessonId: string): Exercise {
  const e = curriculum.find((m) => m.id === moduleId)?.lessons.find((l) => l.id === lessonId)
    ?.exercise;
  if (!e) throw new Error(`Exercise not found: ${moduleId}/${lessonId}`);
  return e;
}

/** A one-command exercise, with its validate(). */
function ex(moduleId: string, lessonId: string) {
  const e = exercise(moduleId, lessonId);
  if (!e.validate) throw new Error(`${moduleId}/${lessonId} has steps: replay them with play()`);
  return { ...e, validate: e.validate };
}

/** Types `commands` in the lesson's terminal, as LessonPage does: how many steps they complete. */
function play(e: Exercise, env: EnvId, commands: string[]): number {
  let state: TerminalState = createInitialState();
  if (e.setup) state = e.setup.apply(state, env);
  let step = 0;
  for (const command of commands) {
    const out = processCommand(state, command, env);
    step = progressExercise(e, step, { command, env, state: out.newState, prevState: state, lines: out.lines }).index;
    state = out.newState;
  }
  return step;
}

/** Same replay as play(): every message the exercise printed (step results, warnings). */
function trace(e: Exercise, env: EnvId, commands: string[]): OutputLine[] {
  let state: TerminalState = createInitialState();
  if (e.setup) state = e.setup.apply(state, env);
  let step = 0;
  const messages: OutputLine[] = [{ type: 'info', text: '' }];
  for (const command of commands) {
    const out = processCommand(state, command, env);
    const progress = progressExercise(e, step, { command, env, state: out.newState, prevState: state, lines: out.lines });
    step = progress.index;
    messages.push(...progress.messages);
    state = out.newState;
  }
  return messages;
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. STRUCTURAL INTEGRITY
// Auto-runs on every exercise and content block — no changes needed when you
// add new lessons.
// ─────────────────────────────────────────────────────────────────────────────

describe('curriculum — structural env consistency', () => {
  it('all contentByEnv keys on content blocks are valid EnvIds', () => {
    for (const mod of curriculum) {
      for (const lesson of mod.lessons) {
        for (const block of lesson.blocks) {
          for (const key of Object.keys(block.contentByEnv ?? {})) {
            expect(
              VALID_ENV_IDS,
              `${mod.id}/${lesson.id} — block.contentByEnv has invalid key "${key}"`
            ).toContain(key);
          }
          for (const key of Object.keys(block.labelByEnv ?? {})) {
            expect(
              VALID_ENV_IDS,
              `${mod.id}/${lesson.id} — block.labelByEnv has invalid key "${key}"`
            ).toContain(key);
          }
        }
      }
    }
  });

  it('all instructionByEnv keys are valid EnvIds', () => {
    for (const { moduleId, lessonId, exercise } of ALL_EXERCISES) {
      for (const key of Object.keys(exercise.instructionByEnv ?? {})) {
        expect(
          VALID_ENV_IDS,
          `${moduleId}/${lessonId} — instructionByEnv has invalid key "${key}"`
        ).toContain(key);
      }
    }
  });

  it('all hintByEnv keys are valid EnvIds', () => {
    for (const { moduleId, lessonId, exercise } of ALL_EXERCISES) {
      for (const key of Object.keys(exercise.hintByEnv ?? {})) {
        expect(
          VALID_ENV_IDS,
          `${moduleId}/${lessonId} — hintByEnv has invalid key "${key}"`
        ).toContain(key);
      }
    }
  });

  // An instruction gives a goal, often the same on every system, while its hint
  // points at the command of one shell: the two no longer have to vary together.
  // What matters is that no learner reads the name of another shell's command.
  it('never names a PowerShell cmdlet to a Linux or macOS learner', () => {
    const cmdlet = /\b(?:Get|Set|New|Copy|Move|Remove|Select|Add|Invoke|Stop|Start|Write|Tee|Measure|Sort)-[A-Z][A-Za-z]+\b/;
    for (const { moduleId, lessonId, exercise } of ALL_EXERCISES) {
      for (const env of ['linux', 'macos'] as const) {
        for (const text of exerciseTexts(exercise, env)) expect(text, `${moduleId}/${lessonId} [${env}]`).not.toMatch(cmdlet);
      }
    }
  });

  it('all lesson ids are unique across the entire curriculum', () => {
    const ids = ALL_LESSONS.map((l) => l.id);
    const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
    expect(dupes, `Duplicate lesson ids found: [${dupes.join(', ')}]`).toHaveLength(0);
  });

  it('all block types are valid', () => {
    const VALID_TYPES = new Set(['text', 'code', 'tip', 'warning', 'info']);
    for (const mod of curriculum) {
      for (const lesson of mod.lessons) {
        for (const block of lesson.blocks) {
          expect(
            VALID_TYPES.has(block.type),
            `${mod.id}/${lesson.id} — invalid block type "${block.type}"`
          ).toBe(true);
        }
      }
    }
  });

  it('every exercise has a non-empty default instruction and hint', () => {
    for (const { moduleId, lessonId, exercise } of ALL_EXERCISES) {
      expect(
        exercise.instruction.trim().length,
        `${moduleId}/${lessonId} — instruction is empty`
      ).toBeGreaterThan(0);
      expect(
        exercise.hint.trim().length,
        `${moduleId}/${lessonId} — hint is empty`
      ).toBeGreaterThan(0);
    }
  });

  it('every exercise has a non-empty successMessage', () => {
    for (const { moduleId, lessonId, exercise } of ALL_EXERCISES) {
      expect(
        exercise.successMessage.trim().length,
        `${moduleId}/${lessonId} — successMessage is empty`
      ).toBeGreaterThan(0);
    }
  });

  it('every module has at least one lesson', () => {
    for (const mod of curriculum) {
      expect(
        mod.lessons.length,
        `module "${mod.id}" has no lessons`
      ).toBeGreaterThanOrEqual(1);
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 2. SAFETY CONTRACTS
// validate() must be robust against garbage, injection attempts, and edge
// inputs on every env for every exercise. Auto-discovers all exercises.
// ─────────────────────────────────────────────────────────────────────────────

describe('curriculum — validate() safety contracts', () => {
  const GARBAGE_INPUTS = [
    '',
    '   ',
    '\t\n\r',
    // Prototype pollution / injection attempts
    '__proto__',
    'constructor',
    'toString',
    // Shell injection patterns (not valid commands for any exercise)
    '; rm -rf /',
    '$(whoami)',
    '`id`',
    '${IFS}cat /etc/passwd',
    'linux\n--',
    // XSS-style
    '<script>alert(1)</script>',
    // Semantically close but wrong
    'null',
    'undefined',
    'true',
    'false',
    // Very long input (DoS-style fuzzing) — must not match any exercise pattern
    'a'.repeat(500),
    'x'.repeat(500),
    // Note: 'ls '.repeat(N) is intentionally excluded — it is a syntactically
    // valid ls invocation (ls with arguments) and the ls validate() regex
    // intentionally accepts ls with any arguments. That is correct behaviour.
  ];

  it('garbage inputs never advance any exercise on any env', () => {
    for (const { moduleId, lessonId, exercise } of ALL_EXERCISES) {
      for (const env of VALID_ENV_IDS) {
        for (const input of GARBAGE_INPUTS) {
          expect(
            play(exercise, env, [input]),
            `${moduleId}/${lessonId} — garbage "${input.substring(0, 40)}" validated on env=${env}`
          ).toBe(0);
        }
      }
    }
  });

  it('validate() never throws on any env or edge input', () => {
    // Note: undefined is excluded — TypeScript signature guarantees cmd: string.
    // Calling validate(undefined) violates the type contract; guard belongs in
    // the caller (LessonPage), not in every validate() closure.
    const EDGE_CASES = [
      '',
      'x'.repeat(2000),
      '\0',
      '\n\t\r',
      '${IFS}',
      '`id`',
      '$(whoami)',
      'null',
    ];
    for (const { moduleId, lessonId, exercise } of ALL_EXERCISES) {
      for (const env of VALID_ENV_IDS) {
        for (const input of EDGE_CASES) {
          expect(
            () => play(exercise, env, [input]),
            `${moduleId}/${lessonId} — validate() threw on env=${env}, input="${String(input).substring(0, 30)}"`
          ).not.toThrow();
        }
      }
    }
  });

  it('validate() returns a boolean (not truthy/falsy) for all exercises', () => {
    // Guards against accidental string/number returns from validate()
    const TEST_COMMANDS = ['pwd', 'ls', 'cd', 'Get-Location', '', 'xyz'];
    for (const { moduleId, lessonId, exercise } of ALL_EXERCISES) {
      for (const env of VALID_ENV_IDS) {
        const initial = exercise.setup ? exercise.setup.apply(createInitialState(env), env) : createInitialState(env);
        for (const cmd of TEST_COMMANDS) {
          const out = processCommand(initial, cmd, env);
          for (const step of exerciseSteps(exercise)) {
            const result = step.check({ command: cmd, env, state: out.newState, prevState: initial, lines: out.lines });
            expect(
              typeof result,
              `${moduleId}/${lessonId} — a step check returned ${typeof result}, expected boolean`
            ).toBe('boolean');
          }
        }
      }
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 3. ENV DIFFERENTIATION
// Exercises where instructionByEnv diverges must have a validate() that
// actually rejects the "other env" canonical command — not just different UI.
//
// When you add a lesson with env-specific commands, add a row to
// ENV_ISOLATED_CASES below.
// ─────────────────────────────────────────────────────────────────────────────

describe('curriculum — validate() env differentiation', () => {
  /**
   * Cases where the canonical Linux command must NOT pass on Windows
   * (and vice-versa) — i.e. the exercise teaches a genuinely different command.
   *
   * Format: [moduleId, lessonId, linuxCmd, windowsCmd]
   * Both must pass on their own env; the linux cmd must fail on windows
   * and the windows cmd must fail on linux.
   */
  const ENV_ISOLATED_CASES: [string, string, string, string][] = [
    // variables module — real divergence, no cross-acceptance
    ['variables', 'env-vars', 'export GREETING=Hello', '$env:GREETING = "Hello"'],
    ['variables', 'path-variable', 'echo $PATH', 'echo $env:PATH'],
  ];

  for (const [moduleId, lessonId, linuxCmd, windowsCmd] of ENV_ISOLATED_CASES) {
    describe(`${moduleId}/${lessonId}`, () => {
      it('linux canonical passes on linux', () => {
        expect(ex(moduleId, lessonId).validate(linuxCmd, 'linux')).toBe(true);
      });
      it('windows canonical passes on windows', () => {
        expect(ex(moduleId, lessonId).validate(windowsCmd, 'windows')).toBe(true);
      });
      it('linux canonical fails on windows', () => {
        expect(ex(moduleId, lessonId).validate(linuxCmd, 'windows')).toBe(false);
      });
      it('windows canonical fails on linux', () => {
        expect(ex(moduleId, lessonId).validate(windowsCmd, 'linux')).toBe(false);
      });
    });
  }

  /**
   * 3-env exercises: shell-config and top have separate canonical commands
   * for linux, macos AND windows.
   * TODO: add new 3-env exercises here as they are created.
   */
  describe('variables/shell-config — 3-env isolation', () => {
    it('linux: cat ~/.bashrc passes, others do not', () => {
      expect(ex('variables', 'shell-config').validate('cat ~/.bashrc', 'linux')).toBe(true);
      expect(ex('variables', 'shell-config').validate('cat ~/.zshrc', 'linux')).toBe(false);
    });
    it('macos: cat ~/.zshrc passes, ~/.bashrc does not', () => {
      expect(ex('variables', 'shell-config').validate('cat ~/.zshrc', 'macos')).toBe(true);
      expect(ex('variables', 'shell-config').validate('cat ~/.bashrc', 'macos')).toBe(false);
    });
    it('windows: cat $PROFILE passes', () => {
      expect(ex('variables', 'shell-config').validate('cat $PROFILE', 'windows')).toBe(true);
    });
  });

  describe('processus/top — 3-env isolation', () => {
    it('linux: ps aux passes', () => {
      expect(ex('processus', 'top').validate('ps aux --sort=-%mem | head -5', 'linux')).toBe(true);
    });
    it('macos: ps aux + sort passes', () => {
      expect(ex('processus', 'top').validate('ps aux | sort -k3rn | head -5', 'macos')).toBe(true);
    });
    it('windows: Get-Process pipeline passes', () => {
      expect(
        ex('processus', 'top').validate(
          'Get-Process | Sort-Object WorkingSet -Descending | Select-Object -First 5',
          'windows'
        )
      ).toBe(true);
    });
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 4. SPOT-CHECKS — concrete accepted / rejected commands per lesson × env
//
// Purpose: pin the exact acceptance logic so regressions are caught
// immediately. These are the "unit tests for validate()".
//
// When adding a new lesson, add a describe block here following the same
// pattern. Keep the structure: ✓ canonical → ✓ aliases → ✗ wrong-env.
// ─────────────────────────────────────────────────────────────────────────────

describe('curriculum — spot-checks per lesson × env', () => {
  // ── MODULE: navigation ────────────────────────────────────────────────────

  describe('navigation/pwd', () => {
    it('linux + macos: pwd passes', () => {
      expect(ex('navigation', 'pwd').validate('pwd', 'linux')).toBe(true);
      expect(ex('navigation', 'pwd').validate('pwd', 'macos')).toBe(true);
    });
    it('windows: Get-Location, gl, and pwd (documented alias) all pass', () => {
      expect(ex('navigation', 'pwd').validate('Get-Location', 'windows')).toBe(true);
      expect(ex('navigation', 'pwd').validate('gl', 'windows')).toBe(true);
      expect(ex('navigation', 'pwd').validate('pwd', 'windows')).toBe(true);
    });
    it('linux: Get-Location does not pass', () => {
      expect(ex('navigation', 'pwd').validate('Get-Location', 'linux')).toBe(false);
    });
  });

  describe('navigation/ls', () => {
    it('linux + macos: ls passes, another directory does not (the instruction asks for the current one)', () => {
      expect(ex('navigation', 'ls').validate('ls', 'linux')).toBe(true);
      expect(ex('navigation', 'ls').validate('ls Documents', 'linux')).toBe(false);
      expect(ex('navigation', 'ls').validate('ls', 'macos')).toBe(true);
    });
    it('windows: Get-ChildItem, gci, dir all pass', () => {
      expect(ex('navigation', 'ls').validate('Get-ChildItem', 'windows')).toBe(true);
      expect(ex('navigation', 'ls').validate('gci', 'windows')).toBe(true);
      expect(ex('navigation', 'ls').validate('dir', 'windows')).toBe(true);
    });
    it('linux: Get-ChildItem does not pass', () => {
      expect(ex('navigation', 'ls').validate('Get-ChildItem', 'linux')).toBe(false);
    });
  });

  describe('navigation/ls-la', () => {
    it('linux + macos: ls -la and ls -al pass', () => {
      expect(ex('navigation', 'ls-la').validate('ls -la', 'linux')).toBe(true);
      expect(ex('navigation', 'ls-la').validate('ls -al', 'linux')).toBe(true);
      expect(ex('navigation', 'ls-la').validate('ls -la', 'macos')).toBe(true);
    });
    it('linux: plain ls does not pass (exercise requires flags)', () => {
      expect(ex('navigation', 'ls-la').validate('ls', 'linux')).toBe(false);
    });
    it('windows: Get-ChildItem -Force, gci -Force, dir -Force pass', () => {
      expect(ex('navigation', 'ls-la').validate('Get-ChildItem -Force', 'windows')).toBe(true);
      expect(ex('navigation', 'ls-la').validate('gci -Force', 'windows')).toBe(true);
      expect(ex('navigation', 'ls-la').validate('dir -Force', 'windows')).toBe(true);
    });
  });

  describe('navigation/cd', () => {
    it('all 3 envs: cd Documents passes', () => {
      expect(ex('navigation', 'cd').validate('cd Documents', 'linux')).toBe(true);
      expect(ex('navigation', 'cd').validate('cd Documents', 'macos')).toBe(true);
      expect(ex('navigation', 'cd').validate('cd Documents', 'windows')).toBe(true);
    });
    it('windows: Set-Location and sl also pass', () => {
      expect(ex('navigation', 'cd').validate('set-location Documents', 'windows')).toBe(true);
      expect(ex('navigation', 'cd').validate('sl Documents', 'windows')).toBe(true);
    });
    it('THI-316: trailing slash from tab-completion passes on all 3 envs', () => {
      expect(ex('navigation', 'cd').validate('cd Documents/', 'linux')).toBe(true);
      expect(ex('navigation', 'cd').validate('cd Documents/', 'macos')).toBe(true);
      expect(ex('navigation', 'cd').validate('cd Documents/', 'windows')).toBe(true);
    });
    it('bare cd without target does not pass on any env', () => {
      expect(ex('navigation', 'cd').validate('cd', 'linux')).toBe(false);
      expect(ex('navigation', 'cd').validate('cd', 'windows')).toBe(false);
    });
  });

  // ── MODULE: fichiers ──────────────────────────────────────────────────────

  describe('fichiers/mkdir', () => {
    it('linux + macos: mkdir test and mkdir -p test pass', () => {
      expect(ex('fichiers', 'mkdir').validate('mkdir test', 'linux')).toBe(true);
      expect(ex('fichiers', 'mkdir').validate('mkdir -p test', 'linux')).toBe(true);
      expect(ex('fichiers', 'mkdir').validate('mkdir test', 'macos')).toBe(true);
    });
    it('windows: mkdir test and New-Item pass', () => {
      expect(ex('fichiers', 'mkdir').validate('mkdir test', 'windows')).toBe(true);
      expect(
        ex('fichiers', 'mkdir').validate('New-Item -ItemType Directory -Name test', 'windows')
      ).toBe(true);
    });
    it('bare mkdir without name does not pass', () => {
      expect(ex('fichiers', 'mkdir').validate('mkdir', 'linux')).toBe(false);
      expect(ex('fichiers', 'mkdir').validate('mkdir', 'windows')).toBe(false);
    });
  });

  describe('fichiers/touch', () => {
    it('linux + macos: touch memo.txt passes', () => {
      expect(ex('fichiers', 'touch').validate('touch memo.txt', 'linux')).toBe(true);
      expect(ex('fichiers', 'touch').validate('touch memo.txt', 'macos')).toBe(true);
    });
    it('windows: New-Item, ni pass; touch is accepted as documented fallback', () => {
      expect(
        ex('fichiers', 'touch').validate('New-Item -ItemType File -Name memo.txt', 'windows')
      ).toBe(true);
      expect(ex('fichiers', 'touch').validate('ni memo.txt', 'windows')).toBe(true);
      expect(ex('fichiers', 'touch').validate('touch memo.txt', 'windows')).toBe(true);
    });
    it('linux: New-Item does not pass', () => {
      expect(
        ex('fichiers', 'touch').validate('New-Item -ItemType File -Name memo.txt', 'linux')
      ).toBe(false);
    });
    it('wrong filename does not pass', () => {
      expect(ex('fichiers', 'touch').validate('touch note.txt', 'linux')).toBe(false);
    });
  });

  describe('fichiers/cp', () => {
    const SRC = 'Documents/notes.txt';
    const DST = 'Documents/notes-copy.txt';
    it('linux: cp exact command passes', () => {
      expect(ex('fichiers', 'cp').validate(`cp ${SRC} ${DST}`, 'linux')).toBe(true);
    });
    it('windows: Copy-Item, cpi, copy all pass', () => {
      expect(ex('fichiers', 'cp').validate(`Copy-Item ${SRC} ${DST}`, 'windows')).toBe(true);
      expect(ex('fichiers', 'cp').validate(`cpi ${SRC} ${DST}`, 'windows')).toBe(true);
      expect(ex('fichiers', 'cp').validate(`copy ${SRC} ${DST}`, 'windows')).toBe(true);
    });
    it('linux: Copy-Item does not pass', () => {
      expect(ex('fichiers', 'cp').validate(`Copy-Item ${SRC} ${DST}`, 'linux')).toBe(false);
    });
  });

  describe('fichiers/mv', () => {
    const SRC = 'Documents/rapport.md';
    const DST = 'Documents/rapport-final.md';
    it('linux: mv passes', () => {
      expect(ex('fichiers', 'mv').validate(`mv ${SRC} ${DST}`, 'linux')).toBe(true);
    });
    it('windows: Move-Item, mi, move pass', () => {
      expect(ex('fichiers', 'mv').validate(`Move-Item ${SRC} ${DST}`, 'windows')).toBe(true);
      expect(ex('fichiers', 'mv').validate(`mi ${SRC} ${DST}`, 'windows')).toBe(true);
      expect(ex('fichiers', 'mv').validate(`move ${SRC} ${DST}`, 'windows')).toBe(true);
    });
    it('linux: Move-Item does not pass', () => {
      expect(ex('fichiers', 'mv').validate(`Move-Item ${SRC} ${DST}`, 'linux')).toBe(false);
    });
  });

  describe('fichiers/rm', () => {
    const TARGET = 'Documents/notes.txt';
    it('linux: rm passes', () => {
      expect(ex('fichiers', 'rm').validate(`rm ${TARGET}`, 'linux')).toBe(true);
    });
    it('windows: Remove-Item, ri, del, erase all pass', () => {
      expect(ex('fichiers', 'rm').validate(`Remove-Item ${TARGET}`, 'windows')).toBe(true);
      expect(ex('fichiers', 'rm').validate(`ri ${TARGET}`, 'windows')).toBe(true);
      expect(ex('fichiers', 'rm').validate(`del ${TARGET}`, 'windows')).toBe(true);
      expect(ex('fichiers', 'rm').validate(`erase ${TARGET}`, 'windows')).toBe(true);
    });
    it('linux: Remove-Item does not pass', () => {
      expect(ex('fichiers', 'rm').validate(`Remove-Item ${TARGET}`, 'linux')).toBe(false);
    });
  });

  // ── MODULE: lecture ───────────────────────────────────────────────────────

  describe('lecture/cat', () => {
    it('linux: cat passes', () => {
      expect(ex('lecture', 'cat').validate('cat Documents/notes.txt', 'linux')).toBe(true);
    });
    it('windows: Get-Content, gc, cat, type all pass', () => {
      expect(ex('lecture', 'cat').validate('Get-Content Documents/notes.txt', 'windows')).toBe(true);
      expect(ex('lecture', 'cat').validate('gc Documents/notes.txt', 'windows')).toBe(true);
      expect(ex('lecture', 'cat').validate('type Documents/notes.txt', 'windows')).toBe(true);
    });
    it('linux: Get-Content does not pass', () => {
      expect(ex('lecture', 'cat').validate('Get-Content Documents/notes.txt', 'linux')).toBe(false);
    });
  });

  describe('lecture/head-tail', () => {
    it('linux: head -n 3 passes', () => {
      expect(
        ex('lecture', 'head-tail').validate('head -n 3 Documents/rapport.md', 'linux')
      ).toBe(true);
    });
    it('windows: Get-Content pipeline passes; head -n 3 is accepted as fallback', () => {
      expect(
        ex('lecture', 'head-tail').validate(
          'Get-Content Documents/rapport.md | Select-Object -First 3',
          'windows'
        )
      ).toBe(true);
      // documented fallback — accepted on windows too
      expect(
        ex('lecture', 'head-tail').validate('head -n 3 Documents/rapport.md', 'windows')
      ).toBe(true);
    });
  });

  describe('lecture/grep', () => {
    it('linux: grep with and without quotes passes', () => {
      expect(
        ex('lecture', 'grep').validate('grep important Documents/notes.txt', 'linux')
      ).toBe(true);
      expect(
        ex('lecture', 'grep').validate('grep "important" Documents/notes.txt', 'linux')
      ).toBe(true);
    });
    it('windows: Select-String and sls pass', () => {
      expect(
        ex('lecture', 'grep').validate('Select-String "important" Documents/notes.txt', 'windows')
      ).toBe(true);
      expect(
        ex('lecture', 'grep').validate('sls "important" Documents/notes.txt', 'windows')
      ).toBe(true);
    });
  });

  describe('lecture/wc', () => {
    it('linux: wc -l passes', () => {
      expect(ex('lecture', 'wc').validate('wc -l Documents/rapport.md', 'linux')).toBe(true);
    });
    it('windows: (Get-Content ...).Count passes; wc -l accepted as fallback', () => {
      expect(
        ex('lecture', 'wc').validate('(Get-Content Documents/rapport.md).Count', 'windows')
      ).toBe(true);
      expect(ex('lecture', 'wc').validate('wc -l Documents/rapport.md', 'windows')).toBe(true);
    });
  });

  // ── MODULE: permissions ───────────────────────────────────────────────────

  describe('permissions/comprendre-permissions', () => {
    it('linux: ls -l passes', () => {
      expect(
        ex('permissions', 'comprendre-permissions').validate('ls -l', 'linux')
      ).toBe(true);
    });
    it('windows: Get-Acl, icacls pass', () => {
      expect(
        ex('permissions', 'comprendre-permissions').validate(
          'Get-Acl Documents/notes.txt',
          'windows'
        )
      ).toBe(true);
      expect(
        ex('permissions', 'comprendre-permissions').validate('icacls Documents/notes.txt', 'windows')
      ).toBe(true);
    });
  });

  describe('permissions/chmod', () => {
    it('linux: chmod +x, chmod 755, chmod u+x all pass', () => {
      expect(
        ex('permissions', 'chmod').validate('chmod +x projets/script.sh', 'linux')
      ).toBe(true);
      expect(
        ex('permissions', 'chmod').validate('chmod 755 projets/script.sh', 'linux')
      ).toBe(true);
      expect(
        ex('permissions', 'chmod').validate('chmod u+x projets/script.sh', 'linux')
      ).toBe(true);
    });
    it('windows: only RemoteSigned passes — Unrestricted and Bypass switch the protection off', () => {
      const v = ex('permissions', 'chmod').validate;
      expect(v('Set-ExecutionPolicy RemoteSigned', 'windows'), 'without a scope: the whole PC').toBe(false);
      expect(v('Set-ExecutionPolicy RemoteSigned -Scope CurrentUser', 'windows')).toBe(true);
      expect(v('Set-ExecutionPolicy Unrestricted', 'windows')).toBe(false);
      expect(v('Set-ExecutionPolicy Bypass', 'windows')).toBe(false);
    });
    it('linux: Set-ExecutionPolicy does not pass', () => {
      expect(
        ex('permissions', 'chmod').validate('Set-ExecutionPolicy RemoteSigned', 'linux')
      ).toBe(false);
    });
  });

  describe('permissions/chown (two steps: read the owner, take the file back)', () => {
    const e = exercise('permissions', 'chown');
    const last = (env: EnvId, commands: string[]) => trace(e, env, commands).slice(-1)[0];
    it('linux + macos: ls -l Documents then sudo chown', () => {
      for (const env of ['linux', 'macos'] as const) {
        expect(play(e, env, ['ls -l Documents'])).toBe(1);
        expect(play(e, env, ['ls -la Documents', 'sudo chown user Documents/rapport.txt'])).toBe(2);
        expect(play(e, env, ['cd Documents', 'ls -l', 'sudo chown user:user rapport.txt'])).toBe(2);
        expect(play(e, env, ['ls -l Documents/rapport.txt', 'sudo chown -R user Documents'])).toBe(2);
      }
    });
    it('no dead end: taking the file back first completes both steps', () => {
      expect(play(e, 'linux', ['sudo chown user Documents/rapport.txt'])).toBe(2);
    });
    it('a listing without owners, or of another folder, is not an observation', () => {
      expect(play(e, 'linux', ['ls Documents'])).toBe(0);
      expect(play(e, 'linux', ['ls -l projets'])).toBe(0);
      expect(play(e, 'linux', ['ls -l nope'])).toBe(0);
    });
    it('without sudo the command is refused, and the advice says why', () => {
      expect(play(e, 'linux', ['ls -l Documents', 'chown user Documents/rapport.txt'])).toBe(1);
      expect(last('linux', ['ls -l Documents', 'chown user Documents/rapport.txt']).text).toMatch(/sudo/);
      expect(last('macos', ['ls -l Documents', 'chown user Documents/rapport.txt']).text).toMatch(/sudo/);
    });
    it('the other dead ends have their own advice', () => {
      expect(last('linux', ['ls -l Documents', 'sudo chown alice Documents/rapport.txt']).text).toMatch(/alice/);
      expect(last('linux', ['ls -l Documents', 'sudo chown bob Documents/rapport.txt']).text).toMatch(/échoué/);
      expect(last('linux', ['ls -l Documents', 'sudo chown user Documents/notes.txt']).text).toMatch(/toujours `root`/);
      expect(last('linux', ['ls -l Documents', 'rm Documents/rapport.txt']).text).toMatch(/Réinitialiser/);
      // Changing only the group leaves root as the owner.
      expect(play(e, 'linux', ['ls -l Documents', 'sudo chown :user Documents/rapport.txt'])).toBe(1);
    });
    it('the file really is closed to the learner until it is taken back', () => {
      const run = (commands: string[]) => {
        let state = e.setup!.apply(createInitialState(), 'linux');
        let lines: OutputLine[] = [];
        for (const command of commands) ({ newState: state, lines } = processCommand(state, command, 'linux'));
        return lines.map((l) => l.text).join('\n');
      };
      expect(run(['echo test >> Documents/rapport.txt'])).toBe('bash: Documents/rapport.txt: Permission denied');
      expect(run(['chmod 666 Documents/rapport.txt'])).toBe("chmod: changing permissions of 'Documents/rapport.txt': Operation not permitted");
      expect(run(['cp Documents/notes.txt Documents/rapport.txt'])).toBe("cp: cannot create regular file 'Documents/rapport.txt': Permission denied");
      expect(run(['sudo chown user Documents/rapport.txt', 'echo test >> Documents/rapport.txt', 'cat Documents/rapport.txt'])).toMatch(/test$/);
    });
    it('no shortcut: deleting the report and recreating an empty one is not taking it back', () => {
      expect(play(e, 'linux', ['rm Documents/rapport.txt', 'touch Documents/rapport.txt'])).toBe(0);
      expect(last('linux', ['ls -l Documents', 'rm Documents/rapport.txt', 'touch Documents/rapport.txt']).text).toMatch(/nouveau fichier vide/);
      expect(play(e, 'linux', ['cp Documents/notes.txt Documents/rapport.txt'])).toBe(0);
    });
    it('no dead end before the first step either: a missing report is said', () => {
      expect(last('linux', ['rm Documents/rapport.txt', 'ls -l Documents']).text).toMatch(/Réinitialiser/);
      // Moved away: its listing still shows the owner, and the next step says where the file is expected.
      expect(last('linux', ['mv Documents/rapport.txt .', 'ls -la', 'sudo chown user rapport.txt']).text).toMatch(/Réinitialiser/);
    });
    it('windows: Get-ChildItem then Get-Acl', () => {
      expect(play(e, 'windows', ['Get-ChildItem Documents'])).toBe(1);
      expect(play(e, 'windows', ['Get-ChildItem Documents', 'Get-Acl Documents/rapport.md'])).toBe(2);
      expect(play(e, 'windows', ['Get-Acl Documents/rapport.md'])).toBe(2);
      expect(play(e, 'windows', ['Get-ChildItem Documents', 'whoami'])).toBe(1);
    });
  });

  describe('permissions/sudo', () => {
    it('linux + macos: only the elevated command passes', () => {
      const v = ex('permissions', 'sudo').validate;
      expect(v('sudo whoami', 'linux')).toBe(true);
      expect(v('sudo whoami', 'macos')).toBe(true);
      expect(v('whoami', 'linux')).toBe(false);
      expect(v('whoami', 'macos')).toBe(false);
      expect(v('sudo ls', 'linux')).toBe(false);
    });
    it('windows: whoami passes (PowerShell has no sudo)', () => {
      expect(ex('permissions', 'sudo').validate('whoami', 'windows')).toBe(true);
    });
  });

  describe('permissions/security-permissions (two steps, checked on the key itself)', () => {
    const e = exercise('permissions', 'security-permissions');
    it('linux + macos: look, then close the key', () => {
      for (const env of ['linux', 'macos'] as const) {
        expect(play(e, env, ['ls -la ~/.ssh'])).toBe(1);
        expect(play(e, env, ['ls -la ~/.ssh', 'chmod 600 ~/.ssh/id_ed25519'])).toBe(2);
        expect(play(e, env, ['ls -la ~/.ssh', 'chmod go-rwx .ssh/id_ed25519'])).toBe(2);
        expect(play(e, env, ['ls -la ~/.ssh', 'chmod 400 ~/.ssh/id_ed25519'])).toBe(2);
      }
    });
    it('no dead end: closing the key first completes both steps', () => {
      expect(play(e, 'linux', ['chmod 600 ~/.ssh/id_ed25519'])).toBe(2);
      expect(play(e, 'linux', ['cd .ssh', 'chmod 600 id_ed25519'])).toBe(2);
    });
    it('any listing that really shows the key counts as looking', () => {
      expect(play(e, 'linux', ['cd ~/.ssh', 'ls -la'])).toBe(1);
      expect(play(e, 'linux', ['ls -lah ~/.ssh'])).toBe(1);
      expect(play(e, 'linux', ['ls -l -a ~/.ssh'])).toBe(1);
      expect(play(e, 'macos', ['ls -la ~/.ssh/id_ed25519'])).toBe(1);
      expect(play(e, 'linux', ['ls -la /home/user/.ssh', 'chmod 600 /home/user/.ssh/id_ed25519'])).toBe(2);
    });
    it('warns with the right reason, and says so when the key is gone', () => {
      const last = (commands: string[]) => trace(e, 'linux', commands).slice(-1)[0];
      expect(last(['ls -la ~/.ssh', 'chmod 644 ~/.ssh/id_ed25519']).text).toMatch(/reste accessible/);
      expect(last(['ls -la ~/.ssh', 'chmod 000 ~/.ssh/id_ed25519']).text).toMatch(/plus lire votre propre clé/);
      expect(last(['ls -la ~/.ssh', 'chmod 700 ~/.ssh/id_ed25519']).text).toMatch(/pas un programme/);
      expect(last(['ls -la ~/.ssh', 'chmod 600 id_ed25519']).text).toMatch(/a échoué/);
      expect(last(['ls -la ~/.ssh', 'rm ~/.ssh/id_ed25519']).text).toMatch(/n'existe plus/);
      expect(last(['ls -la ~/.ssh', 'rm ~/.ssh/id_ed25519', 'chmod 600 ~/.ssh/id_ed25519']).text).toMatch(/n'existe plus/);
    });
    it('a plain listing, or a mode that leaves the key open, does not pass', () => {
      expect(play(e, 'linux', ['ls -la'])).toBe(0);
      expect(play(e, 'linux', ['ls'])).toBe(0);
      expect(play(e, 'linux', ['ls -la ~/.ssh', 'chmod 644 ~/.ssh/id_ed25519'])).toBe(1);
      expect(play(e, 'linux', ['ls -la ~/.ssh', 'chmod 640 ~/.ssh/id_ed25519'])).toBe(1);
      expect(play(e, 'linux', ['ls -la ~/.ssh', 'chmod 000 ~/.ssh/id_ed25519'])).toBe(1);
      expect(play(e, 'linux', ['ls -la ~/.ssh', 'chmod 600 ~/.ssh/id_ed25519.pub'])).toBe(1);
    });
    const READ = 'icacls $HOME\\.ssh\\id_ed25519';
    it('windows: read the rights of the key, then take the group off', () => {
      expect(play(e, 'windows', [READ])).toBe(1);
      expect(play(e, 'windows', ['Get-Acl $HOME/.ssh/id_ed25519', `${READ} /remove "Users"`])).toBe(2);
      expect(play(e, 'windows', ['cd .ssh', 'icacls id_ed25519', 'icacls id_ed25519 /reset'])).toBe(2);
      expect(play(e, 'windows', [READ, `${READ} /inheritance:r /grant:r "user:(F)"`, `${READ} /remove "Users"`])).toBe(2);
    });
    it('windows: no dead end, no false positive', () => {
      expect(play(e, 'windows', [`${READ} /remove "Users"`])).toBe(2);
      expect(play(e, 'windows', ['Get-ChildItem $HOME/.ssh', 'Get-Acl $HOME'])).toBe(0);
      expect(play(e, 'windows', ['Get-Acl $HOME/.ssh/nope_id_ed25519'])).toBe(0);
      expect(play(e, 'windows', [READ, `${READ} /deny "Users:(R)"`])).toBe(1);
      expect(play(e, 'windows', [READ, `${READ} /deny "user:(F)" /remove Users`])).toBe(1);
      expect(play(e, 'windows', [READ, `${READ} /inheritance:r /grant:r "user:(D)" /remove Users`])).toBe(1);
      expect(play(e, 'windows', [READ, `${READ}.pub /remove "Users"`])).toBe(1);
      expect(play(e, 'windows', [READ, `${READ} /inheritance:r`, `${READ} /remove "Users"`])).toBe(1);
      expect(play(e, 'windows', [READ, 'Remove-Item $HOME/.ssh/id_ed25519', READ])).toBe(1);
    });
  });

  // ── MODULE: processus ─────────────────────────────────────────────────────

  describe('processus/ps', () => {
    it('linux: ps and ps with flags pass', () => {
      expect(ex('processus', 'ps').validate('ps', 'linux')).toBe(true);
      expect(ex('processus', 'ps').validate('ps aux', 'linux')).toBe(true);
    });
    it('windows: Get-Process, gps, tasklist pass', () => {
      expect(ex('processus', 'ps').validate('Get-Process', 'windows')).toBe(true);
      expect(ex('processus', 'ps').validate('gps', 'windows')).toBe(true);
      expect(ex('processus', 'ps').validate('tasklist', 'windows')).toBe(true);
    });
  });

  describe('processus/kill (two steps: find the process, stop it)', () => {
    const e = exercise('processus', 'kill');
    it('linux + macos: ps then kill 3107', () => {
      for (const env of ['linux', 'macos'] as const) {
        expect(play(e, env, ['ps'])).toBe(1);
        expect(play(e, env, ['ps', 'kill 3107'])).toBe(2);
        expect(play(e, env, ['ps aux', 'kill -9 3107'])).toBe(2);
        expect(play(e, env, ['ps', 'kill -TERM 3107'])).toBe(2);
      }
    });
    it('no dead end: stopping the process first completes both steps', () => {
      expect(play(e, 'linux', ['kill 3107'])).toBe(2);
      expect(play(e, 'windows', ['Stop-Process -Id 3107'])).toBe(2);
    });
    it('accepts the other forms the lesson teaches', () => {
      expect(play(e, 'linux', ['ps', 'killall python3'])).toBe(2);
      expect(play(e, 'linux', ['ps', 'sudo kill 3107'])).toBe(2);
      expect(play(e, 'linux', ['ps', 'kill -s 15 3107'])).toBe(2);
      expect(play(e, 'linux', ['ps', 'kill -SIGTERM 3107'])).toBe(2);
      expect(play(e, 'windows', ['Get-Process', 'Get-Process python3 | Stop-Process'])).toBe(2);
      expect(play(e, 'windows', ['Get-Process', 'Stop-Process -Force -Name python3'])).toBe(2);
      expect(play(e, 'windows', ['Get-Process', 'Stop-Process -Id 3107 -Confirm:$false'])).toBe(2);
      expect(play(e, 'windows', ['Get-Process', 'taskkill /IM python3.exe /F /T'])).toBe(2);
    });
    it('a signal that stops nothing does not pass, and the advice names the real problem', () => {
      const last = (env: EnvId, commands: string[]) => trace(e, env, commands).slice(-1)[0];
      for (const cmd of ['kill -0 3107', 'kill -l 3107', 'kill -STOP 3107']) {
        expect(play(e, 'linux', ['ps', cmd])).toBe(1);
        expect(last('linux', ['ps', cmd]).text).toMatch(/Vous visez bien/);
      }
      expect(last('linux', ['ps', 'kill 1234']).text).toMatch(/Ce n'est pas le processus/);
      expect(last('windows', ['Get-Process', 'Stop-Process -Id 1234']).text).toMatch(/Ce n'est pas le processus/);
    });
    it('reading the help at the second step earns no reproach', () => {
      for (const cmd of ['kill -l', 'kill --help', 'man kill']) {
        expect(trace(e, 'linux', ['ps', cmd]).map((t) => t.text).join('\n'), cmd).not.toMatch(/Ce n'est pas le processus/);
      }
      expect(trace(e, 'windows', ['Get-Process', 'Stop-Process -?']).map((t) => t.text).join('\n')).not.toMatch(/Ce n'est pas le processus/);
    });
    it('listing alone, or stopping another process, does not finish the exercise', () => {
      expect(play(e, 'linux', ['ps aux'])).toBe(1);
      expect(play(e, 'linux', ['ps', 'kill 1234'])).toBe(1);
      expect(play(e, 'linux', ['ps', 'kill'])).toBe(1);
      expect(play(e, 'windows', ['Get-Process', 'Stop-Process -Id 1234'])).toBe(1);
    });
    it('windows: Get-Process then Stop-Process or taskkill on python3', () => {
      expect(play(e, 'windows', ['Get-Process', 'Stop-Process -Id 3107'])).toBe(2);
      expect(play(e, 'windows', ['Get-Process', 'Stop-Process -Id 3107 -Force'])).toBe(2);
      expect(play(e, 'windows', ['Get-Process', 'Stop-Process -Name python3'])).toBe(2);
      expect(play(e, 'windows', ['Get-Process', 'taskkill /PID 3107 /F'])).toBe(2);
      expect(play(e, 'windows', ['Get-Process', 'taskkill /IM python3.exe /F'])).toBe(2);
    });
  });

  describe('processus/background', () => {
    const e = () => exercise('processus', 'background');
    it('linux + macos: the task counts, however it got there and however it ends', () => {
      for (const env of ['linux', 'macos'] as const) {
        expect(play(e(), env, ['sleep 600', '^C', 'sleep 600 &', 'jobs', 'kill %1'])).toBe(5);
        expect(play(e(), env, ['sleep 600', '^Z', 'bg', 'jobs -l', 'fg', '^C'])).toBe(5);
        // The shell of a learner who knows the number already.
        expect(play(e(), env, ['sleep 600', '^C', 'sleep 600 &', 'kill %1', 'jobs'])).toBe(5);
      }
    });
    it('windows: Start-Job, with Stop-Job or Remove-Job -Force', () => {
      expect(play(e(), 'windows', ['Start-Sleep 600', '^C', 'Start-Job { Start-Sleep 600 }', 'Get-Job', 'Stop-Job 1'])).toBe(5);
      expect(play(e(), 'windows', ['Start-Sleep -Seconds 600', '^C', 'Start-Sleep 600 &', 'Get-Job', 'Get-Job | Remove-Job -Force'])).toBe(5);
    });
    it('is not done by a line typed for nothing, a task left alive, or an empty list', () => {
      expect(play(e(), 'linux', ['sleep 600 &'])).toBe(0);
      expect(play(e(), 'linux', ['sleep 600', 'jobs', 'kill %1'])).toBe(1);
      expect(play(e(), 'linux', ['sleep 600', '^Z', 'jobs'])).toBe(2);
      expect(play(e(), 'linux', ['sleep 600', '^C', 'sleep 600 &', 'echo jobs'])).toBe(3);
      expect(play(e(), 'linux', ['sleep 600', '^C', 'sleep 600 &', 'sleep 700 &', 'jobs', 'kill %1'])).toBe(4);
      expect(play(e(), 'windows', ['Start-Sleep 600', '^C', 'Start-Job { Start-Sleep 600 }', 'Get-Job', 'Remove-Job 1'])).toBe(4);
    });
  });

  // ── MODULE: redirection ───────────────────────────────────────────────────

  describe('redirection/redirection-sortie', () => {
    it('linux: echo "Bonjour le monde!" > bonjour.txt passes (case-sensitive)', () => {
      expect(
        ex('redirection', 'redirection-sortie').validate(
          'echo "Bonjour le monde!" > bonjour.txt',
          'linux'
        )
      ).toBe(true);
    });
    it('windows: echo and Write-Output with redirect pass (case-insensitive)', () => {
      expect(
        ex('redirection', 'redirection-sortie').validate(
          'echo "Bonjour le monde!" > bonjour.txt',
          'windows'
        )
      ).toBe(true);
      expect(
        ex('redirection', 'redirection-sortie').validate(
          'Write-Output "Bonjour le monde!" > bonjour.txt',
          'windows'
        )
      ).toBe(true);
    });
  });

  describe('redirection/pipes', () => {
    it('linux: ls | wc -l passes', () => {
      expect(ex('redirection', 'pipes').validate('ls | wc -l', 'linux')).toBe(true);
    });
    it('windows: Get-ChildItem | Measure-Object passes', () => {
      expect(
        ex('redirection', 'pipes').validate('Get-ChildItem | Measure-Object', 'windows')
      ).toBe(true);
      expect(
        ex('redirection', 'pipes').validate('dir | Measure-Object', 'windows')
      ).toBe(true);
    });
    it('linux: PowerShell pipe syntax does not pass', () => {
      expect(
        ex('redirection', 'pipes').validate('Get-ChildItem | Measure-Object', 'linux')
      ).toBe(false);
    });
  });

  describe('redirection/stderr', () => {
    const e = exercise('redirection', 'stderr');
    it('all envs: capture a real error, then read it', () => {
      expect(play(e, 'linux', ['ls fichier-inexistant 2> erreurs.txt'])).toBe(1);
      expect(play(e, 'linux', ['ls fichier-inexistant 2> erreurs.txt', 'cat erreurs.txt'])).toBe(2);
      expect(play(e, 'macos', ['ls nope 2>erreurs.txt', 'cat ./erreurs.txt'])).toBe(2);
      expect(play(e, 'windows', ['Get-Item fichier-inexistant 2> erreurs.txt', 'Get-Content erreurs.txt'])).toBe(2);
    });
    it('a redirect that captures nothing does not pass, and the terminal says why', () => {
      expect(play(e, 'linux', ['ls 2> erreurs.txt'])).toBe(0);
      expect(play(e, 'linux', ['echo bonjour 2> erreurs.txt'])).toBe(0);
      expect(trace(e, 'linux', ['ls 2> erreurs.txt']).slice(-1)[0].text).toMatch(/aucune erreur/);
      expect(play(e, 'linux', ['ls fichier-inexistant 2>/dev/null'])).toBe(0);
      expect(play(e, 'linux', ['ls fichier-inexistant 2>&1'])).toBe(0);
      expect(play(e, 'windows', ['Get-Item fichier-inexistant 2>$null'])).toBe(0);
    });
    it('reading the file before it exists does not skip a step', () => {
      expect(play(e, 'linux', ['cat erreurs.txt'])).toBe(0);
      expect(play(e, 'linux', ['ls fichier-inexistant 2> erreurs.txt', 'ls'])).toBe(1);
    });
  });

  describe('redirection/tee', () => {
    it('linux: ls | tee passes', () => {
      expect(ex('redirection', 'tee').validate('ls | tee ma-liste.txt', 'linux')).toBe(true);
    });
    it('windows: Tee-Object passes; unix tee also accepted as fallback', () => {
      expect(
        ex('redirection', 'tee').validate(
          'Get-ChildItem | Tee-Object -FilePath ma-liste.txt',
          'windows'
        )
      ).toBe(true);
      expect(ex('redirection', 'tee').validate('ls | tee ma-liste.txt', 'windows')).toBe(true);
    });
  });

  // ── MODULE: variables ─────────────────────────────────────────────────────

  describe('variables/env-vars', () => {
    it('linux + macos: export passes', () => {
      expect(ex('variables', 'env-vars').validate('export GREETING=Hello', 'linux')).toBe(true);
      expect(ex('variables', 'env-vars').validate('export GREETING=Hello', 'macos')).toBe(true);
    });
    it('windows: $env:VAR = value passes', () => {
      expect(ex('variables', 'env-vars').validate('$env:GREETING = "Hello"', 'windows')).toBe(true);
    });
    it('linux: $env: syntax does not pass', () => {
      expect(ex('variables', 'env-vars').validate('$env:GREETING = "Hello"', 'linux')).toBe(false);
    });
    it('windows: export syntax does not pass', () => {
      expect(ex('variables', 'env-vars').validate('export GREETING=Hello', 'windows')).toBe(false);
    });
  });

  describe('variables/path-variable', () => {
    it('linux + macos: echo $PATH passes', () => {
      expect(ex('variables', 'path-variable').validate('echo $PATH', 'linux')).toBe(true);
      expect(ex('variables', 'path-variable').validate('echo $PATH', 'macos')).toBe(true);
    });
    it('windows: echo $env:PATH and bare $env:PATH pass', () => {
      expect(ex('variables', 'path-variable').validate('echo $env:PATH', 'windows')).toBe(true);
      expect(ex('variables', 'path-variable').validate('$env:PATH', 'windows')).toBe(true);
    });
    it('windows: echo $PATH does not pass (wrong syntax)', () => {
      expect(ex('variables', 'path-variable').validate('echo $PATH', 'windows')).toBe(false);
    });
    it('linux: echo $env:PATH does not pass', () => {
      expect(ex('variables', 'path-variable').validate('echo $env:PATH', 'linux')).toBe(false);
    });
  });

  describe('variables/shell-config', () => {
    it('linux: cat ~/.bashrc passes', () => {
      expect(ex('variables', 'shell-config').validate('cat ~/.bashrc', 'linux')).toBe(true);
    });
    it('macos: cat ~/.zshrc passes', () => {
      expect(ex('variables', 'shell-config').validate('cat ~/.zshrc', 'macos')).toBe(true);
    });
    it('windows: cat $PROFILE and get-content $PROFILE pass', () => {
      expect(ex('variables', 'shell-config').validate('cat $PROFILE', 'windows')).toBe(true);
      expect(
        ex('variables', 'shell-config').validate('get-content $PROFILE', 'windows')
      ).toBe(true);
    });
    it('cross-env guard: wrong config file for env does not pass', () => {
      expect(ex('variables', 'shell-config').validate('cat ~/.zshrc', 'linux')).toBe(false);
      expect(ex('variables', 'shell-config').validate('cat ~/.bashrc', 'macos')).toBe(false);
      expect(ex('variables', 'shell-config').validate('cat ~/.bashrc', 'windows')).toBe(false);
    });
  });

  describe('variables/dotenv', () => {
    const dotenv = exercise('variables', 'dotenv');
    it('linux: cd projets, then cat .env passes', () => {
      expect(play(dotenv, 'linux', ['cd projets', 'cat .env'])).toBe(2);
    });
    it('windows: Get-Content .env passes; cat .env also accepted', () => {
      expect(play(dotenv, 'windows', ['cd projets', 'Get-Content .env'])).toBe(2);
      expect(play(dotenv, 'windows', ['cd projets', 'cat .env'])).toBe(2);
    });
    it('cat .env outside the project fails, so it does not count', () => {
      expect(play(dotenv, 'linux', ['cat .env'])).toBe(0);
      expect(play(dotenv, 'linux', ['cd projets', 'cd ..', 'cat .env'])).toBe(1);
    });
  });

  describe('variables/scripts', () => {
    const scripts = exercise('variables', 'scripts');
    it('linux + macos: ./script.sh and bash script.sh pass', () => {
      expect(play(scripts, 'linux', ['cd projets', './script.sh'])).toBe(2);
      expect(play(scripts, 'linux', ['cd projets', './script.sh', "echo 'date' > mon-script.sh", './mon-script.sh'])).toBe(3);
      expect(play(scripts, 'linux', ['cd projets', './script.sh', "echo 'date' > mon-script.sh", 'chmod +x mon-script.sh', './mon-script.sh'])).toBe(5);
      expect(play(scripts, 'linux', ['cd projets', './script.sh', 'touch mon-script.sh'])).toBe(2);
      expect(play(scripts, 'linux', ['cd projets', 'bash script.sh'])).toBe(2);
      expect(play(scripts, 'macos', ['cd projets', './script.sh'])).toBe(2);
    });
    it('windows: bash script.sh passes', () => {
      expect(play(scripts, 'windows', ['cd projets', 'bash script.sh'])).toBe(2);
      expect(play(scripts, 'windows', ['cd projets', 'bash script.sh', "Set-Content mon-script.ps1 'Get-Date'", 'Set-ExecutionPolicy RemoteSigned -Scope CurrentUser', '.\\mon-script.ps1'])).toBe(5);
    });
  });

  describe('variables/cron', () => {
    it('linux/macos: crontab -l passes; windows: Get-ScheduledTask passes, crontab does not exist', () => {
      expect(ex('variables', 'cron').validate('crontab -l', 'linux')).toBe(true);
      expect(ex('variables', 'cron').validate('crontab -l', 'macos')).toBe(true);
      expect(ex('variables', 'cron').validate('Get-ScheduledTask', 'windows')).toBe(true);
      expect(ex('variables', 'cron').validate('crontab -l', 'windows')).toBe(false);
    });
    it('crontab -e and other variants do not pass (exercise is specific)', () => {
      expect(ex('variables', 'cron').validate('crontab -e', 'linux')).toBe(false);
      expect(ex('variables', 'cron').validate('crontab', 'linux')).toBe(false);
    });
  });

  // ── MODULE: reseau (THI-316 — was missing from section 4) ─────────────────

  describe('reseau/ping', () => {
    it('all 3 envs: ping example.com passes', () => {
      expect(ex('reseau', 'ping').validate('ping example.com', 'linux')).toBe(true);
      expect(ex('reseau', 'ping').validate('ping example.com', 'macos')).toBe(true);
      expect(ex('reseau', 'ping').validate('ping example.com', 'windows')).toBe(true);
    });
    it('THI-316: taught options pass (-c Linux/macOS, -n / -t Windows)', () => {
      expect(ex('reseau', 'ping').validate('ping -c 4 example.com', 'linux')).toBe(true);
      expect(ex('reseau', 'ping').validate('ping -n 4 example.com', 'windows')).toBe(true);
      expect(ex('reseau', 'ping').validate('ping -t example.com', 'windows')).toBe(true);
    });
    it('bare ping (no host) does not pass', () => {
      expect(ex('reseau', 'ping').validate('ping', 'linux')).toBe(false);
    });
  });

  describe('reseau/curl', () => {
    it('all 3 envs: curl https://api.github.com passes', () => {
      expect(ex('reseau', 'curl').validate('curl https://api.github.com', 'linux')).toBe(true);
      expect(ex('reseau', 'curl').validate('curl https://api.github.com', 'macos')).toBe(true);
      expect(ex('reseau', 'curl').validate('curl https://api.github.com', 'windows')).toBe(true);
    });
    it('windows: Invoke-WebRequest -Uri <url> also passes', () => {
      expect(ex('reseau', 'curl').validate('invoke-webrequest -uri https://api.github.com', 'windows')).toBe(true);
    });
    it('THI-316: curl without a URL does not pass on any env', () => {
      expect(ex('reseau', 'curl').validate('curl foo', 'linux')).toBe(false);
      expect(ex('reseau', 'curl').validate('curl foo', 'windows')).toBe(false);
    });
  });

  describe('reseau/wget', () => {
    it('all 3 envs: wget <url> passes', () => {
      expect(ex('reseau', 'wget').validate('wget https://example.com/fichier.zip', 'linux')).toBe(true);
      expect(ex('reseau', 'wget').validate('wget https://example.com/fichier.zip', 'macos')).toBe(true);
      expect(ex('reseau', 'wget').validate('wget https://example.com/fichier.zip', 'windows')).toBe(true);
    });
    it('windows: iwr / Invoke-WebRequest also pass', () => {
      expect(ex('reseau', 'wget').validate('iwr https://example.com/fichier.zip -OutFile fichier.zip', 'windows')).toBe(true);
    });
  });

  describe('reseau/dns', () => {
    it('all 3 envs: nslookup example.com passes', () => {
      expect(ex('reseau', 'dns').validate('nslookup example.com', 'linux')).toBe(true);
      expect(ex('reseau', 'dns').validate('nslookup example.com', 'macos')).toBe(true);
      expect(ex('reseau', 'dns').validate('nslookup example.com', 'windows')).toBe(true);
    });
    it('dig passes (native Linux/macOS, also accepted on Windows branch)', () => {
      expect(ex('reseau', 'dns').validate('dig example.com', 'linux')).toBe(true);
      expect(ex('reseau', 'dns').validate('dig example.com', 'windows')).toBe(true);
    });
  });

  describe('reseau/ssh', () => {
    it('all 3 envs: ssh-keygen -t ed25519 passes (OpenSSH native cross-OS)', () => {
      expect(ex('reseau', 'ssh').validate('ssh-keygen -t ed25519', 'linux')).toBe(true);
      expect(ex('reseau', 'ssh').validate('ssh-keygen -t ed25519', 'macos')).toBe(true);
      expect(ex('reseau', 'ssh').validate('ssh-keygen -t ed25519', 'windows')).toBe(true);
    });
  });

  describe('reseau/scp', () => {
    it('all 3 envs: scp file to remote passes (scp native cross-OS)', () => {
      const cmd = 'scp Documents/notes.txt user@serveur.example.com:/home/user/';
      expect(ex('reseau', 'scp').validate(cmd, 'linux')).toBe(true);
      expect(ex('reseau', 'scp').validate(cmd, 'macos')).toBe(true);
      expect(ex('reseau', 'scp').validate(cmd, 'windows')).toBe(true);
    });
  });
});
