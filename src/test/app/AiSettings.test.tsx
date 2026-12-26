/**
 * Tests for src/app/components/AiSettings.tsx — THI-112 Phase B.
 *
 * The settings page is the only surface besides the panel that touches
 * `keyManager` and the consent record at the same time, so these tests
 * exercise the page through the real `keyManager` (fake-indexeddb) and
 * the real localStorage-backed consent helpers — no module mocks beyond
 * what the test runner already pre-loads.
 */
import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';

import { AiSettings } from '@/app/components/AiSettings';
import {
  forgetKey as kmForgetKey,
  MODEL_KEY_PREFIX,
  saveKey as kmSaveKey,
} from '@/lib/ai/keyManager';
import { OPENROUTER_DEFAULT_MODEL } from '@/lib/ai/providers';
import { CONSENT_KEY, CONSENT_TTL_MS, CONSENT_VERSION } from '@/lib/ai/useAiTutor';

const FAKE_OPENROUTER = 'sk-or-v1-FAKE_TEST_KEY_DO_NOT_USE_0123456789';
const FAKE_ANTHROPIC = 'sk-ant-FAKE_TEST_KEY_DO_NOT_USE_0123';

function renderSettings() {
  return render(
    <MemoryRouter initialEntries={['/app/settings']}>
      <AiSettings />
    </MemoryRouter>,
  );
}

// The deploy-time overrides would change which model is "the default":
// neutralise them so these tests check the code's defaults whatever the
// runner's environment says (Sourcery on #420). Empty = unset for
// `resolveModel`.
const MODEL_ENV_VARS = [
  'VITE_AI_TUTOR_OPENROUTER_MODEL',
  'VITE_AI_TUTOR_ANTHROPIC_MODEL',
  'VITE_AI_TUTOR_OPENAI_MODEL',
  'VITE_AI_TUTOR_GEMINI_MODEL',
] as const;

beforeEach(() => {
  localStorage.clear();
  for (const name of MODEL_ENV_VARS) vi.stubEnv(name, '');
});

afterEach(async () => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  await Promise.all([
    kmForgetKey('openrouter'),
    kmForgetKey('anthropic'),
    kmForgetKey('openai'),
    kmForgetKey('gemini'),
  ]);
});

describe('AiSettings — initial render with no keys', () => {
  it('shows the page title and the two providers offered', async () => {
    renderSettings();
    expect(
      screen.getByRole('heading', { name: /Paramètres IA/i, level: 1 }),
    ).toBeInTheDocument();
    // Each provider row exposes the human label.
    for (const label of ['OpenRouter', 'Anthropic']) {
      expect(await screen.findByText(label)).toBeInTheDocument();
    }
    for (const label of ['OpenAI', 'Gemini']) {
      expect(screen.queryByText(label)).not.toBeInTheDocument();
    }
  });

  it('shows "Configurer" (not "Changer la clé") when a provider has no key yet', async () => {
    renderSettings();
    const buttons = await screen.findAllByRole('button', { name: /Configurer/ });
    expect(buttons.length).toBe(2);
    expect(screen.queryByRole('button', { name: /^Oublier$/ })).not.toBeInTheDocument();
  });

  it('shows the no-consent fallback message', async () => {
    renderSettings();
    expect(
      await screen.findByText(/Aucun consentement actif/i),
    ).toBeInTheDocument();
  });
});

