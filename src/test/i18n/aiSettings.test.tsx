/**
 * The « Paramètres IA » page in English: same component as in French, other
 * words. The page is exercised through the real key store (fake-indexeddb)
 * and the real consent record, as in src/test/app/AiSettings.test.tsx.
 */
import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { MemoryRouter } from 'react-router';

import { AiSettings } from '../../app/components/AiSettings';
import { AiConsentModal } from '../../app/components/ai/AiConsentModal';
import {
  AI_SETTINGS_COPY,
  MODEL_HINTS_EN,
  allModelHints,
  formatSettingsDate,
  localizeModelHint,
} from '../../app/i18n/aiSettings';
import { LocaleProvider, type Locale } from '../../app/i18n/locale';
import { hasEnglish, localizePath, otherLanguage } from '../../app/i18n/paths';
import { forgetKey, saveKey, type Provider } from '../../lib/ai/keyManager';
import { MODEL_CHOICES } from '../../lib/ai/providers/modelChoices';
import * as providers from '../../lib/ai/providers';
import { CONSENT_KEY, CONSENT_TTL_MS, CONSENT_VERSION } from '../../lib/ai/useAiTutor';
import { auditPairs, frenchLeftovers, pairsOf, skeleton, wordsOf } from './toolkit';

const FAKE_KEY = 'sk-or-v1-FAKE_TEST_KEY_DO_NOT_USE_0123456789';
const ALL: readonly Provider[] = ['openrouter', 'anthropic', 'openai', 'gemini'];
const ACCEPTED_AT = Date.UTC(2026, 11, 19, 12);

const MODEL_ENV_VARS = [
  'VITE_AI_TUTOR_OPENROUTER_MODEL',
  'VITE_AI_TUTOR_ANTHROPIC_MODEL',
  'VITE_AI_TUTOR_OPENAI_MODEL',
  'VITE_AI_TUTOR_GEMINI_MODEL',
] as const;

beforeEach(async () => {
  localStorage.clear();
  for (const name of MODEL_ENV_VARS) vi.stubEnv(name, '');
  for (const p of ALL) await forgetKey(p);
});
afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

function consentNow() {
  localStorage.setItem(
    CONSENT_KEY,
    JSON.stringify({ version: CONSENT_VERSION, acceptedAt: ACCEPTED_AT, expiresAt: ACCEPTED_AT + CONSENT_TTL_MS }),
  );
}

function settings(locale: Locale) {
  return render(
    <MemoryRouter initialEntries={[localizePath('/app/settings', locale)]}>
      <LocaleProvider locale={locale}>
        <AiSettings />
      </LocaleProvider>
    </MemoryRouter>,
  );
}

/** Wait until the two provider rows are drawn (the key store is asynchronous). */
const drawn = () => waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(2));

/** The page drawn in French then in English, after the same gestures: same structure, no French left. */
async function sameInBoth(act: (locale: Locale) => void | Promise<void> = () => {}) {
  const fr = settings('fr');
  await drawn();
  await act('fr');
  const frSkeleton = skeleton(fr.container);
  const frWords = wordsOf(fr.container);
  cleanup();
  const en = settings('en');
  await drawn();
  await act('en');
  expect(skeleton(en.container)).toBe(frSkeleton);
  expect(frenchLeftovers(wordsOf(en.container))).toEqual([]);
  return { frWords, en };
}

