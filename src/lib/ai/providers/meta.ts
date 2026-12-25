/**
 * Provider display metadata — single source of truth.
 *
 * Centralises the human-facing labels, prefix hints and quick-help
 * blurbs that the three onboarding surfaces share:
 *
 *  - `AiTutorPanel` (provider picker header, key entry prefix)
 *  - `AiKeySetup` (provider hint paragraph above the key input)
 *  - `AiSettings` (per-row provider name)
 *
 * Before this module these three constants were duplicated inline
 * inside each consumer; adding a provider or renaming a label meant
 * editing the same dictionary in three places, with the obvious risk
 * of drift (Sourcery review on PR #228, 11 May 2026). Now every
 * surface imports from here; one edit, three updates.
 *
 * Keep the keys strictly in sync with the `Provider` union in
 * `keyManager.ts` — the `Readonly<Record<Provider, string>>` typing
 * makes a missing key a compile error.
 */
import type { Provider } from '../keyManager';

/**
 * Providers a learner can choose. Left out on purpose:
 *  - OpenAI: its API refuses calls made from a browser (CORS); GPT models are
 *    reached through OpenRouter.
 *  - Gemini: Google forbids its API on a site likely to be visited by people
 *    under 18, and accounts are open here from 13
 *    (https://ai.google.dev/gemini-api/terms).
 * A key saved earlier for either can still be deleted from the settings page.
 */
export const OFFERED_PROVIDERS: readonly Provider[] = ['openrouter', 'anthropic'];

export const PROVIDER_LABELS: Readonly<Record<Provider, string>> = {
  openrouter: 'OpenRouter',
  anthropic: 'Anthropic',
  openai: 'OpenAI',
  gemini: 'Gemini',
};

export const PROVIDER_PREFIX_HINT: Readonly<Record<Provider, string>> = {
  openrouter: 'sk-or-v1-…',
  anthropic: 'sk-ant-…',
  openai: 'sk-…',
  gemini: 'AIza…',
};

export const PROVIDER_QUICK_HELP: Readonly<Record<Provider, string>> = {
  openrouter:
    '🔄 Une seule clé pour de nombreux modèles. Attention au coût : selon le modèle utilisé (son nom est affiché en haut du panneau), chaque échange peut être débité de ton crédit OpenRouter.',
  anthropic:
    '🧠 Claude (Anthropic) — raisonnement de haute qualité, excellent en code. Payant : crédit Anthropic requis.',
  openai:
    '⚠️ OpenAI direct refuse les requêtes navigateur (CORS). Préfère OpenRouter pour accéder à GPT-4o-mini & co.',
  gemini:
    '✨ Gemini (Google) — une clé Google AI Studio suffit. Google propose un quota gratuit limité ; au-delà, l\'usage est payant.',
};
