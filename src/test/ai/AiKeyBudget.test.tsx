/** The credit of a key in the AI settings, through the real key store. */
import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';

import { AiSettings } from '@/app/components/AiSettings';
import { AI_KEY_BUDGET_COPY, formatUsd } from '@/app/i18n/aiKeyBudget';
import { LocaleProvider, type Locale } from '@/app/i18n/locale';
import { clearAiSessionData, forgetKey, LS_PREFIX, saveKey } from '@/lib/ai/keyManager';
import { auditPairs, frenchLeftovers, pairsOf, skeleton, wordsOf } from '../i18n/toolkit';

const FAKE_KEY = 'sk-or-v1-FAKE_TEST_KEY_DO_NOT_USE_0123456789';
const PASSPHRASE = 'correct-horse-battery';

function page(locale: Locale = 'fr') {
  return render(
    <MemoryRouter>
      <LocaleProvider locale={locale}>
        <AiSettings />
      </LocaleProvider>
    </MemoryRouter>,
  );
}

function answers(data: Record<string, unknown>) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({ data }));
}

/** Text of the page with plain spaces, since amounts use a non-breaking one. */
const text = (el: HTMLElement) => (el.textContent ?? '').replace(/\u00a0/g, ' ');

beforeEach(async () => {
  localStorage.clear();
  await forgetKey('openrouter');
  await forgetKey('anthropic');
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('credit of an OpenRouter key', () => {
  it('asks nothing before the click, then shows what was spent and what is left', async () => {
    await saveKey('openrouter', FAKE_KEY);
    const fetchSpy = answers({ usage: 2.9843, limit: 5, limit_remaining: 2.0157, limit_reset: null });
    const { container } = page();
    const button = await screen.findByRole('button', { name: 'Voir ce qu’il reste' });
    expect(fetchSpy).not.toHaveBeenCalled();
    await userEvent.click(button);
    await screen.findByRole('button', { name: 'Actualiser' });
    expect(text(container)).toContain('Utilisé avec cette clé : 2,98 $');
    expect(text(container)).toContain('Reste sur cette clé : 2,02 $ sur un plafond de 5,00 $');
    expect(screen.getByRole('link', { name: /Voir le crédit du compte/ })).toHaveAttribute(
      'href',
      'https://openrouter.ai/settings/credits',
    );
    expect(text(container)).not.toContain(FAKE_KEY);
  });

  it('says so when the key has no limit', async () => {
    await saveKey('openrouter', FAKE_KEY);
    answers({ usage: 0.002, limit: null, limit_remaining: null });
    const { container } = page();
    await userEvent.click(await screen.findByRole('button', { name: 'Voir ce qu’il reste' }));
    expect(await screen.findByText(/n’a pas de plafond/)).toBeInTheDocument();
    expect(text(container)).toContain('moins de 0,01 $');
    expect(text(container)).not.toContain('Reste sur cette clé');
  });

  it('explains a refused key', async () => {
    await saveKey('openrouter', FAKE_KEY);
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('', { status: 401 }));
    page();
    await userEvent.click(await screen.findByRole('button', { name: 'Voir ce qu’il reste' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('OpenRouter refuse cette clé.');
  });

  it('asks the passphrase of an encrypted key, and sends nothing when it is wrong', async () => {
    await saveKey('openrouter', FAKE_KEY, { encrypt: true, passphrase: PASSPHRASE });
    const fetchSpy = answers({ usage: 1, limit: 5, limit_remaining: 4 });
    const { container } = page();
    await userEvent.click(await screen.findByRole('button', { name: 'Voir ce qu’il reste' }));
    await userEvent.type(await screen.findByLabelText(/Ta phrase de passe/), 'not-the-passphrase{Enter}');
    expect(await screen.findByRole('alert')).toHaveTextContent('n’ouvre pas la clé');
    expect(fetchSpy).not.toHaveBeenCalled();

    const field = screen.getByLabelText(/Ta phrase de passe/);
    await userEvent.clear(field);
    await userEvent.type(field, `${PASSPHRASE}{Enter}`);
    await screen.findByRole('button', { name: 'Actualiser' });
    expect(text(container)).toContain('Reste sur cette clé : 4,00 $');
    expect(screen.getByRole('button', { name: 'Actualiser' })).toHaveFocus();
    // The passphrase is not kept: a refresh asks for it again, empty.
    await userEvent.click(screen.getByRole('button', { name: 'Actualiser' }));
    expect(await screen.findByLabelText(/Ta phrase de passe/)).toHaveValue('');
  });

  it('forgets the passphrase and gives the focus back when the learner cancels', async () => {
    await saveKey('openrouter', FAKE_KEY, { encrypt: true, passphrase: PASSPHRASE });
    page();
    await userEvent.click(await screen.findByRole('button', { name: 'Voir ce qu’il reste' }));
    await userEvent.type(await screen.findByLabelText(/Ta phrase de passe/), PASSPHRASE);
    await userEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    const button = screen.getByRole('button', { name: 'Voir ce qu’il reste' });
    expect(button).toHaveFocus();
    await userEvent.click(button);
    expect(await screen.findByLabelText(/Ta phrase de passe/)).toHaveValue('');
  });

  it('says the key is gone, not that the passphrase is wrong, after another tab forgot it', async () => {
    await saveKey('openrouter', FAKE_KEY, { encrypt: true, passphrase: PASSPHRASE });
    page();
    await userEvent.click(await screen.findByRole('button', { name: 'Voir ce qu’il reste' }));
    const field = await screen.findByLabelText(/Ta phrase de passe/);
    await forgetKey('openrouter');
    await userEvent.type(field, `${PASSPHRASE}{Enter}`);
    expect(await screen.findByRole('alert')).toHaveTextContent('n’est plus lisible');
  });

  it('drops the amount of a key replaced in another tab', async () => {
    await saveKey('openrouter', FAKE_KEY);
    answers({ usage: 1, limit: 5, limit_remaining: 4 });
    const { container } = page();
    await userEvent.click(await screen.findByRole('button', { name: 'Voir ce qu’il reste' }));
    await screen.findByRole('button', { name: 'Actualiser' });
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: `${LS_PREFIX}openrouter` }));
    });
    await waitFor(() => expect(text(container)).not.toContain('Reste sur cette clé'));
  });

  it('aborts the request at sign-out, and the late answer is not shown', async () => {
    await saveKey('openrouter', FAKE_KEY);
    let answer: (r: Response) => void = () => {};
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(() => new Promise<Response>((resolve) => (answer = resolve)));
    const { container } = page();
    await userEvent.click(await screen.findByRole('button', { name: 'Voir ce qu’il reste' }));
    await waitFor(() => expect(fetchSpy).toHaveBeenCalledOnce());
    await act(async () => {
      await clearAiSessionData();
      answer(Response.json({ data: { usage: 1, limit: 5, limit_remaining: 4 } }));
    });
    expect(fetchSpy.mock.calls[0][1]?.signal?.aborted).toBe(true);
    await waitFor(() => expect(text(container)).not.toContain('Configurée'));
    expect(text(container)).not.toContain('Reste sur cette clé');
  });

  it('drops the amount when the AI data is cleared at sign-out', async () => {
    await saveKey('openrouter', FAKE_KEY);
    answers({ usage: 1, limit: 5, limit_remaining: 4 });
    const { container } = page();
    await userEvent.click(await screen.findByRole('button', { name: 'Voir ce qu’il reste' }));
    await screen.findByRole('button', { name: 'Actualiser' });
    await act(async () => {
      await clearAiSessionData();
    });
    await waitFor(() => expect(text(container)).not.toContain('Reste sur cette clé'));
  });
});

