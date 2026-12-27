/**
 * Pure string helpers for scripts/prerender.mjs (no Vite import, so the
 * tests can load them).
 */

const BASE = 'https://terminallearning.dev';

// `$` is doubled: these values go into String.replace, where `$1` or `$&` in a command would be read as a group.
const escapeText = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\$/g, '$$$$');
const escapeAttr = (s) => escapeText(s).replace(/"/g, '&quot;');

/**
 * Swap the home page's head values for the page's own. Throws if a tag is missing.
 * `share`: title and image address of the link preview (the page title and the home image by default).
 * `personal`: the page is opened by a link of its own (certificate number, invitation code). It gets no
 * canonical nor og:url, because apps would send readers to that address and lose the end of the link.
 */
export function withHead(html, { title, description, path, lang }, { share, personal } = {}) {
  const url = `${BASE}${path}`;
  const cardTitle = share?.title ?? title;
  const swaps = [
    [/<title>[^<]*<\/title>/, `<title>${escapeText(title)}</title>`],
    [/(<meta name="description" content=")[^"]*(")/, `$1${escapeAttr(description)}$2`],
    [/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`],
    [/(<meta property="og:url" content=")[^"]*(")/, `$1${url}$2`],
    [/(<meta property="og:title" content=")[^"]*(")/, `$1${escapeAttr(cardTitle)}$2`],
    [/(<meta property="og:description" content=")[^"]*(")/, `$1${escapeAttr(description)}$2`],
    [/(<meta name="twitter:title" content=")[^"]*(")/, `$1${escapeAttr(cardTitle)}$2`],
    [/(<meta name="twitter:description" content=")[^"]*(")/, `$1${escapeAttr(description)}$2`],
  ];
  if (lang === 'en') {
    swaps.push(
      [/<html lang="fr">/, '<html lang="en">'],
      [/(<meta property="og:locale" content=")[^"]*(")/, '$1en_US$2'],
      [/(<meta property="og:locale:alternate" content=")[^"]*(")/, '$1fr_BE$2'],
      [/(<meta name="language" content=")[^"]*(")/, '$1English$2'],
    );
  }
  if (share) {
    const image = `${BASE}${share.image}`;
    swaps.push(
      [/(<meta property="og:image" content=")[^"]*(")/, `$1${image}$2`],
      [/(<meta name="twitter:image" content=")[^"]*(")/, `$1${image}$2`],
      [/(<meta property="og:image:alt" content=")[^"]*(")/, `$1${escapeAttr(share.alt)}$2`],
    );
  }
  if (personal) {
    swaps.push(
      [/\s*<link rel="canonical"[^>]*>/, ''],
      [/\s*<meta property="og:url"[^>]*>/, ''],
      [/(<meta name="robots" content=")[^"]*(")/, '$1noindex, nofollow$2'],
    );
  }
  let out = html;
  for (const [re, rep] of swaps) {
    if (!re.test(out)) throw new Error(`prerender: ${re} not found in index.html`);
    out = out.replace(re, rep);
  }
  return out;
}

/**
 * hreflang links between a French page and its English twin under /en
 * (the home page by default). Both pages carry the same three links.
 */
export function withAlternates(html, frPath = '/') {
  const links = [
    ['fr', frPath],
    ['en', frPath === '/' ? '/en' : `/en${frPath}`],
    ['x-default', frPath],
  ]
    .map(([lang, p]) => `<link rel="alternate" hreflang="${lang}" href="${BASE}${p}" />`)
    .join('\n    ');
  if (!html.includes('</head>')) throw new Error('prerender: </head> not found in index.html');
  return html.replace('</head>', `    ${links}\n  </head>`);
}

export function withBody(html, body) {
  const shell = '<div id="root"></div>';
  if (!html.includes(shell)) throw new Error('prerender: empty #root not found in index.html');
  // Inline style attributes are blocked by the CSP (style-src has no
  // 'unsafe-inline'); React sets them through the DOM once it renders.
  const clean = body
    .replace(/ style="[^"]*"/g, '')
    // Sections that fade in on scroll wait for JavaScript: here they are readable at once.
    .replace(/\banimate-hidden\b ?/g, '')
    // A lazy part leaves a note for hydration, with the error and the paths of the build machine.
    .replace(/<template data-[^>]*><\/template>/g, '');
  return html.replace(shell, `<div id="root">${clean}</div>`);
}

/**
 * A page that depends on the learner (progress, session) is served without content: a turning circle
 * says that it is on its way, instead of a black screen until the code has arrived. Same look as
 * PageLoader.tsx, which takes its place.
 */
export function withLoader(html, label) {
  const shell = '<div id="root"></div>';
  if (!html.includes(shell)) throw new Error('prerender: empty #root not found in index.html');
  return html.replace(
    shell,
    `<div id="root"><div data-loading class="min-h-dvh bg-[var(--github-bg)] flex items-center justify-center" role="status" aria-label="${escapeAttr(label)}"><div class="w-8 h-8 border-2 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin"></div></div></div>`,
  );
}

/** Add one <url> per path before </urlset>, dated like the rest of the sitemap. */
export function withSitemapUrls(xml, paths) {
  if (!xml.includes('</urlset>')) throw new Error('prerender: </urlset> not found in sitemap.xml');
  const lastmod = xml.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1];
  const entries = paths
    .map(
      (p) =>
        `  <url>\n    <loc>${BASE}${p}</loc>\n${lastmod ? `    <lastmod>${lastmod}</lastmod>\n` : ''}    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>\n`,
    )
    .join('');
  return xml.replace('</urlset>', `${entries}</urlset>`);
}