describe('AiSettings — provider with a stored key', () => {
  it('reflects an existing plain key as "Configurée · en clair" + reveals the Forget button', async () => {
    await kmSaveKey('openrouter', FAKE_OPENROUTER);
    renderSettings();
    // Wait until the async refresh has resolved and toggled the row.
    expect(await screen.findByText(/Configurée/)).toBeInTheDocument();
    expect(screen.getByText(/en clair/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Oublier$/ })).toBeInTheDocument();
  });

  it('reflects an encrypted key as "Configurée · chiffrée (AES-GCM)"', async () => {
    await kmSaveKey('anthropic', FAKE_ANTHROPIC, {
      encrypt: true,
      passphrase: 'correct-horse-battery',
    });
    renderSettings();
    expect(await screen.findByText(/chiffrée \(AES-GCM\)/)).toBeInTheDocument();
  });

  it('opens the AiKeySetup editor inline when "Changer la clé" is clicked', async () => {
    await kmSaveKey('openrouter', FAKE_OPENROUTER);
    const user = userEvent.setup();
    renderSettings();
    // Wait for the stored key to surface as "Changer la clé"
    const modify = await screen.findByRole('button', { name: /^Changer la clé$/ });
    await user.click(modify);
    // The editor mounts with the same prefix hint as AiKeySetup itself.
    expect(await screen.findByText(/sk-or-v1-…/)).toBeInTheDocument();
  });

  it('removes the key when "Oublier" is clicked and updates the row to "Configurer"', async () => {
    await kmSaveKey('openrouter', FAKE_OPENROUTER);
    const user = userEvent.setup();
    renderSettings();
    const forget = await screen.findByRole('button', { name: /^Oublier$/ });
    await user.click(forget);
    // Wait for the SPECIFIC post-condition: the Forget button disappears once
    // the async row refresh completes. NB: we can't wait on findAllByRole(/Configurer/)
    // because the other key-less provider already shows "Configurer" — that query
    // resolves immediately, before openrouter's row has reverted, causing a race
    // (pre-existing flaky). waitFor retries the assertion until it holds.
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /^Oublier$/ })).not.toBeInTheDocument();
    });
    // Both provider rows now show "Configurer".
    expect(screen.getAllByRole('button', { name: /Configurer/ })).toHaveLength(2);
  });
});

describe('AiSettings — a key of a provider that is no longer offered', () => {
  it.each([
    ['gemini', 'AIzaFAKE_TEST_KEY_DO_NOT_USE', 'Gemini', /Gemini n’est plus proposé/],
    ['openai', 'sk-FAKE_TEST_KEY_DO_NOT_USE', 'OpenAI', /OpenAI refuse les appels faits depuis un navigateur/],
  ] as const)('%s: says why, and only lets the key be deleted', async (provider, key, label, why) => {
    await kmSaveKey(provider, key);
    const user = userEvent.setup();
    renderSettings();
    const row = (await screen.findByText(label)).closest('li') as HTMLElement;
    expect(within(row).getByText(why)).toBeInTheDocument();
    expect(within(row).queryByRole('radio')).toBeNull();
    expect(within(row).getAllByRole('button')).toHaveLength(1);
    await user.click(within(row).getByRole('button', { name: /^Oublier$/ }));
    await waitFor(() => expect(screen.queryByText(label)).not.toBeInTheDocument());
    expect(screen.getByRole('region', { name: /Clés API par fournisseur/ })).toHaveFocus();
  });
});

describe('AiSettings — consent record state', () => {
  it('shows the accepted/expiry dates and remaining-days when consent is active', async () => {
    const acceptedAt = Date.UTC(2026, 4, 1, 10, 0, 0); // 2026-05-01
    const expiresAt = acceptedAt + CONSENT_TTL_MS;
    localStorage.setItem(
      CONSENT_KEY,
      JSON.stringify({ version: CONSENT_VERSION, acceptedAt, expiresAt }),
    );
    renderSettings();
    expect(await screen.findByText(/Consentement actif/)).toBeInTheDocument();
    // Locale-aware date formatting; assert on the key fragments instead of
    // the full string so the test stays robust to locale tweaks.
    expect(screen.getByText(/Accepté le/)).toBeInTheDocument();
    expect(screen.getByText(/expire le/)).toBeInTheDocument();
    expect(screen.getByText(/jours restants/)).toBeInTheDocument();
  });

  it('removes the consent record when "Révoquer" is clicked', async () => {
    const acceptedAt = Date.now();
    const expiresAt = acceptedAt + CONSENT_TTL_MS;
    localStorage.setItem(
      CONSENT_KEY,
      JSON.stringify({ version: CONSENT_VERSION, acceptedAt, expiresAt }),
    );
    const user = userEvent.setup();
    renderSettings();
    const revoke = await screen.findByRole('button', { name: /Révoquer le consentement/i });
    await user.click(revoke);
    expect(
      await screen.findByText(/Aucun consentement actif/i),
    ).toBeInTheDocument();
    expect(localStorage.getItem(CONSENT_KEY)).toBeNull();
  });
});

