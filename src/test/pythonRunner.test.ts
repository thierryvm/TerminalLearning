import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPythonRunner } from '@/lib/python/runner';
import { PYTHON_LIMITS, type PythonRequest, type PythonRun } from '@/lib/python/types';

const request = { source: 'print(1)' } as unknown as PythonRequest;
const answer = { status: 0 } as unknown as PythonRun;

class FakeWorker {
  onmessage: Worker['onmessage'] = null;
  onerror: Worker['onerror'] = null;
  sent: unknown[] = [];
  terminate = vi.fn();
  postMessage = (data: unknown) => { this.sent.push(data); };
  say(data: unknown) { this.onmessage?.call(this as unknown as Worker, { data } as MessageEvent); }
}

let workers: FakeWorker[];
const runner = () => createPythonRunner(() => {
  const made = new FakeWorker();
  workers.push(made);
  return made;
});
beforeEach(() => { workers = []; vi.useFakeTimers(); });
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
    expect(await createPythonRunner(() => { throw new Error('blocked'); }).run(request)).toEqual({ failed: 'load' });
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
});
