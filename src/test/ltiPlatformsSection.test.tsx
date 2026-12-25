/**
 * Registering a Moodle (phase 4, lot 4): the form builds the registry row from
 * the Moodle address, refuses what the database would refuse, and the section
 * reads the same in both languages. RLS (super_admin only) is tested in SQL (046).
 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { LTI_ADMIN_COPY } from '@/app/i18n/ltiAdmin';
import { LocaleProvider, type Locale } from '@/app/i18n/locale';
import { moodleIssuer, platformFromDraft, toolSettings } from '@/lib/lti/platformForm';
import type { LtiPlatformError } from '@/lib/hooks/useLtiPlatforms';

const hook = vi.hoisted(() => ({ state: null as unknown }));
vi.mock('@/lib/hooks/useLtiPlatforms', () => ({ useLtiPlatforms: () => hook.state }));
const { LtiPlatformsSection } = await import('@/app/components/admin/LtiPlatformsSection');

const SCHOOL = { id: 'p1', label: 'École A', issuer: 'https://moodle.a.be', clientId: 'c1', deploymentIds: ['1'], enabled: false, institutionId: 's1' };
const SCHOOLS = [{ id: 's1', name: 'Athénée A' }, { id: 's2', name: 'Institut B' }];

function renderSection(
  locale: Locale,
  platforms = [SCHOOL],
  add = vi.fn(async (): Promise<LtiPlatformError | null> => null),
  remove = vi.fn(async (_id: string) => true),
) {
  const setPlatformEnabled = vi.fn(async () => true);
  hook.state = { loading: false, failed: false, platforms, busy: false, add, setPlatformEnabled, remove };
  render(
    <LocaleProvider locale={locale}>
      <LtiPlatformsSection schools={SCHOOLS} />
    </LocaleProvider>,
  );
  return { add, setPlatformEnabled, remove };
}

function fill(locale: Locale, values: Record<'label' | 'moodleUrl' | 'clientId' | 'deploymentId', string>) {
  const t = LTI_ADMIN_COPY[locale];
  for (const [k, v] of Object.entries(values) as Array<[keyof typeof values, string]>) {
    fireEvent.change(screen.getByLabelText(t.fields[k].label), { target: { value: v } });
  }
  fireEvent.click(screen.getByRole('button', { name: t.submit }));
}

afterEach(cleanup);

describe('Moodle registration rules', () => {
  it('derives the Moodle endpoints from its address', () => {
    expect(moodleIssuer('https://moodle.ecole.be/')).toBe('https://moodle.ecole.be');
    expect(moodleIssuer(' https://ecole.be/moodle ')).toBe('https://ecole.be/moodle');
    for (const bad of ['https://moodle.be/course/view.php', 'https://moodle.be/a@b', 'http://moodle.be', 'https://moodle.be:8443', 'https://10.0.0.1', 'https://moodle.local', 'https://localhost', 'https://u:p@moodle.be', 'https://moodle.be/?x=1', 'nope']) {
      expect(moodleIssuer(bad)).toBeNull();
    }
    const built = platformFromDraft({ schoolId: 's1', label: ' École A ', moodleUrl: 'https://moodle.a.be/', clientId: ' abc ', deploymentId: '3' });
    expect(built).toEqual({
      row: {
        institution_id: 's1',
        label: 'École A',
        issuer: 'https://moodle.a.be',
        client_id: 'abc',
        auth_login_url: 'https://moodle.a.be/mod/lti/auth.php',
        jwks_url: 'https://moodle.a.be/mod/lti/certs.php',
        auth_token_url: 'https://moodle.a.be/mod/lti/token.php',
        deployment_ids: ['3'],
        enabled: false,
      },
    });
    expect(platformFromDraft({ schoolId: '', label: '', moodleUrl: 'http://x', clientId: 'a b', deploymentId: '' })).toEqual({
      errors: ['schoolId', 'label', 'moodleUrl', 'clientId', 'deploymentId'],
    });
  });

  it('gives the school the endpoints the tool really serves', () => {
    expect(toolSettings('https://terminallearning.dev').map((s) => s.value)).toEqual([
      'https://terminallearning.dev/api/lti/launch',
      'https://terminallearning.dev/api/lti/login',
      'https://terminallearning.dev/api/lti/launch',
      'https://terminallearning.dev/api/lti/jwks',
    ]);
  });
});

describe.each(['fr', 'en'] as const)('LtiPlatformsSection (%s)', (locale) => {
  const t = LTI_ADMIN_COPY[locale];

  it('removes a Moodle only after an explicit confirmation', async () => {
    const { remove } = renderSection(locale);
    fireEvent.click(screen.getByRole('button', { name: t.removeLabel(SCHOOL.label) }));
    expect(remove).not.toHaveBeenCalled();
    expect(screen.getByText(t.removeConfirm(SCHOOL.label))).toBeInTheDocument();
    expect(screen.getByRole('button', { name: t.removeNo })).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: t.removeNo }));
    expect(screen.getByRole('button', { name: t.removeLabel(SCHOOL.label) })).toHaveFocus();
    expect(screen.queryByText(t.removeConfirm(SCHOOL.label))).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: t.removeLabel(SCHOOL.label) }));
    fireEvent.click(screen.getByRole('button', { name: t.removeYes }));
    await waitFor(() => expect(remove).toHaveBeenCalledWith('p1'));
    expect(await screen.findByText(t.removed(SCHOOL.label))).toHaveFocus();
  });

  it('cannot pretend to cancel a removal already sent', () => {
    renderSection(locale);
    fireEvent.click(screen.getByRole('button', { name: t.removeLabel(SCHOOL.label) }));
    hook.state = { ...(hook.state as object), busy: true };
    // Any state change re-renders the section with the busy hook.
    fireEvent.change(screen.getByLabelText(t.fields.label.label), { target: { value: 'x' } });
    const cancel = screen.getByRole('button', { name: t.removeNo });
    expect(cancel).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(cancel);
    expect(screen.getByText(t.removeConfirm(SCHOOL.label))).toBeInTheDocument();
  });

  it('says so when the removal is refused', async () => {
    renderSection(locale, [SCHOOL], undefined, vi.fn(async () => false));
    fireEvent.click(screen.getByRole('button', { name: t.removeLabel(SCHOOL.label) }));
    fireEvent.click(screen.getByRole('button', { name: t.removeYes }));
    expect(await screen.findByRole('alert')).toHaveTextContent(t.removeFailed);
    expect(screen.getByRole('button', { name: t.removeLabel(SCHOOL.label) })).toHaveFocus();
  });

  it('starts the displayed name from the chosen school, and leaves a name typed by hand', () => {
    renderSection(locale);
    const label = screen.getByLabelText(t.fields.label.label) as HTMLInputElement;
    const choose = (id: string) => fireEvent.change(screen.getByLabelText(t.school), { target: { value: id } });
    choose('s1');
    expect(label.value).toBe('Athénée A');
    choose('s2');
    expect(label.value).toBe('Institut B');
    fireEvent.change(label, { target: { value: 'Campus B' } });
    choose('s1');
    expect(label.value).toBe('Campus B');
  });

  it('shows the school of a Moodle, or that it has none', () => {
    renderSection(locale, [SCHOOL, { ...SCHOOL, id: 'p2', institutionId: null as unknown as string }]);
    expect(screen.getByText(t.ofSchool('Athénée A'))).toBeTruthy();
    expect(screen.getByText(t.noSchool)).toBeTruthy();
  });

  it('lists the registered Moodle and turns one on', async () => {
    const { setPlatformEnabled } = renderSection(locale);
    expect(screen.getByRole('heading', { name: t.heading })).toBeTruthy();
    expect(screen.getByText('https://moodle.a.be')).toBeTruthy();
    expect(screen.getByText(t.off)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t.turnOn('École A') }));
    await waitFor(() => expect(setPlatformEnabled).toHaveBeenCalledWith('p1', true));
  });

  it('shows what is wrong without calling the database, then registers a valid Moodle', async () => {
    const { add } = renderSection(locale, []);
    expect(screen.getByText(t.empty)).toBeTruthy();
    fill(locale, { label: 'École B', moodleUrl: 'https://moodle.b.be', clientId: 'cB', deploymentId: '1' });
    expect(await screen.findByText(t.errors.schoolId)).toBeTruthy();
    expect(screen.getByLabelText(t.school)).toHaveFocus();
    fireEvent.change(screen.getByLabelText(t.school), { target: { value: 's2' } });
    fill(locale, { label: 'École B', moodleUrl: 'http://moodle.b.be', clientId: 'cB', deploymentId: '1' });
    expect(await screen.findByText(t.errors.moodleUrl)).toBeTruthy();
    expect(screen.getByLabelText(t.fields.moodleUrl.label).getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(screen.getByLabelText(t.fields.moodleUrl.label));
    expect(add).not.toHaveBeenCalled();
    fill(locale, { label: 'École B', moodleUrl: 'https://moodle.b.be', clientId: 'cB', deploymentId: '1' });
    await waitFor(() => expect(add).toHaveBeenCalledTimes(1));
    expect(add).toHaveBeenCalledWith(expect.objectContaining({ institution_id: 's2', issuer: 'https://moodle.b.be', client_id: 'cB', enabled: false }));
    expect(await screen.findByText(t.added('École B'))).toBeTruthy();
  });

  it('says in an alert when turning a Moodle on is refused', async () => {
    const { setPlatformEnabled } = renderSection(locale);
    setPlatformEnabled.mockResolvedValueOnce(false);
    fireEvent.click(screen.getByRole('button', { name: t.turnOn('École A') }));
    expect((await screen.findByRole('alert')).textContent).toBe(t.toggleFailed);
  });

  it('says when the database refuses a duplicate', async () => {
    renderSection(locale, [], vi.fn(async (): Promise<LtiPlatformError | null> => 'duplicate'));
    fireEvent.change(screen.getByLabelText(t.school), { target: { value: 's1' } });
    fill(locale, { label: 'École A', moodleUrl: 'https://moodle.a.be', clientId: 'c1', deploymentId: '1' });
    expect((await screen.findByRole('alert')).textContent).toBe(t.errors.duplicate);
  });
});
