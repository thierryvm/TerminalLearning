/**
 * Espace enseignement phase 2 — a career path given as homework.
 * Pure helpers, the teacher's section and the student's section. Data hooks are
 * mocked: server rules are tested against Postgres
 * (supabase/tests/040_class_assignments.test.sql).
 */
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CAREER_PATHS, findCareerPath } from '@/app/data/careerPaths';
import type { UseClassAssignmentsResult } from '@/lib/hooks/useClassAssignments';
import type { MyAssignment } from '@/lib/hooks/useMyAssignments';
import {
  assignmentLessons,
  classAssignmentProgress,
  daysUntil,
  dueLabel,
  isoDay,
  myAssignmentProgress,
} from '@/lib/teacher/assignments';
import type { ClassProgressRow } from '@/lib/teacher/classProgress';

const teacher: { value: UseClassAssignmentsResult } = { value: {} as UseClassAssignmentsResult };
const student: { value: { loading: boolean; failed: boolean; assignments: MyAssignment[] } } = {
  value: { loading: false, failed: false, assignments: [] },
};
const done = new Set<string>();

vi.mock('@/lib/hooks/useClassAssignments', () => ({ useClassAssignments: () => teacher.value }));
const role: { value: string } = { value: 'teacher' };
vi.mock('@/lib/hooks/useUserRole', () => ({ useUserRole: () => ({ role: role.value, loading: false }) }));
vi.mock('@/lib/hooks/useMyAssignments', () => ({ useMyAssignments: () => student.value }));
vi.mock('@/app/context/ProgressContext', () => ({
  useProgress: () => ({ isLessonEarned: (m: string, l: string) => done.has(`${m}/${l}`) }),
}));

const { ClassAssignmentsSection } = await import('../app/components/teacher/ClassAssignmentsSection');
const { MyAssignmentsSection } = await import('../app/components/profile/MyAssignmentsSection');

const dev = findCareerPath('developpeur')!;
const devKeys = assignmentLessons(dev).map((l) => l.key);

function row(student_id: string, display_name: string, lesson_id: string | null): ClassProgressRow {
  return { student_id, display_name, enrolled_at: '2026-12-01T00:00:00Z', lesson_id, completed_at: lesson_id ? '2026-12-02T00:00:00Z' : null };
}

function teacherState(overrides: Partial<UseClassAssignmentsResult> = {}): UseClassAssignmentsResult {
  return { loading: false, loadFailed: false, assignments: [], busy: null, error: null, give: vi.fn(async () => true), close: vi.fn(async () => true), ...overrides };
}

