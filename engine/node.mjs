// Node entry point: loads Pyodide from node_modules and the engine + config from disk.
import { readFile } from 'node:fs/promises';
import { loadPyodide } from 'pyodide';
import { createEngine } from './core.mjs';

const here = (p) => new URL(p, import.meta.url);

export async function loadEngine({ configPath } = {}) {
  const pyodide = await loadPyodide();
  const engineSource = await readFile(here('./mkfont.py'), 'utf8');
  const configJson = await readFile(configPath ?? here('./config/macedonian.json'), 'utf8');
  return createEngine({ pyodide, engineSource, configJson });
}
