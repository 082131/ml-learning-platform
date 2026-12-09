import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';

/**
 * Which glossary terms each written lesson uses, read from the `<Term id="…">` tags in its MDX.
 * Served to the app as the virtual module `virtual:glossary-usage`, so the glossary page can say
 * "used in these lessons" and each lesson can list its terms, without a generated file to keep in step.
 */
export type GlossaryUsage = Record<string, string[]>;

const TERM = /<Term\s+id="([^"]+)"/g;

/** Term IDs in order of first appearance, without repeats. */
export function termIdsIn(mdx: string): string[] {
  return [...new Set([...mdx.matchAll(TERM)].map((m) => m[1]!))];
}

/** Scans `<tracksDir>/<track>/<chapter>/<lesson>/index.mdx` and maps each lesson ID to its term IDs. */
export function scanGlossaryUsage(tracksDir: string): GlossaryUsage {
  const usage: GlossaryUsage = {};
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name === 'index.mdx') {
        const id = path.relative(tracksDir, path.dirname(full)).split(path.sep).join('/');
        const ids = termIdsIn(fs.readFileSync(full, 'utf8'));
        if (ids.length) usage[id] = ids;
      }
    }
  };
  if (fs.existsSync(tracksDir)) walk(tracksDir);
  return Object.fromEntries(Object.entries(usage).sort(([a], [b]) => a.localeCompare(b)));
}

const VIRTUAL = 'virtual:glossary-usage';
const RESOLVED = `\0${VIRTUAL}`;

export function glossaryUsagePlugin(tracksDir: string): Plugin {
  return {
    name: 'glossary-usage',
    resolveId: (id) => (id === VIRTUAL ? RESOLVED : undefined),
    load(id) {
      if (id !== RESOLVED) return undefined;
      return `export default ${JSON.stringify(scanGlossaryUsage(tracksDir))};`;
    },
    configureServer(server) {
      const refresh = (file: string) => {
        if (!file.endsWith('.mdx') || !path.resolve(file).startsWith(path.resolve(tracksDir))) return;
        const mod = server.moduleGraph.getModuleById(RESOLVED);
        if (mod) server.moduleGraph.invalidateModule(mod);
      };
      server.watcher.on('add', refresh);
      server.watcher.on('change', refresh);
      server.watcher.on('unlink', refresh);
    },
  };
}
