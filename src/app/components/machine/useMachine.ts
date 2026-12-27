import { useCallback, useEffect, useRef, useState } from 'react';
import { errorName } from '@/lib/failures/errorName';
import { reportFailure } from '@/lib/failures/report';
import type { Locale } from '@/app/i18n/locale';
import { isFromMachine, type ToMachine } from '@/lib/machine/messages';
import { ENGLISH_MANUALS, OUTAGES, QUIET, type OutageId } from '@/lib/machine/outages';
import { FOLDER, readState, TooManyDownloads } from './download';

export const MACHINE_URL = `${FOLDER}/index.html`;
/** The frame is small and comes first, alone on the line: past this, it could not be loaded. */
const FRAME_MS = 60_000;
/** Past this, the page says that the connection is slow. */
const SLOW_MS = 15_000;
/** From the end of the download to the first prompt: 10 s on a slow computer. */
const START_MS = 90_000;
/** A check reads a few files: past this, the machine is stuck or its link was cut. */
const CHECK_MS = 60_000;

export type MachineStatus = 'loading' | 'preparing' | 'ready' | 'failed';
/** What went wrong, for the learner to know what to do. */
export type MachineFailure = 'download' | 'busy' | 'start' | 'stopped';
/** In the journal of failures (/app/admin). A limit reached is no failure of ours. */
const KIND = { download: 'load_failed', start: 'start_failed', stopped: 'crashed' } as const;

/** Drives the frame of the virtual machine: break it, then ask it whether it is repaired. */
export function useMachine(outage: OutageId, variant: number, locale: Locale, onLeave: () => void) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [status, setStatus] = useState<MachineStatus>('loading');
  const [failure, setFailure] = useState<MachineFailure>('start');
  const [percent, setPercent] = useState(0);
  const [slow, setSlow] = useState(false);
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
    let reached: Exclude<MachineFailure, 'busy'> = 'download';
    const fail = (error?: unknown, kind: string = KIND[reached]) => {
      if (download.signal.aborted) return;
      const busy = error instanceof TooManyDownloads;
      if (!busy) reportFailure('machine', kind, errorName(error));
      setFailure(busy ? 'busy' : reached);
      setStatus('failed');
    };
    const late = () => fail(undefined, 'load_timeout');
    let silent = setTimeout(late, FRAME_MS);
    const slowly = setTimeout(() => setSlow(true), SLOW_MS);
    let started = false;
    // After the frame: together, the 29 MB took the whole line, and a frame that came
    // later than 30 s passed for a failed download (seen by Thierry, 26/12/2026).
    const begin = async () => {
      try {
        const bytes = await readState(download.signal, setPercent);
        if (download.signal.aborted) return;
        reached = 'start';
        silent = setTimeout(late, FRAME_MS);
        post({ type: 'start', script: QUIET + (locale === 'en' ? ENGLISH_MANUALS : '') + OUTAGES[outage].setups[variant], state: bytes }, [bytes]);
      } catch (error) {
        fail(error);
      }
    };
    const listen = ({ source, data }: MessageEvent<unknown>) => {
      if (!source || source !== frame.current?.contentWindow || !isFromMachine(data)) return;
      if (data.type === 'loaded') {
        // The frame was loaded again: its machine is lost, and the saved one was given away.
        if (started) return fail();
        started = true;
        clearTimeout(silent);
        void begin();
      } else if (data.type === 'leave') {
        if (document.activeElement === frame.current) leave.current();
      }
      else if (data.type === 'preparing') {
        // Said once: a machine that is awake does not go back, nor take the keyboard again.
        if (reached === 'stopped') return;
        clearTimeout(silent);
        setStatus('preparing');
        silent = setTimeout(late, START_MS);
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
      clearTimeout(slowly);
      window.removeEventListener('message', listen);
      pending.current?.done(null);
    };
  }, [outage, variant, locale, post]);

  /** One word (outages.ts), or null when the machine stays silent. */
  const check = useCallback(() => {
    asked.current += 1;
    const id = asked.current;
    return new Promise<string | null>((resolve) => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      // In another tab the browser stops the machine: that time does not count.
      const count = () => {
        clearTimeout(timer);
        if (document.hidden) return;
        timer = setTimeout(() => {
          reportFailure('machine', 'check_failed');
          finish(null);
        }, CHECK_MS);
      };
      const finish = (answer: string | null) => {
        clearTimeout(timer);
        document.removeEventListener('visibilitychange', count);
        pending.current = null;
        resolve(answer);
      };
      pending.current = { id, done: finish };
      document.addEventListener('visibilitychange', count);
      count();
      post({ type: 'run', id, script: OUTAGES[outage].check });
    });
  }, [outage, post]);

  const sleep = useCallback((on: boolean) => { post({ type: 'sleep', on }); }, [post]);

  // Awake: the learner can type at once.
  useEffect(() => { if (status === 'ready') frame.current?.focus(); }, [status]);
  return { frame, status, failure, percent, slow, check, sleep };
}
