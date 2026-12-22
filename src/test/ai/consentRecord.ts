import { CONSENT_KEY, CONSENT_TTL_MS, CONSENT_VERSION } from '@/lib/ai/useAiTutor';

/** Stores a consent given just now, as the panel does. */
export function seedConsent(): void {
  const acceptedAt = Date.now();
  localStorage.setItem(
    CONSENT_KEY,
    JSON.stringify({ version: CONSENT_VERSION, acceptedAt, expiresAt: acceptedAt + CONSENT_TTL_MS }),
  );
}