describe('AiSettings — privacy link', () => {
  it('points to /privacy#ai-processing', () => {
    renderSettings();
    const link = screen.getByRole('link', {
      name: /section IA de la politique de confidentialité/i,
    });
    expect(link).toHaveAttribute('href', '/privacy#ai-processing');
  });
});

describe('AiSettings — back link', () => {
  it('opens the dashboard when there is no page before', () => {
    renderSettings();
    const back = screen.getByRole('link', { name: 'Retour' });
    expect(back).toHaveAttribute('href', '/app');
  });
});

// Smoke: focus that the within() helper can reach the keys section by its label.
describe('AiSettings — accessibility landmarks', () => {
  it('exposes a keys section labelled "Clés API par fournisseur"', async () => {
    renderSettings();
    // Wait for the async refresh to populate the rows so the region has
    // its content before we query inside it.
    await screen.findByText('OpenRouter');
    const region = screen.getByRole('region', { name: /Clés API par fournisseur/i });
    expect(within(region).getByText('OpenRouter')).toBeInTheDocument();
  });
});

// Regression test for the Settings ↔ Drawer model inconsistency bug.
// Pre-fix: AiSettings read DEFAULT_MODELS[provider] (hardcoded fallback,
// e.g. Llama 3.3 70B free for OpenRouter) while AiTutorPanel used the
// Vercel env override (e.g. Sonnet 4.6 paid). A user could read the
// Settings page, believe they were paying for the free fallback, and be
// billed for the paid model the Drawer was actually calling.
// Post-fix: both surfaces resolve the same model via `resolveModel()`.
describe('AiSettings — Settings/Drawer model consistency (regression)', () => {
  it('checks the env override when it is one of the offered models (not the hardcoded fallback)', async () => {
    vi.stubEnv('VITE_AI_TUTOR_OPENROUTER_MODEL', 'anthropic/claude-opus-5.6');
    try {
      renderSettings();
      const group = await screen.findByRole('group', { name: /Modèle utilisé avec OpenRouter/ });
      expect(within(group).getByRole('radio', { name: /Claude Opus 5\.6/ })).toBeChecked();
      expect(within(group).getByRole('radio', { name: /Claude Sonnet 5\.6/ })).not.toBeChecked();
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('falls back to the hardcoded default when no env override is set', async () => {
    renderSettings();
    const group = await screen.findByRole('group', { name: /Modèle utilisé avec OpenRouter/ });
    const sonnet = within(group).getByRole('radio', { name: /Claude Sonnet 5\.6/ });
    expect(sonnet).toBeChecked();
    expect(sonnet).toHaveAttribute('value', OPENROUTER_DEFAULT_MODEL);
  });

  it('uses the "Modèle utilisé" label (transparency wording, not "défaut")', async () => {
    renderSettings();
    await screen.findByText('OpenRouter');
    expect(screen.getAllByText(/Modèle utilisé/i).length).toBeGreaterThan(0);
    // The pre-fix wording must NOT appear anymore on the page.
    expect(screen.queryByText(/Modèle par défaut/i)).not.toBeInTheDocument();
  });
});

describe('AiSettings — model choice', () => {
  it('offers six models of four families with OpenRouter, Sonnet first', async () => {
    renderSettings();
    const group = await screen.findByRole('group', { name: /Modèle utilisé avec OpenRouter/ });
    const radios = within(group).getAllByRole('radio');
    expect(radios.map((r) => r.getAttribute('value'))).toEqual([
      'anthropic/claude-sonnet-5.6',
      'anthropic/claude-haiku-5.5',
      'openai/gpt-6.2-sol',
      'mistralai/mistral-5-flash',
      'deepseek/deepseek-v4.1-flash-1214',
      'anthropic/claude-opus-5.6',
    ]);
    expect(radios[0]).toBeChecked();
    expect(within(group).getByText(/suffisant pour les questions simples/)).toBeInTheDocument();
  });

  it('stores the choice and keeps it after a new render', async () => {
    const user = userEvent.setup();
    const { unmount } = renderSettings();
    const group = await screen.findByRole('group', { name: /Modèle utilisé avec OpenRouter/ });
    await user.click(within(group).getByRole('radio', { name: /GPT-6\.2 Sol/ }));

    expect(within(group).getByRole('radio', { name: /GPT-6\.2 Sol/ })).toBeChecked();
    expect(localStorage.getItem(MODEL_KEY_PREFIX + 'openrouter')).toBe('openai/gpt-6.2-sol');

    unmount();
    renderSettings();
    const again = await screen.findByRole('group', { name: /Modèle utilisé avec OpenRouter/ });
    await waitFor(() =>
      expect(within(again).getByRole('radio', { name: /GPT-6\.2 Sol/ })).toBeChecked(),
    );
  });

  it('falls back to the default when the stored value is a shut-down model', async () => {
    localStorage.setItem(MODEL_KEY_PREFIX + 'openrouter', 'google/gemini-2.0-flash');
    renderSettings();
    const group = await screen.findByRole('group', { name: /Modèle utilisé avec OpenRouter/ });
    await waitFor(() =>
      expect(within(group).getByRole('radio', { name: /Claude Sonnet 5\.6/ })).toBeChecked(),
    );
    expect(localStorage.getItem(MODEL_KEY_PREFIX + 'openrouter')).toBeNull();
  });

  it('can be changed with the keyboard (arrow keys inside the radio group)', async () => {
    const user = userEvent.setup();
    renderSettings();
    const group = await screen.findByRole('group', { name: /Modèle utilisé avec Anthropic/ });
    const sonnet = within(group).getByRole('radio', { name: /Claude Sonnet 5\.6/ });
    sonnet.focus();
    await user.keyboard('{ArrowDown}');
    expect(within(group).getByRole('radio', { name: /Claude Haiku 5\.5/ })).toBeChecked();
    await user.keyboard('{ArrowDown}');
    expect(within(group).getByRole('radio', { name: /Claude Opus 5\.6/ })).toBeChecked();
    expect(localStorage.getItem(MODEL_KEY_PREFIX + 'anthropic')).toBe('claude-opus-5-6');
  });

  it('explains in French when the browser refuses to store the choice', async () => {
    const user = userEvent.setup();
    renderSettings();
    const group = await screen.findByRole('group', { name: /Modèle utilisé avec OpenRouter/ });
    const realSetItem = localStorage.setItem.bind(localStorage);
    vi.spyOn(localStorage, 'setItem').mockImplementation((k: string, v: string) => {
      if (k.startsWith(MODEL_KEY_PREFIX)) throw new DOMException('blocked', 'SecurityError');
      realSetItem(k, v);
    });

    await user.click(within(group).getByRole('radio', { name: /GPT-6\.2 Sol/ }));

    expect(within(group).getByRole('alert')).toHaveTextContent(/n’a pas pu être enregistré/);
    expect(within(group).getByRole('radio', { name: /Claude Sonnet 5\.6/ })).toBeChecked();
    expect(screen.getAllByRole('alert')).toHaveLength(1);
  });

  it('follows a choice made in another tab', async () => {
    renderSettings();
    const group = await screen.findByRole('group', { name: /Modèle utilisé avec OpenRouter/ });
    await waitFor(() =>
      expect(within(group).getByRole('radio', { name: /Claude Sonnet 5\.6/ })).toBeChecked(),
    );

    localStorage.setItem(MODEL_KEY_PREFIX + 'openrouter', 'openai/gpt-6.2-sol');
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: MODEL_KEY_PREFIX + 'openrouter' }));
    });

    await waitFor(() =>
      expect(within(group).getByRole('radio', { name: /GPT-6\.2 Sol/ })).toBeChecked(),
    );
  });
});
