/**
 * LTI 1.3 Replay Protection — Nonce Store (THI-131 Phase 7c Auth MVP)
 *
 * In-memory store of recently-seen launch nonces (keyed `issuer|nonce` by
 * verifyJwt since ADR-011). Rejects a key already observed within the TTL.
 *
 * **Best-effort only**: it lives in one warm Vercel Function instance. The
 * main defence is the nonce bound to the browser's signed state cookie
 * (src/lib/lti/oidc.ts); single use on the server comes with account linking.
 *
 * Design notes:
 * - TTL = 10 minutes (≥ JWT exp window for LTI 1.3, typically 5 min)
 * - Capacity bounded — opportunistic cleanup runs on insert (no setInterval to
 *   stay compatible with Vercel Fluid Compute graceful shutdown).
 * - Atomic check-and-set via Map (single-threaded JS — no race on a single
 *   function instance). Best effort only: another instance does not see this
 *   map, so cross-instance replay is not caught here (single-use ticket in DB, lot 2).
 */

const DEFAULT_TTL_MS = 10 * 60 * 1000; // 10 minutes
const DEFAULT_MAX_ENTRIES = 10_000;
const CLEANUP_INTERVAL_MS = 60 * 1000; // run cleanup at most once per minute

export interface NonceStoreOptions {
  ttlMs?: number;
  maxEntries?: number;
}

export interface NonceStore {
  /**
   * Try to record a key (the launch uses `issuer|nonce`). Returns `true` if accepted (first time seen within TTL),
   * `false` if collision (replay detected).
   */
  remember(jti: string, now?: number): boolean;

  /** Number of currently-tracked entries (for tests + observability). */
  size(): number;

  /** Reset the store (tests only). */
  clear(): void;
}

interface Entry {
  expiresAt: number;
}

export function createNonceStore(options: NonceStoreOptions = {}): NonceStore {
  const ttlMs = options.ttlMs ?? DEFAULT_TTL_MS;
  const maxEntries = options.maxEntries ?? DEFAULT_MAX_ENTRIES;
  const map = new Map<string, Entry>();
  let lastCleanupAt = 0;

  function maybeCleanup(now: number): void {
    if (now - lastCleanupAt < CLEANUP_INTERVAL_MS) return;
    lastCleanupAt = now;
    for (const [key, entry] of map) {
      if (entry.expiresAt <= now) map.delete(key);
    }
  }

  function evictOldestIfNeeded(): void {
    if (map.size < maxEntries) return;
    // Drop the oldest entry (FIFO via insertion order — Map preserves it).
    const oldestKey = map.keys().next().value;
    if (oldestKey !== undefined) map.delete(oldestKey);
  }

  return {
    remember(jti, now = Date.now()) {
      if (!jti || typeof jti !== 'string') {
        // Defensive: caller should validate, but never accept empty jti as "fresh"
        return false;
      }

      maybeCleanup(now);

      const existing = map.get(jti);
      if (existing && existing.expiresAt > now) {
        // Replay detected.
        return false;
      }

      evictOldestIfNeeded();
      map.set(jti, { expiresAt: now + ttlMs });
      return true;
    },

    size() {
      return map.size;
    },

    clear() {
      map.clear();
      lastCleanupAt = 0;
    },
  };
}

/**
 * Process-wide singleton store. Use this in `api/lti/launch.ts`. Tests should
 * call `createNonceStore()` directly to get an isolated instance.
 */
let _defaultStore: NonceStore | null = null;
export function getDefaultNonceStore(): NonceStore {
  if (!_defaultStore) _defaultStore = createNonceStore();
  return _defaultStore;
}

/** Test helper — reset the singleton between tests. */
export function _resetDefaultNonceStoreForTests(): void {
  _defaultStore = null;
}
