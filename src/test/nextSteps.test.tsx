/**
 * "What next?" (/et-apres): the bridge from the simulator to the real terminal.
 * Same page in French and English (same component, same structure), linked
 * from the dashboard, prerendered with its English twin.
 */
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, it, expect } from 'vitest';
import { NextStepsContent } from '../app/components/NextSteps';
import { LocaleProvider, type Locale } from '../app/i18n/locale';
import { NEXT_STEPS_COPY, nextStepsSeo } from '../app/i18n/nextSteps';
import { hasEnglish } from '../app/i18n/paths';

function renderIn(locale: Locale) {
  const path = locale === 'en' ? '/en/et-apres' : '/et-apres';
  return render(
    <MemoryRouter initialEntries={[path]}>
      <LocaleProvider locale={locale}>
        <NextStepsContent />
      </LocaleProvider>
    </MemoryRouter>,
  );
}

function skeleton(container: HTMLElement): string {
  return Array.from(container.querySelectorAll('h1,h2,h3,li,pre,a')).map((el) => el.tagName).join(',');
}

describe('What next page', () => {
  it('has the same structure in French and English', () => {
    const fr = renderIn('fr');
    const frSkeleton = skeleton(fr.container);
    fr.unmount();
    const en = renderIn('en');
    expect(skeleton(en.container)).toBe(frSkeleton);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(NEXT_STEPS_COPY.en.title);
  });

  it('shows the same commands in both languages (only the explanations are translated)', () => {
    const { fr, en } = NEXT_STEPS_COPY;
    expect(en.firstMinutes.bash.map((c) => c.cmd)).toEqual(fr.firstMinutes.bash.map((c) => c.cmd));
    expect(en.firstMinutes.powershell.map((c) => c.cmd)).toEqual(fr.firstMinutes.powershell.map((c) => c.cmd));
    expect(en.further.links).toHaveLength(fr.further.links.length);
  });

  it('opens every external link in a new tab without leaking the opener', () => {
    renderIn('fr');
    const external = screen.getAllByRole('link').filter((a) => a.getAttribute('href')?.startsWith('https://'));
    expect(external.length).toBe(NEXT_STEPS_COPY.fr.further.links.length);
    for (const a of external) expect(a.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('has an English address and its own SEO in each language', () => {
    expect(hasEnglish('/et-apres')).toBe(true);
    expect(nextStepsSeo('fr').path).toBe('/et-apres');
    expect(nextStepsSeo('en')).toMatchObject({ path: '/en/et-apres', lang: 'en' });
  });
});
