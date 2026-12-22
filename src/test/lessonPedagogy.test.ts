/**
 * An exercise makes the learner think (request @thierry, 21/12/2026: "I select,
 * I copy, I paste, well done" teaches nothing). On that day 80 of the 82 lessons
 * with an exercise wrote the command in the instruction. The rule since:
 *
 * 1. the instruction and the hints never contain the command that solves a step;
 * 2. the theory of the lesson, or of an earlier one, shows every program and
 *    every option that command needs, for the learner's own system;
 * 3. the page unlocks the answer after a few failed tries (exerciseHelp.ts).
 *
 * TO_REWRITE lists the modules still written the old way. It may only shrink.
 */
import { describe, it, expect } from 'vitest';
import { curriculum, type EnvId } from '../app/data/curriculum';
import { exerciseTexts } from '../app/data/exerciseSteps';
import { LESSON_SOLUTIONS } from '../app/data/lessonSolutions';
import { localizeLesson } from '../app/i18n/lessons';

const ENVS: EnvId[] = ['linux', 'macos', 'windows'];

const TO_REWRITE = new Set(['ia-dev']);

/** The very first command ever typed: the learner discovers the prompt itself. */
const GUIDED = new Set(['navigation/orientation']);

const norm = (s: string) => s.replace(/\s+/g, ' ').trim();
const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** `text` holds `words` on their own: `pwd` does not count inside `cwd`, nor `ls` inside `false`. */
const holds = (text: string, words: string) =>
  new RegExp(`(?<![\\w.-])${escapeRegExp(words)}(?![\\w-])`, 'i').test(text);

const cases = curriculum.flatMap((m) =>
  m.lessons.filter((l) => l.exercise).flatMap((l) => ENVS.map((env) => ({ key: `${m.id}/${l.id}`, module: m.id, env, lesson: l }))),
);
const solutionOf = (key: string, env: EnvId) => LESSON_SOLUTIONS[key][env] ?? LESSON_SOLUTIONS[key].all ?? [];
const rewritten = cases.filter((c) => !TO_REWRITE.has(c.module) && !GUIDED.has(c.key));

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
    return (words[0] === 'sudo' ? words.slice(0, 2) : words.slice(0, 1)).filter((w) => /^[A-Za-z]/.test(w));
  });
}
const options = (command: string): string[] => command.split(/\s+/).filter((w) => /^--?[A-Za-z]/.test(w));

describe('exercises make the learner think', () => {
  it.each(rewritten)('$key [$env] — neither the instruction nor a hint gives the command', ({ key, module, env, lesson }) => {
    for (const locale of ['fr', 'en'] as const) {
      const text = norm(exerciseTexts(localizeLesson(module, lesson, locale).exercise!, env).join(' \n '));
      for (const cmd of solutionOf(key, env)) expect(holds(text, norm(cmd)), `${locale}: « ${cmd} » is given away`).toBe(false);
    }
  });

  it.each(rewritten)('$key [$env] — the theory teaches every program and option of the solution', ({ key, env }) => {
    const theory = theoryUpTo(key, env);
    for (const cmd of solutionOf(key, env)) {
      for (const word of [...programs(cmd), ...options(cmd)]) expect(holds(theory, word), `${word} (« ${cmd} ») is never shown`).toBe(true);
    }
  });

  it('the modules still to rewrite exist', () => {
    const ids = new Set(curriculum.map((m) => m.id));
    expect([...TO_REWRITE].filter((id) => !ids.has(id))).toEqual([]);
  });
});

describe('modules still to rewrite: the command stays in the lesson until then', () => {
  it.each(cases.filter((c) => TO_REWRITE.has(c.module)))('$key [$env]', ({ key, env, lesson }) => {
    const shown = norm(exerciseTexts(lesson.exercise!, env).join(' '));
    for (const cmd of solutionOf(key, env)) expect(shown).toContain(norm(cmd));
  });
});
