/**
 * Assignments (teacher « Devoirs », student « Mes devoirs ») in French and in
 * English: same components, other words. Data hooks are mocked.
 */
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { findCareerPath } from '@/app/data/careerPaths';
import { ASSIGNMENTS_COPY } from '@/app/i18n/assignments';
import { CAREER_PATHS_EN } from '@/app/i18n/careerPaths';
import { LocaleProvider, type Locale } from '@/app/i18n/locale';
import type { ClassProgressRow } from '@/lib/teacher/classProgress';
import { auditPairs, frenchLeftovers, pairsOf, skeleton, wordsOf } from './toolkit';

vi.mock('@/lib/hooks/useUserRole', () => ({ useUserRole: () => ({ role: 'teacher', loading: false }) }));
vi.mock('@/lib/hooks/useClassAssignments', () => ({
  useClassAssignments: () => ({
    loading: false,
    loadFailed: false,
    assignments: [{ id: 'a1', pathSlug: 'developpeur', dueOn: '2020-01-01', note: null, createdAt: '2026-12-15T00:00:00Z' }],
    busy: null,
    error: 'duplicate',
    give: vi.fn(),
    close: vi.fn(),
  }),
}));
vi.mock('@/lib/hooks/useMyAssignments', () => ({
  useMyAssignments: () => ({
    loading: false,
    failed: false,
    assignments: [{ id: 'a1', className: 'Rhéto B', pathSlug: 'developpeur', dueOn: '2020-01-01', note: null }],
  }),
}));
vi.mock('@/app/context/ProgressContext', () => ({
  useProgress: () => ({ isLessonCompleted: (m: string, l: string) => `${m}/${l}` === 'navigation/pwd' }),
}));

const { ClassAssignmentsSection } = await import('../../app/components/teacher/ClassAssignmentsSection');
const { MyAssignmentsSection } = await import('../../app/components/profile/MyAssignmentsSection');

afterEach(cleanup);

const rows: ClassProgressRow[] = [
  { student_id: 'a', display_name: 'Alice', enrolled_at: '2026-12-01T00:00:00Z', lesson_id: 'navigation/pwd', completed_at: '2026-12-02T00:00:00Z' },
];

function renderIn(locale: Locale) {
  return render(
    <MemoryRouter>
      <LocaleProvider locale={locale}>
        <ClassAssignmentsSection classId="c1" archived={false} rows={rows} />
        <MyAssignmentsSection />
      </LocaleProvider>
    </MemoryRouter>,
  );
}

describe('assignments in two languages', () => {
  it('translates every text faithfully', () => {
    const pairs = pairsOf(ASSIGNMENTS_COPY.fr, ASSIGNMENTS_COPY.en, 'ASSIGNMENTS_COPY');
    expect(pairs.length).toBeGreaterThan(40);
    expect(auditPairs(pairs, { sameInBoth: [] })).toEqual([]);
  });

  it('has the same structure in French and in English', () => {
    const fr = skeleton(renderIn('fr').container);
    cleanup();
    expect(skeleton(renderIn('en').container)).toBe(fr);
  });

  it('is fully in English under the English locale', () => {
    const { container } = renderIn('en');
    const path = findCareerPath('developpeur')!;
    // Names from the data (the class, the student) stay as they are.
    expect(frenchLeftovers(wordsOf(container), ['Rhéto'])).toEqual([]);
    expect(screen.getByRole('heading', { name: 'Assignments' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'My assignments' })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: CAREER_PATHS_EN[path.slug].title })[0]).toHaveAttribute(
      'href',
      '/en/parcours/developpeur',
    );
    expect(screen.getByRole('alert')).toHaveTextContent(ASSIGNMENTS_COPY.en.errors.duplicate);
    expect(screen.getAllByText(/^Overdue by \d+ days$/).length).toBe(2);
    expect(screen.getByText('Late')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^Next lesson: Navigation/ })).toHaveAttribute('href', '/en/app/learn/navigation/ls');
  });

  it('stays in French by default', () => {
    renderIn('fr');
    expect(screen.getByRole('heading', { name: 'Devoirs' })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: findCareerPath('developpeur')!.title })[0]).toHaveAttribute(
      'href',
      '/parcours/developpeur',
    );
  });
});
