/**
 * Key manager V1 — ADR-005, THI-110.
 *
 * Client-side only. No key ever leaves the browser.
 * - Plain mode (default): localStorage.
 * - Encrypted mode (opt-in): IndexedDB + Web Crypto AES-GCM + PBKDF2 ≥ 210k iter.
 *
 * Web Worker isolation → V1.5 (THI-114).
 */

export type Provider = 'openrouter' | 'anthropic' | 'openai' | 'gemini';

export interface KeySaveOpts {
  encrypt?: boolean;
  passphrase?: string;
}

/** Single source of truth for the list of supported providers (THI-207). */
export const PROVIDERS: readonly Provider[] = ['openrouter', 'anthropic', 'openai', 'gemini'];

/** Prefix for plain-mode API keys stored in localStorage. */
export const LS_PREFIX = 'ai_key_';

/**
 * Storage keys for AI session state — single source of truth (THI-207).
 * `clearAiSessionData()` purges every entry below at signout to enforce the
 * per-user RGPD + defense-in-depth contract documented in THI-186/THI-207.
 */
export const PROVIDER_KEY = 'ai_tutor_provider';
export const CONSENT_KEY = 'ai_consent_v1';
export const RATE_KEY = 'ai_rate_v1';
export const MODE_KEY = 'ai_tutor_mode';
/** Prefix for the learner's model choice per provider (`providers/modelChoices.ts`). Not a secret. */
export const MODEL_KEY_PREFIX = 'ai_tutor_model_';
const DB_NAME = 'ai_keys_encrypted';
const DB_VERSION = 1;
const STORE_NAME = 'keys';

const PBKDF2_ITERATIONS = 210_000;
const SALT_BYTES = 16;
const IV_BYTES = 12;

interface EncryptedRecord {
  provider: Provider;
  ciphertext: ArrayBuffer;
  salt: ArrayBuffer;
  iv: ArrayBuffer;
}

function assertProvider(p: Provider): void {
  if (!PROVIDERS.includes(p)) {
    throw new Error('Unknown provider');
  }
}

/** The browser refused to write or clear storage: it is blocked, or full. */
export class KeyStorageError extends Error {
  constructor() {
    super('Browser storage unavailable');
    this.name = 'KeyStorageError';
  }
}

/**
 * `null` when the browser blocks storage. With site data blocked, Chrome throws
 * a SecurityError on the mere read of `window.localStorage`, so the property
 * access itself must sit inside the try.
 */
function getStorage(name: 'localStorage' | 'sessionStorage'): Storage | null {
  try {
    return (globalThis as Partial<Record<typeof name, Storage>>)[name] ?? null;
  } catch {
    return null;
  }
}

function readPlainKey(provider: Provider): string | null {
  try {
    return getStorage('localStorage')?.getItem(LS_PREFIX + provider) ?? null;
  } catch {
    return null;
  }
}

/**
 * Never throws. Returns false when the browser blocks storage: an entry saved
 * before the block may still be on disk, and come back once it is lifted.
 */
function removeStored(name: 'localStorage' | 'sessionStorage', key: string): boolean {
  try {
    globalThis[name].removeItem(key);
    return true;
  } catch {
    return false;
  }
}

function getIndexedDB(): IDBFactory {
  const idb = (globalThis as { indexedDB?: IDBFactory }).indexedDB;
  if (!idb) {
    throw new Error('indexedDB unavailable');
  }
  return idb;
}

function getSubtle(): SubtleCrypto {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (!c?.subtle) {
    throw new Error('Web Crypto unavailable');
  }
  return c.subtle;
}

function randomBytes(n: number): Uint8Array<ArrayBuffer> {
  // Explicitly back the Uint8Array with a plain ArrayBuffer so TS does not infer
  // ArrayBufferLike (which would admit SharedArrayBuffer and fail BufferSource).
  const buf = new Uint8Array(new ArrayBuffer(n));
  globalThis.crypto.getRandomValues(buf);
  return buf;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = getIndexedDB().open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'provider' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB open failed'));
  });
}

async function withDb<T>(fn: (db: IDBDatabase) => Promise<T>): Promise<T> {
  // Open one short-lived connection per operation so a subsequent deleteDatabase
  // never blocks on a lingering handle (tests rely on this for teardown).
  const db = await openDb();
  try {
    return await fn(db);
  } finally {
    db.close();
  }
}

