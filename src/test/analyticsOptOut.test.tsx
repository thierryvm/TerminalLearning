import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router';
import { PrivacyPolicy } from '../app/components/PrivacyPolicy';
import { AnalyticsOptOut } from '../app/components/AnalyticsOptOut';
import { PRIVACY_COPY } from '../app/i18n/privacy';
import { ANALYTICS_OFF_KEY, isAnalyticsOff, measured, setAnalyticsOff } from '../app/lib/analyticsOptOut';

const copy = PRIVACY_COPY.fr.s3.optOut;

describe('opting out of the audience measurement (/privacy)', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('is off by default, then follows the button both ways', () => {
    render(<AnalyticsOptOut copy={copy} />);
    expect(screen.getByRole('status')).toHaveTextContent(copy.on);
    fireEvent.click(screen.getByRole('button', { name: copy.turnOff }));
    expect(isAnalyticsOff()).toBe(true);
    expect(localStorage.getItem(ANALYTICS_OFF_KEY)).toBe('1');
    expect(screen.getByRole('status')).toHaveTextContent(copy.off);
    fireEvent.click(screen.getByRole('button', { name: copy.turnOn }));
    expect(isAnalyticsOff()).toBe(false);
  });

  it.each(['/auth/callback', '/', '/app/join'])('never sends the code of a sign-in or of a class (%s)', (path) => {
    const url = `https://terminallearning.dev${path}?a=1&code=`;
    expect(measured({ type: 'pageview', url: `${url}abc-1#x` })).toEqual({ type: 'pageview', url: `${url}[code]#x` });
  });

  it.each(['signup', 'recovery'])('never sends the token of an email link (%s)', (kind) => {
    const url = `https://terminallearning.dev/auth/callback#${kind}=`;
    expect(measured({ type: 'pageview', url: `${url}pkce_abc` })).toEqual({ type: 'pageview', url: `${url}[code]` });
  });

  it('sends nothing once opted out, and never a certificate id', () => {
    const event = { type: 'pageview', url: 'https://terminallearning.dev/en/attestation/abc-123?x=1' };
    expect(measured(event)).toEqual({ type: 'pageview', url: 'https://terminallearning.dev/en/attestation/[id]?x=1' });
    setAnalyticsOff(true);
    expect(measured(event)).toBeNull();
  });

  it('/privacy#analytics opens on the button, though the page loads late', () => {
    const scrolled: string[] = [];
    Element.prototype.scrollIntoView = function (this: Element) { scrolled.push(this.id); };
    window.location.hash = '#analytics';
    render(<MemoryRouter><PrivacyPolicy /></MemoryRouter>);
    expect(scrolled).toEqual(['analytics']);
    window.location.hash = '';
  });

  it('says so when the browser refuses to store the choice', () => {
    vi.spyOn(localStorage, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
    render(<AnalyticsOptOut copy={copy} />);
    fireEvent.click(screen.getByRole('button', { name: copy.turnOff }));
    expect(screen.getByRole('status')).toHaveTextContent(copy.failed);
    expect(isAnalyticsOff()).toBe(false);
  });
});