describe('assignment helpers', () => {
  it('lists the key lessons of a path in order, as progress keys', () => {
    expect(devKeys[0]).toBe('navigation/pwd');
    expect(devKeys).toHaveLength(dev.steps.reduce((n, s) => n + s.lessons.length, 0));
    expect(new Set(devKeys).size).toBe(devKeys.length);
  });

  it('counts only the key lessons of the path for each student', () => {
    const rows = [
      row('a', 'Alice', 'navigation/pwd'),
      row('a', 'Alice', 'navigation/ls'),
      row('a', 'Alice', 'lecture/cat'), // not a key lesson of this path
      row('b', 'Bob', null),
    ];
    const out = classAssignmentProgress(rows, dev);
    expect(out.map((s) => [s.displayName, s.done, s.total])).toEqual([
      ['Alice', 2, devKeys.length],
      ['Bob', 0, devKeys.length],
    ]);
    expect(out[0].next?.key).toBe('navigation/cd');
    expect(out[1].next?.key).toBe('navigation/pwd');
  });

  it('has no next lesson once every key lesson is done', () => {
    const out = classAssignmentProgress(devKeys.map((k) => row('a', 'Alice', k)), dev);
    expect(out[0]).toMatchObject({ done: devKeys.length, next: null });
  });

  it('computes the student’s own progress', () => {
    const p = myAssignmentProgress(dev, (m, l) => `${m}/${l}` === 'navigation/pwd');
    expect(p).toMatchObject({ done: 1, total: devKeys.length });
    expect(p.next?.key).toBe('navigation/ls');
  });

  it('counts days to a due date on local calendar days', () => {
    const today = new Date(2026, 11, 15, 23, 30);
    expect(daysUntil('2026-12-15', today)).toBe(0);
    expect(daysUntil('2026-12-16', today)).toBe(1);
    expect(daysUntil('2027-01-14', today)).toBe(30);
    expect(daysUntil('2026-12-13', today)).toBe(-2);
    expect(dueLabel(null, today)).toBe('Sans échéance');
    expect(dueLabel('2026-12-15', today)).toBe("À rendre aujourd'hui");
    expect(dueLabel('2026-12-16', today)).toBe('À rendre demain');
    expect(dueLabel('2026-12-14', today)).toBe('Échéance dépassée de 1 jour');
    expect(dueLabel('2026-12-12', today)).toBe('Échéance dépassée de 3 jours');
    expect(isoDay(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('ClassAssignmentsSection (teacher)', () => {
  beforeEach(() => {
    teacher.value = teacherState();
    role.value = 'teacher';
  });

  function renderTeacher(archived = false, rows: ClassProgressRow[] = []) {
    return render(
      <MemoryRouter>
        <ClassAssignmentsSection classId="c1" archived={archived} rows={rows} />
      </MemoryRouter>,
    );
  }

  it('offers to give a path and sends the choice', async () => {
    const give = vi.fn(async () => true);
    teacher.value = teacherState({ give });
    renderTeacher();
    fireEvent.click(screen.getByRole('button', { name: 'Donner un parcours' }));
    const submit = screen.getByRole('button', { name: 'Donner ce parcours' });
    expect(submit).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Parcours'), { target: { value: 'data' } });
    fireEvent.change(screen.getByLabelText('Consigne pour la classe (facultative)'), { target: { value: '  Avant Noël  ' } });
    fireEvent.click(submit);
    await vi.waitFor(() => expect(give).toHaveBeenCalledWith('data', null, '  Avant Noël  '));
  });

  it('does not offer a path that is already given', () => {
    teacher.value = teacherState({
      assignments: [{ id: 'a1', pathSlug: 'data', dueOn: null, note: null, createdAt: '2026-12-15T00:00:00Z' }],
    });
    renderTeacher();
    fireEvent.click(screen.getByRole('button', { name: 'Donner un parcours' }));
    const options = within(screen.getByLabelText('Parcours')).getAllByRole('option').map((o) => o.getAttribute('value'));
    expect(options).not.toContain('data');
    expect(options).toHaveLength(CAREER_PATHS.length); // the placeholder + every other path
  });

  it('shows each student’s key lessons and closes only after confirmation', async () => {
    const close = vi.fn(async () => true);
    teacher.value = teacherState({
      close,
      assignments: [{ id: 'a1', pathSlug: 'developpeur', dueOn: null, note: 'Pour janvier', createdAt: '2026-12-15T00:00:00Z' }],
    });
    renderTeacher(false, [row('a', 'Alice', 'navigation/pwd'), row('b', 'Bob', null)]);
    expect(screen.getByText('Pour janvier')).toBeInTheDocument();
    expect(screen.getByLabelText(`Alice : 1 leçons clés réussies sur ${devKeys.length}`)).toBeInTheDocument();
    expect(screen.getByText(/personne n’a encore tout réussi/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: `Clore le devoir ${dev.title}` }));
    expect(close).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: `Confirmer : clore le devoir ${dev.title}` }));
    await vi.waitFor(() => expect(close).toHaveBeenCalledWith('a1'));
  });

  it('does not offer to give a path in a closed class', () => {
    renderTeacher(true);
    expect(screen.queryByRole('button', { name: 'Donner un parcours' })).not.toBeInTheDocument();
    expect(screen.getByText(/Rouvre la classe/)).toBeInTheDocument();
  });

  it('lets a super_admin read but not give or close', () => {
    role.value = 'super_admin';
    teacher.value = teacherState({
      assignments: [{ id: 'a1', pathSlug: 'data', dueOn: null, note: null, createdAt: '2026-12-15T00:00:00Z' }],
    });
    renderTeacher();
    expect(screen.queryByRole('button', { name: 'Donner un parcours' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Clore le devoir/ })).not.toBeInTheDocument();
  });

  it('shows a load failure, not an empty list', () => {
    teacher.value = teacherState({ loadFailed: true, error: 'load' });
    renderTeacher();
    expect(screen.getByRole('alert')).toHaveTextContent('Impossible de charger');
    expect(screen.queryByText(/Aucun devoir/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Donner un parcours' })).not.toBeInTheDocument();
  });

  it('ignores an assignment whose path no longer exists', () => {
    teacher.value = teacherState({
      assignments: [{ id: 'x', pathSlug: 'disparu', dueOn: null, note: 'fantôme', createdAt: '2026-12-15T00:00:00Z' }],
    });
    renderTeacher();
    expect(screen.queryByText('fantôme')).not.toBeInTheDocument();
  });
});

describe('MyAssignmentsSection (student)', () => {
  beforeEach(() => {
    done.clear();
    student.value = { loading: false, failed: false, assignments: [] };
  });

  function renderStudent() {
    return render(
      <MemoryRouter>
        <MyAssignmentsSection />
      </MemoryRouter>,
    );
  }

  it('stays silent on a failed read when the dashboard asks for it', () => {
    student.value = { loading: false, failed: true, assignments: [] };
    const { container } = render(<MyAssignmentsSection hideOnError />);
    expect(container).toBeEmptyDOMElement();
  });

  it('shows nothing without an assignment', () => {
    const { container } = renderStudent();
    expect(container).toBeEmptyDOMElement();
  });

  it('shows the path, the class, the note and the next key lesson', () => {
    done.add('navigation/pwd');
    student.value = {
      loading: false,
      failed: false,
      assignments: [{ id: 'a1', className: 'Rhéto B', pathSlug: 'developpeur', dueOn: null, note: 'Bon courage' }],
    };
    renderStudent();
    expect(screen.getByRole('heading', { name: 'Mes devoirs' })).toBeInTheDocument();
    expect(screen.getByText('Rhéto B')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: dev.title })).toHaveAttribute('href', '/parcours/developpeur');
    expect(screen.getByText(`1/${devKeys.length} leçons clés`)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Prochaine leçon/ })).toHaveAttribute('href', '/app/learn/navigation/ls');
  });

  it('flags a late assignment that is not finished', () => {
    student.value = {
      loading: false,
      failed: false,
      assignments: [{ id: 'a1', className: 'Rhéto B', pathSlug: 'developpeur', dueOn: '2020-01-01', note: null }],
    };
    renderStudent();
    expect(screen.getByText('En retard')).toBeInTheDocument();
  });

  it('says so when every key lesson is done', () => {
    devKeys.forEach((k) => done.add(k));
    student.value = {
      loading: false,
      failed: false,
      assignments: [{ id: 'a1', className: 'Rhéto B', pathSlug: 'developpeur', dueOn: '2020-01-01', note: null }],
    };
    renderStudent();
    expect(screen.getByText('Tu as réussi toutes les leçons clés de ce parcours.')).toBeInTheDocument();
    expect(screen.queryByText('En retard')).not.toBeInTheDocument();
  });
});
