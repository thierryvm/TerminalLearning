/**
 * Certificates (phase 3, brique 4): the public page and the profile section,
 * same components in both languages. The rules (who issues, what is frozen,
 * who reads) are tested against Postgres (044).
 */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { findCareerPath } from '@/app/data/careerPaths';
import { curriculum } from '@/app/data/curriculum';
import { CERTIFICATES_COPY } from '@/app/i18n/certificates';
import { LocaleProvider, type Locale } from '@/app/i18n/locale';
import type { CertificateState } from '@/lib/hooks/useCertificate';
import type { UseMyCertificatesResult } from '@/lib/hooks/useMyCertificates';
import { auditPairs, frenchLeftovers, pairsOf, wordsOf } from './toolkit';

const first = curriculum[0];
const ID = '0f8fad5b-d9cb-469f-a165-70867728950e';

const page = vi.hoisted(() => ({ state: null as unknown }));
vi.mock('@/lib/hooks/useCertificate', () => ({ useCertificate: () => page.state }));
const mine = vi.hoisted(() => ({ state: null as unknown }));
vi.mock('@/app/context/AuthContext', () => ({ useAuth: () => ({ user: { user_metadata: { full_name: 'Alice Martin' } } }) }));
vi.mock('@/lib/hooks/useMyCertificates', () => ({ useMyCertificates: () => mine.state }));

const { CertificatePage } = await import('../../app/components/certificates/CertificatePage');
const { MyCertificatesSection } = await import('../../app/components/profile/MyCertificatesSection');

function renderPage(locale: Locale, state: CertificateState) {
  page.state = state;
  return render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[`/attestation/${ID}`]}>
        <LocaleProvider locale={locale}>
          <Routes>
            <Route path="/attestation/:certificateId" element={<CertificatePage />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    </HelmetProvider>,
  );
}

function renderMine(locale: Locale, state: Partial<UseMyCertificatesResult>) {
  mine.state = { loading: false, failed: false, certificates: [], busy: false, issue: vi.fn(), remove: vi.fn(async () => true), ...state };
  return render(
    <MemoryRouter>
      <LocaleProvider locale={locale}>
        <MyCertificatesSection />
      </LocaleProvider>
    </MemoryRouter>,
  );
}

const ready: CertificateState = {
  status: 'ready',
  certificate: {
    holderName: 'Alice Martin',
    issuedAt: '2026-12-20T10:00:00Z',
    lessonCount: 2,
    lessons: [
      { lesson: `${first.id}/${first.lessons[0].id}`, env: 'linux' },
      { lesson: `${first.id}/${first.lessons[1].id}`, env: 'windows' },
    ],
    exams: [],
  },
};

afterEach(cleanup);

describe('certificates: same page, other words', () => {
  it('has every text in English', () => {
    expect(auditPairs(pairsOf(CERTIFICATES_COPY.fr, CERTIFICATES_COPY.en), { sameInBoth: ['Linux', 'macOS', 'Windows (PowerShell)', 'Terminal Learning'] })).toEqual([]);
  });

  it('shows the holder, the verified lessons by module, what it proves and what it does not', () => {
    renderPage('fr', ready);
    expect(screen.getByRole('heading', { level: 1, name: 'Alice Martin' })).toBeTruthy();
    expect(screen.getByText('Alice Martin a réussi 2 leçons de Terminal Learning, chacune vérifiée par le serveur.')).toBeTruthy();
    expect(screen.getByText('Attestation délivrée le 20 décembre 2026.')).toBeTruthy();
    expect(screen.getByText(`2/${first.lessons.length} leçons`)).toBeTruthy();
    expect(screen.getByText('(Windows (PowerShell))')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Ce qu’elle ne prouve pas' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Imprimer ou enregistrer en PDF' })).toBeTruthy();
  });

  it('leaves no French word on the English page', () => {
    const { container } = renderPage('en', ready);
    expect(screen.getByText('Alice Martin passed 2 lessons of Terminal Learning, each one verified by the server.')).toBeTruthy();
    expect(frenchLeftovers(wordsOf(container), ['Alice', 'Martin'])).toEqual([]);
  });

  const levels: CertificateState = {
    status: 'ready',
    certificate: { holderName: 'Alice Martin', issuedAt: '2026-12-24T10:00:00Z', lessonCount: 0, lessons: [], exams: [{ exam: 'fondations', env: 'windows', on: '2026-12-20' }, { exam: 'data-n2', env: 'linux', on: null }] },
  };

  it('shows the career path levels, without a list of lessons when there is none', () => {
    renderPage('fr', levels);
    expect(screen.getByText('Alice Martin a validé 2 niveaux de parcours métier de Terminal Learning, vérifiés par le serveur.')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 3, name: 'Commun aux 8 parcours métier' })).toBeTruthy();
    expect(screen.getByText('Niveau 1 : Fondations')).toBeTruthy();
    expect(screen.getByText('Épreuve réussie le 20 décembre 2026 · Windows (PowerShell)')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 3, name: findCareerPath('data')!.title })).toBeTruthy();
    expect(screen.getByText('Niveau 2 : Opérationnel')).toBeTruthy();
    expect(screen.queryByText('Leçons vérifiées, par module')).toBeNull();
  });

  it('shows the same levels in English', () => {
    const { container } = renderPage('en', levels);
    expect(screen.getByText('Level 2: Operational')).toBeTruthy();
    expect(screen.getByText('Exam passed on 20 December 2026 · Windows (PowerShell)')).toBeTruthy();
    expect(frenchLeftovers(wordsOf(container), ['Alice', 'Martin'])).toEqual([]);
  });

  it('says plainly when a link matches nothing', () => {
    renderPage('fr', { status: 'not-found' });
    expect(screen.getByRole('heading', { name: 'Attestation introuvable' })).toBeTruthy();
  });

  it('lets the learner create, copy and delete a certificate', async () => {
    const issue = vi.fn(async () => ({ error: 'no-verified' as const }));
    renderMine('fr', { issue, certificates: [{ id: ID, issuedAt: '2026-12-20T10:00:00Z', lessonCount: 2, levelCount: 0 }] });
    const field = screen.getByLabelText('Nom sur l’attestation (public)') as HTMLInputElement;
    expect(field.value).toBe('Alice Martin');
    fireEvent.change(field, { target: { value: 'Alice M.' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Créer une attestation' }));
    });
    expect(issue).toHaveBeenCalledWith('Alice M.');
    expect(screen.getByRole('alert').textContent).toContain('Rien n’est vérifié');
    expect(screen.getByRole('link', { name: 'Ouvrir' }).getAttribute('href')).toBe(`/attestation/${ID}`);
    fireEvent.click(screen.getByRole('button', { name: 'Supprimer l’attestation du 20/12/2026' }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Supprimer définitivement' }));
    });
    expect((mine.state as UseMyCertificatesResult).remove).toHaveBeenCalledWith(ID);
  });

  it('links to the English page from the English profile', () => {
    const { container } = renderMine('en', { certificates: [{ id: ID, issuedAt: '2026-12-20T10:00:00Z', lessonCount: 1, levelCount: 2 }] });
    expect(screen.getByRole('link', { name: 'Open' }).getAttribute('href')).toBe(`/en/attestation/${ID}`);
    expect(screen.getByText('Of 20/12/2026 · 2 levels validated · 1 verified lesson')).toBeTruthy();
    expect(frenchLeftovers(wordsOf(container))).toEqual([]);
  });
});
