/** What a worker shares with the pages of the site. */
export const STORAGE = ['indexedDB', 'caches', 'BroadcastChannel', 'cookieStore'] as const;
/** Every way out, and every way to get a fresh scope with all of the above. */
export const NETWORK = ['fetch', 'XMLHttpRequest', 'WebSocket', 'WebSocketStream', 'WebTransport', 'EventSource', 'importScripts', 'Worker', 'SharedWorker'] as const;

/** Takes these names away from `scope` for good: the object itself and the prototypes behind it. */
export function lockDown(scope: object, names: readonly string[]): void {
  for (const name of names) {
    for (let at: object | null = Object.getPrototypeOf(scope) as object | null; at && at !== Object.prototype; at = Object.getPrototypeOf(at) as object | null) {
      Reflect.deleteProperty(at, name);
    }
    Reflect.deleteProperty(scope, name);
    Object.defineProperty(scope, name, { value: undefined, writable: false, configurable: false });
  }
}
