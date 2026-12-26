import { describe, expect, it } from 'vitest';
import confirmation from '~/supabase/email-templates/confirmation.html?raw';
import recovery from '~/supabase/email-templates/recovery.html?raw';
import passwordChanged from '~/supabase/email-templates/password_changed.html?raw';
import accountChanged from '~/supabase/email-templates/account_changed.html?raw';
import { AUTH_COPY } from '@/app/i18n/auth';
import { SUPPORT_COPY } from '@/app/i18n/support';

/** The emails Supabase sends in our name: supabase/email-templates/README.md. */
describe.each([
  ['confirmation', confirmation, 'signup'],
  ['recovery', recovery, 'recovery'],
])('the %s email', (_name, html, kind) => {
  const link = `https://terminallearning.dev/auth/callback#${kind}={{ .TokenHash }}`;
  const page = new DOMParser().parseFromString(html, 'text/html');

  it('says everything in French, then in English', () => {
    const parts = [...page.querySelectorAll('td[lang]')];
    expect(parts.map((part) => part.getAttribute('lang'))).toEqual(['fr', 'en']);
    for (const part of parts) {
      expect(part.querySelectorAll('h1')).toHaveLength(1);
      expect(part.querySelector('a')?.getAttribute('href')).toBe(link);
    }
  });

  it('holds nothing but our link: no word from the person who signed up, no image, no script', () => {
    expect([...html.matchAll(/\{\{.*?\}\}/g)].map(([variable]) => variable)).toEqual(['{{ .TokenHash }}', '{{ .TokenHash }}']);
    expect(page.querySelectorAll('img, script, link, iframe, form')).toHaveLength(0);
    const outside = [...page.querySelectorAll('a')].map((a) => a.getAttribute('href')).filter((href) => href !== link);
    expect(outside).toEqual(['https://terminallearning.dev']);
  });
});

describe.each([
  ['password_changed', passwordChanged, (locale: 'fr' | 'en') => [AUTH_COPY[locale].login.signIn, AUTH_COPY[locale].login.forgotPassword]],
  // A new password does not remove a Google or GitHub sign-in: it must not promise so.
  ['account_changed', accountChanged, (locale: 'fr' | 'en') => [AUTH_COPY[locale].login.forgotPassword, SUPPORT_COPY[locale].title]],
])('the %s alert', (_name, html, buttons) => {
  const page = new DOMParser().parseFromString(html, 'text/html');

  it('says what to do in French, then in English, with the words of the site', () => {
    const parts = [...page.querySelectorAll('td[lang]')];
    expect(parts.map((part) => part.getAttribute('lang'))).toEqual(['fr', 'en']);
    for (const part of parts) {
      for (const button of buttons(part.getAttribute('lang') as 'fr' | 'en')) expect(part.textContent).toContain(button);
    }
  });

  it('holds no variable and no link but the site', () => {
    expect(html).not.toContain('{{');
    expect(page.querySelectorAll('img, script, link, iframe, form')).toHaveLength(0);
    expect([...page.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual(['https://terminallearning.dev']);
  });
});
