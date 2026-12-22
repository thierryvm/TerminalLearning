import { afterEach, expect, it, vi } from 'vitest';

const init = vi.hoisted(() => vi.fn());
vi.mock('@sentry/react', () => ({ init, browserTracingIntegration: vi.fn() }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

// The SDK records the sender's IP unless told otherwise (default since v11).
it('asks Sentry not to record the IP address', async () => {
  vi.stubEnv('VITE_SENTRY_DSN', 'https://public@example.ingest.de.sentry.io/1');
  const { initSentry } = await import('@/lib/sentry');
  initSentry();
  expect(init).toHaveBeenCalledWith(
    expect.objectContaining({ dataCollection: { userInfo: false } }),
  );
});
