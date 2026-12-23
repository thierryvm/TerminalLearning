/**
 * Profile « Mes comptes Moodle » (phase 4, link repair, migration 052):
 * hidden while LTI is off, lists the links, undoes one after a confirmation.
 * The rules (own rows only) are tested against Postgres (050, 052).
 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { LTI_PROFILE_COPY } from '@/app/i18n/lti';
import { LocaleProvider, type Locale } from '@/app/i18n/locale';

const hook = vi.hoisted(() => ({ state: null as unknown, enabledArg: null as unknown }));
vi.mock('@/lib/hooks/useMyLtiLinks', () => ({
  useMyLtiLinks: (enabled: boolean) => {
    hook.enabledArg = enabled;
    return hook.state;
  },
}));

const { MyMoodleLinksSection, LTI_UI_ENABLED } = await import('../app/components/profile/MyMoodleLinksSection');

const LINK = { platformId: 'p1', platformLabel: 'Moodle Athénée', linkedAt: '2026-12-23T10:00:00Z' };

function renderSection(locale: Locale, enabled: boolean, remove = vi.fn(async () => true)) {
  hook.state = { loading: false, links: [LINK], busy: false, remove };
  render(
    <LocaleProvider locale={locale}>
      <MyMoodleLinksSection enabled={enabled} />
    </LocaleProvider>,
  );
  return remove;
}

afterEach(cleanup);

describe('MyMoodleLinksSection', () => {
  it('is off by default until the go-live, and then asks nothing of the database', () => {
    expect(LTI_UI_ENABLED).toBe(false);
    renderSection('fr', false);
    expect(hook.enabledArg).toBe(false);
    expect(screen.queryByText(LTI_PROFILE_COPY.fr.heading)).toBeNull();
  });

  it.each(['fr', 'en'] as const)('lists the links and undoes one only after a confirmation (%s)', async (locale) => {
    const t = LTI_PROFILE_COPY[locale];
    const remove = renderSection(locale, true);
    expect(screen.getByText(t.heading)).toBeTruthy();
    expect(screen.getByText(/Moodle Athénée/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t.unlinkAria.replace('{platform}', 'Moodle Athénée') }));
    expect(remove).not.toHaveBeenCalled();
    expect(document.activeElement?.textContent).toBe(t.confirm);
    fireEvent.click(screen.getByRole('button', { name: t.confirmAria.replace('{platform}', 'Moodle Athénée') }));
    await waitFor(() => expect(remove).toHaveBeenCalledWith('p1'));
  });

  it('says so when the link could not be undone', async () => {
    renderSection('fr', true, vi.fn(async () => false));
    fireEvent.click(screen.getByRole('button', { name: LTI_PROFILE_COPY.fr.unlinkAria.replace('{platform}', 'Moodle Athénée') }));
    fireEvent.click(screen.getByRole('button', { name: LTI_PROFILE_COPY.fr.confirmAria.replace('{platform}', 'Moodle Athénée') }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe(LTI_PROFILE_COPY.fr.failed));
  });
});
