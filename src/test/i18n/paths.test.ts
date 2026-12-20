/** One address per language for the same page: /x in French, /en/x in English. */
import { describe, it, expect } from 'vitest';
import { frenchPath, hasEnglish, localeOfPath, localizePath, otherLanguage } from '../../app/i18n/paths';

describe('language of an address', () => {
  it('reads the language from the /en prefix only', () => {
    expect(localeOfPath('/en')).toBe('en');
    expect(localeOfPath('/en/parcours/data')).toBe('en');
    expect(localeOfPath('/')).toBe('fr');
    expect(localeOfPath('/parcours')).toBe('fr');
    // A French page whose name merely starts with "en".
    expect(localeOfPath('/enseignants')).toBe('fr');
  });

  it('maps an English address back to its French page', () => {
    expect(frenchPath('/en')).toBe('/');
    expect(frenchPath('/en/parcours/data')).toBe('/parcours/data');
    expect(frenchPath('/parcours')).toBe('/parcours');
  });
});

describe('links between languages', () => {
  it('sends an English reader to the English twin when it exists', () => {
    expect(localizePath('/', 'en')).toBe('/en');
    expect(localizePath('/parcours', 'en')).toBe('/en/parcours');
    expect(localizePath('/parcours/data', 'en')).toBe('/en/parcours/data');
  });

  it('never invents an English page that is not translated yet', () => {
    expect(hasEnglish('/auth/callback')).toBe(false);
    expect(hasEnglish('/app/teacher/pending')).toBe(false);
    expect(hasEnglish('/app/teacher/classes')).toBe(false);
    expect(hasEnglish('/app/teacher/classes/abc/extra')).toBe(false);
    expect(localizePath('/app/teacher/classes/abc/extra', 'en')).toBe('/app/teacher/classes/abc/extra');
    expect(localizePath('/app/teacher/classes/abc', 'en')).toBe('/en/app/teacher/classes/abc');
    expect(localizePath('/app/settings', 'en')).toBe('/en/app/settings');
    expect(otherLanguage('/app/settings')).toEqual({ locale: 'en', to: '/en/app/settings' });
    expect(otherLanguage('/en/app/settings')).toEqual({ locale: 'fr', to: '/app/settings' });
    expect(otherLanguage('/app/join')).toEqual({ locale: 'en', to: '/en/app/join' });
    expect(otherLanguage('/app/teacher')).toEqual({ locale: 'en', to: '/en/app/teacher' });
    expect(otherLanguage('/en/app/teacher/classes/abc')).toEqual({ locale: 'fr', to: '/app/teacher/classes/abc' });
    expect(otherLanguage('/auth/callback')).toBeNull();
  });

  it('opens the command reference in English, one address per command', () => {
    expect(localizePath('/app/reference', 'en')).toBe('/en/app/reference');
    expect(localizePath('/app/reference/git-commit', 'en')).toBe('/en/app/reference/git-commit');
    expect(otherLanguage('/en/app/reference/ls')).toEqual({ locale: 'fr', to: '/app/reference/ls' });
    expect(otherLanguage('/app/reference')).toEqual({ locale: 'en', to: '/en/app/reference' });
    // The slug of a command page has hyphens only: a catalogue id (zip_unzip) has no twin.
    expect(hasEnglish('/app/reference/zip_unzip')).toBe(false);
    expect(hasEnglish('/app/reference/ls/extra')).toBe(false);
  });

  it('opens the dashboard, the lessons and the reference in English, and nothing else of the app yet', () => {
    expect(localizePath('/app', 'en')).toBe('/en/app');
    expect(localizePath('/app/learn/navigation/pwd', 'en')).toBe('/en/app/learn/navigation/pwd');
    expect(otherLanguage('/en/app/learn/git/git-init')).toEqual({ locale: 'fr', to: '/app/learn/git/git-init' });
    // A deeper or malformed lesson address has no twin.
    expect(hasEnglish('/app/learn/navigation')).toBe(false);
    expect(hasEnglish('/app/learn/navigation/pwd/extra')).toBe(false);
  });

  it('leaves French links alone', () => {
    expect(localizePath('/parcours', 'fr')).toBe('/parcours');
  });

  it('switches to the same page, in both directions', () => {
    expect(otherLanguage('/parcours/data')).toEqual({ locale: 'en', to: '/en/parcours/data' });
    expect(otherLanguage('/en/parcours/data')).toEqual({ locale: 'fr', to: '/parcours/data' });
    expect(otherLanguage('/')).toEqual({ locale: 'en', to: '/en' });
    expect(otherLanguage('/en')).toEqual({ locale: 'fr', to: '/' });
  });
});

describe('EnglishRoutes: the language of the document', () => {
  it('stays English when the visitor goes from one English page to another', async () => {
    const { render, cleanup, screen, fireEvent } = await import('@testing-library/react');
    const { MemoryRouter, Routes, Route, Link } = await import('react-router');
    const { createElement: h } = await import('react');
    const { EnglishRoutes } = await import('../../app/i18n/EnglishRoutes');
    render(
      h(MemoryRouter, { initialEntries: ['/en'] },
        h(Routes, null,
          h(Route, { path: '/', element: h('p', null, 'accueil') }),
          h(Route, { path: '/en', element: h(EnglishRoutes) },
            h(Route, { index: true, element: h(Link, { to: '/en/story' }, 'story') }),
            h(Route, { path: 'story', element: h(Link, { to: '/' }, 'french') })))),
    );
    expect(document.documentElement.lang).toBe('en');
    fireEvent.click(screen.getByText('story'));
    expect(document.documentElement.lang).toBe('en');
    fireEvent.click(screen.getByText('french'));
    expect(document.documentElement.lang).toBe('fr');
    cleanup();
  });
});
