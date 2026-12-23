/**
 * The Python of the terminal: a worker of its own, served from /python/ with a
 * policy of its own (vercel.json): it is the only place of the site allowed to
 * compile WebAssembly, and it can only fetch from this site. No page, no
 * cookie-less secret, no storage key is within its reach.
 * Bundled by scripts/build-python.mjs, next to the files of Pyodide.
 */
import { loadPyodide } from 'pyodide';
import { execute, prepare, type Interpreter } from './execute';
import type { PythonRequest } from './types';

const post = (message: unknown) => (self as unknown as { postMessage(m: unknown): void }).postMessage(message);

const ready = loadPyodide({ indexURL: new URL('.', self.location.href).href }).then((python) => {
  const interpreter = python as unknown as Interpreter;
  prepare(interpreter);
  post({ type: 'ready' });
  return interpreter;
});
ready.catch(() => post({ type: 'failed' }));

self.addEventListener('message', (event: MessageEvent<PythonRequest>) => {
  void ready.then((python) => {
    try {
      post({ type: 'done', run: execute(python, event.data) });
    } catch {
      // The interpreter itself gave up (out of memory): the page starts a new one.
      post({ type: 'failed' });
    }
  }, () => undefined);
});
