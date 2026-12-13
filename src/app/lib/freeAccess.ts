import { useSyncExternalStore } from 'react';

/**
 * Free access ("Je connais déjà les bases"): every module opens, whatever the
 * prerequisites. The guided path stays the default; this is an opt-in for
 * learners who already know the basics, and for teachers looking around.
 *
 * Progress is still recorded as usual: an exercise done in free access counts.
 * Stored on this device only (no account data), like the chosen environment.
 */
export const FREE_ACCESS_KEY = 'tl-free-access';

const listeners = new Set<() => void>();
/** Fallback when localStorage refuses the write. */
let memory: boolean | null = null;

function read(): boolean {
  try {
    return window.localStorage.getItem(FREE_ACCESS_KEY) === '1';
  } catch {
    return false; // storage blocked (private mode, policy): guided path
  }
}

export function setFreeAccess(enabled: boolean): void {
  try {
    if (enabled) window.localStorage.setItem(FREE_ACCESS_KEY, '1');
    else window.localStorage.removeItem(FREE_ACCESS_KEY);
  } catch {
    // storage blocked: the choice lasts until the page is reloaded
    memory = enabled;
  }
  listeners.forEach((l) => l());
}

function snapshot(): boolean {
  return memory ?? read();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === FREE_ACCESS_KEY) listener();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

/** Whether free access is on, kept in sync across components and tabs. */
export function useFreeAccess(): boolean {
  return useSyncExternalStore(subscribe, snapshot, () => false);
}
