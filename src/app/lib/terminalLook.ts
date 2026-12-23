import { useSyncExternalStore } from 'react';
import { parseLook, type TerminalLook } from '../data/commands/lookShape';
import type { TerminalEnv } from '../data/commands/types';

/**
 * The terminal look a learner keeps from « Personnaliser son terminal » for the
 * other lessons: one per system, since a bash prompt means nothing to
 * PowerShell. « Terminal d'origine » takes it off without forgetting it.
 *
 * Stored on this device only, and forgotten at sign-out (AuthContext).
 */
export const LOOK_KEY = 'tl-terminal-look';

/** `on`: false while the learner prefers the original terminal of this system. */
type KeptLooks = Partial<Record<TerminalEnv, { on: boolean; look: TerminalLook }>>;

const NONE: KeptLooks = {};
const ENVS: TerminalEnv[] = ['linux', 'macos', 'windows'];
const listeners = new Set<() => void>();
/** Fallback when localStorage refuses the write; undefined = not set in memory. */
let memory: KeptLooks | undefined;
/** The last text read and what it holds: React needs the same object for the same text. */
let last: { raw: string | null; value: KeptLooks } = { raw: null, value: NONE };

function parse(raw: string | null): KeptLooks {
  if (!raw) return NONE;
  try {
    const stored = JSON.parse(raw) as Partial<Record<TerminalEnv, { on?: unknown; look?: unknown }>> | null;
    return Object.fromEntries(ENVS.flatMap((env) => {
      const look = parseLook(stored?.[env]?.look);
      return look ? [[env, { on: stored?.[env]?.on === true, look }]] : [];
    }));
  } catch {
    return NONE;
  }
}

function snapshot(): KeptLooks {
  if (memory) return memory;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(LOOK_KEY);
  } catch {
    // storage blocked (private mode, policy): the original terminal
  }
  if (raw !== last.raw) last = { raw, value: parse(raw) };
  return last.value;
}

function save(next: KeptLooks | null): void {
  try {
    if (next) window.localStorage.setItem(LOOK_KEY, JSON.stringify(next));
    else window.localStorage.removeItem(LOOK_KEY);
    memory = undefined;
  } catch {
    // storage blocked: the choice lasts until the page is reloaded
    memory = next ?? NONE;
  }
  listeners.forEach((l) => l());
}

export const keepLook = (env: TerminalEnv, look: TerminalLook): void => save({ ...snapshot(), [env]: { on: true, look } });
/** « Terminal d'origine » and « Mon look ». */
export function wearLook(env: TerminalEnv, on: boolean): void {
  const kept = snapshot()[env];
  if (kept) save({ ...snapshot(), [env]: { ...kept, on } });
}
export const forgetLooks = (): void => save(null);

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    // key === null: another tab cleared the whole storage.
    if (e.key === LOOK_KEY || e.key === null) {
      memory = undefined; // storage is the truth again
      listener();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

/** The look kept for this system, worn or not, in sync across components and tabs. */
export function useKeptLook(env: TerminalEnv): { look: TerminalLook | null; on: boolean } {
  const kept = useSyncExternalStore(subscribe, snapshot, () => NONE)[env];
  return { look: kept?.look ?? null, on: kept?.on ?? false };
}