function dbGet(provider: Provider): Promise<EncryptedRecord | undefined> {
  return withDb(
    (db) =>
      new Promise<EncryptedRecord | undefined>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(provider);
        req.onsuccess = () => resolve(req.result as EncryptedRecord | undefined);
        req.onerror = () => reject(req.error ?? new Error('IndexedDB get failed'));
      }),
  );
}

function dbPut(record: EncryptedRecord): Promise<void> {
  return withDb(
    (db) =>
      new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const req = tx.objectStore(STORE_NAME).put(record);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error ?? new Error('IndexedDB put failed'));
      }),
  );
}

function dbDelete(provider: Provider): Promise<void> {
  return withDb(
    (db) =>
      new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const req = tx.objectStore(STORE_NAME).delete(provider);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error ?? new Error('IndexedDB delete failed'));
      }),
  );
}

async function deriveKey(passphrase: string, salt: BufferSource): Promise<CryptoKey> {
  const subtle = getSubtle();
  const passKey = await subtle.importKey(
    'raw',
    new TextEncoder().encode(passphrase),
    { name: 'PBKDF2' },
    false,
    ['deriveKey'],
  );
  return subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    passKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

async function encryptKey(
  key: string,
  passphrase: string,
): Promise<Pick<EncryptedRecord, 'ciphertext' | 'salt' | 'iv'>> {
  const salt = randomBytes(SALT_BYTES);
  const iv = randomBytes(IV_BYTES);
  const cryptoKey = await deriveKey(passphrase, salt);
  const ciphertext = await getSubtle().encrypt(
    { name: 'AES-GCM', iv },
    cryptoKey,
    new TextEncoder().encode(key),
  );
  // Clone bytes into fresh ArrayBuffers so the stored record cannot reference
  // the caller's mutable Uint8Array backing stores.
  return {
    ciphertext,
    salt: salt.slice().buffer,
    iv: iv.slice().buffer,
  };
}

async function decryptKey(record: EncryptedRecord, passphrase: string): Promise<string> {
  const cryptoKey = await deriveKey(passphrase, record.salt);
  const plainBuf = await getSubtle().decrypt(
    { name: 'AES-GCM', iv: record.iv },
    cryptoKey,
    record.ciphertext,
  );
  return new TextDecoder().decode(plainBuf);
}

/** Detects a provider from a key's prefix. Returns null if unknown. */
export function detectProvider(key: string): Provider | null {
  if (typeof key !== 'string') return null;
  const k = key.trim();
  if (k.startsWith('sk-or-v1-')) return 'openrouter';
  if (k.startsWith('sk-ant-')) return 'anthropic';
  if (k.startsWith('sk-')) return 'openai';
  if (k.startsWith('AIza')) return 'gemini';
  return null;
}

/**
 * Stores an API key for the given provider.
 * - Plain by default (localStorage). ⚠️ ADR-002 gate: UX MUST guide toward encryption, not plain.
 *   Supply chain attack (XSS via deps) → localStorage compromise → key exfiltrated.
 * - Encrypted when `opts.encrypt === true` (IndexedDB + AES-GCM + PBKDF2).
 *   Requires a non-empty `opts.passphrase`.
 * Migration: switching mode for a provider removes the previous store entry.
 * Throws `KeyStorageError` when the browser refuses the write.
 *
 * Called by: THI-112 AiKeySetup (design should default to encrypted, session-only fallback if passphrase refused).
 */
export async function saveKey(
  provider: Provider,
  key: string,
  opts: KeySaveOpts = {},
): Promise<void> {
  assertProvider(provider);
  if (typeof key !== 'string' || key.length === 0) {
    throw new Error('Key must be a non-empty string');
  }

  if (opts.encrypt) {
    if (typeof opts.passphrase !== 'string' || opts.passphrase.length === 0) {
      throw new Error('Passphrase required for encrypted mode');
    }
    const { ciphertext, salt, iv } = await encryptKey(key, opts.passphrase);
    try {
      await dbPut({ provider, ciphertext, salt, iv });
    } catch {
      throw new KeyStorageError();
    }
    // Migration: erase any pre-existing plain entry.
    removeStored('localStorage', LS_PREFIX + provider);
    return;
  }

  try {
    globalThis.localStorage.setItem(LS_PREFIX + provider, key);
  } catch {
    throw new KeyStorageError();
  }
  // Migration: erase any pre-existing encrypted entry.
  try {
    await dbDelete(provider);
  } catch {
    // Best-effort — if IDB is unavailable or empty, the plain write still succeeded.
  }
}

/**
 * Reads an API key for the given provider.
 * - Plain entry returned as-is.
 * - Encrypted entry: requires `passphrase`. Wrong passphrase or decryption
 *   failure returns `null` (never throws, never logs the key).
 * - No entry → `null`.
 */
export async function getKey(provider: Provider, passphrase?: string): Promise<string | null> {
  assertProvider(provider);

  const plain = readPlainKey(provider);
  if (plain !== null) return plain;

  try {
    const record = await dbGet(provider);
    if (!record) return null;
    if (typeof passphrase !== 'string' || passphrase.length === 0) return null;
    return await decryptKey(record, passphrase);
  } catch {
    return null;
  }
}

/** Removes both plain and encrypted entries for the given provider. */
export async function forgetKey(provider: Provider): Promise<void> {
  assertProvider(provider);
  removeStored('localStorage', LS_PREFIX + provider);
  try {
    await dbDelete(provider);
  } catch {
    // Idempotent — nothing to do if IDB unavailable or entry absent.
  }
}

/** True when a key is stored unencrypted: the next signout erases it. */
export function hasPlainKey(providers: readonly Provider[] = PROVIDERS): boolean {
  return providers.some((p) => readPlainKey(p) !== null);
}

/**
 * Window event fired at the end of `clearAiSessionData`. Clearing storage does
 * not reach the state a mounted tutor already holds in memory (consent,
 * conversation, unlocked passphrase), and a `storage` event never fires in the
 * tab that made the change: the tutor listens to this event instead, so a
 * sign-out from another tab also wipes the panel left open in this one.
 */
export const AI_SESSION_CLEARED_EVENT = 'tl:ai-session-cleared';

/**
 * Clears all AI session data at signout (THI-207, defense-in-depth + RGPD).
 *
 * RGPD critical: `ai_consent_v1` survives signout in localStorage by default
 * — next user on the same device inherits consent without seeing the modal.
 * Plain API keys, the last selected provider, the model choices, the rate
 * counter and the tutor
 * mode are also flushed so a sequential user does not inherit a previous
 * user's state.
 *
 * Encrypted IndexedDB keys are preserved by default: the AES-GCM record is
 * inert without its passphrase, so keeping it lets a returning user reuse
 * their own keys instead of being pushed back to plain mode at every signout.
 * Opt-in `includeEncrypted: true` is reserved for the explicit "Forget all
 * AI data on this device" UX (THI-208) — never used at automatic signout.
 *
 * Throws `KeyStorageError`, after the event, when storage could not be cleared.
 */
export async function clearAiSessionData(opts?: { includeEncrypted?: boolean }): Promise<void> {
  // With storage blocked, the event below must still fire so a mounted tutor
  // drops what it holds in memory; the failure is reported after it.
  const cleared = [
    ...PROVIDERS.flatMap((p) => [LS_PREFIX + p, MODEL_KEY_PREFIX + p]),
    PROVIDER_KEY,
    CONSENT_KEY,
  ].map((key) => removeStored('localStorage', key));
  // Best effort: session data dies with the tab.
  removeStored('sessionStorage', RATE_KEY);
  removeStored('sessionStorage', MODE_KEY);

  if (opts?.includeEncrypted) {
    for (const p of PROVIDERS) await forgetKey(p);
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(AI_SESSION_CLEARED_EVENT));
  }
  if (cleared.includes(false)) throw new KeyStorageError();
}

/** True iff an encrypted entry exists for the provider and no plain entry shadows it. */
export async function isEncrypted(provider: Provider): Promise<boolean> {
  assertProvider(provider);
  if (readPlainKey(provider) !== null) return false;
  try {
    const record = await dbGet(provider);
    return !!record;
  } catch {
    return false;
  }
}

/** True iff any entry (plain or encrypted) exists for the provider. */
export async function hasKey(provider: Provider): Promise<boolean> {
  assertProvider(provider);
  if (readPlainKey(provider) !== null) return true;
  try {
    const record = await dbGet(provider);
    return !!record;
  } catch {
    return false;
  }
}
