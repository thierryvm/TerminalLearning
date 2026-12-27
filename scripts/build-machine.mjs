// Puts the virtual machine of /app/machine in public/vm/<version>/: the player
// (src/lib/machine/player/), v86 and the image of the disk. The image is built
// by hand (machine/README.md), published as a release of this repository and
// pinned by its SHA-256 in src/lib/machine/image.json. While `published` is
// false, nothing is downloaded and the page stays closed, unless an image was
// built on this computer. Generated, git-ignored; run before dev and build.
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { fixClosedFiles } from './v86-closed-files.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const image = JSON.parse(readFileSync(path.join(root, 'src/lib/machine/image.json'), 'utf8'));
const to = path.join(root, 'public/vm', image.version);
const v86 = path.join(root, 'node_modules/v86');
const player = path.join(root, 'src/lib/machine/player');
// Holds the SHA-256 that was checked; absent when the image was built on this computer.
const seal = path.join(to, '.checked');
const complete = existsSync(path.join(to, 'state.bin.zst'));
const checked = existsSync(seal) && readFileSync(seal, 'utf8') === image.sha256;

/** Three tries: a deploy must not fail on a short outage of GitHub. */
async function download(url, tries = 3) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(120_000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return Buffer.from(await response.arrayBuffer());
  } catch (error) {
    if (tries === 1) throw new Error(`Machine image: ${url} cannot be read. Way out: machine/README.md`, { cause: error });
    return download(url, tries - 1);
  }
}

// Online, an image nobody checked is never served.
const usable = checked || (complete && !process.env.VERCEL);
if (!usable && image.published) {
  const bytes = await download(image.url);
  const sum = createHash('sha256').update(bytes).digest('hex');
  if (sum !== image.sha256) throw new Error(`Machine image: SHA-256 ${sum}, expected ${image.sha256}`);
  // Whole or not at all: an extraction cut short must not pass for an image.
  const part = `${to}.part`;
  rmSync(part, { recursive: true, force: true });
  mkdirSync(part, { recursive: true });
  const tar = path.join(part, 'image.tar');
  writeFileSync(tar, bytes);
  execFileSync('tar', ['-xf', tar, '-C', part, '--no-same-owner']);
  rmSync(tar);
  writeFileSync(path.join(part, '.checked'), sum);
  rmSync(to, { recursive: true, force: true });
  renameSync(part, to);
} else if (!usable) {
  rmSync(to, { recursive: true, force: true });
  console.log('Machine: no image, /app/machine stays closed');
  process.exit(0);
}

// A saved machine only wakes up in the version of v86 that saved it.
const { version } = JSON.parse(readFileSync(path.join(v86, 'package.json'), 'utf8'));
if (version.split('+')[0] !== image.v86) throw new Error(`v86 ${version} installed, image saved with ${image.v86}`);

const restoreClosedFiles = {
  name: 'v86-closed-files',
  setup(esbuild) {
    esbuild.onLoad({ filter: /libv86\.mjs$/ }, ({ path: file }) => ({ contents: fixClosedFiles(readFileSync(file, 'utf8')), loader: 'js' }));
  },
};

// The second one is asked for by v86 in older browsers.
for (const file of ['v86.wasm', 'v86-fallback.wasm']) copyFileSync(path.join(v86, 'build', file), path.join(to, file));
writeFileSync(
  path.join(to, 'LICENSES.txt'),
  [v86, path.join(root, 'node_modules/@xterm/xterm')].map((from) => readFileSync(path.join(from, 'LICENSE'), 'utf8')).join('\n---\n\n'),
);
copyFileSync(path.join(player, 'index.html'), path.join(to, 'index.html'));
const common = { outdir: to, bundle: true, minify: true, target: 'es2022', legalComments: 'none', logLevel: 'warning' };
await build({
  ...common,
  entryPoints: [path.join(player, 'player.ts'), path.join(player, 'player.css')],
  outExtension: { '.js': '.mjs' },
  format: 'esm',
});
await build({
  ...common,
  entryPoints: [path.join(player, 'engine.ts')],
  format: 'iife',
  // v86 also runs in Node: these branches never run in a browser.
  external: ['node:*', 'fs', 'crypto', 'perf_hooks', 'url'],
  define: { __MACHINE_MEMORY_MB__: String(image.memoryMb) },
  plugins: [restoreClosedFiles],
});
console.log(`Machine (Debian, v86 ${image.v86}) → public/vm/${image.version}/`);
