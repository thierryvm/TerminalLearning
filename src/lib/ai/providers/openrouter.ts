/**
 * OpenRouter provider — THI-111 step 3/8 (Tier 1, default V1).
 *
 * Streams chat completions from `https://openrouter.ai/api/v1/chat/completions`
 * over Server-Sent Events. The hook (`useAiTutor`, step 5/8) iterates the
 * stream chunk-by-chunk through `sanitizeModelChunk`.
 *
 * The default model is selected for French quality + pedagogical reasoning
 * over raw latency (cf. plan §10.2). The user can override via the picker.
 *
 * Security invariants:
 *  - Authorization header is the ONLY place the API key appears.
 *  - `credentials: 'omit'` — cookies are never sent.
 *  - Errors raised here never embed the key body in the message string.
 *  - `HTTP-Referer` and `X-Title` identify the app to OpenRouter so the
 *    free-tier quota attribution is correct.
 */

import { ChatError, type ChatErrorCode, type ChatParams, type ChatStream } from './types';
import { safeCancel, streamSseEvents } from './_sse';
import { ANTHROPIC_THINKING_MAX_TOKENS } from './anthropic';

export const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
/**
 * Default OpenRouter model when no learner choice is stored and the
 * `VITE_AI_TUTOR_OPENROUTER_MODEL` env override is unset or not one of the
 * offered models (`modelChoices.ts`). Moved to Claude Sonnet 5.6 on
 * 21 December 2026 (same price as 5.5: $2 / $10 per million tokens; id checked
 * on its openrouter.ai page). Previously Sonnet 5.5 (9 November 2026).
 *
 * Previous default `meta-llama/llama-3.3-70b-instruct:free` is legacy 2024,
 * hallucinatoire FR (cf. `feedback_llm_hallucinations_inter_phrase.md`), rate-
 * limited Venice provider (14/14 ERROR Stage B1 first run 24/05). Switched to
 * Sonnet 4.6 (default prod, 7/8 PASS, $0.054/run, stable) as VERIFIED finding
 * H2-AI of `llm-security-auditor` 2026-05-24 audit.
 */
export const OPENROUTER_DEFAULT_MODEL = 'anthropic/claude-sonnet-5.6';

/**
 * Output cap, same value as the Anthropic and Gemini providers. Without it a
 * paid model may answer up to its own maximum (several thousand tokens), and
 * the learner pays for it with their own key.
 */
export const OPENROUTER_MAX_TOKENS = 1024;

/**
 * Models that think before answering (see `anthropic.ts`). Thinking
 * counts toward `max_tokens`
 * (https://openrouter.ai/docs/guides/best-practices/reasoning-tokens), so they
 * get the same ceiling as the direct Anthropic route. `reasoning.effort: low`
 * keeps the learner's bill small, and `exclude` keeps the thinking out of the
 * stream: only the answer is shown.
 */
const THINKING_MODELS: ReadonlySet<string> = new Set([
  'anthropic/claude-sonnet-5.6',
  'anthropic/claude-haiku-5.5',
  'anthropic/claude-opus-5.6',
  'openai/gpt-6.2-sol',
  'mistralai/mistral-5-flash',
  'deepseek/deepseek-v4.1-flash-1214',
]);

export function openRouterOutputOptions(model: string): {
  max_tokens: number;
  reasoning?: { effort: 'low'; exclude: true };
} {
  if (THINKING_MODELS.has(model)) {
    return {
      max_tokens: ANTHROPIC_THINKING_MAX_TOKENS,
      reasoning: { effort: 'low', exclude: true },
    };
  }
  return { max_tokens: OPENROUTER_MAX_TOKENS };
}

/**
 * DeepSeek's own API runs in China: its models are asked only from these
 * US-based hosts. OpenRouter fails rather than fall back to another one.
 */
const DEEPSEEK_HOSTS: readonly string[] = ['deepinfra', 'fireworks', 'together', 'baseten'];

/**
 * Which hosts may answer (https://openrouter.ai/docs/guides/routing/provider-selection).
 * `data_collection: 'deny'` leaves out those that may store or train on prompts.
 */
