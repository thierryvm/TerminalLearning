/**
 * The screen of the virtual machine of /app/machine. The machine itself, a real
 * Debian in v86, runs in a worker (engine.ts).
 *
 * Runs in a frame of its own (`sandbox="allow-scripts"`, own policy in
 * vercel.json): no access to the site's storage, cookies or pages, and no
 * request outside this site. The page and the frame only exchange the messages
 * of src/lib/machine/messages.ts. Bundled by scripts/build-machine.mjs.
 */
import './lockDown'; // first
import { FitAddon } from '@xterm/addon-fit';
import { Terminal } from '@xterm/xterm';
import type { FromMachine, ToMachine } from '../messages';
import type { FromEngine, ToEngine } from './engine';
import { createPrinter } from './printer';
import { createAnswerReader, encodeRequest } from './serial';
import { readTouchLetters, setUpTouch } from './touch';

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
// Beyond the size of the screen, a count means nothing.
for (const final of 'LMSTbIZ') term.parser.registerCsiHandler({ final }, ([count]) => Number(count) > Math.max(term.cols, term.rows));

let engine: Worker | null = null;
const waiting = new Map<string, (text: string) => void>();
let count = 0;

const tellEngine = (message: ToEngine, given: Transferable[] = []) => engine?.postMessage(message, given);
const send = (port: 0 | 1, bytes: Uint8Array) => tellEngine({ type: 'send', port, bytes });
const print = createPrinter((bytes, drawn) => term.write(bytes, drawn), (on) => tellEngine({ type: 'hold', why: 'full', on }));
const run = (script: string) =>
  new Promise<string>((resolve) => {
    count += 1;
    const id = `r${count}`;
    waiting.set(id, resolve);
    send(1, encodeRequest(id, script));
  });
const size = () => `stty -F /dev/ttyS0 rows ${term.rows} cols ${term.cols}`;
const clock = () => `date -s @${Math.floor(Date.now() / 1000)} >/dev/null`;

/** A frame without an origin can only start a worker from a text it holds. */
async function loadEngine() {
  const response = await fetch('engine.js');
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const address = URL.createObjectURL(new Blob([await response.text()], { type: 'text/javascript' }));
  return new Worker(address);
}

async function start(script: string, state: ArrayBuffer) {
  let shown = false;
  const read = createAnswerReader((id, text) => {
    waiting.get(id)?.(text);
    waiting.delete(id);
  });
  const worker = await loadEngine();
  engine = worker;
  await new Promise<void>((resolve) => {
    worker.addEventListener('error', fail);
    worker.addEventListener('message', ({ data }: MessageEvent<FromEngine>) => {
      if (data.type === 'started') resolve();
      else if (data.type === 'failed') fail();
      else if (data.port === 1) data.bytes.forEach(read);
      else if (shown) print(data.bytes);
    });
    tellEngine({ type: 'start', base: location.href, state }, [state]);
  });
  await run(`${clock()}\n${size()}\n${script}`);
  shown = true;
  // Ctrl+L: the shell draws a clean screen and its prompt.
  send(0, Uint8Array.of(12));
  tell({ type: 'ready' });

  term.onData((text) => send(0, new TextEncoder().encode(text)));
  term.onResize(() => void run(size()));
  new ResizeObserver(() => fit.fit()).observe(document.body);
  document.addEventListener('visibilitychange', () => sleep('hidden', document.hidden));
}

/** A machine nobody sees must not keep the processor busy. Its clock is set again when it wakes up. */
function sleep(why: 'hidden' | 'away', on: boolean) {
  tellEngine({ type: 'hold', why, on });
  if (!on) void run(clock());
}

// Shift+Tab gives the keyboard back to the page: a terminal keeps every other key.
term.attachCustomKeyEventHandler((event) => {
  if (event.key !== 'Tab' || !event.shiftKey) return true;
  event.preventDefault();
  if (event.type === 'keydown') tell({ type: 'leave' });
  return false;
});

let asked = false;
window.addEventListener('message', ({ source, data }: MessageEvent<ToMachine>) => {
  if (source !== page || page === window) return;
  if (data.type === 'start' && !asked) {
    asked = true;
    tell({ type: 'preparing' });
    start(data.script, data.state).catch(fail);
  } else if (data.type === 'sleep' && engine) sleep('away', data.on);
  else if (data.type === 'run' && engine) void run(data.script).then((text) => tell({ type: 'answer', id: data.id, text }));
});
setUpTouch(term);
readTouchLetters(term);
const fail = () => tell({ type: 'failed' });
window.addEventListener('unhandledrejection', fail);
// The page gives the focus to the frame, the frame gives it to the terminal.
window.addEventListener('focus', () => term.focus());
tell({ type: 'loaded' });
