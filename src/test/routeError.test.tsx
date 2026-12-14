import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';

const captureException = vi.fn();
vi.mock('../lib/sentry', () => ({ Sentry: { captureException: (e: unknown) => captureException(e) } }));

import { RouteError } from '../app/components/RouteError';
import { resetStaleChunkReloadForTests } from '../app/lib/lazyWithRetry';

function renderThrowing(error: Error) {
  function Boom(): never {
    throw error;
  }
  const router = createMemoryRouter([{ ErrorBoundary: RouteError, children: [{ path: '/', Component: Boom }] }], {
    initialEntries: ['/'],
  });
  return render(<RouterProvider router={router} />);
}

describe('RouteError — écran d’erreur des routes', () => {
  let reloadSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    sessionStorage.clear();
    resetStaleChunkReloadForTests();
    captureException.mockClear();
    reloadSpy = vi.fn();
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...window.location, reload: reloadSpy },
    });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    sessionStorage.clear();
    resetStaleChunkReloadForTests();
    vi.restoreAllMocks();
  });

  it('montre un message en français avec un bouton pour recharger, et prévient Sentry', async () => {
    renderThrowing(new TypeError("Cannot read properties of undefined (reading 'UserMenu')"));
    expect(await screen.findByText('Oups, la page n’a pas pu s’afficher.')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Recharger la page/ })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Retour à l’accueil/ })).toBeTruthy();
    expect(screen.queryByText(/Unexpected Application Error/)).toBeNull();
    expect(reloadSpy).not.toHaveBeenCalled();
    expect(captureException).toHaveBeenCalledTimes(1);
  });

  it('recharge tout seul sur un chunk périmé, sans alerter Sentry', async () => {
    renderThrowing(new TypeError('Failed to fetch dynamically imported module: https://x/assets/UserMenu-abc.js'));
    expect(await screen.findByText('Une nouvelle version est disponible.')).toBeTruthy();
    expect(reloadSpy).toHaveBeenCalledTimes(1);
    expect(captureException).not.toHaveBeenCalled();
  });
});
