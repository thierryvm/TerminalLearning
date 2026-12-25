/**
 * The « Écoles » section of the admin panel: creating a school, naming its
 * admin only after seeing the account, revoking, deleting an empty school.
 * The permissions are tested in SQL (supabase/tests/060).
 */
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { LocaleProvider, type Locale } from '@/app/i18n/locale';
import { SCHOOLS_COPY } from '@/app/i18n/schools';
import { useInstitutions, type Institution } from '@/lib/hooks/useInstitutions';
import { auditPairs, pairsOf } from './i18n/toolkit';

const db = await vi.hoisted(async () => (await import('./fakeRpc')).fakeRpc());
vi.mock('@/lib/supabase', () => ({ supabase: { rpc: db.rpc } }));
const { InstitutionsSection } = await import('@/app/components/admin/InstitutionsSection');

const ADMIN = { id: 'u1', name: 'Dominique', email: 'direction@a.be', account_created_at: '2026-12-01T10:00:00Z' };
const FULL: Institution = { id: 's1', name: 'Athénée A', created_at: '2026-12-01T10:00:00Z', teachers: 2, pending: 1, admins: [ADMIN] };
const EMPTY: Institution = { id: 's2', code: 'EC0123456789AB', name: 'Institut B', created_at: '2026-12-02T10:00:00Z', teachers: 0, pending: 0, admins: [] };

function Harness() {
  return <InstitutionsSection institutions={useInstitutions()} />;
}

async function open(locale: Locale) {
  render(<LocaleProvider locale={locale}><Harness /></LocaleProvider>);
  await screen.findByText('Athénée A');
}

const called = (name: string) => db.rpc.mock.calls.filter(([n]) => n === name).map(([, args]) => args);

beforeEach(() => {
  db.rpc.mockClear();
  for (const name of Object.keys(db.answers)) delete db.answers[name];
  db.answers.list_institutions = () => [FULL, EMPTY];
});
afterEach(cleanup);

it('says the same in both languages', () => {
  const pairs = pairsOf(SCHOOLS_COPY.fr, SCHOOLS_COPY.en);
  // The message to teachers links each language to its own home page.
  const message = pairs.find((p) => p.key === 'staff.message')!;
  expect(message.fr).toContain('https://terminallearning.dev.');
  expect(message.en).toContain('https://terminallearning.dev/en.');
  message.en = message.en.replace('.dev/en', '.dev');
  expect(auditPairs(pairs)).toEqual([]);
});

