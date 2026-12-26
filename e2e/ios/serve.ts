/** Serves the built site like Vercel does: the file, its folder's index.html, else the app. */
import { createReadStream, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';

const ROOT = resolve(process.argv[2] ?? '../../dist');
const PORT = 4173;
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml',
};

// Python and the Linux machine live under policies of their own: Safari must accept them as deployed.
const { headers } = JSON.parse(readFileSync(new URL('../../vercel.json', import.meta.url), 'utf8')) as
  { headers: { source: string; headers: { key: string; value: string }[] }[] };
const headersOf = (source: string) => Object.fromEntries(
  // Safari 26 does not know the 'self' of a frame without origin: the policy names the site, which is this server here.
  (headers.find((rule) => rule.source === source)?.headers ?? []).map(({ key, value }) => [key, value.replaceAll('https://terminallearning.dev', `http://localhost:${PORT}`)]));
const GUARDED = ['python', 'vm'].map((folder) => ({ folder: join(ROOT, folder), headers: headersOf(`/${folder}/(.*)`) }));

const isFile = (path: string) => statSync(path, { throwIfNoEntry: false })?.isFile() ?? false;

createServer((req, res) => {
  const path = join(ROOT, normalize(decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname)));
  const file = [path, join(path, 'index.html')].find((p) => p.startsWith(ROOT) && isFile(p))
    ?? (extname(path) ? null : join(ROOT, 'index.html'));
  if (!file) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, {
    'content-type': TYPES[extname(file)] ?? 'application/octet-stream',
    ...GUARDED.find(({ folder }) => file.startsWith(folder))?.headers,
  });
  createReadStream(file).pipe(res);
}).listen(PORT, () => console.log(`http://localhost:${PORT} <- ${ROOT}`));
