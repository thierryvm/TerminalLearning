import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPythonRunner } from '@/lib/python/runner';
import { lockDown } from '@/lib/python/lockDown';
import { watchWasm } from '@/lib/python/watchWasm';
import { PYTHON_LIMITS, type PythonRequest, type PythonRun } from '@/lib/python/types';

const request = { source: 'print(1)' } as unknown as PythonRequest;
const answer: PythonRun = { chunks: [{ fd: 1, text: '1\n' }], status: 0, written: {}, made: [], removed: [], binary: [] };

class FakeWorker {
  onmessage: Worker['onmessage'] = null;
  onerror: Worker['onerror'] = null;
  sent: unknown[] = [];
  terminate = vi.fn();
  postMessage = (data: unknown) => { this.sent.push(data); };
  say(data: unknown) { this.onmessage?.call(this as unknown as Worker, { data } as MessageEvent); }
}

let workers: FakeWorker[];
const told = vi.fn();
const runner = () => createPythonRunner(told, () => {
  const made = new FakeWorker();
  workers.push(made);
  return made;
});
beforeEach(() => { workers = []; told.mockClear(); vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

describe('createPythonRunner', () => {
  it('loads nothing before the first program, and loads Python once', async () => {
    const python = runner();
    expect(workers).toHaveLength(0);
    const first = python.run(request);
    workers[0].say({ type: 'ready' });
    workers[0].say({ type: 'done', run: answer });
    expect(await first).toBe(answer);
    const second = python.run(request);
    workers[0].say({ type: 'done', run: answer });
    expect(await second).toBe(answer);
    expect(workers).toHaveLength(1);
    expect(workers[0].sent).toHaveLength(2);
  });

  it('stops an endless program, counted from the moment Python is there', async () => {
    const python = runner();
    const run = python.run(request);
    vi.advanceTimersByTime(PYTHON_LIMITS.loadMs - 1);
    workers[0].say({ type: 'ready' });
    vi.advanceTimersByTime(PYTHON_LIMITS.runMs - 1);
    expect(workers[0].terminate).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(await run).toEqual({ failed: 'slow' });
    expect(workers[0].terminate).toHaveBeenCalled();
    // The next program gets a new Python.
    void python.run(request);
    expect(workers).toHaveLength(2);
    expect(python.loaded()).toBe(false);
  });

  it('says that Python did not load: too long, refused, or no Worker at all', async () => {
    const late = runner().run(request);
    vi.advanceTimersByTime(PYTHON_LIMITS.loadMs);
    expect(await late).toEqual({ failed: 'load' });
    const refused = runner().run(request);
    workers[1].onerror?.call(workers[1] as unknown as Worker, {} as ErrorEvent);
    expect(await refused).toEqual({ failed: 'load' });
    expect(await createPythonRunner(told, () => { throw new Error('blocked'); }).run(request)).toEqual({ failed: 'load' });
  });

  it('stops on Ctrl+C, and does nothing when nothing runs', async () => {
    const python = runner();
    python.stop();
    const run = python.run(request);
    workers[0].say({ type: 'ready' });
    python.stop();
    expect(await run).toEqual({ failed: 'stopped' });
    expect(workers[0].terminate).toHaveBeenCalled();
  });

  it('refuses an answer of another shape: the program could have written it', async () => {
    const python = runner();
    for (const run of [null, {}, { ...answer, chunks: [{ fd: 1, text: 2 }] }, { ...answer, written: { '/a': 1 } }, { ...answer, made: 'x' }]) {
      const asked = python.run(request);
      workers[workers.length - 1].say({ type: 'done', run });
      expect(await asked).toEqual({ failed: 'load' });
    }
  });
});

describe('what the journal of failures is told', () => {
  it('names each failure once, and says nothing of a good run or of Ctrl+C', async () => {
    const python = runner();
    const good = python.run(request);
    workers[0].say({ type: 'ready' });
    workers[0].say({ type: 'done', run: answer });
    await good;
    const stopped = python.run(request);
    python.stop();
    await stopped;
    expect(told).not.toHaveBeenCalled();

    const late = python.run(request);
    vi.advanceTimersByTime(PYTHON_LIMITS.loadMs);
    await late;
    const unloaded = python.run(request);
    workers[2].say({ type: 'failed', why: 'TypeError' });
    await unloaded;
    const crash = python.run(request);
    workers[3].say({ type: 'ready' });
    workers[3].say({ type: 'failed', why: 'what the learner typed' });
    await crash;
    const wrong = python.run(request);
    workers[4].say({ type: 'done', run: null });
    await wrong;
    const endless = python.run(request);
    workers[5].say({ type: 'ready' });
    vi.advanceTimersByTime(PYTHON_LIMITS.runMs);
    await endless;
    const broken = python.run(request);
    workers[6].onerror?.call(workers[6] as unknown as Worker, {} as ErrorEvent);
    await broken;
    await createPythonRunner(told, () => { throw new DOMException('no', 'SecurityError'); }).run(request);
    expect(told.mock.calls.map(([kind, detail]) => [kind, detail ?? ''])).toEqual([
      ['load_timeout', ''], ['load_failed', 'TypeError'], ['crashed', 'other'], ['bad_answer', ''], ['too_slow', ''],
      ['load_failed', 'WorkerError'], ['worker_refused', 'SecurityError'],
    ]);
  });
});

describe('watchWasm', () => {
  it('tells that the engine did not start, and changes nothing else', async () => {
    const failed = vi.fn();
    const lost = new TypeError('Failed to fetch');
    const wasm = { instantiate: vi.fn().mockResolvedValue('engine'), instantiateStreaming: vi.fn().mockRejectedValue(lost) };
    watchWasm(wasm, failed);
    expect(await wasm.instantiate('bytes', 'imports')).toBe('engine');
    expect(failed).not.toHaveBeenCalled();
    await expect(wasm.instantiateStreaming()).rejects.toBe(lost);
    expect(failed).toHaveBeenCalledExactlyOnceWith(lost);
    expect(() => watchWasm({}, failed)).not.toThrow();
  });
});

describe('lockDown', () => {
  it('takes a name away from the scope and from what is behind it, for good', () => {
    class Global { fetch() { return 'page'; } }
    class Scope extends Global {}
    const scope = new Scope() as Global & Record<string, unknown>;
    scope.indexedDB = {};
    lockDown(scope, ['fetch', 'indexedDB', 'caches']);
    expect([scope.fetch, scope.indexedDB, scope.caches]).toEqual([undefined, undefined, undefined]);
    expect('fetch' in Global.prototype).toBe(false);
    expect(() => { scope.indexedDB = {}; }).toThrow(TypeError);
    expect(Reflect.deleteProperty(scope, 'fetch')).toBe(false);
  });
});
