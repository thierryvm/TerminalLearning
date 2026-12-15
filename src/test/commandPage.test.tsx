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
        <Route path="/app/reference" element={<p>index</p>} />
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

  it('sends an old link built on the catalogue id (zip_unzip) to the real page', () => {
    open('/app/reference/zip_unzip');
    expect(screen.getByRole('heading', { level: 1, name: 'zip / unzip' })).toBeInTheDocument();
    expect(screen.queryByText('introuvable')).toBeNull();
  });

  it('answers an unknown command with the not-found page', () => {
    open('/app/reference/nope');
    expect(screen.getByText('introuvable')).toBeInTheDocument();
  });
});

describe('command page links', () => {
  it('every server redirect of vercel.json leads to an existing command page', async () => {
    const { readFileSync } = await import('node:fs');
    const { findCommandBySlug } = await import('../app/components/reference/CommandDetails');
    const vercel = JSON.parse(readFileSync('vercel.json', 'utf-8')) as { redirects?: { source: string; destination: string }[] };
    const toReference = (vercel.redirects ?? []).filter((r) => r.source.startsWith('/app/reference/'));
    expect(toReference.length).toBeGreaterThan(0);
    for (const r of toReference) {
      expect(findCommandBySlug(r.destination.replace('/app/reference/', '')), r.destination).toBeDefined();
    }
  });
});