describe('credit of the other keys', () => {
  it('links to the site of Anthropic, and shows nothing without a key', async () => {
    page();
    await screen.findAllByRole('listitem');
    expect(screen.queryByText(/crédit restant/)).toBeNull();
    cleanup();
    await saveKey('anthropic', 'sk-ant-FAKE_TEST_KEY_DO_NOT_USE_0123');
    page();
    expect(await screen.findByRole('link', { name: /Voir mon crédit chez Anthropic/ })).toHaveAttribute(
      'href',
      'https://platform.claude.com/spending/billing',
    );
  });
});

describe('credit of a key: every text has its English', () => {
  it('translates the words and writes the amounts of each language', () => {
    const { fr, en } = AI_KEY_BUDGET_COPY;
    expect(auditPairs(pairsOf(fr, en))).toEqual([]);
    expect(formatUsd(2.0157, 'fr')).toBe('2,02\u00a0$');
    expect(formatUsd(2.0157, 'en')).toBe('$2.02');
    expect(formatUsd(0, 'en')).toBe('$0.00');
  });

  it('draws the same block in both languages', async () => {
    await saveKey('openrouter', FAKE_KEY);
    answers({ usage: 3, limit: 10, limit_remaining: 7, limit_reset: 'monthly' });
    const drawnIn = async (locale: Locale) => {
      const { container } = page(locale);
      await userEvent.click(await screen.findByRole('button', { name: AI_KEY_BUDGET_COPY[locale].show }));
      await screen.findByRole('button', { name: AI_KEY_BUDGET_COPY[locale].refresh });
      const result = { shape: skeleton(container), words: wordsOf(container) };
      cleanup();
      return result;
    };
    const fr = await drawnIn('fr');
    const en = await drawnIn('en');
    expect(fr.words).toContain('remis à zéro chaque mois');
    expect(en.words).toContain('starts again every month');
    expect(en.shape).toBe(fr.shape);
    expect(frenchLeftovers(en.words)).toEqual([]);
  });
});
