/** Far above any text of a lesson, far below what the memory of the worker holds. */
export const MAX_WORKER_TEXT = 4_000_000;

/**
 * The replay worker cuts and searches texts up to this size only; beyond, the
 * replay answers `{ ok: false }`. For the worker alone: a page keeps the usual functions.
 */
export function boundTextTools(target: object = String.prototype): void {
  for (const name of ['split', 'match', 'matchAll', 'replace', 'replaceAll']) {
    const original = Reflect.get(target, name) as (...args: unknown[]) => unknown;
    Reflect.defineProperty(target, name, {
      configurable: true,
      writable: true,
      value(this: string, ...args: unknown[]) {
        if (this.length > MAX_WORKER_TEXT) throw new RangeError('Text too long');
        return original.apply(this, args);
      },
    });
  }
}
