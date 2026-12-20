/**
 * TeacherClassPage — Espace enseignement phase 1.
 * The data hook and the role gate are mocked: the RPC authorisation itself is
 * tested against Postgres (migration 036), this file checks what the teacher sees.
 */
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';

import { curriculum } from '@/app/data/curriculum';
import type { UseClassProgressResult } from '@/lib/hooks/useClassProgress';

const hookState: { value: UseClassProgressResult } = {
  value: { status: 'loading', classInfo: null, rows: [], refresh: async () => {} },
};

vi.mock('@/lib/hooks/useClassProgress', () => ({
  useClassProgress: () => hookState.value,
}));
const manage = {
  busy: null,
  error: null,
  clearError: vi.fn(),
  rename: vi.fn(async () => true),
  setArchived: vi.fn(async () => true),
  regenerateCode: vi.fn(async () => true),
  removeStudent: vi.fn(async () => true),
};
vi.mock('@/lib/hooks/useClassManagement', () => ({
  CLASS_NAME_MAX: 80,
  useClassManagement: () => manage,
}));
// Assignments (phase 2) have their own tests in assignments.test.tsx.
vi.mock('@/lib/hooks/useClassAssignments', () => ({
  useClassAssignments: () => ({ loading: false, loadFailed: false, assignments: [], busy: null, error: null, give: vi.fn(), close: vi.fn() }),
}));
// Evaluations (brique 3 bis): the rules are tested against Postgres (043).
const evaluations = {
  evaluations: {} as Record<string, { student_id: string; level: 'acquired' | 'in_progress' | 'not_acquired'; comment: string | null; updated_at: string }>,
  loaded: true,
  loadFailed: false,
  busy: null as string | null,
  save: vi.fn(async () => true),
  clear: vi.fn(async () => true),
};
vi.mock('@/lib/hooks/useClassEvaluations', () => ({ useClassEvaluations: () => evaluations }));
vi.mock('@/lib/hooks/useUserRole', () => ({ useUserRole: () => ({ role: 'teacher', loading: false }) }));
vi.mock('../app/components/auth/RequireRole', () => ({
  RequireRole: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

const { TeacherClassPage } = await import('../app/components/teacher/TeacherClassPage');

const CLASS_ID = '11111111-2222-3333-4444-555555555555';
const first = curriculum[0];

function renderPage() {
  return render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[`/app/teacher/classes/${CLASS_ID}`]}>
        <Routes>
          <Route path="/app/teacher/classes/:classId" element={<TeacherClassPage />} />
        </Routes>
      </MemoryRouter>
    </HelmetProvider>,
  );
}

const classInfo = { id: CLASS_ID, name: 'Rhéto B', invitation_code: 'abc123def456', created_at: '2026-12-01T08:00:00Z', archived_at: null };

describe('TeacherClassPage', () => {
  it('shows one row per student with progress, activity and the next lesson', () => {
    const recent = new Date(Date.now() - 86_400_000).toISOString();
    hookState.value = {
      status: 'ready',
      classInfo,
      refresh: async () => {},
      rows: [
        { student_id: 's1', display_name: 'Alice', enrolled_at: '2026-12-01T08:00:00Z', lesson_id: `${first.id}/${first.lessons[0].id}`, completed_at: recent },
        { student_id: 's2', display_name: 'Bob', enrolled_at: '2026-12-01T08:00:00Z', lesson_id: null, completed_at: null },
      ],
    };
    renderPage();
    expect(screen.getByRole('heading', { level: 1, name: 'Rhéto B' })).toBeTruthy();
    const students = screen.getByRole('region', { name: 'Élèves' });
    const alice = within(students).getByRole('row', { name: /Alice/ });
    expect(within(alice).getByText('Hier')).toBeTruthy();
    expect(within(alice).queryByText('À relancer')).toBeNull();
    const bob = within(students).getByRole('row', { name: /Bob/ });
    expect(within(bob).getByText('Aucune leçon réussie')).toBeTruthy();
    expect(within(bob).getByText('À relancer')).toBeTruthy();
    const next = within(bob).getByRole('link');
    expect(next.getAttribute('href')).toBe(`/app/learn/${first.id}/${first.lessons[0].id}`);
    expect(screen.getByRole('button', { name: /exporter en csv/i }).hasAttribute('disabled')).toBe(false);
    // Nothing on the page looks like an email address.
    expect(document.body.textContent ?? '').not.toMatch(/\S+@\S+\.\S+/);
  });

  it('explains an empty class and disables the export', () => {
    hookState.value = { status: 'ready', classInfo, rows: [], refresh: async () => {} };
    renderPage();
    expect(screen.getByText(/Personne n.a encore rejoint cette classe/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /exporter en csv/i }).hasAttribute('disabled')).toBe(true);
  });

  it('gives the same neutral answer for a missing class and a class that is not yours', () => {
    hookState.value = { status: 'not-found', classInfo: null, rows: [], refresh: async () => {} };
    renderPage();
    expect(screen.getByRole('heading', { name: 'Classe introuvable' })).toBeTruthy();
  });

  it('removes a student only after a second, explicit click', async () => {
    const refresh = vi.fn(async () => {});
    hookState.value = {
      status: 'ready',
      classInfo,
      refresh,
      rows: [{ student_id: 's2', display_name: 'Bob', enrolled_at: '2026-12-01T08:00:00Z', lesson_id: null, completed_at: null }],
    };
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Retirer Bob de la classe' }));
    expect(manage.removeStudent).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Confirmer le retrait de Bob' }));
    });
    expect(manage.removeStudent).toHaveBeenCalledWith('s2');
    expect(refresh).toHaveBeenCalled();
  });

  it('asks for confirmation before replacing the invitation code', async () => {
    hookState.value = { status: 'ready', classInfo, rows: [], refresh: async () => {} };
    renderPage();
    expect(screen.getByText('abc123def456')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Nouveau code' }));
    expect(manage.regenerateCode).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Confirmer : l.ancien code ne marchera plus/ }));
    });
    expect(manage.regenerateCode).toHaveBeenCalledTimes(1);
  });

  it('shows a closed class without its code, with a way to reopen it', async () => {
    hookState.value = { status: 'ready', classInfo: { ...classInfo, archived_at: '2026-12-14T10:00:00Z' }, rows: [], refresh: async () => {} };
    renderPage();
    expect(screen.getByText('Classe fermée')).toBeTruthy();
    expect(screen.queryByText('abc123def456')).toBeNull();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Rouvrir la classe' }));
    });
    expect(manage.setArchived).toHaveBeenCalledWith(false);
  });

  it('lets the teacher give a level and a comment to a student', async () => {
    evaluations.evaluations = {};
    evaluations.save.mockClear();
    hookState.value = {
      status: 'ready',
      classInfo,
      refresh: async () => {},
      rows: [{ student_id: 's1', display_name: 'Alice', enrolled_at: '2026-12-01T08:00:00Z', lesson_id: null, completed_at: null }],
    };
    renderPage();
    const alice = within(screen.getByRole('region', { name: 'Élèves' })).getByRole('row', { name: /Alice/ });
    expect(within(alice).getByText('Pas encore évalué')).toBeTruthy();
    fireEvent.click(within(alice).getByRole('button', { name: 'Évaluer Alice' }));
    const levels = within(alice).getByRole('group', { name: 'Niveau de Alice' });
    fireEvent.click(within(levels).getByRole('button', { name: 'Acquis' }));
    expect(within(levels).getByRole('button', { name: 'Acquis' }).getAttribute('aria-pressed')).toBe('true');
    expect(within(levels).getByRole('button', { name: 'En cours' }).getAttribute('aria-pressed')).toBe('false');
    fireEvent.change(within(alice).getByLabelText(/Commentaire/), { target: { value: 'Bonne autonomie' } });
    await act(async () => {
      fireEvent.click(within(alice).getByRole('button', { name: 'Enregistrer' }));
    });
    expect(evaluations.save).toHaveBeenCalledWith('s1', 'acquired', 'Bonne autonomie');
  });

  it('shows a saved evaluation and freezes it in a closed class', () => {
    evaluations.evaluations = {
      s1: { student_id: 's1', level: 'in_progress', comment: 'Revoir les permissions', updated_at: '2026-12-18T10:00:00Z' },
    };
    hookState.value = {
      status: 'ready',
      classInfo: { ...classInfo, archived_at: '2026-12-19T10:00:00Z' },
      refresh: async () => {},
      rows: [{ student_id: 's1', display_name: 'Alice', enrolled_at: '2026-12-01T08:00:00Z', lesson_id: null, completed_at: null }],
    };
    renderPage();
    const alice = within(screen.getByRole('region', { name: 'Élèves' })).getByRole('row', { name: /Alice/ });
    expect(within(alice).getByText('En cours')).toBeTruthy();
    expect(within(alice).getByText('Revoir les permissions')).toBeTruthy();
    expect(within(alice).getByText('Classe fermée : évaluation figée.')).toBeTruthy();
    expect(within(alice).queryByRole('button', { name: 'Évaluer Alice' })).toBeNull();
  });
});
