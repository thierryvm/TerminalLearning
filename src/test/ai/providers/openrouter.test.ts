/**
 * Tests for src/lib/ai/providers/openrouter.ts — THI-111 step 3/8.
 *
 * Covers the network contract (URL, headers, body shape, credentials),
 * the SSE parser (chunked, partial, [DONE] sentinel, keep-alive comments),
 * the error mapping (401/429/500/network/abort), and the no-leak invariant
 * (API key never appears in body or URL).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { chat, OPENROUTER_DEFAULT_MODEL, OPENROUTER_URL } from '@/lib/ai/providers/openrouter';
import { getModelChoices } from '@/lib/ai/providers/modelChoices';
import { ChatError } from '@/lib/ai/providers/types';

const FAKE_KEY = 'sk-or-v1-FAKE_TEST_KEY_DO_NOT_USE_0123';
const FAKE_PROMPT = 'system-prompt-stub';

function ssePayload(content: string): string {
  return `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\n`;
}

function makeStreamResponse(parts: readonly string[], status = 200): Response {
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const enc = new TextEncoder();
      for (const p of parts) controller.enqueue(enc.encode(p));
      controller.close();
    },
  });
  return new Response(stream, {
    status,
    headers: { 'Content-Type': 'text/event-stream' },
  });
}

function makeJsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function makeHtmlResponse(body: string, status: number): Response {
  return new Response(body, { status, headers: { 'Content-Type': 'text/html' } });
}

async function collect(stream: AsyncIterable<string>): Promise<string[]> {
  const out: string[] = [];
  for await (const chunk of stream) out.push(chunk);
  return out;
}

let fetchSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  fetchSpy = vi.spyOn(globalThis, 'fetch') as ReturnType<typeof vi.spyOn>;
});

afterEach(() => {
  fetchSpy.mockRestore();
});

describe('chat — request shape', () => {
  it('POSTs to the OpenRouter completions endpoint with credentials omitted', async () => {
    fetchSpy.mockResolvedValue(makeStreamResponse([ssePayload('hi'), 'data: [DONE]\n\n']));

    const stream = await chat({
      apiKey: FAKE_KEY,
      model: OPENROUTER_DEFAULT_MODEL,
      systemPrompt: FAKE_PROMPT,
      messages: [{ role: 'user', content: 'hello' }],
    });
    await collect(stream);

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(OPENROUTER_URL);
    expect(init.method).toBe('POST');
    expect(init.credentials).toBe('omit');
  });

  it('sets Authorization, HTTP-Referer, X-Title and Content-Type headers', async () => {
    fetchSpy.mockResolvedValue(makeStreamResponse(['data: [DONE]\n\n']));

    await collect(
      await chat({
        apiKey: FAKE_KEY,
        model: 'm',
        systemPrompt: FAKE_PROMPT,
        messages: [{ role: 'user', content: 'hi' }],
      }),
    );

    const init = fetchSpy.mock.calls[0]![1] as RequestInit;
    const headers = new Headers(init.headers as HeadersInit);
    expect(headers.get('Authorization')).toBe(`Bearer ${FAKE_KEY}`);
    expect(headers.get('HTTP-Referer')).toBe('https://terminallearning.dev');
    expect(headers.get('X-Title')).toBe('Terminal Learning Tutor');
    expect(headers.get('Content-Type')).toBe('application/json');
  });

  it('includes the system prompt as a role:system message and user/assistant turns after', async () => {
    fetchSpy.mockResolvedValue(makeStreamResponse(['data: [DONE]\n\n']));

    await collect(
      await chat({
        apiKey: FAKE_KEY,
        model: 'm',
        systemPrompt: 'SYS',
        messages: [
          { role: 'user', content: 'q1' },
          { role: 'assistant', content: 'a1' },
          { role: 'user', content: 'q2' },
        ],
      }),
    );

    const init = fetchSpy.mock.calls[0]![1] as RequestInit;
    const body = JSON.parse(init.body as string) as {
      model: string;
      stream: boolean;
      max_tokens: number;
      messages: Array<{ role: string; content: string }>;
    };
    expect(body.model).toBe('m');
    expect(body.stream).toBe(true);
    // Cost cap: the learner pays for every output token with their own key.
    expect(body.max_tokens).toBe(1024);
    expect(body.messages).toEqual([
      { role: 'system', content: 'SYS' },
      { role: 'user', content: 'q1' },
      { role: 'assistant', content: 'a1' },
      { role: 'user', content: 'q2' },
    ]);
  });

  it('gives every offered Claude model low effort and a 4096 ceiling, and caps any other model at 1024', async () => {
    const send = async (model: string) => {
      fetchSpy.mockResolvedValue(makeStreamResponse(['data: [DONE]\n\n']));
      await collect(await chat({ apiKey: FAKE_KEY, model, systemPrompt: 'S', messages: [] }));
      const init = fetchSpy.mock.calls.at(-1)![1] as RequestInit;
      return JSON.parse(init.body as string) as { max_tokens?: number; reasoning?: unknown };
    };

    expect(OPENROUTER_DEFAULT_MODEL).toBe('anthropic/claude-sonnet-5.6');
    for (const { id } of getModelChoices('openrouter')) {
      const body = await send(id);
      expect(body.max_tokens, id).toBe(4096);
      expect(body.reasoning, id).toEqual({ effort: 'low', exclude: true });
    }
    const other = await send('some/other-model');
    expect(other.max_tokens).toBe(1024);
    expect(other).not.toHaveProperty('reasoning');
  });

  it('asks only hosts that do not keep the questions, and DeepSeek only outside its own API', async () => {
    const send = async (model: string) => {
      fetchSpy.mockReset();
      fetchSpy.mockResolvedValue(makeStreamResponse(['data: [DONE]\n\n']));
      await collect(
        await chat({ apiKey: FAKE_KEY, model, systemPrompt: FAKE_PROMPT, messages: [{ role: 'user', content: 'x' }] }),
      );
      const init = fetchSpy.mock.calls[0]?.[1] as RequestInit;
      return (JSON.parse(init.body as string) as { provider: { data_collection: string; only?: string[] } }).provider;
    };
    for (const { id } of getModelChoices('openrouter')) {
      const rules = await send(id);
      expect(rules.data_collection, id).toBe('deny');
      if (id.startsWith('deepseek/')) {
        expect(rules.only).toEqual(['deepinfra', 'fireworks', 'together', 'baseten']);
      } else {
        expect(rules, id).not.toHaveProperty('only');
      }
    }
  });

  it.each([[502, 'server_error'], [429, 'rate_limited'], [403, 'blocked'], ['odd', 'server_error']] as const)(
    'an error %s sent in the middle of the answer is not taken for its end',
    async (sent, code) => {
      fetchSpy.mockResolvedValue(
        makeStreamResponse([
          'data: {"choices":[{"delta":{"content":"Début"}}]}\n\n',
          `data: ${JSON.stringify({ error: { code: sent, message: 'x' }, choices: [{ delta: { content: '' } }] })}\n\n`,
        ]),
      );
      const stream = await chat({ apiKey: FAKE_KEY, model: 'm', systemPrompt: FAKE_PROMPT, messages: [{ role: 'user', content: 'x' }] });
      await expect(collect(stream)).rejects.toMatchObject({ name: 'ChatError', code });
    },
  );

  it('never leaks the API key into the request URL or body', async () => {
    fetchSpy.mockResolvedValue(makeStreamResponse(['data: [DONE]\n\n']));

    await collect(
      await chat({
        apiKey: FAKE_KEY,
        model: 'm',
        systemPrompt: FAKE_PROMPT,
        messages: [{ role: 'user', content: 'hi' }],
      }),
    );

    const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(url).not.toContain(FAKE_KEY);
    expect(init.body as string).not.toContain(FAKE_KEY);
  });
});

describe('chat — SSE parser', () => {
  it('yields the content delta of each event in order', async () => {
    fetchSpy.mockResolvedValue(
      makeStreamResponse([
        ssePayload('Hello'),
        ssePayload(' '),
        ssePayload('world'),
        'data: [DONE]\n\n',
      ]),
    );

    const out = await collect(
      await chat({
        apiKey: FAKE_KEY,
        model: 'm',
        systemPrompt: FAKE_PROMPT,
        messages: [{ role: 'user', content: 'hi' }],
      }),
    );
    expect(out.join('')).toBe('Hello world');
  });

  it('buffers across split network reads (event boundary inside a chunk)', async () => {
    // Split the SSE event "data: {…}\n\n" at byte 8 to simulate a real
    // wire-level split.
    const full = ssePayload('streamed');
    const half = full.length / 2;
    fetchSpy.mockResolvedValue(
      makeStreamResponse([full.slice(0, half), full.slice(half), 'data: [DONE]\n\n']),
    );

    const out = await collect(
      await chat({
        apiKey: FAKE_KEY,
        model: 'm',
        systemPrompt: FAKE_PROMPT,
        messages: [{ role: 'user', content: 'hi' }],
      }),
    );
    expect(out.join('')).toBe('streamed');
  });

  it('ignores SSE keep-alive comments (lines starting with `:`)', async () => {
    fetchSpy.mockResolvedValue(
      makeStreamResponse([
        ': openrouter heartbeat\n\n',
        ssePayload('after'),
        ': another keep-alive\n\n',
        'data: [DONE]\n\n',
      ]),
    );

    const out = await collect(
      await chat({
        apiKey: FAKE_KEY,
        model: 'm',
        systemPrompt: FAKE_PROMPT,
        messages: [{ role: 'user', content: 'hi' }],
      }),
    );
    expect(out.join('')).toBe('after');
  });

  it('terminates cleanly on the [DONE] sentinel', async () => {
    fetchSpy.mockResolvedValue(
      makeStreamResponse([ssePayload('one'), 'data: [DONE]\n\n', ssePayload('after-done')]),
    );

    const out = await collect(
      await chat({
        apiKey: FAKE_KEY,
        model: 'm',
        systemPrompt: FAKE_PROMPT,
        messages: [{ role: 'user', content: 'hi' }],
      }),
    );
    expect(out.join('')).toBe('one');
  });

  it('skips unparseable JSON deltas without aborting the stream', async () => {
    fetchSpy.mockResolvedValue(
      makeStreamResponse(['data: {malformed\n\n', ssePayload('valid'), 'data: [DONE]\n\n']),
    );

    const out = await collect(
      await chat({
        apiKey: FAKE_KEY,
        model: 'm',
        systemPrompt: FAKE_PROMPT,
        messages: [{ role: 'user', content: 'hi' }],
      }),
    );
    expect(out.join('')).toBe('valid');
  });

  it('skips events with no `delta.content` (e.g. role-only frames)', async () => {
    const roleFrame = `data: ${JSON.stringify({ choices: [{ delta: { role: 'assistant' } }] })}\n\n`;
    fetchSpy.mockResolvedValue(
      makeStreamResponse([roleFrame, ssePayload('text'), 'data: [DONE]\n\n']),
    );

    const out = await collect(
      await chat({
        apiKey: FAKE_KEY,
        model: 'm',
        systemPrompt: FAKE_PROMPT,
        messages: [{ role: 'user', content: 'hi' }],
      }),
    );
    expect(out.join('')).toBe('text');
  });
});

describe('chat — error mapping', () => {
  it('maps 401 → ChatError(invalid_key) with a generic message', async () => {
    fetchSpy.mockResolvedValue(makeJsonResponse({ error: { message: 'bad' } }, 401));

    await expect(
      chat({
        apiKey: FAKE_KEY,
        model: 'm',
        systemPrompt: FAKE_PROMPT,
        messages: [{ role: 'user', content: 'hi' }],
      }),
    ).rejects.toMatchObject({
      name: 'ChatError',
      code: 'invalid_key',
      status: 401,
    });
  });

  it.each([
    ['a question stopped by a safety filter', { error: { metadata: { reasons: ['cyber'] } } }, 'blocked'],
    ['an answer that is not the expected JSON', null, 'blocked'],
    ['a key that reached its own limit', { error: { metadata: { limit_source: 'openrouter_key_limit' } } }, 'quota_exceeded'],
  ])('403 for %s', async (_label, body, code) => {
    fetchSpy.mockResolvedValue(makeJsonResponse(body, 403));
    await expect(
      chat({ apiKey: FAKE_KEY, model: 'm', systemPrompt: FAKE_PROMPT, messages: [{ role: 'user', content: 'hi' }] }),
    ).rejects.toMatchObject({ name: 'ChatError', code, status: 403, message: 'Provider returned an error.' });
  });

  it('maps 429 → ChatError(rate_limited)', async () => {
    fetchSpy.mockResolvedValue(makeJsonResponse({ error: 'too many' }, 429));

    await expect(
      chat({
        apiKey: FAKE_KEY,
        model: 'm',
        systemPrompt: FAKE_PROMPT,
        messages: [{ role: 'user', content: 'hi' }],
      }),
    ).rejects.toMatchObject({ name: 'ChatError', code: 'rate_limited', status: 429 });
  });

  it('maps 500 with HTML body → ChatError(server_error) without throwing JSON.parse', async () => {
    fetchSpy.mockResolvedValue(
      makeHtmlResponse('<html><body>Cloudflare 500</body></html>', 500),
    );

    await expect(
      chat({
        apiKey: FAKE_KEY,
        model: 'm',
        systemPrompt: FAKE_PROMPT,
        messages: [{ role: 'user', content: 'hi' }],
      }),
    ).rejects.toMatchObject({ name: 'ChatError', code: 'server_error', status: 500 });
  });

  it('maps a network failure → ChatError(network)', async () => {
    fetchSpy.mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(
      chat({
        apiKey: FAKE_KEY,
        model: 'm',
        systemPrompt: FAKE_PROMPT,
        messages: [{ role: 'user', content: 'hi' }],
      }),
    ).rejects.toMatchObject({ name: 'ChatError', code: 'network' });
  });

  it('maps an aborted fetch → ChatError(aborted)', async () => {
    const ac = new AbortController();
    const abortError = new DOMException('Aborted', 'AbortError');
    fetchSpy.mockRejectedValue(abortError);
    ac.abort();

    await expect(
      chat({
        apiKey: FAKE_KEY,
        model: 'm',
        systemPrompt: FAKE_PROMPT,
        messages: [{ role: 'user', content: 'hi' }],
        signal: ac.signal,
      }),
    ).rejects.toMatchObject({ name: 'ChatError', code: 'aborted' });
  });

  it('error messages never echo back the API key body', async () => {
    fetchSpy.mockResolvedValue(makeJsonResponse({ error: { message: 'bad' } }, 401));

    try {
      await chat({
        apiKey: FAKE_KEY,
        model: 'm',
        systemPrompt: FAKE_PROMPT,
        messages: [{ role: 'user', content: 'hi' }],
      });
    } catch (err) {
      expect(err).toBeInstanceOf(ChatError);
      expect((err as Error).message).not.toContain(FAKE_KEY);
    }
  });
});
