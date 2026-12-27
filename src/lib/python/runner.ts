import { errorName } from '../failures/errorName';
import { PYTHON_LIMITS, type PythonRequest, type PythonResult, type PythonRun } from './types';

/** Written by scripts/build-python.mjs, from the version in package.json. */
export const PYTHON_WORKER_URL = `/python/${__PYODIDE_VERSION__}/worker.mjs`;

type Message = { type: 'ready' } | { type: 'failed'; why?: unknown } | { type: 'done'; run: PythonRun };
type MakeWorker = () => Pick<Worker, 'postMessage' | 'terminate' | 'onmessage' | 'onerror'>;

/** What broke, for the journal of failures (words in app/i18n/failures.ts). Ctrl+C is not a failure. */
export type PythonTrouble = 'load_failed' | 'load_timeout' | 'worker_refused' | 'crashed' | 'bad_answer' | 'too_slow' | 'not_resumed';
type Tell = (trouble: PythonTrouble, detail?: string) => void;

/** The message comes from where the learner's program ran: its shape is not a promise. */
const isRun = (run: unknown): run is PythonRun => {
  const r = run as PythonRun | null;
  const texts = (list: unknown) => Array.isArray(list) && list.every((t) => typeof t === 'string');
  return !!r && typeof r === 'object' && typeof r.status === 'number'
    && Array.isArray(r.chunks) && r.chunks.every((c) => !!c && (c.fd === 1 || c.fd === 2) && typeof c.text === 'string')
    && !!r.written && typeof r.written === 'object' && texts(Object.values(r.written))
    && texts(r.made) && texts(r.removed) && texts(r.binary);
};

/**
 * One Python at a time, loaded with the first program and kept for the next
 * ones. A program that lasts too long takes its worker with it.
 */
export function createPythonRunner(tell: Tell = () => {}, make: MakeWorker = () => new Worker(PYTHON_WORKER_URL, { type: 'module' })) {
  let worker: ReturnType<MakeWorker> | null = null;
  let ready = false;
  let settle: ((result: PythonResult) => void) | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const finish = (result: PythonResult, drop: boolean) => {
    clearTimeout(timer);
    if (drop) {
      worker?.terminate();
      worker = null;
      ready = false;
    }
    const done = settle;
    settle = null;
    done?.(result);
  };
  const watch = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      tell(ready ? 'too_slow' : 'load_timeout');
      finish({ failed: ready ? 'slow' : 'load' }, true);
    }, ready ? PYTHON_LIMITS.runMs : PYTHON_LIMITS.loadMs);
  };

  const start = () => {
    if (worker) return;
    worker = make();
    worker.onmessage = ({ data }: MessageEvent<Message>) => {
      if (data.type === 'ready') {
        ready = true;
        // The program was sent before Python was there: its time starts now.
        if (settle) watch();
      } else if (data.type === 'done' && isRun(data.run)) finish(data.run, false);
      else {
        if (data.type === 'done') tell('bad_answer');
        // The name comes from the worker too: its shape is checked again.
        else tell(ready ? 'crashed' : 'load_failed', typeof data.why === 'string' ? errorName({ name: data.why }) : '');
        finish({ failed: 'load' }, true);
      }
    };
    worker.onerror = () => {
      tell(ready ? 'crashed' : 'load_failed', 'WorkerError');
      finish({ failed: 'load' }, true);
    };
  };

  return {
    /** Python is in memory: the next program starts at once. */
    loaded: () => ready,
    run(request: PythonRequest): Promise<PythonResult> {
      return new Promise((resolve) => {
        settle = resolve;
        try {
          start();
          watch();
          worker!.postMessage(request);
        } catch (error) {
          tell('worker_refused', errorName(error));
          finish({ failed: 'load' }, true);
        }
      });
    },
    /** Ctrl+C, or the terminal goes away. */
    stop: () => finish({ failed: 'stopped' }, true),
  };
}
export type PythonRunner = ReturnType<typeof createPythonRunner>;
