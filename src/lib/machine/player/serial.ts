/**
 * The second serial port of the machine: the page's scripts go in, their
 * answers come out (machine/image/agent.sh). The learner never sees it.
 * A line break travels as \x1f and `>` as \x1e, in both directions.
 */
const LINE = 1000;
/** An answer is a few lines. The learner is root: what never ends is thrown away. */
const LONGEST = 65_536;

/** What the agent reads: an id, the script on short lines, a dot. */
export function encodeRequest(id: string, script: string): Uint8Array {
  const text = script.trim().replace(/\n/g, '\x1f');
  const lines: string[] = [];
  for (let at = 0; at < text.length; at += LINE) lines.push(text.slice(at, at + LINE));
  return new TextEncoder().encode(`${[id, ...lines, '.'].join('\n')}\n`);
}

/** Collects the bytes of the port and gives each complete answer: `<id text>`. */
export function createAnswerReader(onAnswer: (id: string, text: string) => void) {
  let bytes: number[] = [];
  return (byte: number) => {
    if (byte !== 62) { // ">"
      if (bytes.length >= LONGEST) bytes = [];
      return void bytes.push(byte);
    }
    const found = /\n<(\w+) ([\s\S]*)$/.exec(new TextDecoder().decode(Uint8Array.from(bytes)));
    bytes = [];
    if (found) onAnswer(found[1], found[2].replace(/\x1f/g, '\n').replace(/\x1e/g, '>').trim());
  };
}
