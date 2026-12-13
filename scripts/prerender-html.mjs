/**
 * Pure string helpers for scripts/prerender.mjs (no Vite import, so the
 * tests can load them).
 */

const BASE = 'https://terminallearning.dev';

const escapeAttr = (s) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escapeText = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Swap the home page's head values for the page's own. Throws if a tag is missing. */
export function withHead(html, { title, description, path }) {
  const url = `${BASE}${path}`;
  const swaps = [
    [/<title>[^<]*<\/title>/, `<title>${escapeText(title)}</title>`],
    [/(<meta name="description" content=")[^"]*(")/, `$1${escapeAttr(description)}$2`],
    [/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`],
    [/(<meta property="og:url" content=")[^"]*(")/, `$1${url}$2`],
    [/(<meta property="og:title" content=")[^"]*(")/, `$1${escapeAttr(title)}$2`],
    [/(<meta property="og:description" content=")[^"]*(")/, `$1${escapeAttr(description)}$2`],
    [/(<meta name="twitter:title" content=")[^"]*(")/, `$1${escapeAttr(title)}$2`],
    [/(<meta name="twitter:description" content=")[^"]*(")/, `$1${escapeAttr(description)}$2`],
  ];
  let out = html;
  for (const [re, rep] of swaps) {
    if (!re.test(out)) throw new Error(`prerender: ${re} not found in index.html`);
    out = out.replace(re, rep);
  }
  return out;
}

export function withBody(html, body) {
  const shell = '<div id="root"></div>';
  if (!html.includes(shell)) throw new Error('prerender: empty #root not found in index.html');
  // Inline style attributes are blocked by the CSP (style-src has no
  // 'unsafe-inline'); React sets them through the DOM once it renders.
  const clean = body.replace(/ style="[^"]*"/g, '');
  return html.replace(shell, `<div id="root">${clean}</div>`);
}
