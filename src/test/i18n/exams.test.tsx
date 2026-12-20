/**
 * The épreuve page speaks both languages: same keys, same number of rules,
 * no French left in the English texts, and each task has both statements.
 */
import { describe, expect, it } from 'vitest';
import { EXAM_COPY } from '@/app/i18n/exams';
import { FOUNDATIONS_TASKS, drawFoundations } from '@/app/data/exams/fondations';
import { localizePath } from '@/app/i18n/paths';

const FRENCH = /\b(le|la|les|tu|ton|ta|tes|une|des|est|dans|épreuve|réussie?)\b/i;

describe('épreuve copy', () => {
  it('has the same keys and rules in French and English', () => {
    expect(Object.keys(EXAM_COPY.en).sort()).toEqual(Object.keys(EXAM_COPY.fr).sort());
    expect(EXAM_COPY.en.rules).toHaveLength(EXAM_COPY.fr.rules.length);
  });

  it('has no French in the English texts', () => {
    const en = EXAM_COPY.en;
    const texts = Object.values(en).flatMap((v) =>
      typeof v === 'string' ? [v] : Array.isArray(v) ? v : [String((v as (...a: never[]) => unknown)(...([] as never[])))],
    );
    for (const text of [...texts, ...en.welcome('chantier-ab12'), en.score(3, 7)]) {
      expect(text, text).not.toMatch(FRENCH);
    }
  });

  it('gives every task a statement in both languages', () => {
    const s = drawFoundations('i18n');
    for (const task of FOUNDATIONS_TASKS) {
      expect(task.text.fr(s).length).toBeGreaterThan(10);
      const en = task.text.en(s);
      expect(en, en).not.toMatch(/\b(le|la|tu|dans|crée|copie)\b/i);
    }
  });
});

describe('épreuve route', () => {
  it('has an English twin, so an English learner stays in /en', () => {
    expect(localizePath('/app/epreuve/fondations', 'en')).toBe('/en/app/epreuve/fondations');
  });
});
