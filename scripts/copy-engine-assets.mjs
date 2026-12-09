// Copies everything the in-browser checker needs into public/, so the site
// serves it itself (no CDN at run time):
//   public/pyodide/  Pyodide runtime from node_modules/pyodide + the fontTools wheel
//   public/engine/   engine/mkfont.py, engine/config/macedonian.json, engine/core.mjs
//                    and the Web Worker (src/lib/engine-worker.mjs)
// The originals are only read, never changed. Runs on postinstall and prebuild.
//
// The fontTools wheel is not shipped in the pyodide npm package. A copy fetched
// once from the Pyodide CDN (v314.0.8) lives in vendor/pyodide/. If that copy is
// missing it is fetched again and checked against the sha256 in pyodide-lock.json.

import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, writeFile, access } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const at = (...p) => join(root, ...p);

const PYODIDE_FILES = ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json'];

const exists = (p) => access(p).then(() => true, () => false);
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

async function main() {
  const pyDir = at('public', 'pyodide');
  const engDir = at('public', 'engine');
  await mkdir(pyDir, { recursive: true });
  await mkdir(engDir, { recursive: true });

  for (const f of PYODIDE_FILES) await copyFile(at('node_modules', 'pyodide', f), join(pyDir, f));

  const lock = JSON.parse(await readFile(at('node_modules', 'pyodide', 'pyodide-lock.json'), 'utf8'));
  const version = JSON.parse(await readFile(at('node_modules', 'pyodide', 'package.json'), 'utf8')).version;
  const pkg = lock.packages.fonttools;
  const vendored = at('vendor', 'pyodide', pkg.file_name);
  if (!(await exists(vendored))) {
    const url = `https://cdn.jsdelivr.net/pyodide/v${version}/full/${pkg.file_name}`;
    console.log(`[engine-assets] fetching ${url}`);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`could not fetch ${url}: ${res.status}`);
    await mkdir(dirname(vendored), { recursive: true });
    await writeFile(vendored, Buffer.from(await res.arrayBuffer()));
  }
  const wheel = await readFile(vendored);
  if (sha256(wheel) !== pkg.sha256) throw new Error(`${pkg.file_name}: sha256 does not match pyodide-lock.json`);
  await writeFile(join(pyDir, pkg.file_name), wheel);
  for (const dep of pkg.depends) throw new Error(`fonttools now depends on ${dep}; add it to this script`);

  await copyFile(at('engine', 'mkfont.py'), join(engDir, 'mkfont.py'));
  await copyFile(at('engine', 'config', 'macedonian.json'), join(engDir, 'macedonian.json'));
  await copyFile(at('engine', 'core.mjs'), join(engDir, 'core.mjs'));
  await copyFile(at('src', 'lib', 'engine-worker.mjs'), join(engDir, 'worker.mjs'));

  console.log(`[engine-assets] Pyodide ${version} + ${pkg.file_name} and the engine copied to public/`);
}

main().catch((e) => {
  console.error('[engine-assets]', e.message);
  process.exit(1);
});
