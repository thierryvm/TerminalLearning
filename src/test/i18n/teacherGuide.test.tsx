/**
 * Teacher guidance (dashboard shortcut, start-up guide, example table) in
 * French and in English: same components, other words.
 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ClassStartGuide } from '@/app/components/teacher/ClassStartGuide';
import { curriculum } from '@/app/data/curriculum';
import { moduleTitle } from '@/app/i18n/curriculum';
import { LocaleProvider, type Locale } from '@/app/i18n/locale';
import { TEACHER_GUIDE_COPY } from '@/app/i18n/teacherGuide';
import { auditPairs, frenchLeftovers, pairsOf, skeleton, wordsOf } from './toolkit';

afterEach(cleanup);

function renderIn(locale: Locale, archived = false) {
  return render(
    <MemoryRouter>
      <LocaleProvider locale={locale}>
        <ClassStartGuide archived={archived} invitationCode="abc123def456" />
        <h2 id="assignments-heading" tabIndex={-1}>1</h2>
        <h2 id="students-heading" tabIndex={-1}>2</h2>
      </LocaleProvider>
    </MemoryRouter>,
  );
}

describe('teacher guidance in two languages', () => {
  it('translates every text faithfully', () => {
    const pairs = pairsOf(TEACHER_GUIDE_COPY.fr, TEACHER_GUIDE_COPY.en, 'TEACHER_GUIDE_COPY');
    expect(pairs.length).toBeGreaterThan(30);
    // The made-up students' first names are the same in both languages.
    expect(auditPairs(pairs, { sameInBoth: ['Alex', 'Sam', 'Noa'] })).toEqual([]);
  });

  it('renders the same structure in both languages', () => {
    const fr = skeleton(renderIn('fr').container);
    cleanup();
    expect(skeleton(renderIn('en').container)).toBe(fr);
  });

  it('leaves no French in the English page', () => {
    const { container } = renderIn('en');
    expect(frenchLeftovers(wordsOf(container))).toEqual([]);
  });

  it('shows four steps, all available, and a labelled example', () => {
    renderIn('fr');
    expect(screen.getAllByRole('listitem')).toHaveLength(4);
    // Every step works today, evaluation included.
    expect(screen.queryByText('Bientôt')).toBeNull();
    expect(screen.getByText('Exemple')).toBeInTheDocument();
    expect(screen.getByText('Alex')).toBeInTheDocument();
  });

  it('names real modules in the example, in each language', () => {
    for (const locale of ['fr', 'en'] as const) {
      const titles = curriculum.map((m) => moduleTitle(m, locale));
      for (const row of TEACHER_GUIDE_COPY[locale].exampleRows) {
        const mod = row.next.split(/ ?: /)[0];
        expect(titles).toContain(mod);
      }
    }
  });

  it('copies the invitation link from step 1', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    renderIn('fr');
    fireEvent.click(screen.getByRole('button', { name: 'Copier le lien d’invitation' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/app/join?code=abc123def456`));
    expect(await screen.findByRole('button', { name: 'Lien copié' })).toBeInTheDocument();
  });

  it('says where the code is when copying fails', async () => {
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) } });
    renderIn('fr');
    fireEvent.click(screen.getByRole('button', { name: 'Copier le lien d’invitation' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Gérer la classe');
  });

  it('takes the teacher to the assignments and to the tracking', () => {
    renderIn('fr');
    fireEvent.click(screen.getByRole('button', { name: 'Aller aux devoirs' }));
    expect(document.activeElement?.id).toBe('assignments-heading');
    fireEvent.click(screen.getByRole('button', { name: 'Voir le suivi des élèves' }));
    expect(document.activeElement?.id).toBe('students-heading');
  });

  it('offers no invitation on a closed class', () => {
    renderIn('fr', true);
    expect(screen.queryByRole('button', { name: 'Copier le lien d’invitation' })).toBeNull();
    expect(screen.getByText(/Cette classe est fermée/)).toBeInTheDocument();
  });
});
