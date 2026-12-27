import { afterEach, expect, it, vi } from 'vitest';

const init = vi.hoisted(() => vi.fn());
vi.mock('@sentry/react', () => ({
  init, browserTracingIntegration: vi.fn(), captureException: vi.fn(), captureMessage: vi.fn(), ErrorBoundary: () => null,
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

async function initOptions() {
  vi.stubEnv('VITE_SENTRY_DSN', 'https://public@example.ingest.de.sentry.io/1');
  const { initSentry } = await import('@/lib/sentry');
  initSentry();
  return init.mock.lastCall?.[0];
}

// The SDK records the sender's IP and full query strings unless told otherwise
// (default since v11).
it('asks Sentry to record neither the IP address nor query strings', async () => {
  expect((await initOptions()).dataCollection).toEqual({ userInfo: false, urlQueryParams: false });
});

it('scrubs performance spans, which never go through beforeSend', async () => {
  const id = '11111111-2222-4333-8444-555555555555';
  const span = (await initOptions()).beforeSendSpan({
    name: `/attestation/${id}`,
    attributes: {
      'url.full': `https://terminallearning.dev/en/attestation/${id}`,
      'http.response.status_code': 200,
    },
    span_id: 'a',
  });
  expect(span).toEqual({
    name: '/attestation/[REDACTED:certificate_id]',
    attributes: {
      'url.full': 'https://terminallearning.dev/en/attestation/[REDACTED:certificate_id]',
      'http.response.status_code': 200,
    },
    span_id: 'a',
  });
});
