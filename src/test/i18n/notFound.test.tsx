/** The 404 page in French and in English: same page, other words. */
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router';
import { NotFound } from '../../app/components/NotFound';
import { EnglishRoutes } from '../../app/i18n/EnglishRoutes';
import { NOT_FOUND_COPY } from '../../app/i18n/notFound';
import { auditPairs, frenchLeftovers, pairsOf, skeleton, wordsOf } from './toolkit';

afterEach(cleanup);

function renderAt(url: string) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/en" element={<EnglishRoutes />}>
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('404 page in two languages', () => {
  it('translates every text faithfully', () => {
    const pairs = pairsOf(NOT_FOUND_COPY.fr, NOT_FOUND_COPY.en, 'NOT_FOUND_COPY');
    // The shell's own error message and the command typed are the same in every language.
    expect(auditPairs(pairs, { sameInBoth: [NOT_FOUND_COPY.en.terminal.ls] })).toEqual([]);
    expect(NOT_FOUND_COPY.en.terminal.error).toMatch(/^bash: \/page-not-found: No such file or directory$/);
  });

  it('has the same structure in French and in English', () => {
    const fr = skeleton(renderAt('/nulle-part').container);
    cleanup();
    expect(skeleton(renderAt('/en/nowhere').container)).toBe(fr);
  });

  it('is in English under /en, with links that stay in English where a page exists', () => {
    const { container } = renderAt('/en/nowhere');
    expect(container.firstElementChild?.getAttribute('lang')).toBe('en');
    expect(frenchLeftovers(wordsOf(container))).toEqual([]);
    expect(screen.getByText('This page does not exist — but the terminal is waiting for you.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Home' })).toBeTruthy();
  });

  it('stays in French everywhere else', () => {
    const { container } = renderAt('/nulle-part');
    expect(container.firstElementChild?.getAttribute('lang')).toBe('fr');
    expect(screen.getByText("Cette page n'existe pas — mais le terminal, lui, t'attend.")).toBeTruthy();
    expect(screen.getByRole('link', { name: /Référence/ }).getAttribute('href')).toBe('/reference');
  });
});
