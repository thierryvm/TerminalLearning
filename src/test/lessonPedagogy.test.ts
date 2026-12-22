/**
 * An exercise makes the learner think (request @thierry, 21/12/2026: "I select,
 * I copy, I paste, well done" teaches nothing). On that day 80 of the 82 lessons
 * with an exercise wrote the command in the instruction. The rule since:
 *
 * 1. the instruction and the hints never contain the command that solves a step;
 * 2. the theory of the lesson, or of an earlier one, shows every program and
 *    every option that command needs, for the learner's own system;
 * 3. the page unlocks the answer after a few failed tries (exerciseHelp.ts).
 */
import { describe, it, expect } from 'vitest';
import { curriculum, type EnvId, type Exercise } from '../app/data/curriculum';
import { exerciseTexts } from '../app/data/exerciseSteps';
import { LESSON_SOLUTIONS } from '../app/data/lessonSolutions';
import { localizeLesson } from '../app/i18n/lessons';

const ENVS: EnvId[] = ['linux', 'macos', 'windows'];

const norm = (s: string) => s.replace(/\s+/g, ' ').trim();
const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** `text` holds `words` on their own: `pwd` does not count inside `cwd`, nor `ls` inside `false`. */
const holds = (text: string, words: string) =>
  new RegExp(`(?<![\\w.-])${escapeRegExp(words)}(?![\\w-])`, 'i').test(text);

const cases = curriculum.flatMap((m) =>
  m.lessons.filter((l) => l.exercise).flatMap((l) => ENVS.map((env) => ({ key: `${m.id}/${l.id}`, module: m.id, env, lesson: l }))),
);
const solutionOf = (key: string, env: EnvId) => LESSON_SOLUTIONS[key][env] ?? LESSON_SOLUTIONS[key].all ?? [];

/** The theory `env` shows up to and including lesson `key`, in curriculum order. */
function theoryUpTo(key: string, env: EnvId): string {
  const texts: string[] = [];
  for (const m of curriculum) {
    for (const l of m.lessons) {
      texts.push(...l.blocks.map((b) => b.contentByEnv?.[env] ?? b.content));
      if (`${m.id}/${l.id}` === key) return texts.join('\n');
    }
  }
  return texts.join('\n');
}

/** The programs of a command line, one per pipe segment (`sudo` and the program it runs both count). */
function programs(command: string): string[] {
  // A bar between quotes belongs to a pattern (`grep -E "a|b"`), not to a pipe.
  return command.replace(/"[^"]*"/g, '""').split('|').flatMap((part) => {
    const words = part.trim().replace(/^\(/, '').split(/\s+/);
    // A script the learner writes or finds is not a command to teach.
    // `PS1='…'`: what the theory teaches is the name of the variable.
    return (words[0] === 'sudo' ? words.slice(0, 2) : words.slice(0, 1)).filter((w) => /^[A-Za-z]/.test(w)).map((w) => w.replace(/^([A-Za-z_]\w*)=.*$/s, '$1'));
  });
}
const options = (command: string): string[] => command.split(/\s+/).filter((w) => /^--?[A-Za-z]/.test(w));

/** The shortcuts the solution creates (`alias pro=…`, `function pro {`): the instruction has to give their name. */
const ownNames = (solution: string[]) => new Set(solution.flatMap((c) => /\b(?:alias|function)\s+(\w+)/.exec(c)?.[1] ?? []));
/** The instructions alone, without the hints: what the learner reads first. */
function instructions(exercise: Exercise, env: EnvId): string[] {
  return [exercise, ...(exercise.steps ?? [])].map((e) => e.instructionByEnv?.[env] ?? e.instruction);
}
/** `text` opens a code span on `program`, or asks to type it (« Tapez help »). */
const namesProgram = (text: string, program: string): boolean =>
  new RegExp(`(?:\`|(?<![\\p{L}])(?:tapez|utilisez|lancez|exécutez|type|use|run) (?:simplement |just )?["'«“]?\\s*)${escapeRegExp(program)}(?![\\w.@-])`, 'iu').test(text);

describe('exercises make the learner think', () => {
  it.each(cases)('$key [$env] — the instruction does not name the program, and no hint starts with it', ({ key, module, env, lesson }) => {
    // `sudo` is the rights, not the answer: a step may say a file was made with it.
    const names = [...new Set(solutionOf(key, env).flatMap(programs))].filter((n) => n !== 'sudo' && !ownNames(solutionOf(key, env)).has(n));
    for (const locale of ['fr', 'en'] as const) {
      const exercise = localizeLesson(module, lesson, locale).exercise!;
      const asked = instructions(exercise, env);
      const hints = exerciseTexts(exercise, env).filter((t) => !asked.includes(t));
      for (const name of names) {
        for (const text of asked) expect(namesProgram(text, name), `${locale}: « ${name} » is given away in « ${text} »`).toBe(false);
        for (const hint of hints) expect(namesProgram(hint.split(' ').slice(0, 3).join(' '), name), `${locale}: the hint « ${hint} » starts with « ${name} »`).toBe(false);
      }
    }
  });

  it.each(cases)('$key [$env] — neither the instruction nor a hint gives the command', ({ key, module, env, lesson }) => {
    for (const locale of ['fr', 'en'] as const) {
      const text = norm(exerciseTexts(localizeLesson(module, lesson, locale).exercise!, env).join(' \n '));
      for (const cmd of solutionOf(key, env).filter((c) => !ownNames(solutionOf(key, env)).has(c))) expect(holds(text, norm(cmd)), `${locale}: « ${cmd} » is given away`).toBe(false);
    }
  });

  it.each(cases)('$key [$env] — the theory teaches every program and option of the solution', ({ key, env }) => {
    const theory = theoryUpTo(key, env);
    for (const cmd of solutionOf(key, env).filter((c) => !ownNames(solutionOf(key, env)).has(c))) {
      for (const word of [...programs(cmd), ...options(cmd)]) expect(holds(theory, word), `${word} (« ${cmd} ») is never shown`).toBe(true);
    }
  });
});
