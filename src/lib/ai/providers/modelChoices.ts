/**
 * Models the learner can pick per provider, and the stored choice.
 *
 * Extends the existing `resolveModel` mechanism (see `./index.ts`) instead of
 * adding a second one: `resolveModel(provider)` reads the stored choice first,
 * then the deploy-time env override, then the provider default.
 *
 * Rules:
 *  - The FIRST entry of each list is the provider default (asserted by tests
 *    against the provider's `*_DEFAULT_MODEL` constant).
 *  - Only ids listed here can be stored. A stored value that is not in the
 *    list (a model Google or Anthropic has shut down since, a hand-edited
 *    value) is removed and the default applies again.
 *  - OpenAI has no list and Gemini's is unused: neither is offered (`meta.ts`).
 *
 * The choice is not a secret: it lives in plain localStorage under
 * `MODEL_KEY_PREFIX + provider`, and `clearAiSessionData()` removes it at
 * signout like the selected provider.
 *
 * Model ids and prices were checked on 21 December 2026, and on 25 December
 * for the OpenAI, Mistral and DeepSeek models of OpenRouter, chosen after a
 * comparison (docs/strategy/2026-12-25-modeles-du-tuteur.md):
 *  - Gemini: https://ai.google.dev/gemini-api/docs/models and
 *    https://ai.google.dev/gemini-api/docs/pricing
 *  - Anthropic: https://platform.claude.com/docs/en/about-claude/models/overview
 *  - OpenRouter: https://openrouter.ai/anthropic
 */
import { MODEL_KEY_PREFIX, type Provider } from '../keyManager';
import { ANTHROPIC_DEFAULT_MODEL } from './anthropic';
import { GEMINI_DEFAULT_MODEL } from './gemini';
import { OPENROUTER_DEFAULT_MODEL } from './openrouter';

export interface ModelChoice {
  /** Exact provider model id sent in the request. */
  readonly id: string;
  /** Name shown to the learner. */
  readonly label: string;
  /** Short French hint: quality and relative cost. */
  readonly hint: string;
}

const SONNET_HINT = 'Rapide et précis · choix par défaut';
const HAIKU_HINT = 'Le plus économique · environ 20 fois moins cher, suffisant pour les questions simples';
const OPUS_HINT = 'Réponses plus poussées · bien plus cher : tarif doublé, et il réfléchit davantage';
const GPT_HINT = 'OpenAI · réponses claires et courtes';
const MISTRAL_HINT = 'Mistral AI, entreprise française · très bon marché, réponses plus sèches';
const DEEPSEEK_HINT =
  'Entreprise chinoise, hébergeurs américains · très bon marché, indices parfois proches de la solution';

export const MODEL_CHOICES: Readonly<Partial<Record<Provider, readonly ModelChoice[]>>> = {
  // Per million tokens (input / output): Sonnet 5.6 $2 / $10, Haiku 5.5
  // $0.10 / $0.50, Opus 5.6 $4 / $20, GPT-6.2 Sol $2 / $10, Mistral 5 Flash
  // $0.084 / $0.24 (half-price offer). DeepSeek depends on the host.
  openrouter: [
    { id: OPENROUTER_DEFAULT_MODEL, label: 'Claude Sonnet 5.6', hint: SONNET_HINT },
    { id: 'anthropic/claude-haiku-5.5', label: 'Claude Haiku 5.5', hint: HAIKU_HINT },
    { id: 'openai/gpt-6.2-sol', label: 'GPT-6.2 Sol', hint: GPT_HINT },
    { id: 'mistralai/mistral-5-flash', label: 'Mistral 5 Flash', hint: MISTRAL_HINT },
    { id: 'deepseek/deepseek-v4.1-flash-1214', label: 'DeepSeek V4.1 Flash', hint: DEEPSEEK_HINT },
    { id: 'anthropic/claude-opus-5.6', label: 'Claude Opus 5.6', hint: OPUS_HINT },
  ],
  anthropic: [
    { id: ANTHROPIC_DEFAULT_MODEL, label: 'Claude Sonnet 5.6', hint: SONNET_HINT },
    { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5', hint: HAIKU_HINT },
    { id: 'claude-opus-5-6', label: 'Claude Opus 5.6', hint: OPUS_HINT },
  ],
  // Gemini is no longer offered (see OFFERED_PROVIDERS in meta.ts); the list
  // stays so that the module keeps working if Google's rules change.
  // Flash-Lite: $0.30 / $2.50 per million tokens. 3.8 Flash: $0.75 / $3.75
  // until 31 December 2026, then $1.50 / $7.50.
  gemini: [
    {
      id: GEMINI_DEFAULT_MODEL,
      label: 'Gemini 3.5 Flash-Lite',
      hint: 'Le moins cher · choix par défaut',
    },
    {
      id: 'gemini-3.8-flash',
      label: 'Gemini 3.8 Flash',
      hint: 'Meilleures réponses · plusieurs fois plus cher',
    },
  ],
};

/**
 * Models offered earlier, and the one of the same family that replaced them.
 * A learner who had picked one keeps their choice (Opus stays Opus) instead of
 * falling back to the default; a deploy-time override is read the same way.
 */
const REPLACED_MODELS: Readonly<Record<string, string>> = {
  'anthropic/claude-sonnet-5.5': 'anthropic/claude-sonnet-5.6',
  'anthropic/claude-opus-5.5': 'anthropic/claude-opus-5.6',
  'claude-sonnet-5-5': 'claude-sonnet-5-6',
  'claude-opus-5-5': 'claude-opus-5-6',
  'gemini-3.6-flash': 'gemini-3.8-flash',
};

/** The current id for `model`: its successor when it was replaced, itself otherwise. */
export function currentModelId(model: string): string {
  return Object.prototype.hasOwnProperty.call(REPLACED_MODELS, model) ? REPLACED_MODELS[model] : model;
}

/** Models offered for this provider; empty when the provider has no picker. */
export function getModelChoices(provider: Provider): readonly ModelChoice[] {
  return MODEL_CHOICES[provider] ?? [];
}

export function isOfferedModel(provider: Provider, model: string): boolean {
  return getModelChoices(provider).some((c) => c.id === model);
}

function storage(): Storage | null {
  try {
    return (globalThis as { localStorage?: Storage }).localStorage ?? null;
  } catch {
    return null;
  }
}

/**
 * The learner's stored model for this provider, or `null` when none is
 * stored. An invalid stored value (e.g. `gemini-2.0-flash`, shut down by
 * Google) is removed so the default applies; a replaced one gives its successor.
 */
export function readStoredModel(provider: Provider): string | null {
  const ls = storage();
  if (!ls) return null;
  const key = MODEL_KEY_PREFIX + provider;
  try {
    const value = ls.getItem(key);
    if (value === null) return null;
    const current = currentModelId(value);
    if (isOfferedModel(provider, current)) return current;
    ls.removeItem(key);
  } catch {
    /* storage disabled — fall back to the default */
  }
  return null;
}

/** Stores the learner's choice. Returns false for a model that is not offered. */
export function saveModelChoice(provider: Provider, model: string): boolean {
  if (!isOfferedModel(provider, model)) return false;
  const ls = storage();
  if (!ls) return false;
  try {
    ls.setItem(MODEL_KEY_PREFIX + provider, model);
    return true;
  } catch {
    return false;
  }
}
