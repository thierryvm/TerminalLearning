import { PYTHON_DRIVER } from './driver';
import { PYTHON_LIMITS, type PythonRequest, type PythonRun } from './types';

/** The part of Pyodide used here. */
export interface Interpreter {
  runPython(code: string): unknown;
  globals: { get(name: string): ((raw: string) => string) | undefined };
  unregisterJsModule(name: string): void;
}

/** Loads the driver once, and takes away the way from Python to the browser (`import js`). */
export function prepare(python: Interpreter): void {
  python.runPython(PYTHON_DRIVER);
  for (const name of ['js', 'pyodide_js']) python.unregisterJsModule(name);
  // The driver drops what is left of them in sys.modules with the first program.
}

export function execute(python: Interpreter, request: PythonRequest): PythonRun {
  const run = python.globals.get('_run');
  if (!run) throw new Error('Python driver missing');
  return JSON.parse(run(JSON.stringify({ ...request, limit: PYTHON_LIMITS.output, filesLimit: PYTHON_LIMITS.files }))) as PythonRun;
}
