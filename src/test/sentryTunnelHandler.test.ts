// pragma: allowlist secret
// Synthetic keys only (fixtures), never real credentials.
/**
 * Audit 20/12/2026 (Gemini Neon, sentry-tunnel):
 * - error events have NO `type` in their payload (the SDK puts it in the item
 *   header): their exception and breadcrumbs must be scrubbed anyway;
 * - an item of an unexpected shape is scrubbed as text, never relayed raw;
 * - a slow or failing upstream answers 502 instead of hanging.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import handler, { scrubEnvelopeItem } from '../../api/sentry-tunnel';

const FAKE_OPENROUTER_KEY = 'sk-or-v1-' + 'c'.repeat(64);
const DSN = 'https://abc@o4511149685080064.ingest.de.sentry.io/4511149719552080';

function envelope(item: unknown): string {
  return [
    JSON.stringify({ dsn: DSN }),
    JSON.stringify({ type: 'event' }),
    typeof item === 'string' ? item : JSON.stringify(item),
  ].join('\n');
}

function post(body: string): Request {
  return new Request('https://terminallearning.dev/api/sentry-tunnel', {
    method: 'POST',
    headers: { 'x-forwarded-for': `203.0.113.${Math.floor(Math.random() * 200)}` },
    body,
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('scrubEnvelopeItem — error event without payload type', () => {
  it('scrubs the exception value and the breadcrumbs', () => {
    const { scrubbed } = scrubEnvelopeItem(
      JSON.stringify({
        exception: { values: [{ type: 'Error', value: `boom ${FAKE_OPENROUTER_KEY}` }] },
        breadcrumbs: [{ message: `fetch ${FAKE_OPENROUTER_KEY}`, data: { k: FAKE_OPENROUTER_KEY } }],
      }),
    );
    expect(scrubbed).not.toContain(FAKE_OPENROUTER_KEY);
    expect(scrubbed.match(/\[REDACTED:openrouter\]/g)?.length).toBe(3);
  });
});

describe('sentry-tunnel handler', () => {
  it('relays a typeless error event with its key scrubbed', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 200 }));
    const res = await handler(
      post(envelope({ exception: { values: [{ value: `boom ${FAKE_OPENROUTER_KEY}` }] } })),
    );
    expect(res.status).toBe(200);
    const sent = String((fetchSpy.mock.calls[0]![1] as RequestInit).body);
    expect(sent).not.toContain(FAKE_OPENROUTER_KEY);
    expect(sent).toContain('[REDACTED:openrouter]');
  });

  it('scrubs, as text, an item whose shape breaks the structured scrub', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 200 }));
    // A null breadcrumb throws on `bc.data`. The envelope used to be relayed
    // unmodified in that case (fail-open), key included.
    const res = await handler(
      post(envelope({ type: 'event', breadcrumbs: [null], extra: { note: FAKE_OPENROUTER_KEY } })),
    );
    expect(res.status).toBe(200);
    const sent = String((fetchSpy.mock.calls[0]![1] as RequestInit).body);
    expect(sent).not.toContain(FAKE_OPENROUTER_KEY);
  });

  it('the text fallback also strips URL query strings (OAuth code/state)', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 200 }));
    await handler(
      post(
        envelope({
          type: 'event',
          breadcrumbs: [null],
          request: { url: 'https://terminallearning.dev/auth/callback?code=SECRETCODE&state=xyz' },
        }),
      ),
    );
    const sent = String((fetchSpy.mock.calls[0]![1] as RequestInit).body);
    expect(sent).not.toContain('SECRETCODE');
    expect(sent).toContain('https://terminallearning.dev/auth/callback');
  });

  it('marks every answer no-store', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 200 }));
    const res = await handler(post(envelope({ message: 'hello' })));
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('answers 502 when the upstream fails or times out', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new DOMException('timeout', 'TimeoutError'));
    const res = await handler(post(envelope({ message: 'hello' })));
    expect(res.status).toBe(502);
  });

  it('passes a timeout signal to the upstream request', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 200 }));
    await handler(post(envelope({ message: 'hello' })));
    expect((fetchSpy.mock.calls[0]![1] as RequestInit).signal).toBeInstanceOf(AbortSignal);
  });
});
