/**
 * TeacherClassPage — Espace enseignement phase 1.
 * The data hook and the role gate are mocked: the RPC authorisation itself is
 * tested against Postgres (migration 036), this file checks what the teacher sees.
 */
import { render, screen, within } from '@testing-library/react';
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

const classInfo = { id: CLASS_ID, name: 'Rhéto B', invitation_code: 'abc123def456', created_at: '2026-12-01T08:00:00Z' };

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
});
