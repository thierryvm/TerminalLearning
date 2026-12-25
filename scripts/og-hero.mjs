/**
 * Draws the share image of the home page, and the "I support" image people can post
 * (1200×630 PNG): one terminal per system, in its colour, and an emblem in front.
 *
 * Same rules as scripts/og-image.mjs, whose fonts and text measures it uses: what the
 * image says is chosen in scripts/og-cards.tsx.
 */
import { MONO, MONO_EM, OG_HEIGHT, OG_WIDTH, SANS, esc, fit, lineEm, ogPng, renderPng, wrap } from './og-image.mjs';

const LEFT = 64;
const TEXT_WIDTH = 540;
const TEXT_SIZE = 16;
/** The colours of the three systems, from left to right. */
const SPECTRUM = ['#fbbf24', '#c084fc', '#38bdf8'];

/** Place of each window, the one at the back first. `skew` makes the sides lean. */
const WINDOWS = {
  macos: { x: 762, y: 92, width: 288, height: 230, skew: 0 },
  linux: { x: 618, y: 226, width: 292, height: 226, skew: -2.5 },
  windows: { x: 908, y: 226, width: 262, height: 226, skew: 2.5 },
};

/** Drawn on a 64×64 square, like the icons of the support section. */
const EMBLEMS = {
  prompt: {
    shape: 'M17 9h30a9 9 0 0 1 9 9v28a9 9 0 0 1-9 9H17a9 9 0 0 1-9-9V18a9 9 0 0 1 9-9z',
    mark: 'm20 23 10 9-10 9M35 43h11',
  },
  heart: {
    shape: 'M32 57S7 43 7 25.5A13.5 13.5 0 0 1 32 18a13.5 13.5 0 0 1 25 7.5C57 43 32 57 32 57z',
    mark: 'm22 27 8 7-8 7M35 42h9',
  },
};
const EMBLEM = { x: 826, y: 380, size: 168 };

function terminal({ os, name, color, lines }) {
  const { x, y, width, height, skew } = WINDOWS[os];
  const rows = lines.map((spans, i) => {
    if (spans.reduce((n, s) => n + s.text.length, 0) * MONO_EM * TEXT_SIZE > width - 32) throw new Error(`og-hero: line too long for ${name}`);
    const text = spans.map((s) => `<tspan fill="${s.fill}">${esc(s.text)}</tspan>`).join('');
    return `<text x="18" y="${70 + i * 28}" font-family="${MONO}" font-size="${TEXT_SIZE}" xml:space="preserve">${text}</text>`;
  });
  const frame = `<rect width="${width}" height="${height}" rx="16"`;
  return `<g transform="translate(${x} ${y}) skewY(${skew})">
    ${frame} fill="none" stroke="${color}" stroke-width="12" stroke-opacity="0.75" filter="url(#glow)"/>
    ${frame} fill="#0b0f16"/>
    <path d="M0 40V16A16 16 0 0 1 16 0h${width - 32}a16 16 0 0 1 16 16v24z" fill="${color}" fill-opacity="0.2"/>
    <path d="M0 40h${width}" stroke="${color}" stroke-opacity="0.4"/>
    ${[20, 38, 56].map((cx) => `<circle cx="${cx}" cy="20" r="5.5" fill="${color}" fill-opacity="0.75"/>`).join('')}
    <text x="74" y="26" font-family="${MONO}" font-size="16" fill="#e6edf3">${esc(name)}</text>
    ${rows.join('\n    ')}
    ${frame} fill="none" stroke="${color}" stroke-width="2"/>
  </g>`;
}

