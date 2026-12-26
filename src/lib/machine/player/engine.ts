/**
 * The emulator, in a worker of its own. It runs what the learner types as root,
 * so it sits where there is nothing to take: no page, no WebRTC, no link that
 * would open a connection, in any browser. It only trades bytes with player.ts.
 */
import { V86 } from 'v86';

export type ToEngine =
  | { type: 'start'; base: string; state: ArrayBuffer }
  | { type: 'send'; port: 0 | 1; bytes: Uint8Array }
  /** Asleep while the tab or the page of the machine is hidden, or while the screen has not drawn what it holds. */
  | { type: 'hold'; why: 'hidden' | 'away' | 'full'; on: boolean };
export type FromEngine = { type: 'started' } | { type: 'failed' } | { type: 'bytes'; port: 0 | 1; bytes: Uint8Array };

const MEMORY = __MACHINE_MEMORY_MB__ * 1024 * 1024;
// No graphical screen: the terminal is on the serial port (an option missing from v86.d.ts).
const HEADLESS = { screen_dummy: true };
const tell = (message: FromEngine) => self.postMessage(message);
const fail = () => tell({ type: 'failed' });

let machine: V86 | null = null;
const holds = new Set<'hidden' | 'away' | 'full'>();
/** Null until v86 has started. */
let running: boolean | null = null;
let settling = false;

/** One order at a time: v86 takes a moment to stop, and the wish may have changed meanwhile. */
async function settle() {
  if (!machine || settling || running === null) return;
  settling = true;
  while (running !== (holds.size === 0)) {
    running = !running;
    await (running ? machine.run() : machine.stop());
  }
  settling = false;
}

/** v86 gives one byte at a time: those of one turn leave together. */
function outlet(port: 0 | 1) {
  let bytes: number[] = [];
  return (byte: number) => {
    if (bytes.length === 0) {
      queueMicrotask(() => {
        tell({ type: 'bytes', port, bytes: Uint8Array.from(bytes) });
        bytes = [];
      });
    }
    bytes.push(byte);
  };
}

function start(base: string, state: ArrayBuffer) {
  const at = (file: string) => new URL(file, base).href;
  machine = new V86({
    wasm_path: at('v86.wasm'),
    bios: { url: at('seabios.bin') },
    vga_bios: { url: at('vgabios.bin') },
    memory_size: MEMORY,
    vga_memory_size: 2 * 1024 * 1024,
    ...HEADLESS,
    disable_speaker: true,
    uart1: true,
    autostart: true,
    initial_state: { buffer: state },
    filesystem: { basefs: at('fs.json'), baseurl: at('flat/') },
  });
  machine.add_listener('serial0-output-byte', outlet(0));
  machine.add_listener('serial1-output-byte', outlet(1));
  machine.add_listener('emulator-started', () => {
    if (running !== null) return;
    running = true;
    tell({ type: 'started' });
    void settle();
  });
}

self.addEventListener('message', ({ data }: MessageEvent<ToEngine>) => {
  if (data.type === 'start' && !machine) start(data.base, data.state);
  else if (data.type === 'send') machine?.serial_send_bytes(data.port, data.bytes);
  else if (data.type === 'hold') {
    if (data.on) holds.add(data.why);
    else holds.delete(data.why);
    void settle();
  }
});
self.addEventListener('unhandledrejection', fail);
// v86 asks again after a 5xx, but only logs a 4xx, and the command that reads it hangs for good.
const { send: request } = XMLHttpRequest.prototype;
XMLHttpRequest.prototype.send = function (body) {
  this.addEventListener('load', () => { if (this.status >= 400 && this.status < 500) fail(); });
  request.call(this, body);
};
