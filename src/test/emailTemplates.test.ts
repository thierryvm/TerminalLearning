import { describe, expect, it } from 'vitest';
import confirmation from '~/supabase/email-templates/confirmation.html?raw';
import recovery from '~/supabase/email-templates/recovery.html?raw';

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