const halo = (id, cx, cy, r, color, opacity) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="${color}" stop-opacity="${opacity}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/>
    </radialGradient>`;
const spectrum = (id, x1, x2) => `<linearGradient id="${id}" x1="${x1}" y1="0" x2="${x2}" y2="0" gradientUnits="userSpaceOnUse">
      ${SPECTRUM.map((c, i) => `<stop offset="${i / 2}" stop-color="${c}"/>`).join('')}
    </linearGradient>`;

/** The SVG of a hero card (see HeroCard in scripts/og-cards.tsx). */
export function heroSvg({ title, highlight, subtitle, footer, emblem, terminals }) {
  const bold = { mono: false, weight: 700 };
  const plain = { mono: false, weight: 400 };
  // The highlight always starts a line of its own.
  const first = fit(title, [[62, 1], [58, 1], [54, 1], [50, 2]], TEXT_WIDTH, bold);
  const { size } = first;
  const second = wrap(highlight, size, TEXT_WIDTH, bold);
  if (second.length > 1) throw new Error(`og-hero: "${highlight}" is too long`);
  const sub = fit(subtitle, [[26, 3]], TEXT_WIDTH - 20, plain);
  const step = Math.round(size * 1.14);
  const titleHeight = (first.lines.length + 1) * step;
  let y = Math.round(140 + (390 - titleHeight - 24 - sub.lines.length * 37) / 2 + size * 0.9);
  const heading = [...first.lines, second[0]].map((line, i, all) => {
    const fill = i === all.length - 1 ? 'url(#title)' : '#f0f6fc';
    return `<text x="${LEFT}" y="${y + i * step}" font-family="${SANS}" font-weight="700" font-size="${size}" letter-spacing="-1.2" fill="${fill}">${esc(line)}</text>`;
  });
  y += titleHeight + 10;
  const text = sub.lines.map((line, i) => `<text x="${LEFT}" y="${y + i * 37}" font-family="${SANS}" font-size="${sub.size}" fill="#b6c0cc">${esc(line)}</text>`);
  const { shape, mark } = EMBLEMS[emblem];

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${OG_WIDTH}" height="${OG_HEIGHT}" viewBox="0 0 ${OG_WIDTH} ${OG_HEIGHT}">
  <defs>
    ${halo('h0', 40, 0, 340, '#10b981', 0.22)}
    ${halo('h1', 680, 340, 280, '#f59e0b', 0.22)}
    ${halo('h2', 905, 170, 320, '#8b5cf6', 0.28)}
    ${halo('h3', 1150, 340, 290, '#0ea5e9', 0.26)}
    ${spectrum('title', LEFT, LEFT + Math.round(lineEm(second[0], bold) * size))}
    ${spectrum('emblem', 6, 58)}
    ${spectrum('logo', 3, 29)}
    <filter id="glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="17"/></filter>
    <filter id="soft" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="5"/></filter>
  </defs>
  <rect width="1200" height="630" fill="#070a10"/>
  ${['h0', 'h1', 'h2', 'h3'].map((id) => `<rect width="1200" height="630" fill="url(#${id})"/>`).join('')}
  <g transform="translate(${LEFT} 54) scale(1.5625)" fill="none">
    <rect x="1" y="1" width="30" height="30" rx="6" fill="#0d1117" stroke="url(#logo)" stroke-width="2"/>
    <path d="M8.5 10.5 15 16l-6.5 5.5M17.5 22h6" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  <text x="${LEFT + 68}" y="87" font-family="${MONO}" font-size="25" fill="#e6edf3">Terminal Learning</text>
  ${heading.join('\n  ')}
  ${text.join('\n  ')}
  ${Object.keys(WINDOWS).map((os) => terminal(terminals.find((t) => t.os === os))).join('\n  ')}
  <g transform="translate(${EMBLEM.x} ${EMBLEM.y}) scale(${EMBLEM.size / 64})" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path d="${shape}" stroke="url(#emblem)" stroke-width="5" filter="url(#soft)"/>
    <path d="${shape}" fill="#0d1117" stroke="url(#emblem)" stroke-width="2.6"/>
    <path d="${mark}" stroke="#ffffff" stroke-width="3.6"/>
  </g>
  <text x="${LEFT}" y="578" font-family="${MONO}" font-size="21" fill="#9da7b3">${esc(footer)}</text>
  <text x="${OG_WIDTH - LEFT}" y="578" font-family="${MONO}" font-size="23" fill="#34d399" text-anchor="end">terminallearning.dev</text>
</svg>`;
}

/** The PNG bytes of any card, drawn the way it asks for. */
export const cardPng = (card) => ('terminals' in card ? renderPng(heroSvg(card)) : ogPng(card));
