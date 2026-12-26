/**
 * The Python of the terminal: a worker of its own, served from /python/ with a
 * policy of its own (vercel.json): it is the only place of the site allowed to
 * compile WebAssembly, and it can only fetch from this site. It has no page.
 * What a worker shares with the site (IndexedDB, where the tutor's encrypted
 * keys are, and requests that carry cookies) is taken away: `lockDown`.
 * Bundled by scripts/build-python.mjs, next to the files of Pyodide.
 */
import { loadPyodide } from 'pyodide';
import { execute, prepare, type Interpreter } from './execute';
import { lockDown, NETWORK, STORAGE } from './lockDown';
import type { PythonRequest } from './types';
import { watchWasm } from './watchWasm';
import { errorName } from '../failures/errorName';

const post = (message: unknown) => (self as unknown as { postMessage(m: unknown): void }).postMessage(message);

// Before Pyodide: it keeps a hold on some of them. After it: it needs `fetch` to load.
lockDown(self, STORAGE);
const failed = (error: unknown) => post({ type: 'failed', why: errorName(error) });
watchWasm(WebAssembly, failed);
const ready = loadPyodide({ indexURL: new URL('.', self.location.href).href }).then((python) => {
  const interpreter = python as unknown as Interpreter;
  prepare(interpreter);
  lockDown(self, NETWORK);
  post({ type: 'ready' });
  return interpreter;
});
ready.catch(failed);

self.addEventListener('message', (event: MessageEvent<PythonRequest>) => {
  void ready.then((python) => {
    try {
      post({ type: 'done', run: execute(python, event.data) });
    } catch (error) {
      // The interpreter itself gave up (out of memory): the page starts a new one.
      failed(error);
    }
  }, () => undefined);
});
