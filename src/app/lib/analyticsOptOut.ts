import { useSyncExternalStore } from 'react';

/**
 * Opting out of the audience measurement (Vercel Analytics and Speed Insights),
 * from /privacy. Stored on this device only: an account setting would mean
 * sending who opted out. Error tracking (Sentry) is not concerned.
 */
export const ANALYTICS_OFF_KEY = 'tl-analytics-off';

const listeners = new Set<() => void>();

export function isAnalyticsOff(): boolean {
  try {
    return window.localStorage.getItem(ANALYTICS_OFF_KEY) === '1';
  } catch {
    return false; // storage blocked: the choice could not be saved either
  }
}

/** Saves the choice. False when the browser refuses to store it. */
export function setAnalyticsOff(off: boolean): boolean {
  try {
    if (off) window.localStorage.setItem(ANALYTICS_OFF_KEY, '1');
    else window.localStorage.removeItem(ANALYTICS_OFF_KEY);
  } catch {
    return false;
  }
  listeners.forEach((l) => l());
  return true;
}

/**
 * What Vercel receives for a visit: nothing from a device whose owner opted out, and never the id of a
 * certificate, which is a bearer link (migration 044), nor a `code` (sign-in return, class invitation) or the token of an email link.
 */
export function measured<E extends { url: string }>(event: E): E | null {
  if (isAnalyticsOff()) return null;
  const url = event.url.replace(/\/attestation\/[^/?#]+/, '/attestation/[id]').replace(/([?&#](?:code|signup|recovery)=)[^&#]+/g, '$1[code]');
  return { ...event, url };
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === ANALYTICS_OFF_KEY || e.key === null) listener();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

export function useAnalyticsOff(): boolean {
  return useSyncExternalStore(subscribe, isAnalyticsOff, () => false);
}
