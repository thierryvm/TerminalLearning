import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../types/database';
import type { ModuleOutline } from '../data/outline';
import {
  completeState, earnedLessons, EVERY_MODULE, getDelta, isModuleEarned, isRestarted, mergeProgress, restartState, settleLessons, settleRestarts,
  type ProgressState, type Restart,
} from '../lib/progressSync';

// Dynamic import — same chunk deferral as AuthContext. Supabase SDK (194 kB)
// loads in parallel with initial render, never blocking FCP.
const supabaseLoader = import('../../lib/supabase');
import type { ModuleUnlockStatus } from '../lib/unlocking';
import { currentLessonKey, currentRows, leftFrom, oldKeysOf } from '../data/movedLessons';
import { isStaleChunkError, reloadOnceForStaleChunk } from '../lib/lazyWithRetry';
import { useFreeAccess } from '../lib/freeAccess';

// ─── Types ────────────────────────────────────────────────────────────────────

export type SyncStatus = 'local' | 'syncing' | 'synced' | 'error';

interface ProgressContextValue {
  progress: ProgressState;
  syncStatus: SyncStatus;
  completeLesson: (moduleId: string, lessonId: string) => void;
  /** Done in the current run (a restart turns it off). */
  isLessonCompleted: (moduleId: string, lessonId: string) => boolean;
  /** Done at least once, before or after a restart: homework, access. */
  isLessonEarned: (moduleId: string, lessonId: string) => boolean;
  isModuleCompleted: (moduleId: string) => boolean;
  getModuleProgress: (moduleId: string) => { completed: number; total: number };
  /** Set of module IDs where all lessons are completed */
  completedModuleIds: Set<string>;
  /** Check if a module is unlocked (all prerequisites completed) */
  isModuleUnlocked: (moduleId: string) => boolean;
  /** Full unlock tree for rendering lock states in UI */
  unlockTree: ModuleUnlockStatus[];
  totalCompleted: number;
  totalLessons: number;
  overallProgress: number;
  /** Every lesson to do again; whatever was unlocked stays unlocked. */
  resetProgress: () => void;
  /** Same for the lessons of one module. */
  resetModule: (moduleId: string) => void;
}

// ─── Storage helpers ──────────────────────────────────────────────────────────

/** Shape of a lesson key accepted by `progress.lesson_id` (migration 036). */
const LESSON_KEY_RX = /^[a-z0-9-]{1,64}\/[a-z0-9-]{1,64}$/;

/** A module id or `EVERY_MODULE`: it goes into the filter of a request. */
const RESTART_SCOPE_RX = /^(\*|[a-z0-9-]{1,64})$/;

// localStorage stores only lesson IDs (strings) and completion flags (0/1).

// No credentials, scores, or PII — intentionally unencrypted for simplicity
// and offline performance. See /privacy for user-facing disclosure.
const STORAGE_KEY = 'terminal-master-progress';

// THI-186 (security fix) : tracks which "owner" wrote the current localStorage state.
//   • `null` (unset) : fresh browser / never touched
//   • `GUEST_OWNER`  : last writer was an unauthenticated guest session
//   • `<userId>`     : last writer was an authenticated user with that Supabase user id
//
// At auth boundary transitions (login as a different user, logout, or page reload
// after a previously-authenticated session expired) we clear the local cache to
// prevent (a) reading another user's progress as a guest and (b) merging another
// user's progress into the newly-signed-in account's remote table via the
// `mergeProgress + upsert` path.
const STORAGE_OWNER_KEY = 'terminal-master-progress-owner';
export const GUEST_OWNER = '__guest__';

/**
 * Reads the raw localStorage value at `STORAGE_KEY`. Returns `null` if the
 * key is missing or if `localStorage` is unavailable (private mode / quota /
 * disabled storage).
 *
 * Narrow try/catch isolated to the `localStorage.getItem` call — exposed so
 * tests can reuse the same boundary semantics (per Sourcery review on PR #242).
 */
