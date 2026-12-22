/**
 * Gemini provider — THI-111 step 4/8 (Tier 4).
 *
 * Streams from `https://generativelanguage.googleapis.com/v1beta/models/
 * {model}:streamGenerateContent?alt=sse`.
 *
 * Gemini diverges substantially from the OpenAI lineage:
 *  - assistant role is named `model` in the request body
 *  - body shape: `{ contents: [{role, parts:[{text}]}], systemInstruction:
 *    { parts:[{text}] }, generationConfig: {...} }`
 *  - SSE frames are unnamed (no `event:` line); each `data:` payload is
 *    `{ candidates: [{ content: { parts: [{ text: '…' }] } }] }`
 *  - no `[DONE]` sentinel; the stream just closes when generation ends
 *
 * Security note: Google supports both `?key=…` URL param and
 * `x-goog-api-key` header. We use the header so the key never appears in a
 * URL that could land in proxy logs or browser history.
 */

import { ChatError, type ChatErrorCode, type ChatParams, type ChatStream } from './types';
import { streamSseEvents } from './_sse';

const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
// `gemini-2.0-flash` was shut down by Google on 1 June 2026. Default is now
// the cheapest current model, `gemini-3.5-flash-lite` ($0.30 / $2.50 per
// million tokens): the learner pays with their own key. `gemini-3.8-flash`
// is offered as the better-quality option (see `modelChoices.ts`).
// Sources (21 December 2026): https://ai.google.dev/gemini-api/docs/models,
// https://ai.google.dev/gemini-api/docs/pricing
export const GEMINI_DEFAULT_MODEL = 'gemini-3.5-flash-lite';
export const GEMINI_MAX_TOKENS = 1024;

/** Output cap for a model whose thinking cannot go down to `minimal`. A ceiling, not a spend. */
export const GEMINI_THINKING_MAX_TOKENS = 4096;

/**
 * Thinking tokens count against `maxOutputTokens`: with a 1024 cap, a model
 * that thinks at `medium` (the `gemini-3.8-flash` default) could return a cut
 * or empty answer. Each offered model gets the lowest level it documents
 * (Gemini thinking guide, table "Controlling thinking", read on 21 December
 * 2026: https://ai.google.dev/gemini-api/docs/thinking):
 *  - 3.5 Flash-Lite accepts `minimal`, so 1024 tokens stay for the answer;
 *  - 3.8 Flash starts at `low`, so it also gets a larger cap.
 * Models before Gemini 3 reject the field with an error: any other model (env
 * override) gets the request without it.
 */
const GENERATION_CONFIG: Readonly<Record<string, GeminiGenerationConfig>> = {
  'gemini-3.5-flash-lite': {
    maxOutputTokens: GEMINI_MAX_TOKENS,
    thinkingConfig: { thinkingLevel: 'MINIMAL' },
  },
  'gemini-3.8-flash': {
    maxOutputTokens: GEMINI_THINKING_MAX_TOKENS,
    thinkingConfig: { thinkingLevel: 'LOW' },
  },
};

export interface GeminiGenerationConfig {
  maxOutputTokens: number;
  thinkingConfig?: { thinkingLevel: 'MINIMAL' | 'LOW' };
}

export function geminiGenerationConfig(model: string): GeminiGenerationConfig {
  return Object.prototype.hasOwnProperty.call(GENERATION_CONFIG, model)
    ? GENERATION_CONFIG[model]
    : { maxOutputTokens: GEMINI_MAX_TOKENS };
}

interface GeminiFrame {
  candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
}

function isAbortError(err: unknown): boolean {
  return err instanceof DOMException && err.name === 'AbortError';
}

function statusToCode(status: number): ChatErrorCode {
  if (status === 400 || status === 401 || status === 403) return 'invalid_key';
  if (status === 429) return 'rate_limited';
  if (status === 402) return 'quota_exceeded';
  if (status === 404) return 'model_unavailable';
  if (status >= 500) return 'server_error';
  return 'unknown';
}

export function geminiUrl(model: string): string {
  return `${GEMINI_BASE}/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`;
}

async function* parseStream(
  reader: ReadableStreamDefaultReader<Uint8Array>,
): AsyncGenerator<string> {
  for await (const frame of streamSseEvents(reader)) {
    try {
      const json = JSON.parse(frame.data) as GeminiFrame;
      const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
      if (typeof text === 'string' && text.length > 0) yield text;
    } catch {
      /* malformed frame — skip */
    }
  }
}

export async function chat(params: ChatParams): Promise<ChatStream> {
  // Gemini uses 'model' in place of 'assistant'.
  const contents = params.messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  const body = JSON.stringify({
    contents,
    systemInstruction: { parts: [{ text: params.systemPrompt }] },
    generationConfig: geminiGenerationConfig(params.model),
  });

  let res: Response;
  try {
    res = await fetch(geminiUrl(params.model), {
      method: 'POST',
      credentials: 'omit',
      signal: params.signal,
      headers: {
        'x-goog-api-key': params.apiKey,
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
      },
      body,
    });
  } catch (err) {
    if (isAbortError(err)) {
      throw new ChatError('aborted', 'Request aborted by the client.');
    }
    throw new ChatError('network', 'Network error reaching the AI provider.');
  }

  if (!res.ok) {
    try {
      await res.text();
    } catch {
      /* ignore */
    }
    throw new ChatError(statusToCode(res.status), 'Provider returned an error.', res.status);
  }
  if (!res.body) {
    throw new ChatError('server_error', 'Provider returned an empty body.', res.status);
  }
  return parseStream(res.body.getReader());
}
