/**
 * TeachingSection (profile page) — Espace enseignement phase 1b.
 * The data hook is mocked: server rules are tested against Postgres
 * (supabase/tests/038_class_management.test.sql).
 */
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { UseMyClassesAndRequestResult } from '@/lib/hooks/useMyClassesAndRequest';

const state: { value: UseMyClassesAndRequestResult } = { value: {} as UseMyClassesAndRequestResult };

vi.mock('@/lib/hooks/useMyClassesAndRequest', () => ({
  TEACHER_NOTE_MIN: 10,
  TEACHER_NOTE_MAX: 300,
  useMyClassesAndRequest: () => state.value,
}));

const { TeachingSection } = await import('../app/components/profile/TeachingSection');

function base(overrides: Partial<UseMyClassesAndRequestResult> = {}): UseMyClassesAndRequestResult {
  return {
    loading: false,
    loadFailed: false,
    classes: [],
    request: { role: 'student', note: null, requestedAt: null },
    busy: false,
    error: null,
    requestTeacher: vi.fn(async () => true),
    cancelRequest: vi.fn(async () => true),
    leaveClass: vi.fn(async () => true),
    ...overrides,
  };
}

function renderSection() {
  return render(
    <MemoryRouter>
      <TeachingSection />
    </MemoryRouter>,
  );
}

describe('TeachingSection', () => {
  beforeEach(() => {
    state.value = base();
  });

  it('lets a student send a teacher request with a note', async () => {
    renderSection();
    fireEvent.click(screen.getByRole('button', { name: /je suis enseignant/i }));
    fireEvent.change(screen.getByLabelText(/où et quoi enseignes-tu/i), {
      target: { value: 'Prof d’informatique, Athénée X' },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /envoyer ma demande/i }));
    });
    expect(state.value.requestTeacher).toHaveBeenCalledWith('Prof d’informatique, Athénée X');
  });

  it('shows a pending request and withdraws it only after confirmation', async () => {
    state.value = base({ request: { role: 'pending_teacher', note: 'Formateur', requestedAt: '2026-12-14T10:00:00Z' } });
    renderSection();
    expect(screen.getByText(/en cours d.examen/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /retirer ma demande/i }));
    expect(state.value.cancelRequest).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /confirmer le retrait de la demande/i }));
    });
    expect(state.value.cancelRequest).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: /je suis enseignant/i })).toBeNull();
  });

  it('lists joined classes and leaves one after confirmation', async () => {
    state.value = base({
      classes: [{ classId: 'c1', name: 'Rhéto B', archived: true, enrolledAt: '2026-12-01T08:00:00Z' }],
    });
    renderSection();
    expect(screen.getByText('Rhéto B')).toBeTruthy();
    expect(screen.getByText('Fermée')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Quitter la classe Rhéto B' }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /confirmer : quitter/i }));
    });
    expect(state.value.leaveClass).toHaveBeenCalledWith('c1');
  });

  it('sends a teacher to their classes, an institution admin to the institution space', () => {
    state.value = base({ request: { role: 'teacher', note: null, requestedAt: null } });
    const { unmount } = renderSection();
    expect(screen.getByRole('link', { name: /mes classes enseignant/i }).getAttribute('href')).toBe('/app/teacher');
    unmount();
    state.value = base({ request: { role: 'institution_admin', note: null, requestedAt: null } });
    renderSection();
    expect(screen.getByRole('link', { name: /espace établissement/i }).getAttribute('href')).toBe('/app/institution');
  });

  it('says so when the data could not be loaded, instead of an empty list', () => {
    state.value = base({ loadFailed: true, error: 'Impossible de charger tes classes et ta demande.', request: { role: null, note: null, requestedAt: null } });
    renderSection();
    expect(screen.getByRole('alert').textContent).toMatch(/Impossible de charger/);
    expect(screen.queryByText(/aucune classe/)).toBeNull();
  });
});
