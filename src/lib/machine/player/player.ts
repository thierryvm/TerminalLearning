/**
 * The virtual machine of /app/machine: a real Debian in v86, and its screen.
 *
 * Runs in a frame of its own (`sandbox="allow-scripts"`, own policy in
 * vercel.json): no access to the site's storage, cookies or pages, and no web
 * request outside this site (WebRTC is not covered by a policy). The page and the frame only exchange the messages
 * of src/lib/machine/messages.ts. Bundled by scripts/build-machine.mjs.
 */
import { FitAddon } from '@xterm/addon-fit';
import { Terminal } from '@xterm/xterm';
import { V86 } from 'v86';
import type { FromMachine, ToMachine } from '../messages';
import { createAnswerReader, encodeRequest } from './serial';
import { setUpTouch } from './touch';

const MEMORY = __MACHINE_MEMORY_MB__ * 1024 * 1024;
// No graphical screen: the terminal is on the serial port (an option missing from v86.d.ts).
const HEADLESS = { screen_dummy: true };
// Opened outside our page (its address typed by hand), it stays an empty screen.
const page = window.parent;
const tell = (message: FromMachine) => page.postMessage(message, '*');

const term = new Terminal({
  cursorBlink: true,
  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
  fontSize: 14,
  screenReaderMode: true,
  scrollback: 2000,
  theme: { background: '#0d1117', foreground: '#e6edf3', cursor: '#34d399', selectionBackground: '#1f6feb80' },
});
const fit = new FitAddon();
term.loadAddon(fit);
term.open(document.getElementById('screen')!);
fit.fit();
// Scroll, insert, delete, repeat, tab: xterm obeys a count up to 2^31, one by one, and freezes the tab.
for (const final of 'LMSTbIZ') term.parser.registerCsiHandler({ final }, ([count]) => Number(count) > 9999);

let machine: V86 | null = null;
const waiting = new Map<string, (text: string) => void>();
let count = 0;

const send = (port: 0 | 1, bytes: Uint8Array) => machine?.serial_send_bytes(port, bytes);
const run = (script: string) =>
  new Promise<string>((resolve) => {
    count += 1;
    const id = `r${count}`;
    waiting.set(id, resolve);
    send(1, encodeRequest(id, script));
  });
const size = () => `stty -F /dev/ttyS0 rows ${term.rows} cols ${term.cols}`;
const clock = () => `date -s @${Math.floor(Date.now() / 1000)} >/dev/null`;

async function start(script: string, state: ArrayBuffer) {
  let shown = false;
  tell({ type: 'preparing' });
  const v86 = new V86({
    wasm_path: 'v86.wasm',
    bios: { url: 'seabios.bin' },
    vga_bios: { url: 'vgabios.bin' },
    memory_size: MEMORY,
    vga_memory_size: 2 * 1024 * 1024,
    ...HEADLESS,
    disable_speaker: true,
    uart1: true,
    autostart: true,
    initial_state: { buffer: state },
    filesystem: { basefs: 'fs.json', baseurl: 'flat/' },
  });
  machine = v86;
  v86.add_listener('serial0-output-byte', (byte) => {
    if (shown) term.write(Uint8Array.of(byte));
  });
  const read = createAnswerReader((id, text) => {
    waiting.get(id)?.(text);
    waiting.delete(id);
  });
  v86.add_listener('serial1-output-byte', read);
  await new Promise<void>((resolve) => v86.add_listener('emulator-started', () => resolve()));
  await run(`${clock()}\n${size()}\n${script}`);
  shown = true;
  // Ctrl+L: the shell draws a clean screen and its prompt.
  send(0, Uint8Array.of(12));
  tell({ type: 'ready' });

  term.onData((text) => send(0, new TextEncoder().encode(text)));
  term.onResize(() => void run(size()));
  new ResizeObserver(() => fit.fit()).observe(document.body);
  // A hidden tab must not keep the processor busy.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) void v86.stop();
    else void Promise.resolve(v86.run()).then(() => run(clock()));
  });
}

// Shift+Tab gives the keyboard back to the page: a terminal keeps every other key.
term.attachCustomKeyEventHandler((event) => {
  if (event.key !== 'Tab' || !event.shiftKey) return true;
  event.preventDefault();
  if (event.type === 'keydown') tell({ type: 'leave' });
  return false;
});

window.addEventListener('message', ({ source, data }: MessageEvent<ToMachine>) => {
  if (source !== page || page === window) return;
  if (data.type === 'start' && !machine) start(data.script, data.state).catch(fail);
  else if (data.type === 'run' && machine) void run(data.script).then((text) => tell({ type: 'answer', id: data.id, text }));
});
setUpTouch(term);
const fail = () => tell({ type: 'failed' });
window.addEventListener('unhandledrejection', fail);
// v86 asks again after a 5xx, but only logs a 4xx, and the command that reads it hangs for good.
const { send: request } = XMLHttpRequest.prototype;
XMLHttpRequest.prototype.send = function (body) {
  this.addEventListener('load', () => { if (this.status >= 400 && this.status < 500) fail(); });
  request.call(this, body);
};
// The page gives the focus to the frame, the frame gives it to the terminal.
window.addEventListener('focus', () => term.focus());
tell({ type: 'loaded' });
