// Puts the virtual machine of /app/machine in public/vm/<version>/: the player
// (src/lib/machine/player/), v86 and the image of the disk. The image is built
// by hand (machine/README.md), published as a release of this repository and
// pinned by its SHA-256 in src/lib/machine/image.json. While `published` is
// false, nothing is downloaded and the page stays closed, unless an image was
// built on this computer. Generated, git-ignored; run before dev and build.
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const image = JSON.parse(readFileSync(path.join(root, 'src/lib/machine/image.json'), 'utf8'));
const to = path.join(root, 'public/vm', image.version);
const v86 = path.join(root, 'node_modules/v86');
const player = path.join(root, 'src/lib/machine/player');
const complete = () => existsSync(path.join(to, 'state.bin.zst'));

if (!complete() && image.published) {
  const response = await fetch(image.url);
  if (!response.ok) throw new Error(`Machine image: HTTP ${response.status} for ${image.url}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  const sum = createHash('sha256').update(bytes).digest('hex');
  if (sum !== image.sha256) throw new Error(`Machine image: SHA-256 ${sum}, expected ${image.sha256}`);
  mkdirSync(to, { recursive: true });
  const tar = path.join(to, 'image.tar');
  writeFileSync(tar, bytes);
  execFileSync('tar', ['-xf', tar, '-C', to, '--no-same-owner']);
  rmSync(tar);
}
if (!complete()) {
  console.log('Machine: no image, /app/machine stays closed');
  process.exit(0);
}

// A saved machine only wakes up in the version of v86 that saved it.
const { version } = JSON.parse(readFileSync(path.join(v86, 'package.json'), 'utf8'));
if (version.split('+')[0] !== image.v86) throw new Error(`v86 ${version} installed, image saved with ${image.v86}`);

/** v86 0.5.504 cannot restore a machine with closed files (lib/9p.js, set_state): one line. */
const restoreClosedFiles = {
  name: 'v86-closed-files',
  setup(esbuild) {
    esbuild.onLoad({ filter: /libv86\.mjs$/ }, ({ path: file }) => {
      const source = readFileSync(file, 'utf8');
      const fixed = source.replace('.map(function(b){return{inodeid:b[0]', '.map(function(b){b=b||[-1,0,0,""];return{inodeid:b[0]');
      if (fixed === source) throw new Error('v86 changed: check the fix of set_state (scripts/build-machine.mjs)');
      return { contents: fixed, loader: 'js' };
    });
  },
};

copyFileSync(path.join(v86, 'build/v86.wasm'), path.join(to, 'v86.wasm'));
writeFileSync(
  path.join(to, 'LICENSES.txt'),
  [v86, path.join(root, 'node_modules/@xterm/xterm')].map((from) => readFileSync(path.join(from, 'LICENSE'), 'utf8')).join('\n---\n\n'),
);
copyFileSync(path.join(player, 'index.html'), path.join(to, 'index.html'));
await build({
  entryPoints: [path.join(player, 'player.ts'), path.join(player, 'player.css')],
  outdir: to,
  outExtension: { '.js': '.mjs' },
  bundle: true,
  minify: true,
  format: 'esm',
  target: 'es2022',
  // v86 also runs in Node: these branches never run in a browser.
  external: ['node:*', 'fs', 'crypto', 'perf_hooks', 'url'],
  define: { __MACHINE_MEMORY_MB__: String(image.memoryMb) },
  plugins: [restoreClosedFiles],
  legalComments: 'none',
  logLevel: 'warning',
});
console.log(`Machine (Debian, v86 ${image.v86}) → public/vm/${image.version}/`);
