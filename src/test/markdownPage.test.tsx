/**
 * MarkdownPage (/story, /changelog): level-2 headings carry GitHub's ids so a
 * table of contents works, and a link to a section lands on it — without a
 * malformed address ever taking the page down.
 */
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { HelmetProvider } from 'react-helmet-async';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { MarkdownPage, splitMarkdown, readingTime } from '../app/components/MarkdownPage';

const SEO = { title: 't', description: 'd', path: '/story' };
const CONTENT = "## Sommaire\n\n- [Partie II](#partie-ii--lexpansion)\n\n## Partie II — L'expansion\n\nTexte.\n\n## \n";

function renderAt(hash: string) {
  window.history.replaceState(null, '', `/story${hash}`);
  return render(
    <HelmetProvider>
      <MemoryRouter>
        <MarkdownPage content={CONTENT} title="Notre histoire" seo={SEO} />
      </MemoryRouter>
    </HelmetProvider>,
  );
}

describe('MarkdownPage headings and section links', () => {
  const scrollIntoView = vi.fn();
  const scrollTo = vi.fn();

  beforeEach(() => {
    Element.prototype.scrollIntoView = scrollIntoView;
    vi.spyOn(window, 'scrollTo').mockImplementation(scrollTo);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    scrollIntoView.mockReset();
    scrollTo.mockReset();
    window.history.replaceState(null, '', '/');
  });

  it("gives each level-2 heading GitHub's id, and none to an empty heading", () => {
    const { container } = renderAt('');
    const ids = [...container.querySelectorAll('h2')].map((h) => h.getAttribute('id'));
    expect(ids).toEqual(['sommaire', 'partie-ii--lexpansion', null]);
  });

  it('lands on the section a link names', () => {
    const { container } = renderAt('#partie-ii--lexpansion');
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView.mock.contexts[0]).toBe(container.querySelector('#partie-ii--lexpansion'));
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('leaves the position alone when the address names no section, even a malformed one', () => {
    expect(() => renderAt('#%E0%A4%A')).not.toThrow();
    expect(scrollIntoView).not.toHaveBeenCalled();
    // RootLayout opens a page at its top (e2e/desktop/first-page-position), or keeps the reader's place.
    expect(scrollTo).not.toHaveBeenCalled();
  });
});

describe('MarkdownPage archives and reading time', () => {
  const DOC = '# Titre du fichier\n\n## Récent\n\nA.\n\n## Moyen\n\nB.\n\n## Ancien `code`\n\nC.\n';

  afterEach(() => window.history.replaceState(null, '', '/'));

  it('drops the leading title and cuts after the recent sections', () => {
    const { recent, archive, archiveCount } = splitMarkdown(DOC, 2);
    expect(recent).not.toContain('Titre du fichier');
    expect(recent).toContain('## Moyen');
    expect(archive.startsWith('## Ancien')).toBe(true);
    expect(archiveCount).toBe(1);
    expect(splitMarkdown(DOC).archive).toBe('');
  });

  it('counts the reading time', () => {
    expect(readingTime('mot '.repeat(460))).toBe('≈ 2 min de lecture');
    expect(readingTime('un')).toBe('≈ 1 min de lecture');
  });

  function renderDoc(hash: string) {
    window.history.replaceState(null, '', `/changelog${hash}`);
    Element.prototype.scrollIntoView = vi.fn();
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    return render(
      <MemoryRouter>
        <MarkdownPage content={DOC} title="Changelog" seo={SEO} recentSections={2} />
      </MemoryRouter>,
    );
  }

  it('keeps the archives closed and unrendered by default', () => {
    const { container } = renderDoc('');
    expect(container.querySelector('details')?.open).toBe(false);
    expect(container.textContent).toContain('Archives : 1 entrée plus ancienne');
    expect(container.querySelector('#ancien-code')).toBeNull();
    expect(container.querySelectorAll('h1')).toHaveLength(1);
  });

  it('opens the archives when the address names an archived section', () => {
    const { container } = renderDoc('#ancien-code');
    expect(container.querySelector('details')?.open).toBe(true);
    expect(container.querySelector('#ancien-code')).not.toBeNull();
  });
});