export function openRouterHostRules(model: string): {
  data_collection: 'deny';
  only?: readonly string[];
} {
  if (model.startsWith('deepseek/')) return { data_collection: 'deny', only: DEEPSEEK_HOSTS };
  return { data_collection: 'deny' };
}

const APP_TITLE = 'Terminal Learning Tutor';
const APP_REFERER = 'https://terminallearning.dev';

interface DeltaFrame {
  /** Set when the host fails after the answer has started (HTTP stays 200). */
  error?: { code?: unknown };
  choices?: Array<{ delta?: { content?: string; role?: string } }>;
}

function isAbortError(err: unknown): boolean {
  return err instanceof DOMException && err.name === 'AbortError';
}

function statusToCode(status: number): ChatErrorCode {
  if (status === 401) return 'invalid_key';
  if (status === 429) return 'rate_limited';
  if (status === 402) return 'quota_exceeded';
  if (status === 404) return 'model_unavailable';
  if (status >= 500) return 'server_error';
  return 'unknown';
}

/**
 * OpenRouter answers 403 both when a safety filter blocks the question and when
 * the key's own spending limit is reached (`metadata.limit_source`); a refused
 * key is a 401. The message for `blocked` says "often", since the cause is not certain. Only that field is read: the body never reaches the UI.
 * https://openrouter.ai/docs/api/reference/errors-and-debugging
 */
function forbiddenToCode(body: string): ChatErrorCode {
  try {
    const json = JSON.parse(body) as { error?: { metadata?: { limit_source?: unknown } } } | null;
    if (typeof json?.error?.metadata?.limit_source === 'string') return 'quota_exceeded';
  } catch {
    // Not JSON: treated as a blocked question.
  }
  return 'blocked';
}

/**
 * Parses an OpenAI-style SSE stream into content deltas. Stops on the
 * `[DONE]` sentinel; skips frames whose JSON does not carry a
 * `choices[0].delta.content` string.
 */
async function* parseOpenAiStream(
  reader: ReadableStreamDefaultReader<Uint8Array>,
): AsyncGenerator<string> {
  for await (const frame of streamSseEvents(reader)) {
    if (frame.data === '[DONE]') {
      await safeCancel(reader);
      return;
    }
    let json: DeltaFrame | null;
    try {
      json = JSON.parse(frame.data) as DeltaFrame | null;
    } catch {
      // Malformed JSON — skip this frame, continue the stream.
      continue;
    }
    if (json?.error) {
      // Without this, a cut answer would look like a complete one.
      await safeCancel(reader);
      const status = typeof json.error.code === 'number' ? json.error.code : 502;
      const code = status === 403 ? 'blocked' : statusToCode(status);
      throw new ChatError(code, 'Provider returned an error.', status);
    }
    const content = json?.choices?.[0]?.delta?.content;
    if (typeof content === 'string' && content.length > 0) yield content;
  }
}

export async function chat(params: ChatParams): Promise<ChatStream> {
  const body = JSON.stringify({
    model: params.model,
    stream: true,
    ...openRouterOutputOptions(params.model),
    provider: openRouterHostRules(params.model),
    messages: [
      { role: 'system', content: params.systemPrompt },
      ...params.messages,
    ],
  });

  let res: Response;
  try {
    res = await fetch(OPENROUTER_URL, {
      method: 'POST',
      credentials: 'omit',
      signal: params.signal,
      headers: {
        Authorization: `Bearer ${params.apiKey}`,
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        'HTTP-Referer': APP_REFERER,
        'X-Title': APP_TITLE,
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
    // Drain the body to avoid keeping the socket open. It is intentionally not
    // surfaced to the UI — provider error messages can contain account / key
    // context.
    let errorBody = '';
    try {
      errorBody = await res.text();
    } catch {
      /* ignore */
    }
    const code = res.status === 403 ? forbiddenToCode(errorBody) : statusToCode(res.status);
    throw new ChatError(code, 'Provider returned an error.', res.status);
  }

  if (!res.body) {
    throw new ChatError('server_error', 'Provider returned an empty body.', res.status);
  }

  const reader = res.body.getReader();
  return parseOpenAiStream(reader);
}
