/**
 * Draws the share image of a page (Open Graph, 1200×630 PNG).
 *
 * Pure drawing: what each page says on its image is chosen in
 * scripts/og-cards.tsx. The fonts are committed in scripts/fonts/ (SIL OFL) and
 * loaded explicitly, so the same card always gives the same picture.
 */
import { Resvg } from '@resvg/resvg-js';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

const fonts = resolve(dirname(fileURLToPath(import.meta.url)), 'fonts');
const font = {
  loadSystemFonts: false,
  fontFiles: ['inter-700.ttf', 'inter-400.ttf', 'jetbrains-mono-400.ttf'].map((f) => resolve(fonts, f)),
};

const SANS = 'Inter';
const MONO = 'JetBrains Mono';
/** Width of one JetBrains Mono character, in em. */
const MONO_EM = 0.6;
const MARGIN = 80;
const WIDTH = OG_WIDTH - 2 * MARGIN;

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const widths = new Map();
/** Width in em of a word in Inter, measured once by the renderer itself. */
function wordEm(word, weight) {
  const key = `${weight}:${word}`;
  if (!widths.has(key)) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><text font-family="${SANS}" font-weight="${weight}" font-size="100">${esc(word)}</text></svg>`;
    widths.set(key, (new Resvg(svg, { font }).getBBox()?.width ?? 0) / 100);
  }
  return widths.get(key);
}
const SPACE_EM = 0.29;

function lineEm(line, { mono, weight }) {
  if (mono) return line.length * MONO_EM;
  const words = line.split(' ');
  return words.reduce((sum, w) => sum + wordEm(w, weight), 0) + (words.length - 1) * SPACE_EM;
}

/** Break a text into lines no wider than `width` pixels. */
export function wrap(text, size, width, style) {
  const lines = [];
  // Punctuation keeps the word before it: no line starts with ":", "»" or "/".
  const words = text.replace(/ ([:;!?»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/ \/ /g, '\u00a0/ ').split(' ');
  for (const word of words) {
    const joined = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
    if (lines.length && lineEm(joined, style) * size <= width) lines[lines.length - 1] = joined;
    else lines.push(word);
  }
  return lines;
}

const fits = (lines, size, width, style) => lines.every((l) => lineEm(l, style) * size <= width);

/** Same number of lines, as even as possible: no single word left alone on the last one. */
function balanced(text, size, width, style) {
  let lines = wrap(text, size, width, style);
  for (let w = width - 20; w > width / 2; w -= 20) {
    const tighter = wrap(text, size, w, style);
    if (tighter.length > lines.length || !fits(tighter, size, w, style)) break;
    lines = tighter;
  }
  return lines;
}

/** The first [size, number of lines] in which the text holds. */
function fit(text, options, width, style) {
  for (const [size, maxLines] of options) {
    const lines = wrap(text, size, width, style);
    if (lines.length <= maxLines && fits(lines, size, width, style)) return { size, lines: balanced(text, size, width, style) };
  }
  throw new Error(`og-image: "${text}" is too long`);
}

/** Sizes tried for the title, the largest first, each with the lines it may take. */
const TITLE_SIZES = {
  command: [[116, 1], [96, 1], [80, 1], [68, 1], [64, 2]],
  home: [[60, 3], [54, 3]],
  page: [[76, 2], [68, 2], [60, 2], [52, 2]],
};
/** Room between the brand line and the footer. */
const BODY = { top: 136, height: 396 };

function textLines({ lines, size }, x, y, lineHeight, { mono, weight }, fill) {
  return lines
    .map((line, i) => `<text x="${x}" y="${y + i * lineHeight}" font-family="${mono ? MONO : SANS}" font-weight="${weight}" font-size="${size}" fill="${fill}" xml:space="preserve">${esc(line)}</text>`)
    .join('');
}

const TERMINAL = { x: 700, y: 176, width: 420, height: 318, size: 19, line: 33 };

/** A terminal window; each line is a list of { text, fill } spans. */
function terminalWindow(lines) {
  const { x, y, width, height, size, line } = TERMINAL;
  const rows = lines.map((spans, i) => {
    if (spans.reduce((n, s) => n + s.text.length, 0) * MONO_EM * size > width - 48) throw new Error('og-image: terminal line too long');
    const text = spans.map((s) => `<tspan fill="${s.fill}">${esc(s.text)}</tspan>`).join('');
    return `<text x="${x + 24}" y="${y + 86 + i * line}" font-family="${MONO}" font-size="${size}" xml:space="preserve">${text}</text>`;
  });
  return `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="14" fill="#010409" stroke="#30363d"/>
  <path d="M${x} ${y + 44}V${y + 14}a14 14 0 0 1 14-14h${width - 28}a14 14 0 0 1 14 14v30z" fill="#161b22"/>
  ${['#ff5f57', '#febc2e', '#28c840'].map((c, i) => `<circle cx="${x + 26 + i * 22}" cy="${y + 22}" r="6.5" fill="${c}"/>`).join('')}
  ${rows.join('\n  ')}`;
}

/** The SVG of a card (see OgCard in scripts/og-cards.tsx). */
export function ogSvg(card) {
  const { eyebrow, title, subtitle, accent, icon, mono = false, code, footer, terminal } = card;
  const width = terminal ? TERMINAL.x - MARGIN - 40 : WIDTH;
  const titleStyle = { mono, weight: mono ? 400 : 700 };
  const subStyle = { mono: false, weight: 400 };
  const heading = fit(title, TITLE_SIZES[mono ? 'command' : terminal ? 'home' : 'page'], width, titleStyle);
  const sub = fit(subtitle, terminal ? [[27, 4]] : [[32, 2], [29, 2], [26, 2]], width, subStyle);
  const codeSize = 28;
  // The syntax strip is a bonus: a syntax too long for it is left out, never cut.
  const strip = code && code.length * MONO_EM * codeSize <= WIDTH - 56 ? code : undefined;

  const headLine = Math.round(heading.size * 1.14);
  const subLine = Math.round(sub.size * 1.4);
  const block = 24 + 26 + heading.lines.length * headLine + 20 + sub.lines.length * subLine + (strip ? 88 : 0);
  if (block > BODY.height) throw new Error(`og-image: "${title}" is ${block} px high`);
  // Centred between the brand line and the footer.
  let y = Math.round(BODY.top + (BODY.height - block) / 2) + 24;
  const parts = [
    icon ?? '',
    `<text x="${MARGIN + (icon ? 42 : 0)}" y="${y}" font-family="${MONO}" font-size="24" fill="${accent}">${esc(eyebrow)}</text>`,
  ];
  if (icon) parts[0] = `<g transform="translate(${MARGIN} ${y - 23})">${icon}</g>`;
  y += 26 + Math.round(heading.size * 0.95);
  parts.push(textLines(heading, MARGIN, y, headLine, titleStyle, '#f0f6fc'));
  y += (heading.lines.length - 1) * headLine + 32 + sub.size;
  parts.push(textLines(sub, MARGIN, y, subLine, subStyle, '#9da7b3'));
  if (strip) {
    y += (sub.lines.length - 1) * subLine + 36;
    const w = Math.ceil(strip.length * MONO_EM * codeSize) + 56;
    parts.push(
      `<rect x="${MARGIN}" y="${y}" width="${w}" height="60" rx="12" fill="#010409" stroke="#30363d"/>`,
      `<text x="${MARGIN + 28}" y="${y + 40}" font-family="${MONO}" font-size="${codeSize}" fill="#e6edf3" xml:space="preserve">${esc(strip)}</text>`,
    );
  }
  if (terminal) parts.push(terminalWindow(terminal));

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${OG_WIDTH}" height="${OG_HEIGHT}" viewBox="0 0 ${OG_WIDTH} ${OG_HEIGHT}">
  <defs>
    <radialGradient id="glow" cx="1010" cy="40" r="720" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="${accent}" stop-opacity="0.26"/>
      <stop offset="0.5" stop-color="${accent}" stop-opacity="0.07"/>
      <stop offset="1" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="os" gradientUnits="userSpaceOnUse" x1="3" y1="0" x2="29" y2="0">
      <stop stop-color="#fbbf24"/><stop offset="0.5" stop-color="#c084fc"/><stop offset="1" stop-color="#38bdf8"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="#0d1117"/>
  <rect width="1200" height="630" fill="url(#glow)"/>
  <rect width="1200" height="5" fill="${accent}"/>
  <g transform="translate(${MARGIN} 58) scale(1.5625)" fill="none">
    <rect x="1" y="1" width="30" height="30" rx="6" fill="#0d1117" stroke="url(#os)" stroke-width="2"/>
    <path d="M8.5 10.5 15 16l-6.5 5.5M17.5 22h6" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  <text x="${MARGIN + 68}" y="91" font-family="${MONO}" font-size="25" fill="#e6edf3">Terminal Learning</text>
  ${parts.join('\n  ')}
  <text x="${MARGIN}" y="574" font-family="${MONO}" font-size="22" fill="#8b949e">${esc(footer)}</text>
  <text x="${OG_WIDTH - MARGIN}" y="574" font-family="${MONO}" font-size="22" fill="#34d399" text-anchor="end">terminallearning.dev</text>
</svg>`;
}

/** The PNG bytes of a card. */
export function ogPng(card) {
  return new Resvg(ogSvg(card), { font }).render().asPng();
}
