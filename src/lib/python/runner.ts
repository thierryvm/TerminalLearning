import { PYTHON_LIMITS, type PythonRequest, type PythonResult, type PythonRun } from './types';

/** Written by scripts/build-python.mjs, from the version in package.json. */
export const PYTHON_WORKER_URL = `/python/${__PYODIDE_VERSION__}/worker.mjs`;

type Message = { type: 'ready' } | { type: 'failed' } | { type: 'done'; run: PythonRun };
type MakeWorker = () => Pick<Worker, 'postMessage' | 'terminate' | 'onmessage' | 'onerror'>;

/**
 * One Python at a time, loaded with the first program and kept for the next
 * ones. A program that lasts too long takes its worker with it.
 */
export function createPythonRunner(make: MakeWorker = () => new Worker(PYTHON_WORKER_URL, { type: 'module' })) {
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
    timer = setTimeout(() => finish({ failed: ready ? 'slow' : 'load' }, true), ready ? PYTHON_LIMITS.runMs : PYTHON_LIMITS.loadMs);
  };

  const start = () => {
    if (worker) return;
    worker = make();
    worker.onmessage = ({ data }: MessageEvent<Message>) => {
      if (data.type === 'ready') {
        ready = true;
        // The program was sent before Python was there: its time starts now.
        if (settle) watch();
      } else if (data.type === 'done') finish(data.run, false);
      else finish({ failed: 'load' }, true);
    };
    worker.onerror = () => finish({ failed: 'load' }, true);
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
        } catch {
          finish({ failed: 'load' }, true);
        }
      });
    },
    /** Ctrl+C, or the terminal goes away. */
    stop: () => finish({ failed: 'stopped' }, true),
  };
}
export type PythonRunner = ReturnType<typeof createPythonRunner>;