function readRawProgress(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

/**
 * THI-186 migration : `terminal-master-progress` stocké AVANT le fix
 * owner-tracking (PR #241+#242) n'a PAS de `STORAGE_OWNER_KEY` associé.
 * Le résultat peut être contaminé (état du user précédent) — on ne peut pas
 * savoir, et le risque de leak est plus grave que la perte de progression
 * locale guest.
 *
 * → Si on a un payload de progression en cache mais pas d'owner stocké,
 *   on force-clear. Pour les users authenticated, `onAuthStateChange`
 *   INITIAL_SESSION + `syncWithRemote` restaurera depuis Supabase. Pour les
 *   pure guests legacy, perte acceptée (coût migration sécuritaire ponctuelle).
 *
 * Migration auto-déclenchée au premier `loadProgress()` post-déploiement
 * du fix round 2. Une fois passée, l'owner est setté via `setStoredOwner`
 * et le check ne se redéclenche plus.
 *
 * Exporté pour que `progressContextIsolation.test.ts` partage exactement
 * la même logique que la prod (per Sourcery review on PR #242 — éviter
 * future drift entre helper test et code de production).
 *
 * @returns `true` si la migration a clearé le cache ; `false` sinon.
 */
export function applyLegacyOwnerMigrationIfNeeded(): boolean {
  // Tous les accès à `localStorage` passent par les helpers `readRawProgress`
  // et `getStoredOwner` qui encapsulent leurs propres try/catch — protège
  // contre SecurityError, quota errors, ou storage désactivé (private mode).
  // Sans cette résilience, `loadProgress` planterait sur des navigateurs
  // restrictifs (per Sourcery review on PR #243).
  const hasProgress = readRawProgress() !== null;
  if (!hasProgress) return false;
  const hasOwner = !!getStoredOwner();
  if (hasOwner) return false;
  try { localStorage.removeItem(STORAGE_KEY); } catch {}
  return true;
}

function loadProgress(): ProgressState {
  // THI-186 round 2 : check legacy contamination first.
  // If migration clears, return empty state immediately (no need to re-read).
  if (applyLegacyOwnerMigrationIfNeeded()) {
    return { completedLessons: {} };
  }

  return parseProgress(readRawProgress());
}

function parseProgress(raw: string | null): ProgressState {
  if (!raw) return { completedLessons: {} };

  // Narrow try/catch around JSON.parse only — per Sourcery review on PR #242.
  // Any other unexpected error in this path should NOT be silenced.
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    // Malformed JSON (e.g. user manually edited storage, partial write) —
    // fall back to empty state and let the next save overwrite cleanly.
    return { completedLessons: {} };
  }
  return toProgressState(parsed);
}

/**
 * Keeps only what the app can use from a stored value: an object whose
 * `completedLessons` maps lesson keys to `true`. Valid JSON of the wrong shape
 * (`null`, an array, `{ completedLessons: "x" }`, an edited value) used to be
 * cast as-is and crashed the first `Object.keys(progress.completedLessons)`.
 */
export function toProgressState(value: unknown): ProgressState {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return { completedLessons: {} };
  const stored = value as Record<keyof ProgressState, unknown>;
  const state: ProgressState = { completedLessons: toLessonFlags(stored.completedLessons) };
  // Absent for a learner who never restarted: the stored value stays as it was.
  if (stored.archivedLessons) state.archivedLessons = toLessonFlags(stored.archivedLessons);
  if (stored.pendingLessons) state.pendingLessons = toLessonFlags(stored.pendingLessons);
  // `true` before the restart by module (22/12/2026): everything.
  if (stored.restartPending === true) state.restartPending = [{ scope: EVERY_MODULE, id: 0 }];
  if (Array.isArray(stored.restartPending)) {
    const restarts = stored.restartPending.filter(isRestart);
    if (restarts.length > 0) state.restartPending = restarts;
  }
  return state;
}

function isRestart(value: unknown): value is Restart {
  if (typeof value !== 'object' || value === null) return false;
  const { scope, id } = value as Record<keyof Restart, unknown>;
  return typeof scope === 'string' && RESTART_SCOPE_RX.test(scope) && Number.isFinite(id);
}

function toLessonFlags(value: unknown): Record<string, boolean> {
  const flags: Record<string, boolean> = {};
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return flags;
  for (const [key, done] of Object.entries(value)) {
    if (done === true) flags[currentLessonKey(key)] = true;
  }
  return flags;
}

