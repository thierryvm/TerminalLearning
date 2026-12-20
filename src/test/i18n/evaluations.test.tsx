/**
 * Evaluations (Espace enseignement, phase 3, brique 3 bis): the student's
 * « Mes évaluations » on the profile, same component in both languages.
 * The rules (who writes, who reads) are tested against Postgres (043).
 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { MY_EVALUATIONS_COPY } from '@/app/i18n/evaluations';
import { TEACHER_COPY } from '@/app/i18n/teacher';
import { LocaleProvider, type Locale } from '@/app/i18n/locale';
import { auditPairs, frenchLeftovers, pairsOf, wordsOf } from './toolkit';

const hook = {
  value: {
    loading: false,
    failed: false,
    evaluations: [
      { classId: 'c1', className: 'Rhéto B', level: 'acquired' as const, comment: 'Bonne autonomie', updatedAt: '2026-12-18T10:00:00Z' },
    ],
  },
};
vi.mock('@/lib/hooks/useMyEvaluations', () => ({ useMyEvaluations: () => hook.value }));

const { MyEvaluationsSection } = await import('../../app/components/profile/MyEvaluationsSection');

function renderIn(locale: Locale) {
  return render(
    <LocaleProvider locale={locale}>
      <MyEvaluationsSection />
    </LocaleProvider>,
  );
}

afterEach(cleanup);

describe('student evaluations: same section, other words', () => {
  it('has every text in English, with the same levels as the teacher', () => {
    const pairs = pairsOf(MY_EVALUATIONS_COPY.fr, MY_EVALUATIONS_COPY.en);
    expect(auditPairs(pairs, { sameInBoth: [] })).toEqual([]);
    for (const locale of ['fr', 'en'] as const) {
      expect(MY_EVALUATIONS_COPY[locale].levels).toEqual(TEACHER_COPY[locale].evaluation.levels);
    }
  });

  it('shows the class, the level, the comment and the date', () => {
    renderIn('fr');
    expect(screen.getByRole('heading', { name: 'Mes évaluations' })).toBeTruthy();
    expect(screen.getByText('Acquis')).toBeTruthy();
    expect(screen.getByText('Bonne autonomie')).toBeTruthy();
    expect(screen.getByText('Mise à jour le 18/12/2026')).toBeTruthy();
  });

  it('leaves no French word on the English page but the teacher’s own text', () => {
    const { container } = renderIn('en');
    expect(screen.getByRole('heading', { name: 'My assessments' })).toBeTruthy();
    expect(screen.getByText('Achieved')).toBeTruthy();
    expect(frenchLeftovers(wordsOf(container), ['Rhéto', 'Bonne', 'autonomie'])).toEqual([]);
  });

  it('shows nothing to a learner with no evaluation', () => {
    hook.value = { loading: false, failed: false, evaluations: [] };
    const { container } = renderIn('fr');
    expect(container.textContent).toBe('');
  });
});
