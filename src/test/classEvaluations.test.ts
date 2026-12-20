import { describe, expect, it } from 'vitest';
import { EVALUATION_COMMENT_MAX, isEvaluationLevel, normaliseEvaluationComment } from '@/lib/teacher/evaluations';
import { TEACHER_COPY } from '@/app/i18n/teacher';

describe('class evaluations (migration 043)', () => {
  it('knows the three levels of the database CHECK and nothing else', () => {
    expect(['acquired', 'in_progress', 'not_acquired'].every(isEvaluationLevel)).toBe(true);
    expect(isEvaluationLevel('excellent')).toBe(false);
    expect(isEvaluationLevel(3)).toBe(false);
  });

  it('cleans the comment the way the database accepts it', () => {
    expect(normaliseEvaluationComment('   ')).toBeNull();
    expect(normaliseEvaluationComment('  Bien  ')).toBe('Bien');
    expect(normaliseEvaluationComment('a\u202Eb\u0007c')).toBe('abc');
    expect(normaliseEvaluationComment('ligne 1\nligne 2')).toBe('ligne 1\nligne 2');
    expect(normaliseEvaluationComment('x'.repeat(600))).toHaveLength(EVALUATION_COMMENT_MAX);
    // 499 letters then emojis: the cut keeps whole characters.
    expect(Array.from(normaliseEvaluationComment('x'.repeat(499) + '😀😀') ?? '')).toHaveLength(EVALUATION_COMMENT_MAX);
  });

  it('names every level in French and in English', () => {
    for (const locale of ['fr', 'en'] as const) {
      const levels = TEACHER_COPY[locale].evaluation.levels;
      expect(Object.keys(levels).sort()).toEqual(['acquired', 'in_progress', 'not_acquired']);
    }
    expect(TEACHER_COPY.en.evaluation.levels.acquired).toBe('Achieved');
  });
});