describe.each(['fr', 'en'] as const)('InstitutionsSection (%s)', (locale) => {
  const copy = SCHOOLS_COPY[locale];
  const t = copy.admin;

  it('shows the code to give to the only teacher of a school', async () => {
    await open(locale);
    expect(screen.getByText('EC0123456789AB')).toBeTruthy();
  });

  it('creates a school and says what comes next', async () => {
    db.answers.create_institution = () => 's3';
    await open(locale);
    fireEvent.change(screen.getByLabelText(t.createLabel), { target: { value: 'Lycée C' } });
    fireEvent.click(screen.getByRole('button', { name: t.create }));
    expect(await screen.findByText(t.created('Lycée C'))).toHaveFocus();
    expect(called('create_institution')).toEqual([{ p_name: 'Lycée C' }]);
    expect(called('list_institutions')).toHaveLength(2);
  });

  it('ties a refused name to its field', async () => {
    db.answers.create_institution = db.refuse('DUPLICATE_NAME: a school already has this name');
    await open(locale);
    fireEvent.change(screen.getByLabelText(t.createLabel), { target: { value: 'Athénée A' } });
    fireEvent.click(screen.getByRole('button', { name: t.create }));
    await screen.findByText(copy.errors.DUPLICATE_NAME);
    expect(screen.getByLabelText(t.createLabel)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText(t.createLabel)).toHaveFocus();
  });

  it('names an admin only after showing the account to compare', async () => {
    db.answers.preview_institution_admin = () => ({
      id: 'u2', name: 'Camille', email: 'camille@b.be', role: 'student', account_created_at: '2026-12-20T10:00:00Z', last_sign_in_at: '2026-12-25T10:00:00Z', single_sign_in: true, providers: ['google'],
    });
    db.answers.name_institution_admin = () => 'u2';
    await open(locale);
    fireEvent.click(screen.getByRole('button', { name: t.nameAdminLabel('Institut B') }));
    fireEvent.change(screen.getByLabelText(t.emailLabel), { target: { value: 'CAMILLE@b.be' } });
    fireEvent.click(screen.getByRole('button', { name: t.look }));
    await screen.findByText(t.found);
    expect(called('name_institution_admin')).toEqual([]);
    expect(document.body.textContent).toContain(locale === 'fr' ? '20 décembre 2026' : '20 December 2026');
    expect(document.body.textContent).toContain('Google');
    fireEvent.click(screen.getByRole('button', { name: t.confirmName('Camille') }));
    expect(await screen.findByText(t.named('Camille', 'Institut B'))).toHaveFocus();
    expect(called('name_institution_admin')).toEqual([{ p_institution_id: 's2', p_email: 'camille@b.be', p_account_id: 'u2' }]);
  });

  it('refuses an account that opens with a password and with Google', async () => {
    db.answers.preview_institution_admin = () => ({
      id: 'u2', name: 'Camille', email: 'camille@b.be', role: 'student', account_created_at: '2026-12-20T10:00:00Z', last_sign_in_at: '2026-12-25T10:00:00Z', single_sign_in: false, providers: ['email', 'google'],
    });
    await open(locale);
    fireEvent.click(screen.getByRole('button', { name: t.nameAdminLabel('Institut B') }));
    fireEvent.change(screen.getByLabelText(t.emailLabel), { target: { value: 'camille@b.be' } });
    fireEvent.click(screen.getByRole('button', { name: t.look }));
    expect(await screen.findByRole('alert')).toHaveTextContent(t.mixed(`${t.methods.email}, Google`));
    expect(screen.queryByRole('button', { name: t.confirmName('Camille') })).toBeNull();
  });

  it('forgets the account shown when the address changes', async () => {
    db.answers.preview_institution_admin = () => ({
      id: 'u2', name: 'Camille', email: 'camille@b.be', role: 'student', account_created_at: '2026-12-20T10:00:00Z', last_sign_in_at: '2026-12-25T10:00:00Z', single_sign_in: true, providers: [],
    });
    await open(locale);
    fireEvent.click(screen.getByRole('button', { name: t.nameAdminLabel('Institut B') }));
    fireEvent.change(screen.getByLabelText(t.emailLabel), { target: { value: 'camille@b.be' } });
    fireEvent.click(screen.getByRole('button', { name: t.look }));
    await screen.findByText(t.found);
    fireEvent.change(screen.getByLabelText(t.emailLabel), { target: { value: 'other@b.be' } });
    expect(screen.queryByText(t.found)).toBeNull();
    expect(screen.queryByRole('button', { name: t.confirmName('Camille') })).toBeNull();
  });

  it('explains an address without a confirmed account', async () => {
    db.answers.preview_institution_admin = db.refuse('NOT_FOUND: no confirmed account with this address');
    await open(locale);
    fireEvent.click(screen.getByRole('button', { name: t.nameAdminLabel('Institut B') }));
    fireEvent.click(screen.getByRole('button', { name: t.look }));
    expect(await screen.findByText(t.lookErrors.NOT_FOUND!)).toBeTruthy();
    expect(screen.getByLabelText(t.emailLabel)).toHaveFocus();
  });

  it('revokes an admin after a confirmation, and gives the focus back on cancel', async () => {
    db.answers.revoke_institution_admin = () => null;
    await open(locale);
    const revoke = () => screen.getByRole('button', { name: t.revokeLabel('Dominique', 'Athénée A') });
    fireEvent.click(revoke());
    const cancel = within(screen.getByRole('group')).getByRole('button', { name: copy.cancel });
    expect(cancel).toHaveFocus();
    fireEvent.click(cancel);
    expect(revoke()).toHaveFocus();
    expect(called('revoke_institution_admin')).toEqual([]);
    fireEvent.click(revoke());
    fireEvent.click(screen.getByRole('button', { name: t.revokeYes }));
    expect(await screen.findByText(t.revoked('Dominique'))).toHaveFocus();
    expect(called('revoke_institution_admin')).toEqual([{ p_user_id: 'u1' }]);
  });

  it('offers to delete an empty school only, and repeats why the database refuses', async () => {
    db.answers.delete_institution = db.refuse('IN_USE: members, classes or a Moodle are still linked');
    await open(locale);
    expect(screen.queryByRole('button', { name: t.removeLabel('Athénée A') })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: t.removeLabel('Institut B') }));
    fireEvent.click(screen.getByRole('button', { name: t.removeYes }));
    expect(await screen.findByText(copy.errors.IN_USE)).toHaveFocus();
  });

  it('says so when the list cannot be read, instead of « no school »', async () => {
    db.answers.list_institutions = db.refuse('timeout');
    render(<LocaleProvider locale={locale}><Harness /></LocaleProvider>);
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(t.readFailed));
    expect(screen.queryByText(t.empty)).toBeNull();
  });
});
