/**
 * The AI tutor panel in English: the same panel as in French, with other
 * words, at every step (consent, key, passphrase, conversation, error). The
 * model itself is told the language of the page; what it is told is guarded
 * by src/test/ai/systemPrompt*.test.ts and is not changed here.
 */
import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { MemoryRouter } from 'react-router';

import { AiKeySetup } from '../../app/components/ai/AiKeySetup';
import { AiTutorPanel } from '../../app/components/ai/AiTutorPanel';
import { RateLimitBadge } from '../../app/components/ai/parts/RateLimitBadge';
import {
  AI_TUTOR_COPY,
  AI_TUTOR_ERRORS_EN,
  PASSPHRASE_ERRORS_EN,
  localizePassphraseError,
  localizeTutorError,
} from '../../app/i18n/aiTutor';
import { LocaleProvider, type Locale } from '../../app/i18n/locale';
import { Rich } from '../../app/i18n/Rich';
import { forgetKey, saveKey } from '../../lib/ai/keyManager';
import { MIN_PASSPHRASE, validatePassphrase, validatePassphraseConfirm } from '../../lib/ai/passphrase';
import { PROVIDER_QUICK_HELP } from '../../lib/ai/providers/meta';
import { auditPairs, frenchLeftovers, pairsOf, skeleton, wordsOf } from './toolkit';

const FAKE_OPENROUTER = 'sk-or-v1-FAKE_TEST_KEY_DO_NOT_USE_0123';
const PROVIDERS = ['openrouter', 'anthropic', 'openai', 'gemini'] as const;

let fetchSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  vi.stubEnv('VITE_AI_TUTOR_ENABLED', 'true');
  for (const p of ['OPENROUTER', 'ANTHROPIC', 'OPENAI', 'GEMINI']) vi.stubEnv(`VITE_AI_TUTOR_${p}_MODEL`, '');
  fetchSpy = vi.spyOn(globalThis, 'fetch') as ReturnType<typeof vi.spyOn>;
});
afterEach(async () => {
  cleanup();
  fetchSpy.mockRestore();
  vi.unstubAllEnvs();
  for (const p of PROVIDERS) await forgetKey(p);
});

function inLocale(locale: Locale, node: React.ReactNode) {
  return render(
    <MemoryRouter initialEntries={[locale === 'en' ? '/en/app' : '/app']}>
      <LocaleProvider locale={locale}>{node}</LocaleProvider>
    </MemoryRouter>,
  );
}
const panel = (locale: Locale) => inLocale(locale, <AiTutorPanel lang={locale} />);
const t = (locale: Locale) => AI_TUTOR_COPY[locale];

/** Drawn in French then in English after the same gestures: same structure, no French left in English. */
async function sameInBoth(
  draw: (locale: Locale) => ReturnType<typeof render>,
  act: (locale: Locale) => void | Promise<void> = () => {},
) {
  localStorage.clear();
  const fr = draw('fr');
  await act('fr');
  const frSkeleton = skeleton(fr.container);
  const frWords = wordsOf(fr.container);
  cleanup();
  for (const p of PROVIDERS) await forgetKey(p);
  localStorage.clear();
  const en = draw('en');
  await act('en');
  expect(skeleton(en.container)).toBe(frSkeleton);
  expect(frenchLeftovers(wordsOf(en.container))).toEqual([]);
  return { frWords, en };
}

const openPanel = (locale: Locale): void => {
  fireEvent.click(screen.getByLabelText(t(locale).panel.openAria));
};
async function acceptConsent(locale: Locale) {
  openPanel(locale);
  for (const box of screen.getAllByRole('checkbox')) fireEvent.click(box);
  fireEvent.click(screen.getByRole('button', { name: t(locale).consent.accept }));
  await screen.findByLabelText(t(locale).keySetup.keyLabel('OpenRouter'));
}
async function saveAKey(locale: Locale) {
  await acceptConsent(locale);
  fireEvent.change(screen.getByLabelText(t(locale).keySetup.keyLabel('OpenRouter')), { target: { value: FAKE_OPENROUTER } });
  fireEvent.click(screen.getByRole('button', { name: t(locale).keySetup.save }));
  await screen.findByLabelText(t(locale).input.aria);
}

