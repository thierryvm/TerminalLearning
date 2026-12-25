/**
 * What a school admin runs on /app/institution: the staff code, the teachers,
 * the classes left without one. Permissions are tested in SQL (060).
 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { HelmetProvider } from 'react-helmet-async';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ADMIN_COPY } from '@/app/i18n/admin';
import { LocaleProvider, type Locale } from '@/app/i18n/locale';
import { SCHOOLS_COPY } from '@/app/i18n/schools';
import type { InstitutionStaff } from '@/lib/hooks/useInstitutionStaff';

const db = await vi.hoisted(async () => (await import('./fakeRpc')).fakeRpc());
const role = vi.hoisted(() => ({ value: 'institution_admin' }));
const pendingRow = {
  id: 'p1', display_name: 'Alix', username: null, sector: null, institution_id: 's1',
  role_requested_at: '2026-12-20T10:00:00Z', teacher_request_note: 'Informatique', created_at: '2026-12-20T10:00:00Z',
};
vi.mock('@/lib/supabase', () => {
  const query = { select: () => query, eq: () => query, order: async () => ({ data: [pendingRow], error: null }) };
  return { supabase: { rpc: db.rpc, from: () => query } };
});
const user = { id: 'admin-1' };
vi.mock('@/app/context/AuthContext', () => ({ useAuth: () => ({ user, initialized: true }) }));
vi.mock('@/lib/hooks/useUserRole', () => ({ useUserRole: () => ({ role: role.value, loading: false }) }));
const { InstitutionAdminPanel } = await import('@/app/components/InstitutionAdminPanel');

const SEEDED_TEACHER = '11111111-1111-1111-1111-111111111103';
let school: InstitutionStaff;

async function open(locale: Locale) {
  render(
    <HelmetProvider>
      <MemoryRouter>
        <LocaleProvider locale={locale}><InstitutionAdminPanel /></LocaleProvider>
      </MemoryRouter>
    </HelmetProvider>,
  );
  await screen.findByText('Alix');
}
const called = (name: string) => db.rpc.mock.calls.filter(([n]) => n === name).map(([, args]) => args);

beforeEach(() => {
  role.value = 'institution_admin';
  school = {
    id: 's1',
    name: 'Athénée A',
    code: 'EC0123456789AB',
    pending: [{ id: 'p1', email: 'alix@a.be' }],
    teachers: [{ id: 't1', name: 'Noa', classes: 2 }, { id: SEEDED_TEACHER, name: 'Test', classes: 0 }],
    classes_without_teacher: [{ id: 'c1', name: '5TQ', students: 12 }],
  };
  db.rpc.mockClear();
  for (const name of Object.keys(db.answers)) delete db.answers[name];
  db.answers.get_my_institution_staff = () => school;
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe.each(['fr', 'en'] as const)('the staff of a school (%s)', (locale) => {
  const copy = SCHOOLS_COPY[locale];
  const t = copy.staff;

  it('shows the name and the code of the school, and the address of a waiting person', async () => {
    await open(locale);
    expect(await screen.findByText('EC0123456789AB')).toBeTruthy();
    expect(screen.getByText('Athénée A')).toBeTruthy();
    expect(screen.getByText('alix@a.be')).toBeTruthy();
  });

  it('copies a message that carries the school and its code', async () => {
    const writeText = vi.fn(async (_text: string) => undefined);
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
    await open(locale);
    fireEvent.click(await screen.findByRole('button', { name: t.copyMessage }));
    expect(await screen.findByText(t.copied)).toBeTruthy();
    expect(writeText.mock.calls[0][0]).toContain('Athénée A');
    expect(writeText.mock.calls[0][0]).toContain('EC0123456789AB');
  });

  it('changes the code only after a confirmation', async () => {
    db.answers.renew_staff_code = () => {
      school = { ...school, code: 'ECFFFFFFFFFFFF' };
      return school.code;
    };
    await open(locale);
    fireEvent.click(await screen.findByRole('button', { name: t.renew }));
    expect(called('renew_staff_code')).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: t.renewYes }));
    expect(await screen.findByText(t.renewed)).toHaveFocus();
    expect(screen.getByText('ECFFFFFFFFFFFF')).toBeTruthy();
  });

  it('never offers the old code when the new one could not be read', async () => {
    db.answers.renew_staff_code = () => {
      db.answers.get_my_institution_staff = db.refuse('timeout');
      return 'ECFFFFFFFFFFFF';
    };
    await open(locale);
    fireEvent.click(await screen.findByRole('button', { name: t.renew }));
    fireEvent.click(screen.getByRole('button', { name: t.renewYes }));
    expect(await screen.findByText(t.codeUnread)).toBeTruthy();
    expect(screen.queryByText('EC0123456789AB')).toBeNull();
    expect(screen.getByRole('button', { name: t.copyMessage })).toBeDisabled();
  });

  it('removes a teacher after a confirmation, never a test account', async () => {
    db.answers.remove_institution_teacher = () => {
      school = { ...school, teachers: school.teachers.slice(1) };
    };
    await open(locale);
    expect(await screen.findByRole('button', { name: t.removeLabel('Test') })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: t.removeLabel('Noa') }));
    expect(called('remove_institution_teacher')).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: t.removeYes }));
    expect(await screen.findByText(t.removed('Noa'))).toHaveFocus();
    expect(called('remove_institution_teacher')).toEqual([{ p_user_id: 't1' }]);
    expect(screen.queryByRole('button', { name: t.removeLabel('Noa') })).toBeNull();
  });

  it('tells apart two teachers whose names read the same, and one without a name', async () => {
    school = {
      ...school,
      teachers: [
        { id: 'xxxx-aaaa', name: 'Zoé Petit', classes: 0 },
        { id: 'xxxx-bbbb', name: 'zoe  petit', classes: 1 },
        { id: 'xxxx-cccc', name: null, classes: 0 },
        { id: 'xxxx-dddd', name: 'Noa', classes: 0 },
        { id: 'xxxx-eeee', name: 'Lucas\u3164', classes: 0 },
        { id: 'xxxx-ffff', name: 'Lucas', classes: 0 },
        { id: 'xxxx-9999', name: 'N\u043Ea', classes: 0 },
        { id: 'xxxx-8888', name: 'Sam (9999)', classes: 0 },
        { id: 'xxxx-7777', name: 'PauI', classes: 0 },
      ],
    };
    await open(locale);
    expect(await screen.findByText(t.unclearNames)).toBeTruthy();
    for (const name of ['Zoé Petit (aaaa)', 'zoe  petit (bbbb)', `${copy.unnamed} (cccc)`, 'Noa', 'Lucas (ffff)', 'N\u043Ea (9999)', 'Sam (9999) (8888)', 'PauI (7777)'])
      expect(screen.getByRole('button', { name: t.removeLabel(name).replace(/ +/g, ' ') })).toBeTruthy();
  });

  it('hands a class over and keeps the result on screen', async () => {
    db.answers.assign_institution_class = () => {
      school = { ...school, classes_without_teacher: [] };
    };
    await open(locale);
    const assign = await screen.findByRole('button', { name: t.assignLabel('5TQ') });
    expect(assign).toBeDisabled();
    fireEvent.change(screen.getByLabelText(t.chooseTeacher('5TQ')), { target: { value: 't1' } });
    fireEvent.click(assign);
    expect(await screen.findByText(t.assigned('5TQ', 'Noa'))).toHaveFocus();
    expect(called('assign_institution_class')).toEqual([{ p_class_id: 'c1', p_teacher_id: 't1' }]);
  });

  it('says so when a removal is refused, and reads the staff again after an approval', async () => {
    db.answers.remove_institution_teacher = db.refuse('NOT_FOUND: no such teacher in this school');
    db.answers.approve_teacher = () => null;
    await open(locale);
    fireEvent.click(await screen.findByRole('button', { name: t.removeLabel('Noa') }));
    fireEvent.click(screen.getByRole('button', { name: t.removeYes }));
    expect(await screen.findByText(copy.errors.NOT_FOUND)).toHaveFocus();
    const before = called('get_my_institution_staff').length;
    fireEvent.click(screen.getByRole('button', { name: ADMIN_COPY[locale].institution.approveAria('Alix') }));
    await waitFor(() => expect(called('get_my_institution_staff').length).toBe(before + 1));
  });

  it('keeps the staff of a school out of the super admin page', async () => {
    role.value = 'super_admin';
    await open(locale);
    expect(called('get_my_institution_staff')).toHaveLength(0);
    expect(screen.queryByText(t.codeHeading)).toBeNull();
  });
});
