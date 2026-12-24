import type { PythonRequest, PythonResult } from './types';

/**
 * Runs Python at once. The page has none (it runs in a worker, usePython.ts) and
 * neither has the server: only the tests set one, which reads recorded runs of
 * the real Python (src/test/python.test.ts).
 */
export const pythonNow: { run: ((request: PythonRequest) => PythonResult) | null } = { run: null };
