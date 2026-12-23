/**
 * Moodle linking, browser side (phase 4, lot 2a): the ticket leaves the
 * address bar before anything else runs, the page links only on an explicit
 * click, and every server answer has its sentence in both languages.
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { LTI_COPY } from '../app/i18n/lti';
import { LTI_TICKET_KEY, readStashedTicket, stashLtiTicket } from '../lib/lti/ticketStash';

const signOutMock = vi.fn(async () => undefined);
const TICKET = `${'a'.repeat(40)}.${'m'.repeat(43)}`;

vi.mock('../app/context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'u1', email: 'eleve@example.org' },
    session: { access_token: 'jwt.of.user' },
    initialized: true,
    signOut: signOutMock,
  }),
}));

import { LtiLinkPage } from '../app/components/lti/LtiLinkPage';

function renderPage() {
  return render(
    <HelmetProvider>
      <MemoryRouter initialEntries={['/app/lti']}>
        <LtiLinkPage />
      </MemoryRouter>
    </HelmetProvider>,
  );
}

beforeEach(() => sessionStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe('stashLtiTicket', () => {
  it('moves the ticket to sessionStorage and drops the fragment', () => {
    const replaceState = vi.fn();
    stashLtiTicket({ pathname: '/app/lti', search: '', hash: `#ticket=${TICKET}` }, sessionStorage, { replaceState, state: null });
    expect(sessionStorage.getItem(LTI_TICKET_KEY)).toBe(TICKET);
    expect(replaceState).toHaveBeenCalledWith(null, '', '/app/lti');
  });

  it('works on the English page and drops a malformed ticket without storing it', () => {
    const replaceState = vi.fn();
    stashLtiTicket({ pathname: '/en/app/lti', search: '?x=1', hash: '#ticket=<script>' }, sessionStorage, { replaceState, state: null });
    expect(sessionStorage.getItem(LTI_TICKET_KEY)).toBeNull();
    expect(replaceState).toHaveBeenCalledWith(null, '', '/en/app/lti?x=1');
  });

  it('leaves every other page alone', () => {
    const replaceState = vi.fn();
    stashLtiTicket({ pathname: '/app/learn/a/b', search: '', hash: `#ticket=${TICKET}` }, sessionStorage, { replaceState, state: null });
    expect(replaceState).not.toHaveBeenCalled();
    expect(readStashedTicket()).toBeNull();
  });
});

describe('LtiLinkPage', () => {
  it('without a pending launch, explains and offers no link button', () => {
    renderPage();
    expect(screen.getByRole('alert').textContent).toBe(LTI_COPY.fr.errors.no_ticket);
    expect(screen.queryByRole('button', { name: LTI_COPY.fr.link })).toBeNull();
  });

  it('links only on click, with the user JWT, then forgets the ticket', async () => {
    sessionStorage.setItem(LTI_TICKET_KEY, TICKET);
    const fetchMock = vi.fn(async () => new Response(
      JSON.stringify({ linked: true, platform: 'Moodle École A', role: 'learner', alreadyLinked: false }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    renderPage();
    expect(screen.getByText('eleve@example.org')).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: LTI_COPY.fr.link }));
    await waitFor(() => expect(screen.getByText(LTI_COPY.fr.linkedTitle)).toBeTruthy());
    expect(screen.getByText(/Moodle École A/)).toBeTruthy();
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/api/lti/link');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer jwt.of.user');
    expect(JSON.parse(String(init.body))).toEqual({ ticket: TICKET });
    expect(sessionStorage.getItem(LTI_TICKET_KEY)).toBeNull();
  });

  it('shows the server refusal in words and drops a ticket that cannot work any more', async () => {
    sessionStorage.setItem(LTI_TICKET_KEY, TICKET);
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ error: 'ticket_used' }), { status: 409 })));
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: LTI_COPY.fr.link }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe(LTI_COPY.fr.errors.ticket_used));
    expect(sessionStorage.getItem(LTI_TICKET_KEY)).toBeNull();
    // A final refusal: no button that would only say "no launch" on the next click.
    expect(screen.queryByRole('button', { name: LTI_COPY.fr.link })).toBeNull();
  });

  it('lets the owner of a Moodle account linked elsewhere take it back, on an explicit click', async () => {
    sessionStorage.setItem(LTI_TICKET_KEY, TICKET);
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: 'linked_elsewhere' }), { status: 409 }))
      .mockResolvedValueOnce(new Response(
        JSON.stringify({ linked: true, platform: 'Moodle A', role: 'learner', alreadyLinked: false, takenOver: true }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: LTI_COPY.fr.link }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe(LTI_COPY.fr.errors.linked_elsewhere));
    expect(sessionStorage.getItem(LTI_TICKET_KEY)).toBe(TICKET);
    expect(JSON.parse(String((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body))).toEqual({ ticket: TICKET });
    fireEvent.click(screen.getByRole('button', { name: LTI_COPY.fr.takeOver.replace('{email}', () => 'eleve@example.org') }));
    await waitFor(() => expect(screen.getByText(LTI_COPY.fr.takenOverTitle)).toBeTruthy());
    expect(JSON.parse(String((fetchMock.mock.calls[1] as unknown as [string, RequestInit])[1].body))).toEqual({ ticket: TICKET, takeOver: true });
  });

  it('offers to sign out when the account shown is not the right one, and drops the launch with it', () => {
    sessionStorage.setItem(LTI_TICKET_KEY, TICKET);
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: LTI_COPY.fr.notYou }));
    expect(signOutMock).toHaveBeenCalled();
    // The next person on this PC must relaunch from Moodle with their own account.
    expect(sessionStorage.getItem(LTI_TICKET_KEY)).toBeNull();
  });

  it('shows the take-over only for a Moodle account linked elsewhere', async () => {
    sessionStorage.setItem(LTI_TICKET_KEY, TICKET);
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ error: 'account_has_other_link' }), { status: 409 })));
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: LTI_COPY.fr.link }));
    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
    expect(screen.queryByRole('button', { name: /eleve@example\.org/ })).toBeNull();
  });

  it('keeps the ticket after a temporary failure, and never shows a raw server text', async () => {
    sessionStorage.setItem(LTI_TICKET_KEY, TICKET);
    vi.stubGlobal('fetch', vi.fn(async () => new Response('<html>boom</html>', { status: 502 })));
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: LTI_COPY.fr.link }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe(LTI_COPY.fr.errors.unavailable));
    expect(sessionStorage.getItem(LTI_TICKET_KEY)).toBe(TICKET);
    expect(screen.getByRole('button', { name: LTI_COPY.fr.link })).toBeTruthy();
  });

  it('shows a platform label with $ patterns as plain text', async () => {
    sessionStorage.setItem(LTI_TICKET_KEY, TICKET);
    vi.stubGlobal('fetch', vi.fn(async () => new Response(
      JSON.stringify({ linked: true, platform: "École $' $&", role: 'learner', alreadyLinked: false }), { status: 200 })));
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: LTI_COPY.fr.link }));
    await waitFor(() => expect(screen.getByText(/École \$' \$&/)).toBeTruthy());
  });
});

describe('LTI_COPY', () => {
  it('has the same keys and a sentence for every code in both languages', () => {
    expect(Object.keys(LTI_COPY.en).sort()).toEqual(Object.keys(LTI_COPY.fr).sort());
    expect(Object.keys(LTI_COPY.en.errors).sort()).toEqual(Object.keys(LTI_COPY.fr.errors).sort());
    for (const v of [...Object.values(LTI_COPY.en.errors), ...Object.values(LTI_COPY.fr.errors)]) expect(v.length).toBeGreaterThan(20);
  });
});