describe('AI settings: every text has its English', () => {
  it('translates the words faithfully', () => {
    expect(auditPairs(pairsOf(AI_SETTINGS_COPY.fr, AI_SETTINGS_COPY.en), { sameInBoth: ['(version 7)'] })).toEqual([]);
  });

  it('leaves every French word as it was before the translation', () => {
    const { fr } = AI_SETTINGS_COPY;
    expect({
      ...fr,
      modelUsedWith: fr.modelUsedWith('Gemini'),
      consentVersion: fr.consentVersion(1),
      daysLeft: [fr.daysLeft(0), fr.daysLeft(1), fr.daysLeft(364)],
    }).toMatchSnapshot();
  });

  it('has an English hint for every model the page offers', () => {
    const hints = allModelHints();
    expect(hints.length).toBe(Object.values(MODEL_CHOICES).reduce((n, list) => n + (list?.length ?? 0), 0));
    expect(hints.length).toBeGreaterThan(0);
    for (const hint of hints) {
      expect(Object.keys(MODEL_HINTS_EN), hint).toContain(hint);
      expect(localizeModelHint(hint, 'fr')).toBe(hint);
      expect(localizeModelHint(hint, 'en')).toBe(MODEL_HINTS_EN[hint]);
    }
    // No English hint left behind for a model that is gone.
    expect(Object.keys(MODEL_HINTS_EN).filter((k) => !hints.includes(k))).toEqual([]);
    expect(
      auditPairs(Object.entries(MODEL_HINTS_EN).map(([fr, en]) => ({ key: fr, fr, en }))),
    ).toEqual([]);
    // « tarif doublé » and « plusieurs fois plus cher » keep their meaning.
    expect(MODEL_HINTS_EN[MODEL_CHOICES.anthropic![1].hint]).toContain('about 20 times cheaper');
    expect(MODEL_HINTS_EN[MODEL_CHOICES.anthropic![2].hint]).toContain('double the rate');
    expect(MODEL_HINTS_EN[MODEL_CHOICES.gemini![1].hint]).toContain('several times more expensive');
  });

  it('shows an unknown hint as it is rather than nothing', () => {
    expect(localizeModelHint('Nouveau modèle', 'en')).toBe('Nouveau modèle');
    expect(localizeModelHint('toString', 'en')).toBe('toString');
  });

  it('writes the dates in the language of the page', () => {
    expect(formatSettingsDate(ACCEPTED_AT, 'fr')).toBe('19 décembre 2026');
    expect(formatSettingsDate(ACCEPTED_AT, 'en')).toBe('19 December 2026');
  });

  it('counts the days left with the right plural in English', () => {
    const { en, fr } = AI_SETTINGS_COPY;
    expect(en.daysLeft(1)).toBe('(1 day left).');
    expect(en.daysLeft(0)).toBe('(0 days left).');
    expect(en.daysLeft(364)).toBe('(364 days left).');
    expect(fr.daysLeft(364)).toBe('(364 jours restants).');
  });

  it('keeps no French sentence in the component', () => {
    const source = readFileSync('src/app/components/AiSettings.tsx', 'utf8');
    // Only what the page draws: everything after the last `return (`.
    const drawnPart = source.slice(source.lastIndexOf('return ('));
    expect(drawnPart.length).toBeGreaterThan(4500);
    const code = drawnPart.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/^\s*\/\/.*$/gm, '');
    const texts = [
      ...Array.from(code.matchAll(/>\s*([^<>{}]*[\p{L}][^<>{}]*)\s*</gu), (m) => m[1].trim()),
      ...Array.from(code.matchAll(/(?:aria-label|title|placeholder)="([^"]+)"/g), (m) => m[1]),
    ].filter((text) => /\p{L}/u.test(text));
    expect(texts).toEqual([]);
  });
});

