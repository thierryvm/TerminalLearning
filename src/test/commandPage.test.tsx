/**
 * /app/reference/:slug — one page per command (13 December 2026), so a command
 * can be shared and found by a search engine.
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router';
import { CommandPage } from '../app/components/reference/CommandPage';

vi.mock('../app/context/EnvironmentContext', () => ({ useEnvironment: () => ({ selectedEnv: 'windows' }) }));
vi.mock('../app/components/NotFound', () => ({ NotFound: () => <p>introuvable</p> }));

function open(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/app/reference/:commandSlug" element={<CommandPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('command page', () => {
  it('shows the command, its details for the chosen environment and a way back', () => {
    open('/app/reference/git-commit');
    expect(screen.getByRole('heading', { level: 1, name: 'git commit' })).toBeInTheDocument();
    expect(screen.getByText(/Sur ton environnement \(Windows \/ PowerShell\)/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Toutes les commandes/ }).getAttribute('href')).toBe('/app/reference');
    expect(document.title).toContain('git commit');
  });

  it('answers an unknown command with the not-found page', () => {
    open('/app/reference/nope');
    expect(screen.getByText('introuvable')).toBeInTheDocument();
  });
});
