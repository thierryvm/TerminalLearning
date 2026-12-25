import { useCallback, useEffect, useRef, useState } from 'react';
import image from '@/lib/machine/image.json';
import { isFromMachine, type ToMachine } from '@/lib/machine/messages';
import { OUTAGES, type OutageId } from '@/lib/machine/outages';

export const MACHINE_URL = `/vm/${image.version}/index.html`;
/** A check reads a few files: past this, the machine is stuck or its link was cut. */
const CHECK_MS = 60_000;

export type MachineStatus = 'loading' | 'preparing' | 'ready' | 'failed';

/** Drives the frame of the virtual machine: break it, then ask it whether it is repaired. */
export function useMachine(outage: OutageId, onLeave: () => void) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [status, setStatus] = useState<MachineStatus>('loading');
  const [percent, setPercent] = useState(0);
  const pending = useRef<{ id: number; done: (answer: string | null) => void } | null>(null);
  const asked = useRef(0);
  const leave = useRef(onLeave);
  useEffect(() => { leave.current = onLeave; }, [onLeave]);

  // The frame has no origin of its own (sandbox): `*` is the only target it can have. Nothing secret is sent.
  const post = useCallback((message: ToMachine) => frame.current?.contentWindow?.postMessage(message, '*'), []);

  useEffect(() => {
    const listen = ({ source, data }: MessageEvent<unknown>) => {
      if (!source || source !== frame.current?.contentWindow || !isFromMachine(data)) return;
      if (data.type === 'loaded') post({ type: 'start', script: OUTAGES[outage].setup });
      else if (data.type === 'progress') setPercent(data.total > 0 ? Math.min(100, Math.max(0, Math.round((data.loaded / data.total) * 100))) : 0);
      else if (data.type === 'leave') leave.current();
      else if (data.type !== 'answer') setStatus(data.type);
      else if (data.id === pending.current?.id) pending.current.done(data.text);
    };
    window.addEventListener('message', listen);
    return () => {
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
  return { frame, status, percent, check };
}