describe('AI tutor: every text has its English', () => {
  it('translates the words of the panel faithfully', () => {
    expect(auditPairs(pairsOf(AI_TUTOR_COPY.fr, AI_TUTOR_COPY.en), { sameInBoth: ['Passphrase'] })).toEqual([]);
  });

  it('keeps the bold words bold: as many emphasised pieces in both languages', () => {
    for (const { key, fr, en } of pairsOf(AI_TUTOR_COPY.fr, AI_TUTOR_COPY.en)) {
      expect(en.split('**').length, key).toBe(fr.split('**').length);
      expect(fr.split('**').length % 2, key).toBe(1);
    }
    const { container } = render(<p><Rich text="a **b** c **d**" /></p>);
    expect(container.innerHTML).toBe('<p>a <strong>b</strong> c <strong>d</strong></p>');
  });

  it('leaves every French word as it was before the translation', () => {
    const { fr } = AI_TUTOR_COPY;
    expect({
      ...fr,
      panel: { ...fr.panel, title: fr.panel.title('OpenRouter', 'Modèle'), mode: [fr.panel.mode('socratic'), fr.panel.mode('direct')] },
      keySetup: {
        ...fr.keySetup,
        formAria: fr.keySetup.formAria('OpenRouter'),
        paste: fr.keySetup.paste('OpenRouter'),
        keyLabel: fr.keySetup.keyLabel('OpenRouter'),
        passphraseLabel: fr.keySetup.passphraseLabel(8),
        mismatch: fr.keySetup.mismatch('OpenRouter', 'sk-or-'),
      },
      badge: {
        ...fr.badge,
        title: fr.badge.title(3),
        aria: fr.badge.aria(3, 30),
        ariaReset: fr.badge.ariaReset(3, 30),
        label: fr.badge.label(3, 30),
      },
    }).toMatchSnapshot();
    // The French help of each provider is the text of lib/ai, not a copy.
    expect(fr.keySetup.providerHelp).toBe(PROVIDER_QUICK_HELP);
  });

  it('has an English line for every error code of the tutor, and shows the French page what it showed', () => {
    const source = readFileSync('src/lib/ai/useAiTutor.ts', 'utf-8');
    const union = source.slice(source.indexOf('export type UseAiTutorErrorCode ='), source.indexOf('export interface UseAiTutorState'));
    const codes = [...union.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]);
    expect(codes.length).toBeGreaterThanOrEqual(11);
    expect(Object.keys(AI_TUTOR_ERRORS_EN).sort()).toEqual([...codes].sort());
    for (const code of codes) {
      expect(frenchLeftovers(localizeTutorError(code, 'Message français reçu', 'en')), code).toEqual([]);
      expect(localizeTutorError(code, 'Message français reçu', 'fr')).toBe('Message français reçu');
    }
    // A code the table does not know (or a name every object has) keeps its message.
    expect(localizeTutorError('constructor', 'kept', 'en')).toBe('kept');
    expect(localizeTutorError('toString', 'kept', 'en')).toBe('kept');
  });

  it('has an English text for every answer of the passphrase checks', () => {
    const messages = [
      validatePassphrase('', 'unlock').error,
      validatePassphrase('', 'save').error,
      validatePassphrase('x', 'save').error,
      validatePassphraseConfirm('one passphrase', 'another').error,
    ] as string[];
    const source = readFileSync('src/lib/ai/passphrase.ts', 'utf-8');
    // Every message of the file is one of those four.
    expect([...source.matchAll(/error:\s*(?:\n\s*)?(?:mode === 'unlock'\s*\n?\s*\?\s*)?(['`])/g)].length).toBe(3);
    for (const message of messages) {
      const en = localizePassphraseError(message, 'en');
      expect(en, message).not.toBe(message);
      expect(frenchLeftovers(en), message).toEqual([]);
      expect(localizePassphraseError(message, 'fr')).toBe(message);
    }
    expect(localizePassphraseError(validatePassphrase('x', 'save').error as string, 'en')).toBe(
      `The passphrase must be at least ${MIN_PASSPHRASE} characters long.`,
    );
    for (const [french] of PASSPHRASE_ERRORS_EN) expect(messages.some((m) => french.test(m)), String(french)).toBe(true);
  });
});

describe('AI tutor panel: the same in both languages', () => {
  it('closed: the button that opens it', async () => {
    await sameInBoth(panel);
    expect(screen.getByLabelText('Open the AI tutor (Ctrl+I)').getAttribute('title')).toBe('AI tutor — Ctrl+I');
  });

  it('at the consent step', async () => {
    const { en, frWords } = await sameInBoth(panel, openPanel);
    expect(frWords).toContain("J'ai lu et compris");
    expect(screen.getByRole('dialog').textContent).toContain('I have read and understood the three points above.');
    expect(en.container.querySelectorAll('[role=dialog] strong').length).toBeGreaterThanOrEqual(6);
    const links = Array.from(en.container.querySelectorAll('[role=dialog] a')).map((a) => a.getAttribute('href'));
    expect(links).toContain('/en/privacy#ai-processing');
    expect(screen.getByRole('button', { name: 'Accept and use the AI tutor' })).toBeDisabled();
  });

  it('keeps the French privacy link on a French page', () => {
    const fr = panel('fr');
    openPanel('fr');
    const links = Array.from(fr.container.querySelectorAll('[role=dialog] a')).map((a) => a.getAttribute('href'));
    expect(links).toContain('/privacy#ai-processing');
  });

  it('at the key step, empty, refused and with encryption chosen', async () => {
    await sameInBoth(panel, acceptConsent);
    expect(screen.getByRole('form', { name: 'OpenRouter key setup' })).toBeTruthy();
    cleanup();

    await sameInBoth(panel, async (locale) => {
      await acceptConsent(locale);
      fireEvent.change(screen.getByLabelText(t(locale).keySetup.keyLabel('OpenRouter')), { target: { value: 'sk-ant-wrong-provider-key-000' } });
      fireEvent.click(screen.getByRole('button', { name: t(locale).keySetup.save }));
      await screen.findByRole('alert');
    });
    expect(screen.getByRole('alert').textContent).toMatch(/^This key does not match the OpenRouter provider \(expected prefix: .+\)\.$/);
    cleanup();

    await sameInBoth(panel, async (locale) => {
      await acceptConsent(locale);
      fireEvent.click(screen.getAllByRole('checkbox')[0]);
      fireEvent.change(screen.getByLabelText(t(locale).keySetup.passphraseLabel(MIN_PASSPHRASE)), { target: { value: 'x' } });
    });
    expect(screen.getByRole('status').textContent).toBe(`The passphrase must be at least ${MIN_PASSPHRASE} characters long.`);
    fireEvent.change(screen.getByLabelText(`Passphrase (≥ ${MIN_PASSPHRASE} characters)`), { target: { value: 'a long enough passphrase' } });
    fireEvent.change(screen.getByLabelText('Confirm the passphrase'), { target: { value: 'another one' } });
    expect(screen.getByRole('status').textContent).toBe('The two passphrases do not match.');
    fireEvent.change(screen.getByLabelText('OpenRouter API key'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect((await screen.findByRole('alert')).textContent).toBe('The key is empty.');
  });

  it('for each provider of the key form, OpenAI and its warning included', async () => {
    for (const provider of PROVIDERS) {
      await sameInBoth((locale) => inLocale(locale, <AiKeySetup provider={provider} onSaved={() => {}} />));
      cleanup();
    }
    const { container } = inLocale('en', <AiKeySetup provider="openai" onSaved={() => {}} />);
    expect(container.textContent).toContain('use OpenRouter instead — it offers the same GPT models (openai/gpt-4o-mini…) without this limitation.');
  });

  it('in conversation, before the first question and after a refused key', async () => {
    const { en } = await sameInBoth(panel, saveAKey);
    expect(en.container.textContent).toContain('A question about the terminal or the site?');
    expect(en.container.textContent).toContain('It guides you with questions');
    cleanup();
    await sameInBoth(panel, async (locale) => {
      await saveAKey(locale);
      fireEvent.click(screen.getByRole('button', { name: t(locale).panel.settingsAria }));
    });
    expect(screen.getByRole('button', { name: 'Forget my key' })).toBeTruthy();
    expect(screen.getByRole('radiogroup', { name: 'AI provider' })).toBeTruthy();
    cleanup();

    fetchSpy.mockImplementation(async () => new Response('{"error":{"message":"No auth"}}', { status: 401 }));
    const ask = async (locale: Locale) => {
      await saveAKey(locale);
      fireEvent.change(screen.getByLabelText(t(locale).input.aria), { target: { value: 'ls ?' } });
      fireEvent.click(screen.getByRole('button', { name: t(locale).input.send }));
      await screen.findByRole('alert');
    };
    await sameInBoth(panel, ask);
    expect(screen.getByRole('alert').textContent).toBe(`${AI_TUTOR_ERRORS_EN.invalid_key} (invalid_key)`);
    cleanup();

    // Another code, with its French sentence on the French page.
    fetchSpy.mockImplementation(async () => new Response('{}', { status: 402 }));
    const { frWords } = await sameInBoth(panel, ask);
    expect(frWords).toContain('Crédit ou quota épuisé sur cette clé.');
    expect(screen.getByRole('alert').textContent).toBe(`${AI_TUTOR_ERRORS_EN.quota_exceeded} (quota_exceeded)`);
  });

  it('with an answer in the conversation', async () => {
    const answer = () => {
      const body = `data: ${JSON.stringify({ choices: [{ delta: { content: 'pwd' } }] })}\n\ndata: [DONE]\n\n`;
      return new Response(body, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
    };
    fetchSpy.mockImplementation(async () => answer());
    await sameInBoth(panel, async (locale) => {
      await saveAKey(locale);
      fireEvent.change(screen.getByLabelText(t(locale).input.aria), { target: { value: 'ls' } });
      fireEvent.click(screen.getByRole('button', { name: t(locale).input.send }));
      await screen.findByTestId('msg-assistant');
      await waitFor(() => expect(screen.getByTestId('msg-assistant').textContent).toBe('pwd'));
    });
    expect(screen.getByRole('log', { name: 'Conversation with the AI tutor' })).toBeTruthy();
    expect(screen.getByTestId('msg-user').textContent).toBe('ls');
  });

  it('tells the provider the language of the page, and nothing else changes in the request', async () => {
    const bodies: Record<string, string> = {};
    for (const locale of ['fr', 'en'] as const) {
      localStorage.clear();
      fetchSpy.mockReset();
      fetchSpy.mockImplementation(async () => new Response('{}', { status: 401 }));
      panel(locale);
      await saveAKey(locale);
      fireEvent.change(screen.getByLabelText(t(locale).input.aria), { target: { value: 'ls' } });
      fireEvent.click(screen.getByRole('button', { name: t(locale).input.send }));
      await waitFor(() => expect(fetchSpy).toHaveBeenCalled());
      const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
      expect(String(url)).toContain('openrouter.ai');
      bodies[locale] = String(init.body);
      cleanup();
      await forgetKey('openrouter');
    }
    const fr = JSON.parse(bodies.fr) as { model: string; messages: { role: string; content: string }[] };
    const en = JSON.parse(bodies.en) as typeof fr;
    expect(en.model).toBe(fr.model);
    expect(en.messages.map((m) => m.role)).toEqual(fr.messages.map((m) => m.role));
    // The system prompt and the lesson titles are in the language of the page; the question is the same.
    const question = (b: typeof fr) => b.messages[b.messages.length - 1].content.split('<user_question>')[1];
    expect(question(en)).toBe(question(fr));
    expect(en.messages[en.messages.length - 1].content).toContain('Offensive security');
    expect(fr.messages[fr.messages.length - 1].content).toContain('Sécurité offensive');
    expect(en.messages[0].content).not.toBe(fr.messages[0].content);
  });

  it('when the key is encrypted: the passphrase prompt', async () => {
    await sameInBoth(panel, async (locale) => {
      await acceptConsent(locale);
      await saveKey('openrouter', FAKE_OPENROUTER, { encrypt: true, passphrase: 'a long enough passphrase' });
      // Close and reopen: the panel now finds an encrypted key.
      fireEvent.click(screen.getByLabelText(t(locale).panel.closeAria));
      openPanel(locale);
      await screen.findByText(t(locale).passphrase.heading);
    });
    expect(screen.getByRole('button', { name: 'Unlock' })).toBeDisabled();
    expect(screen.getByRole('dialog').textContent).toContain('click “Forget my key” to set up a new one.');
  });

  it('the counter of remaining questions, as a label and as a button', async () => {
    for (const node of [<RateLimitBadge key="a" remaining={3} />, <RateLimitBadge key="b" remaining={0} onReset={() => {}} />]) {
      await sameInBoth((locale) => inLocale(locale, node));
      cleanup();
    }
    inLocale('en', <RateLimitBadge remaining={3} onReset={() => {}} />);
    expect(screen.getByRole('button', { name: 'Requests left: 3 out of 30. Click to reset.' }).textContent).toContain('3/30 left');
  });
});

describe('the reference page gives the tutor the language of the page', () => {
  it('no longer forces French', () => {
    const source = readFileSync('src/app/components/CommandReference.tsx', 'utf-8');
    expect(source).toContain('<AiTutorPanel lang={locale} role={role} />');
    for (const file of ['Dashboard.tsx', 'LessonPage.tsx', 'CommandReference.tsx']) {
      expect(readFileSync(`src/app/components/${file}`, 'utf-8'), file).not.toMatch(/<AiTutorPanel[^>]*lang="fr"/);
    }
  });
});
