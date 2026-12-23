// Puts the Python of the terminal in public/python/<version>/: the worker
// (src/lib/python/worker.ts) and the files of Pyodide it loads, taken from
// node_modules. Served by this site, so no other host sees the learners.
// Generated, git-ignored; run before `npm run dev` and `npm run build`.
import { build } from 'esbuild';
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const from = path.join(root, 'node_modules/pyodide');
const { version } = JSON.parse(readFileSync(path.join(from, 'package.json'), 'utf8'));
const to = path.join(root, 'public/python', version);

mkdirSync(to, { recursive: true });
for (const file of ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']) {
  copyFileSync(path.join(from, file), path.join(to, file));
}
await build({
  entryPoints: [path.join(root, 'src/lib/python/worker.ts')],
  outfile: path.join(to, 'worker.mjs'),
  bundle: true,
  minify: true,
  format: 'esm',
  target: 'es2022',
  alias: { pyodide: './pyodide.mjs' },
  external: ['./pyodide.mjs'],
  legalComments: 'none',
  logLevel: 'warning',
});
console.log(`Python (Pyodide ${version}) → public/python/${version}/`);
