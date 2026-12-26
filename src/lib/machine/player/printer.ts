/** xterm draws a piece in one go: a small one keeps the page alive. */
const PIECE = 1024;
/** What the screen may hold before the machine waits, and where it wakes up. */
const FULL = 32 * 1024;
const LOW = 8 * 1024;

/**
 * Gives the screen what the machine prints, no faster than it draws: without
 * it, a command that prints forever freezes the tab long after Ctrl+C.
 */
export function createPrinter(write: (bytes: Uint8Array, drawn: () => void) => void, hold: (on: boolean) => void) {
  let waiting = 0;
  let held = false;
  return (bytes: Uint8Array) => {
    waiting += bytes.length;
    for (let at = 0; at < bytes.length; at += PIECE) {
      const piece = bytes.subarray(at, at + PIECE);
      write(piece, () => {
        waiting -= piece.length;
        if (held && waiting <= LOW) hold((held = false));
      });
    }
    if (!held && waiting > FULL) hold((held = true));
  };
}
