/**
 * What the AI tutor receives about the open lesson: all the learner can read
 * in the theory and the statement, and nothing that leads to the solution.
 */
import { describe, expect, it } from 'vitest';

import { curriculum, type EnvId } from '@/app/data/curriculum';
import { exerciseSteps, stepHint, stepInstruction } from '@/app/data/exerciseSteps';
import { buildLessonContent, LESSON_THEORY_MAX_CHARS } from '@/app/data/lessonContext';
import { localizeLesson } from '@/app/i18n/lessons';

const ENVS: readonly EnvId[] = ['linux', 'macos', 'windows'];
const FRENCH = curriculum.flatMap((mod) => mod.lessons.map((lesson) => ({ mod, lesson })));
/** Both languages: the English lesson is another object, with its own texts. */
const LESSONS = [...FRENCH, ...FRENCH.map(({ mod, lesson }) => ({ mod, lesson: localizeLesson(mod.id, lesson, 'en') }))];

describe('buildLessonContent', () => {
  it('carries the theory and the statement of every lesson, uncut, in the chosen environment', () => {
    for (const { lesson } of LESSONS) {
      for (const env of ENVS) {
        const out = buildLessonContent(lesson, env);
        for (const block of lesson.blocks) expect(out).toContain(block.contentByEnv?.[env] ?? block.content);
        if (lesson.exercise) {
          expect(out).toContain(lesson.exercise.instructionByEnv?.[env] ?? lesson.exercise.instruction);
          if (lesson.exercise.steps) for (const step of exerciseSteps(lesson.exercise)) expect(out).toContain(stepInstruction(step, env));
          expect(out.includes('(a mission:')).toBe(Boolean(lesson.exercise.mission));
        }
        expect(out).not.toContain('[…]');
      }
    }
  });

  it('never carries a hint or a success message', () => {
    for (const { mod, lesson } of LESSONS) {
      const { exercise } = lesson;
      if (!exercise) continue;
      for (const env of ENVS) {
        const out = buildLessonContent(lesson, env);
        const kept = [
          exercise.hintByEnv?.[env] ?? exercise.hint,
          exercise.successMessage,
          ...(exercise.steps ? exerciseSteps(exercise).map((s) => stepHint(s, env)) : []),
        ];
        for (const text of kept) expect(out, `${mod.id}/${lesson.id} ${env}`).not.toContain(text);
      }
    }
  });

  it('follows the language of the lesson it is given', () => {
    const [french, english] = [LESSONS[0].lesson, LESSONS[FRENCH.length].lesson];
    expect(english.blocks[0].content).not.toBe(french.blocks[0].content);
    expect(buildLessonContent(english, 'linux')).toContain(english.blocks[0].content);
  });

  it('cuts a theory that would grow out of proportion', () => {
    const long = { ...LESSONS[0].lesson, blocks: [{ type: 'text' as const, content: 'a'.repeat(LESSON_THEORY_MAX_CHARS + 1) }] };
    expect(buildLessonContent(long, 'linux')).toContain('[…]');
  });
});
