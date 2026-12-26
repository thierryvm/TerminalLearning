type Start = (...args: unknown[]) => Promise<unknown>;

/**
 * Pyodide 314 only warns in the console when its engine does not arrive or does
 * not start, and `loadPyodide` then waits for ever: the learner would too, until
 * the 90 seconds are over. This tells at once.
 */
export function watchWasm(wasm: object, failed: (error: unknown) => void): void {
  const starts = wasm as Record<string, Start | undefined>;
  for (const name of ['instantiate', 'instantiateStreaming']) {
    const start = starts[name];
    // Safari before 15 has no streaming.
    if (!start) continue;
    starts[name] = (...args) => {
      const started = start.apply(wasm, args);
      started.catch(failed);
      return started;
    };
  }
}
