/**
 * The saved machine, 29 MB. Read by the page and handed over: the frame has no
 * origin, so the browser would download it again at each start.
 *
 * On a slow connection the flow can stop without an error. It is then asked
 * again from the last byte received, also after a click on "Try again".
 */
import image from '@/lib/machine/image.json';

export const FOLDER = `/vm/${image.version}`;
/** No byte for so long: the flow is dead. */
export const STALL_MS = 15_000;
/** In a row, without a single byte in between. */
const TRIES = 4;
/** The firewall answers so past 40 downloads in 10 minutes from one address (docs/vercel-firewall.md). */
const LIMITED = [429, 403];
export class TooManyDownloads extends Error {}
/** An answer that asking again will not change. */
class Refused extends Error {}

interface Received { parts: Uint8Array<ArrayBuffer>[]; size: number }
/** What an interrupted download left. One download at a time owns it. */
let left: Received | null = null;

/** Waits, or less if the learner leaves. */
const pause = (ms: number, signal: AbortSignal) => new Promise<void>((resolve) => {
  const over = () => {
    clearTimeout(timer);
    signal.removeEventListener('abort', over);
    resolve();
  };
  const timer = setTimeout(over, ms);
  signal.addEventListener('abort', over);
});

/** Reads up to the end, or throws: refused, cut, silent for too long, or left by the learner. */
async function readOn(received: Received, signal: AbortSignal, onSize: () => void) {
  const attempt = new AbortController();
  const stop = () => attempt.abort();
  signal.addEventListener('abort', stop);
  let timer = setTimeout(stop, STALL_MS);
  try {
    const response = await fetch(`${FOLDER}/state.bin.zst`, {
      signal: attempt.signal,
      headers: received.size ? { Range: `bytes=${received.size}-` } : {},
    });
    if (LIMITED.includes(response.status)) throw new TooManyDownloads();
    if (response.status >= 400 && response.status < 500) throw new Refused(`HTTP ${response.status}`);
    if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`);
    // The whole file instead of the rest: from the start again.
    if (response.status !== 206) Object.assign(received, { parts: [], size: 0 });
    for (const reader = response.body.getReader(); ;) {
      const { done, value } = await reader.read();
      if (done) return;
      clearTimeout(timer);
      timer = setTimeout(stop, STALL_MS);
      received.parts.push(value);
      received.size += value.length;
      onSize();
    }
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', stop);
  }
}

export async function readState(signal: AbortSignal, onPercent: (percent: number) => void): Promise<ArrayBuffer> {
  const received = left ?? { parts: [], size: 0 };
  left = null;
  const tell = () => onPercent(Math.min(100, Math.round((received.size / image.stateBytes) * 100)));
  if (received.size) tell();
  for (let tries = 1; ; tries += 1) {
    const before = received.size;
    try {
      await readOn(received, signal, tell);
      return await new Blob(received.parts).arrayBuffer();
    } catch (error) {
      if (received.size > before) tries = 0;
      const over = signal.aborted || error instanceof TooManyDownloads || error instanceof Refused || tries >= TRIES;
      if (!over) {
        // A connection that comes back needs a moment.
        await pause(1000 * (tries + 1), signal);
        if (!signal.aborted) continue;
      }
      // Refused: what was received may be of no use.
      if (received.size && !(error instanceof Refused)) left = received;
      throw error;
    }
  }
}
