import { useSyncExternalStore } from 'react';
import { findCareerPath, type CareerPath } from '../data/careerPaths';

/**
 * The career path a learner chose to follow ("Suivre ce parcours").
 *
 * Stored on this device; when signed in, also copied to the account
 * (user_metadata.career_path, see careerPathAccountSync.tsx) so every device
 * shows it, and cleared from the device at sign-out. It never unlocks a
 * module: it only adds a discreet reminder in the lessons of that path and a
 * "next key lesson" link.
 */
export const CAREER_PATH_KEY = 'tl-career-path';

const listeners = new Set<() => void>();
/** Fallback when localStorage refuses the write; undefined = not set in memory. */
let memory: string | null | undefined;

function read(): string | null {
  try {
    return window.localStorage.getItem(CAREER_PATH_KEY);
  } catch {
    return null; // storage blocked (private mode, policy): no path
  }
}

export function setCareerPath(slug: string | null): void {
  // Only a known slug is ever stored: the value is read back into links.
  const value = slug && findCareerPath(slug) ? slug : null;
  try {
    if (value) window.localStorage.setItem(CAREER_PATH_KEY, value);
    else window.localStorage.removeItem(CAREER_PATH_KEY);
    memory = undefined;
  } catch {
    // storage blocked: the choice lasts until the page is reloaded
    memory = value;
  }
  listeners.forEach((l) => l());
}

function snapshot(): string | null {
  return memory !== undefined ? memory : read();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    // key === null: another tab cleared the whole storage.
    if (e.key === CAREER_PATH_KEY || e.key === null) {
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

/** The followed path, or undefined. A stale or tampered value counts as none. */
export function useCareerPath(): CareerPath | undefined {
  const slug = useSyncExternalStore(subscribe, snapshot, () => null);
  return slug ? findCareerPath(slug) : undefined;
}

export interface KeyLesson {
  moduleId: string;
  lessonId: string;
  /** 1-based position of the module in the path. */
  step: number;
}

/** Every key lesson of a path, in path order. */
export function keyLessons(path: CareerPath): KeyLesson[] {
  return path.steps.flatMap((s, i) => s.lessons.map((lessonId) => ({ moduleId: s.moduleId, lessonId, step: i + 1 })));
}

/**
 * The next key lesson to do: the first one not completed, looking forward from
 * the current lesson first (after it if it is a key lesson, from its module's
 * step otherwise), then from the start of the path.
 */
export function nextKeyLesson(
  path: CareerPath,
  isDone: (moduleId: string, lessonId: string) => boolean,
  current?: { moduleId: string; lessonId: string },
): KeyLesson | undefined {
  const all = keyLessons(path);
  let start = 0;
  if (current) {
    const here = all.findIndex((k) => k.moduleId === current.moduleId && k.lessonId === current.lessonId);
    const step = path.steps.findIndex((s) => s.moduleId === current.moduleId) + 1;
    start = here >= 0 ? here + 1 : Math.max(0, all.findIndex((k) => k.step >= step));
  }
  const isOther = (k: KeyLesson) => !(current && k.moduleId === current.moduleId && k.lessonId === current.lessonId);
  const after = all.slice(start).find((k) => isOther(k) && !isDone(k.moduleId, k.lessonId));
  return after ?? all.find((k) => isOther(k) && !isDone(k.moduleId, k.lessonId));
}
