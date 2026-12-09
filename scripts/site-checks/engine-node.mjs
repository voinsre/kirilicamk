// Runs the engine in Node from the same files the site serves (public/pyodide, public/engine)
// and prints the check report (and optionally the fix log) for a font. Used to learn the report shape.
// node scripts/site-checks/engine-node.mjs <font> [--fix] [--experimental]
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
const root = process.cwd();
const { loadPyodide } = await import(pathToFileURL(join(root, 'public/pyodide/pyodide.mjs')).href);
const { createEngine } = await import(pathToFileURL(join(root, 'public/engine/core.mjs')).href);
const pyodide = await loadPyodide({ indexURL: join(root, 'public/pyodide') + '/' });
const engine = await createEngine({ pyodide, engineSource: await readFile('public/engine/mkfont.py', 'utf8'), configJson: await readFile('public/engine/macedonian.json', 'utf8') });
const bytes = new Uint8Array(await readFile(process.argv[2]));
const report = engine.check(bytes);
console.log(JSON.stringify(report, null, 1));
if (process.argv.includes('--fix')) {
  const { font, log } = engine.fix(bytes, { experimental: process.argv.includes('--experimental') });
  console.log('=== LOG'); console.log(JSON.stringify(log, null, 1));
  console.log('=== AFTER'); console.log(JSON.stringify(engine.check(font), null, 1));
}
