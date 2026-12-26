import { useCallback, useEffect, useRef, useState } from 'react';
import image from '@/lib/machine/image.json';
import { isFromMachine, type ToMachine } from '@/lib/machine/messages';
import { OUTAGES, type OutageId } from '@/lib/machine/outages';

const FOLDER = `/vm/${image.version}`;
export const MACHINE_URL = `${FOLDER}/index.html`;
/** The frame answers at once: past this, it could not be loaded. */
const FRAME_MS = 30_000;
/** From the end of the download to the first prompt: 10 s on a slow computer. */
const START_MS = 90_000;
/** A check reads a few files: past this, the machine is stuck or its link was cut. */
const CHECK_MS = 60_000;

export type MachineStatus = 'loading' | 'preparing' | 'ready' | 'failed';
/** What went wrong, for the learner to know what to do. */
export type MachineFailure = 'download' | 'start' | 'stopped';

/**
 * The saved machine, 28 MB. Read here and handed over: the frame has no origin,
 * so the browser would download it again at each start.
 */
async function readState(signal: AbortSignal, onPercent: (percent: number) => void): Promise<ArrayBuffer> {
  const response = await fetch(`${FOLDER}/state.bin.zst`, { signal });
  if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`);
  const parts: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  for (const reader = response.body.getReader(); ;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    size += value.length;
    onPercent(Math.min(100, Math.round((size / image.stateBytes) * 100)));
  }
  return new Blob(parts).arrayBuffer();
}

/** Drives the frame of the virtual machine: break it, then ask it whether it is repaired. */
export function useMachine(outage: OutageId, onLeave: () => void) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [status, setStatus] = useState<MachineStatus>('loading');
  const [failure, setFailure] = useState<MachineFailure>('start');
  const [percent, setPercent] = useState(0);
  const pending = useRef<{ id: number; done: (answer: string | null) => void } | null>(null);
  const asked = useRef(0);
  const leave = useRef(onLeave);
  useEffect(() => { leave.current = onLeave; }, [onLeave]);

  // The frame has no origin of its own (sandbox): `*` is the only target it can have. Nothing secret is sent.
  const post = useCallback(
    (message: ToMachine, transfer: Transferable[] = []) => frame.current?.contentWindow?.postMessage(message, '*', transfer),
    [],
  );

  useEffect(() => {
    const download = new AbortController();
    let reached: MachineFailure = 'download';
    const fail = () => {
      if (download.signal.aborted) return;
      setFailure(reached);
      setStatus('failed');
    };
    const state = readState(download.signal, setPercent);
    state.then(() => { if (reached === 'download') reached = 'start'; }, fail);
    let silent = setTimeout(fail, FRAME_MS);
    let started = false;
    const listen = ({ source, data }: MessageEvent<unknown>) => {
      if (!source || source !== frame.current?.contentWindow || !isFromMachine(data)) return;
      if (data.type === 'loaded') {
        clearTimeout(silent);
        // The frame was loaded again: its machine is lost, and the saved one was given away.
        if (started) return fail();
        started = true;
        // A failed download is already told by `fail`.
        void state.then((bytes) => post({ type: 'start', script: OUTAGES[outage].setup, state: bytes }, [bytes]), () => undefined);
      } else if (data.type === 'leave') {
        if (document.activeElement === frame.current) leave.current();
      }
      else if (data.type === 'preparing') {
        // Said once: a machine that is awake does not go back, nor take the keyboard again.
        if (reached === 'stopped') return;
        clearTimeout(silent);
        setStatus('preparing');
        silent = setTimeout(fail, START_MS);
      } else if (data.type !== 'answer') {
        clearTimeout(silent);
        if (data.type === 'failed') return fail();
        reached = 'stopped';
        setStatus(data.type);
      } else if (data.id === pending.current?.id) pending.current.done(data.text);
    };
    window.addEventListener('message', listen);
    return () => {
      download.abort();
      clearTimeout(silent);
      window.removeEventListener('message', listen);
      pending.current?.done(null);
    };
  }, [outage, post]);

  /** One word (outages.ts), or null when the machine stays silent. */
  const check = useCallback(() => {
    asked.current += 1;
    const id = asked.current;
    return new Promise<string | null>((resolve) => {
      const timer = setTimeout(() => finish(null), CHECK_MS);
      const finish = (answer: string | null) => {
        clearTimeout(timer);
        pending.current = null;
        resolve(answer);
      };
      pending.current = { id, done: finish };
      post({ type: 'run', id, script: OUTAGES[outage].check });
    });
  }, [outage, post]);

  // Awake: the learner can type at once.
  useEffect(() => { if (status === 'ready') frame.current?.focus(); }, [status]);
  return { frame, status, failure, percent, check };
}