function saveProgress(state: ProgressState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

function getStoredOwner(): string | null {
  try {
    return localStorage.getItem(STORAGE_OWNER_KEY);
  } catch {
    return null;
  }
}

function setStoredOwner(ownerId: string): void {
  try {
    localStorage.setItem(STORAGE_OWNER_KEY, ownerId);
  } catch {}
}

/**
 * Drops the cached progress AND the owner marker. Called when the local cache
 * could leak between accounts (sign-out, account switch, stale-session guest).
 *
 * Note: doesn't touch the remote `progress` table — Supabase RLS already
 * isolates per-user rows. This is purely about the client-side cache.
 */
function clearProgressLocalCache(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(STORAGE_OWNER_KEY);
  } catch {}
}

/** Puts the lessons of these restarts in the account's archive (migration 049). */
function archiveRemoteProgress(client: SupabaseClient<Database>, userId: string, restarts: Restart[]) {
  const request = client
    .from('progress')
    .update({ archived_at: new Date().toISOString() })
    .eq('user_id', userId)
    .is('archived_at', null);
  const scopes = new Set(restarts.map((r) => r.scope));
  if (scopes.has(EVERY_MODULE)) return request;
  // Lessons that joined or left the module may still have their row under the old key.
  const ofModule = (id: string): string => {
    const left = leftFrom(id).map((key) => `lesson_id.neq.${key}`);
    return left.length ? `and(${[`lesson_id.like.${id}/*`, ...left].join(',')})` : `lesson_id.like.${id}/*`;
  };
  return request.or([...scopes].flatMap((id) => [ofModule(id), ...oldKeysOf(id).map((key) => `lesson_id.eq.${key}`)]).join(','));
}

/** Keeps `request` in `inFlight` until it settles. */
function tracked<T>(inFlight: Set<PromiseLike<unknown>>, request: PromiseLike<T>): Promise<T> {
  const promise = Promise.resolve(request);
  inFlight.add(promise);
  const forget = () => { inFlight.delete(promise); };
  promise.then(forget, forget);
  return promise;
}

// ─── Context ──────────────────────────────────────────────────────────────────

const ProgressContext = createContext<ProgressContextValue | null>(null);

/**
 * @component ProgressProvider
 * @description Single source of truth for lesson progress.
 * - Offline: localStorage only (syncStatus = 'local')
 * - Online: merges with Supabase on auth, upserts on each lesson completion
 * - Merge rule: a lesson done once is never lost (done, or archived by a restart)
 */
// Lazily-loaded outline of the curriculum (no lesson content): every page mounts this provider,
// and none should download the lessons just to count them.
type CurriculumBundle = {
  curriculum: ModuleOutline[];
  isModuleUnlocked: (id: string, completed: Set<string>, started?: Set<string>) => boolean;
  getModuleUnlockTree: (completed: Set<string>, started?: Set<string>) => ModuleUnlockStatus[];
};

let preloadedBundle: CurriculumBundle | null = null;

/** Rejects on a failed import, and on a module namespace that came back incomplete. */
async function loadCurriculumBundle(): Promise<CurriculumBundle> {
  const [outlineMod, unlockMod] = await Promise.all([
    import('../data/curriculumOutline'),
    import('../lib/unlocking'),
  ]);
  // Validate the FULL bundle shape before reading any field — a partial
  // namespace (stale/aborted chunk) is treated like a stale chunk.
  if (
    !outlineMod?.curriculumOutline ||
    typeof unlockMod?.isModuleUnlocked !== 'function' ||
    typeof unlockMod.getModuleUnlockTree !== 'function'
  ) {
    throw new Error('curriculum bundle resolved with an incomplete module namespace');
  }
  return {
    curriculum: outlineMod.curriculumOutline,
    isModuleUnlocked: unlockMod.isModuleUnlocked,
    getModuleUnlockTree: unlockMod.getModuleUnlockTree,
  };
}

/**
 * Ahead of the first render (main.tsx): the locked modules are known at once. Without it, a locked
 * lesson showed as open, then closed under the reader's eyes. Never rejects: the provider tries again.
 */
export const preloadCurriculumBundle = (): Promise<void> =>
  loadCurriculumBundle().then((bundle) => { preloadedBundle = bundle; }, () => {});

export function ProgressProvider({ children }: { children: ReactNode }) {
  // Initial state: we cannot yet tell here whether a Supabase session is active
  // — `onAuthStateChange` will fire INITIAL_SESSION shortly after mount and
  // either confirm the stored owner (keep cache) or detect a stale-session
  // mismatch and clear (THI-186). We optimistically read the cache so the
  // landing render isn't delayed by a network round-trip; if the owner check
  // later rejects it we just re-set to empty (single re-render, no flash).
  const [progress, setProgress] = useState<ProgressState>(loadProgress);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local');
  const [currBundle, setCurrBundle] = useState<CurriculumBundle | null>(() => preloadedBundle);
  // Keep a stable ref so callbacks can read the latest bundle without stale closures
  const currBundleRef = useRef<CurriculumBundle | null>(null);
  // The restart being sent to the account: a lesson done right after it waits,
  // so the account never archives a lesson of the new run.
  const restartJob = useRef<Promise<void>>(Promise.resolve());
  // Restarts since mount, in order: a sync that started before one knows its rows are out of date.
  const restarts = useRef<Restart[]>([]);
  // Lessons done since mount, in order: a sync that started before one read its row too early.
  const completions = useRef<string[]>([]);
  // Lesson writes on their way: a restart waits for them, or a late one would undo it.
  const writes = useRef(new Set<PromiseLike<unknown>>());

  // Another tab changed the progress: adopt it. Saving from an old copy would
  // bring back the lessons a restart has just archived there.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY || e.key === null) setProgress(parseProgress(readRawProgress()));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Sync ref with state in a layout effect to avoid ESLint warns about refs during render
  useLayoutEffect(() => {
    currBundleRef.current = currBundle;
  }, [currBundle]);

  // ── Lazy-load curriculum + unlocking (excluded from main bundle) ──────────
  useEffect(() => {
    if (currBundleRef.current) return;
    let cancelled = false;

    // Recover from a failed/partial curriculum bundle load WITHOUT crashing.
    // Both a rejected import (stale chunk after a deploy → SPA-rewrite serves
    // index.html on ANY browser) and a resolved-but-incomplete module namespace
    // (observed cross-platform: Sentry c666a960 iOS 18.7, a3bf3322 desktop
    // Chrome) used to surface `…undefined (curriculum)` via onunhandledrejection.
    // Strategy: one guarded reload (once/session) self-heals the common stale
    // chunk; if that's already been spent, degrade to local-only mode and
    // report genuinely unexpected (non-stale) failures so they stay observable.
    const recover = (reason: unknown, stale: boolean) => {
      if (cancelled) return;
      if (reloadOnceForStaleChunk()) return;
      setSyncStatus('local');
      if (!stale) {
        // Dynamic import so Sentry stays in its own chunk (no FCP bundle cost).
        void import('@/lib/sentry')
          .then(({ Sentry }) => Sentry.captureException(reason))
          .catch(() => {});
      }
    };

    loadCurriculumBundle().then((bundle) => {
      if (!cancelled) setCurrBundle(bundle);
    }).catch((err) => {
      recover(err, isStaleChunkError(err));
    });

    return () => { cancelled = true; };
  }, []);

  // ── Sync on auth change ────────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    let activeController: AbortController | null = null;
    let activeUserId: string | null = null;
    let unsubscribe: (() => void) | null = null;

    supabaseLoader.then(({ supabase }) => {
      if (!supabase || cancelled) return;
      const client = supabase;

      const syncWithRemote = async (userId: string) => {
        // Supersede any previous in-flight sync (rapid account switches).
        activeController?.abort();
        const controller = new AbortController();
        activeController = controller;
        activeUserId = userId;

        setSyncStatus('syncing');

        // Bail out silently if the sync was cancelled by unmount, sign-out, or
        // a newer sync — those paths already set the correct syncStatus.
        const superseded = () => cancelled || activeUserId !== userId;

        const restartsAtStart = restarts.current.length;
        const completionsAtStart = completions.current.length;
        const pendingAtStart = loadProgress().pendingLessons;

        // Abort if Supabase doesn't respond within 5 s — prevents a long yellow dot.
        // Free-tier cold starts are typically < 3 s; 5 s gives a safe margin.
        const abortTimer = setTimeout(() => controller.abort(), 5_000);
        // The abort above only cuts the HTTP request. A query that never gets to
        // send it (the auth client waiting on its session lock, a stalled chunk)
        // would leave « Sync… » on screen for good: after 10 s, say it failed.
        // A late success still turns the dot green.
        const watchdog = setTimeout(() => {
          if (!superseded() && activeController === controller) setSyncStatus('error');
        }, 10_000);

        try {
          // A restart made offline, or whose request failed, goes first.
          const toRestart = loadProgress().restartPending;
          if (toRestart) {
            const { error: restartError } = await archiveRemoteProgress(client, userId, toRestart)
              .abortSignal(controller.signal);
            if (superseded()) return;
            if (restartError) throw restartError;
            setProgress((prev) => settleRestarts(prev, toRestart));
            // Read back from the cache just below, before React applies the update above.
            saveProgress(settleRestarts(loadProgress(), toRestart));
          }

          const { data, error } = await client
            .from('progress')
            .select('lesson_id, completed, completed_at, archived_at')
            .eq('user_id', userId)
            .abortSignal(controller.signal);

          if (superseded()) return;
          if (error) throw error;

          const { rows: remote, toMove } = currentRows(data ?? []);
          const local = loadProgress();

          // Server constraint (migration 036): `<module-id>/<lesson-id>`. One
          // malformed local key would reject the whole batch, so it is skipped.
          const delta = [...new Set([...getDelta(local, remote), ...toMove.keys()])].filter((id) => LESSON_KEY_RX.test(id));
          if (delta.length > 0) {
            const upserts = delta.map((lesson_id) => ({
              user_id: userId,
              lesson_id,
              completed: true as const,
              // A lesson that changed module keeps its day: the teacher sees no activity that did not happen.
              completed_at: toMove.get(lesson_id) ?? new Date().toISOString(),
              archived_at: null,
            }));
            const { error: upsertError } = await tracked(writes.current, client
              .from('progress')
              .upsert(upserts, { onConflict: 'user_id,lesson_id' })
              .abortSignal(controller.signal));
            if (upsertError) throw upsertError;
          }

          if (superseded()) return;
          // Re-read the cache: a lesson completed while the upsert was in
          // flight is already saved locally and must not be overwritten by
          // the snapshot taken before the request.
          const latest = loadProgress();
          // Same for a restart clicked meanwhile: the rows read above predate it.
          const restartedSince = restarts.current.slice(restartsAtStart);
          // And for a lesson done again meanwhile: its row was read as archived.
          const doneSince = Object.fromEntries(completions.current.slice(completionsAtStart).map((k) => [k, true]));
          const merged = mergeProgress({
            ...latest,
            restartPending: [...restartedSince, ...(latest.restartPending ?? [])],
            pendingLessons: { ...pendingAtStart, ...doneSince, ...latest.pendingLessons },
          }, remote);
          const settled = settleLessons(
            latest,
            Object.keys(local.pendingLessons ?? {}).filter((k) => !isRestarted(restartedSince, k)),
          );
          const mergedState: ProgressState = {
            ...settled,
            completedLessons: merged.completedLessons,
            archivedLessons: merged.archivedLessons,
          };
          saveProgress(mergedState);
          setProgress(mergedState);
          setSyncStatus('synced');
        } catch {
          if (superseded()) return;
          setSyncStatus('error');
        } finally {
          clearTimeout(abortTimer);
          clearTimeout(watchdog);
        }
      };

      // The callback must NOT be async: gotrue-js holds an internal lock while it
      // runs, and any awaited Supabase call inside deadlocks until a 5 s timeout
      // — visible as "Lock not released within 5000ms" in the console and a
      // multi-second delay on first profile sync. Defer async work with
      // setTimeout so it runs outside the lock scope.
      // https://supabase.com/docs/reference/javascript/auth-onauthstatechange
      const { data: { subscription } } = client.auth.onAuthStateChange((event, session) => {
        if (!session?.user) {
          // Sign-out or no session: abort any in-flight sync so it can't
          // write stale state after the user has logged out.
          activeController?.abort();
          activeController = null;
          activeUserId = null;
          setSyncStatus('local');

          // THI-186 security fix : if the cache was owned by an authenticated
          // user, clear it. Otherwise we'd render the previous user's progress
          // in guest mode AND, on the next sign-in by a different account,
          // upsert it into that account's remote table (cross-account data
          // contamination via mergeProgress + getDelta).
          //
          // Pure guest sessions (owner = GUEST_OWNER or null) are preserved so
          // a disconnected user keeps their local progress until they sign in.
          //
          // Triggers on:
          //   - SIGNED_OUT          : user explicitly signed out
          //   - INITIAL_SESSION (no user) where stored owner was an authenticated id
          //     → previously-authenticated session expired or cookies cleared.
          const storedOwner = getStoredOwner();
          if (storedOwner && storedOwner !== GUEST_OWNER) {
            clearProgressLocalCache();
            setProgress({ completedLessons: {} });
            setStoredOwner(GUEST_OWNER);
          }
          return;
        }

        // Only sync on initial load or explicit sign-in.
        // TOKEN_REFRESHED, USER_UPDATED, etc. must not re-trigger a full sync —
        // that would cause "sync..." to flash every ~50 min while the user is active.
        if (event !== 'INITIAL_SESSION' && event !== 'SIGNED_IN') return;

        const userId = session.user.id;

        // THI-186 security fix : if the cached owner is a *different* authenticated
        // user, we must clear before sync. Otherwise:
        //   - mergeProgress(user A's local, user B's remote) keeps A's lessons
        //     in the merged state shown to B (read leak)
        //   - getDelta returns A's lessons not in B's remote
        //   - upsert writes A's lessons into B's progress table (write leak)
        //
        // A previously-stored GUEST_OWNER state is intentionally kept and merged
        // into the signing-in user — this preserves the legitimate "complete a
        // few lessons as guest, then sign up" UX.
        const storedOwnerNow = getStoredOwner();
        if (
          storedOwnerNow &&
          storedOwnerNow !== GUEST_OWNER &&
          storedOwnerNow !== userId
        ) {
          clearProgressLocalCache();
          setProgress({ completedLessons: {} });
        }
        setStoredOwner(userId);

        setTimeout(() => {
          if (!cancelled) void syncWithRemote(userId);
        }, 0);
      });

      unsubscribe = () => subscription.unsubscribe();
      // If cancelled while the promise was resolving, clean up immediately.
      if (cancelled) { unsubscribe(); unsubscribe = null; }
    }).catch(() => {
      // Dynamic import failure (e.g. network error on chunk load) —
      // fall back to local-only mode so the app stays usable offline.
      if (!cancelled) setSyncStatus('local');
    });

    return () => {
      cancelled = true;
      activeController?.abort();
      unsubscribe?.();
    };
  }, []);

  // ── Complete a lesson + upsert to Supabase ─────────────────────────────────
  const completeLesson = useCallback((moduleId: string, lessonId: string) => {
    const key = `${moduleId}/${lessonId}`;
    const ownerAtClick = getStoredOwner();
    completions.current.push(key);
    setProgress((prev) => {
      if (prev.completedLessons[key]) return prev;
      const next = completeState(prev, key);
      saveProgress(next);

      // THI-186 security fix : ensure the owner marker is set so the next
      // session boundary check (sign-in / sign-out) can tell whether this
      // cache belongs to a guest or to a specific authenticated user.
      // If no owner is set yet, this means we are in a guest session.
      if (!getStoredOwner()) setStoredOwner(GUEST_OWNER);

      // Fire-and-forget upsert — supabaseLoader is already resolved by the time
      // a user completes a lesson (loads within ~200 ms of app mount).
      // The inner promises are RETURNED so the whole chain funnels into the
      // single `.catch` below: a rejected SDK chunk load, getSession, or upsert
      // must not surface as an unhandled rejection (THI-310). The lesson is
      // already persisted to localStorage above (saveProgress), so a remote
      // failure only downgrades the sync indicator — no data is lost, and the
      // next sync on auth change / reload reconciles.
      // Tracked from the click, not from the request: a restart clicked while
      // this one waits for an earlier restart must wait for it too.
      tracked(writes.current, restartJob.current
        .then(() => supabaseLoader)
        .then(({ supabase }) => {
          if (!supabase) return;
          return supabase.auth.getSession().then(({ data }) => {
            if (!data.session?.user) return;
            const userId = data.session.user.id;
            // Someone else signed in while this write was waiting: not their lesson.
            if (ownerAtClick && ownerAtClick !== GUEST_OWNER && ownerAtClick !== userId) return;
            // Promote the owner marker now that we know who is authenticated —
            // any future sign-out / account switch will correctly clear.
            setStoredOwner(userId);
            return supabase
              .from('progress')
              .upsert(
                { user_id: userId, lesson_id: key, completed: true as const, completed_at: new Date().toISOString(), archived_at: null },
                { onConflict: 'user_id,lesson_id' }
              )
              .then(({ error }) => {
                setSyncStatus(error ? 'error' : 'synced');
                if (error) return;
                setProgress((latest) => {
                  // A restart still to send would archive this lesson: keep it pending, to send again after.
                  if (isRestarted(latest.restartPending, key) || !latest.pendingLessons?.[key]) return latest;
                  const settled = settleLessons(latest, [key]);
                  saveProgress(settled);
                  return settled;
                });
              });
          });
        }))
        .catch(() => {
          setSyncStatus('error');
        });

      return next;
    });
  }, []);

  const isLessonCompleted = useCallback(
    (moduleId: string, lessonId: string) =>
      !!progress.completedLessons[`${moduleId}/${lessonId}`],
    [progress]
  );

  const earned = useMemo(() => earnedLessons(progress), [progress]);
  const isLessonEarned = useCallback(
    (moduleId: string, lessonId: string) => !!earned[`${moduleId}/${lessonId}`],
    [earned]
  );

  const isModuleCompleted = useCallback(
    (moduleId: string) => {
      const mod = currBundleRef.current?.curriculum.find((m) => m.id === moduleId);
      if (!mod) return false;
      return mod.lessons.every((l) => progress.completedLessons[`${moduleId}/${l.id}`]);
    },
    [progress]
  );

  const getModuleProgress = useCallback(
    (moduleId: string) => {
      const mod = currBundleRef.current?.curriculum.find((m) => m.id === moduleId);
      if (!mod) return { completed: 0, total: 0 };
      const completed = mod.lessons.filter(
        (l) => progress.completedLessons[`${moduleId}/${l.id}`]
      ).length;
      return { completed, total: mod.lessons.length };
    },
    [progress]
  );

  const startOver = useCallback((scope: string) => {
    // The owner marker stays: without it the next load would take the archive
    // for a legacy cache and drop it (applyLegacyOwnerMigrationIfNeeded), and
    // every module would lock again.
    const owner = getStoredOwner();
    if (!owner) setStoredOwner(GUEST_OWNER);
    const signedIn = !!owner && owner !== GUEST_OWNER;
    const restart: Restart = { scope, id: Math.max(Date.now(), (restarts.current[restarts.current.length - 1]?.id ?? 0) + 1) };
    restarts.current.push(restart);
    saveProgress(restartState(loadProgress(), signedIn, restart));
    setProgress((prev) => restartState(prev, signedIn, restart));
    if (!signedIn) return;

    const earlierWrites = [...writes.current];
    // One restart at a time: the lessons done next wait for the last one only.
    restartJob.current = restartJob.current
      .then(() => Promise.race([
        Promise.allSettled(earlierWrites),
        new Promise((resolve) => { setTimeout(resolve, 5_000); }),
      ]))
      .then(() => supabaseLoader)
      .then(async ({ supabase }) => {
        if (!supabase) return;
        const { data } = await supabase.auth.getSession();
        if (data.session?.user.id !== owner) return;
        // Bounded: the lessons done after the restart wait for this request.
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5_000);
        const { error } = await archiveRemoteProgress(supabase, owner, [restart])
          .abortSignal(controller.signal);
        clearTimeout(timer);
        if (error) throw error;
        setProgress((latest) => {
          const settled = settleRestarts(latest, [restart]);
          saveProgress(settled);
          return settled;
        });
        setSyncStatus('synced');
      })
      // Kept as `restartPending`: the next sync sends it again.
      .catch(() => setSyncStatus('error'));
  }, []);
  const resetProgress = useCallback(() => startOver(EVERY_MODULE), [startOver]);

  const totalCompleted = Object.values(progress.completedLessons).filter(Boolean).length;
  const totalLessons = currBundle?.curriculum.reduce((total, mod) => total + mod.lessons.length, 0) ?? 0;
  const overallProgress = totalLessons > 0 ? Math.round((totalCompleted / totalLessons) * 100) : 0;

  // Derive the module ID sets from lesson-level progress in a single pass:
  //  • completedModuleIds — ALL lessons done in the current run: what is shown as done.
  //  • earnedModuleIds    — ALL lessons done at least once, except those added
  //    later (isModuleEarned); satisfies downstream prerequisites, so neither
  //    « Recommencer à zéro » nor a new lesson locks anything again.
  //  • startedModuleIds   — ≥1 lesson done at least once; stays unlocked even if a prerequisite
  //    later drops below 100% (sticky access, THI-309) — prevents the retroactive
  //    re-lock when a new lesson is inserted into an early module. The strict gate
  //    (earnedModuleIds) still controls fresh unlocking of never-touched modules.
  const { completedModuleIds, earnedModuleIds, startedModuleIds } = useMemo(() => {
    const completed = new Set<string>();
    const everDone = new Set<string>();
    const started = new Set<string>();
    for (const mod of currBundle?.curriculum ?? []) {
      const keys = mod.lessons.map((l) => `${mod.id}/${l.id}`);
      if (keys.every((k) => progress.completedLessons[k])) completed.add(mod.id);
      if (isModuleEarned(mod, earned)) everDone.add(mod.id);
      if (keys.some((k) => earned[k])) started.add(mod.id);
    }
    return { completedModuleIds: completed, earnedModuleIds: everDone, startedModuleIds: started };
  }, [progress, earned, currBundle]);

  // Free access (opt-in, lib/freeAccess.ts) opens every module; progress is
  // recorded as usual. The guided path stays the default.
  const freeAccess = useFreeAccess();

  const isModUnlocked = useCallback(
    (moduleId: string) =>
      freeAccess ||
      (currBundle?.isModuleUnlocked(moduleId, earnedModuleIds, startedModuleIds) ?? true),
    [earnedModuleIds, startedModuleIds, currBundle, freeAccess],
  );

  const unlockTree = useMemo(() => {
    const tree = (currBundle?.getModuleUnlockTree(earnedModuleIds, startedModuleIds) ?? []).map((u) => ({
      ...u,
      completed: completedModuleIds.has(u.moduleId),
    }));
    return freeAccess
      ? tree.map((u) => ({ ...u, unlocked: true, missingPrerequisites: [], missingPrerequisiteLabels: [] }))
      : tree;
  }, [completedModuleIds, earnedModuleIds, startedModuleIds, currBundle, freeAccess]);

  return (
    <ProgressContext.Provider
      value={{
        progress,
        syncStatus,
        completeLesson,
        isLessonCompleted,
        isLessonEarned,
        isModuleCompleted,
        getModuleProgress,
        completedModuleIds,
        isModuleUnlocked: isModUnlocked,
        unlockTree,
        totalCompleted,
        totalLessons,
        overallProgress,
        resetProgress,
        resetModule: startOver,
      }}
    >
      {children}
    </ProgressContext.Provider>
  );
}

/**
 * @hook useProgress
 * @description Consumes the shared ProgressContext.
 * All components using this hook share the same state instance —
 * updates in LessonPage are immediately visible in Sidebar and Dashboard.
 */
export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress must be used inside <ProgressProvider>');
  return ctx;
}
