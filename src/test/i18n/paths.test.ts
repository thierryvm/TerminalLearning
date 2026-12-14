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
    expect(hasEnglish('/app/learn/navigation/pwd')).toBe(false);
    expect(localizePath('/app/learn/navigation/pwd', 'en')).toBe('/app/learn/navigation/pwd');
    expect(otherLanguage('/app')).toBeNull();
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