describe('AI settings: the same page in both languages', () => {
  it('with no key and no consent', async () => {
    const { en, frWords } = await sameInBoth();
    for (const word of ['Paramètres IA', 'Clés API par fournisseur', 'Non configurée', 'Configurer', 'Aucun consentement actif.']) {
      expect(frWords, word).toContain(word);
    }
    const text = en.container.textContent ?? '';
    for (const word of [
      'AI settings',
      'API keys by provider',
      'Status: Not configured',
      'No active consent. The AI tutor will ask you again the next time you open the panel.',
      'You pay for the questions with your own key, at the provider’s rate.',
      'Fast and accurate · default choice',
      'OpenAI · clear, short answers',
    ]) {
      expect(text, word).toContain(word);
    }
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('AI settings');
    expect(screen.getByRole('link', { name: 'Back to the dashboard' }).getAttribute('href')).toBe('/en/app');
    expect(screen.getByRole('link', { name: 'AI section of the privacy policy' }).getAttribute('href')).toBe(
      '/en/privacy#ai-processing',
    );
    // The radio of a model is named by the model, described by its English hint.
    const radio = screen.getAllByRole('radio')[0];
    expect(document.getElementById(radio.getAttribute('aria-describedby') as string)?.textContent).toBe(
      'Fast and accurate · default choice',
    );
    expect(screen.getAllByRole('group')[0].textContent).toContain('Model in use with OpenRouter');
  });

  it('keeps the French links on the French page', async () => {
    settings('fr');
    await drawn();
    expect(screen.getByRole('link', { name: 'Retour au tableau de bord' }).getAttribute('href')).toBe('/app');
    expect(
      screen.getByRole('link', { name: 'section IA de la politique de confidentialité' }).getAttribute('href'),
    ).toBe('/privacy#ai-processing');
  });

  it('with a key saved and a consent on record', async () => {
    await saveKey('openrouter', FAKE_KEY);
    consentNow();
    const { en, frWords } = await sameInBoth();
    for (const word of ['Configurée', 'en clair', 'Changer la clé', 'Oublier', 'Consentement actif', 'Accepté le', '19 décembre 2026', 'Révoquer le consentement']) {
      expect(frWords, word).toContain(word);
    }
    const text = en.container.textContent ?? '';
    for (const word of ['Status: Configured · unencrypted', 'Consent active', `(version ${CONSENT_VERSION})`, 'Accepted on 19 December 2026', 'expires on', 'Withdraw consent']) {
      expect(text, word).toContain(word);
    }
    expect(text).toMatch(/\(\d+ days? left\)\./);
    expect(screen.getByRole('button', { name: 'Change the key' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Forget' })).toBeTruthy();
    // The key itself is never drawn, in any language.
    expect(text).not.toContain(FAKE_KEY);
    expect(text).not.toContain(FAKE_KEY.slice(0, 12));
  });

  it('with the key form open', async () => {
    const { en } = await sameInBoth(() => {
      const [first] = screen.getAllByRole('button', { expanded: false });
      fireEvent.click(first);
    });
    expect(en.container.querySelector('#ai-settings-editor-openrouter')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Set up' })[0].getAttribute('aria-expanded')).toBe('true');
  });

  it('when the browser refuses to store the model choice', async () => {
    vi.spyOn(providers, 'saveModelChoice').mockReturnValue(false);
    const { en, frWords } = await sameInBoth(() => {
      fireEvent.click(screen.getAllByRole('radio')[1]);
    });
    expect(frWords).toContain('Ton choix n’a pas pu être enregistré');
    expect(en.container.querySelector('[role="alert"]')?.textContent).toBe(
      'Your choice could not be saved: this browser blocks local storage. The selected model is still the one in use.',
    );
  });

  it('forgets a key and withdraws the consent from the English page', async () => {
    await saveKey('openrouter', FAKE_KEY);
    consentNow();
    settings('en');
    await drawn();
    fireEvent.click(await screen.findByRole('button', { name: 'Forget' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Forget' })).toBeNull());
    fireEvent.click(screen.getByRole('button', { name: 'Withdraw consent' }));
    await waitFor(() => expect(screen.getByText(/No active consent\./)).toBeTruthy());
    expect(localStorage.getItem(CONSENT_KEY)).toBeNull();
  });
});

describe('AI settings: the English address', () => {
  it('exists, and each language points to the other', () => {
    expect(hasEnglish('/app/settings')).toBe(true);
    expect(localizePath('/app/settings', 'en')).toBe('/en/app/settings');
    expect(otherLanguage('/app/settings')).toEqual({ locale: 'en', to: '/en/app/settings' });
    expect(otherLanguage('/en/app/settings')).toEqual({ locale: 'fr', to: '/app/settings' });
  });

  it('is declared under /en/app with the same component as the French page', () => {
    const routes = readFileSync('src/app/routes.ts', 'utf8');
    expect(routes.match(/\{ path: 'settings', Component: AiSettings \}/g)).toHaveLength(2);
  });

  it('is the address the consent step names', () => {
    const consent = (locale: Locale) =>
      render(
        <MemoryRouter>
          <LocaleProvider locale={locale}>
            <AiConsentModal onAccept={() => {}} />
          </LocaleProvider>
        </MemoryRouter>,
      );
    expect(Array.from(consent('en').container.querySelectorAll('code')).map((c) => c.textContent)).toContain('/en/app/settings');
    cleanup();
    expect(Array.from(consent('fr').container.querySelectorAll('code')).map((c) => c.textContent)).toContain('/app/settings');
  });
});

describe('the note about one key per device', () => {
  it.each(['fr', 'en'] as const)('shows while no key is saved, and goes once one is (%s)', async (locale) => {
    const note = AI_SETTINGS_COPY[locale].deviceNote;
    settings(locale);
    await drawn();
    expect(screen.getByText(note)).toBeTruthy();
    cleanup();
    await saveKey('openrouter', FAKE_KEY);
    settings(locale);
    await screen.findByText(AI_SETTINGS_COPY[locale].configured);
    expect(screen.queryByText(note)).toBeNull();
  });
});
