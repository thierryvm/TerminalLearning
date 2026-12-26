/** No secret is typed while the frame of the Linux machine is in the page (docs/strategy/2026-12-25-machine-linux.md). */
import 'fake-indexeddb/auto';
import { useEffect } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter, Link, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AiKeyBudget } from '@/app/components/ai/AiKeyBudget';
import { AiKeySetup } from '@/app/components/ai/AiKeySetup';
import { AiPassphrasePrompt } from '@/app/components/ai/AiPassphrasePrompt';
import { Layout } from '@/app/components/Layout';
import { EnvironmentProvider } from '@/app/context/EnvironmentContext';
import { LocaleProvider, type Locale } from '@/app/i18n/locale';
import { forgetKey, saveKey } from '@/lib/ai/keyManager';

// The machine is played by a bare frame; the menu needs an account and a progression.
vi.mock('@/app/components/machine/MachineHost', () => ({
  MachineHost: ({ onRun }: { onRun: (running: boolean) => void }) => {
    useEffect(() => onRun(true), [onRun]);
    return <iframe title="machine" />;
  },
}));
vi.mock('@/app/components/Sidebar', () => ({ Sidebar: () => <Link to="/app/secret">secret</Link>, MenuButton: () => null }));

vi.mock('@/app/hooks/useLessonWorkOwner', () => ({ useLessonWorkOwner: () => {} }));
vi.mock('@/lib/hooks/useMenuNews', () => ({ useMenuNews: () => 0 }));

const secrets = () => document.querySelectorAll('input[type="password"]');

/** Starts on the machine, or not, then goes to the page of the field. */
async function visit(field: React.ReactNode, { machine = true, locale = 'fr' as Locale } = {}) {
  const router = createMemoryRouter(
    [{ path: '/app', element: <Layout />, children: [{ path: 'machine', element: null }, { path: 'secret', element: field }] }],
    { initialEntries: [machine ? '/app/machine' : '/app/secret'] },
  );
  render(<EnvironmentProvider><LocaleProvider locale={locale}><RouterProvider router={router} /></LocaleProvider></EnvironmentProvider>);
  if (!machine) return;
  await screen.findByTitle('machine');
  fireEvent.click(screen.getByRole('link', { name: 'secret' }));
  expect(screen.getByTitle('machine')).toBeTruthy();
}

describe('a secret and the Linux machine', () => {
  afterEach(async () => { cleanup(); await forgetKey('openrouter'); });

  it.each([
    ['the key', <AiKeySetup key="k" provider="openrouter" onSaved={() => {}} />],
    ['the passphrase', <AiPassphrasePrompt key="p" onSubmit={() => {}} />],
  ])('asks to close the machine before %s, then gives the field and the keyboard back', async (_, field) => {
    await visit(field);
    expect(secrets()).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: 'Fermer la machine pour continuer' }));
    expect(screen.queryByTitle('machine')).toBeNull();
    expect(secrets()).toHaveLength(1);
    expect(document.activeElement).toBe(secrets()[0]);
  });

  it('asks it too before the passphrase that shows the credit of a key', async () => {
    await saveKey('openrouter', 'sk-or-v1-FAKE_TEST_KEY_DO_NOT_USE_0123456789', { encrypt: true, passphrase: 'correct-horse-battery' });
    await visit(<AiKeyBudget provider="openrouter" />, { locale: 'en' });
    fireEvent.click(screen.getByRole('button', { name: /left/i }));
    const close = await screen.findByRole('button', { name: 'Close the machine to continue' });
    expect(secrets()).toHaveLength(0);
    expect(document.activeElement).toBe(screen.getByRole('note'));
    fireEvent.click(close);
    expect(screen.queryByTitle('machine')).toBeNull();
    expect(document.activeElement).toBe(secrets()[0]);
  });

  it('changes nothing without a machine', async () => {
    await visit(<AiKeySetup provider="openrouter" onSaved={() => {}} />, { machine: false });
    expect(secrets()).toHaveLength(1);
    expect(document.activeElement).not.toBe(secrets()[0]);
  });

  it('covers every secret field of the application', () => {
    // Outside the layout, where the machine is closed, or a terminal that is a simulation.
    const without = ['auth/PasswordField.tsx', 'TerminalEmulator.tsx'];
    const files = import.meta.glob<string>('../app/components/**/*.tsx', { query: '?raw', import: 'default', eager: true });
    const holders = Object.entries(files).filter(([path, code]) => /[^`]type=(["']password["']|\{[^}]*['"`]password['"`])/.test(code) && !without.some((w) => path.endsWith(`/${w}`)));
    expect(holders.length).toBeGreaterThanOrEqual(3);
    for (const [path, code] of holders) expect(code, path).toMatch(/running \? <CloseMachineFirst|if \(running\) return .*CloseMachineFirst/);
  });

  it('keeps the forms of the account out of the application, where a machine can run', () => {
    const files = import.meta.glob<string>('../app/components/**/*.tsx', { query: '?raw', import: 'default', eager: true });
    const users = (tag: RegExp) => Object.entries(files).filter(([, code]) => tag.test(code)).map(([path]) => path.split('/').pop()).sort();
    expect(users(/<PasswordField\b/)).toEqual(['LoginModal.tsx', 'NewPassword.tsx']);
    expect(users(/<(LoginModal|NewPassword|FailedLink)\b/)).toEqual(['AuthCallback.tsx', 'FailedLink.tsx', 'Landing.tsx']);
  });
});
