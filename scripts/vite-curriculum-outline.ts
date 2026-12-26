import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import type { Plugin } from 'vite';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUTLINE = path.join(ROOT, 'src/app/data/curriculumOutline.ts');

/** The module that replaces curriculumOutline.ts: the same export, already computed. */
export async function curriculumOutlineModule(): Promise<string> {
  const dir = mkdtempSync(path.join(tmpdir(), 'tl-outline-'));
  try {
    const outfile = path.join(dir, 'outline.mjs');
    await build({
      entryPoints: [OUTLINE], outfile, bundle: true, platform: 'node', format: 'esm', logLevel: 'error',
      alias: { '@': path.join(ROOT, 'src'), '~': ROOT }, loader: { '.md': 'text' },
    });
    const { curriculumOutline } = (await import(pathToFileURL(outfile).href)) as { curriculumOutline: unknown };
    return `export const curriculumOutline = ${JSON.stringify(curriculumOutline)};`;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** What a visitor must never download to read a page that shows no lesson. */
const HEAVY = [/src\/app\/data\/curriculum\.ts$/, /src\/app\/data\/terminalEngine\.ts$/, /node_modules\/@sentry[^/]*\/(replay|feedback)/, /node_modules\/react-markdown\//];
const LIGHT_ENTRIES = ['src/main.tsx', 'src/app/components/Landing.tsx', 'src/app/components/Layout.tsx', 'src/app/components/Dashboard.tsx'];

/**
 * Production build only: writes the outline as plain data, then refuses a build
 * where one stray import would bring the lessons, the terminal engine or an
 * unused part of Sentry back into the pages everyone opens.
 */
export function curriculumOutlinePlugin(): Plugin {
  return {
    name: 'curriculum-outline',
    apply: 'build',
    enforce: 'pre',
    load(id) {
      return path.normalize(id.split('?')[0]) === OUTLINE ? curriculumOutlineModule() : undefined;
    },
    generateBundle(_options, bundle) {
      const chunks = Object.values(bundle).filter((file) => file.type === 'chunk');
      const byName = new Map(chunks.map((chunk) => [chunk.fileName, chunk]));
      const modulesOf = (chunk: (typeof chunks)[number]) => chunk.moduleIds.map((id) => id.split('\\').join('/'));
      for (const entry of LIGHT_ENTRIES) {
        const start = chunks.find((chunk) => modulesOf(chunk).some((id) => id.endsWith(`/${entry}`)));
        if (!start) this.error(`curriculum-outline: no chunk holds ${entry}`);
        const seen = new Set([start.fileName]);
        for (const name of seen) byName.get(name)?.imports.forEach((next) => seen.add(next));
        for (const name of seen) {
          const chunk = byName.get(name);
          const heavy = chunk && modulesOf(chunk).find((id) => HEAVY.some((rx) => rx.test(id)));
          if (heavy) this.error(`${entry} now loads ${heavy} (through ${name}). Import data/curriculumOutline for titles and order, or load it on demand.`);
        }
      }
    },
  };
}
