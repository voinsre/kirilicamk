// Web Worker that runs the font engine (engine/mkfont.py on fontTools, under Pyodide).
// Copied to public/engine/worker.mjs by scripts/copy-engine-assets.mjs and started
// from the checker page as a module worker. Everything it loads is served by the site
// itself; the font a visitor drops in arrives here as bytes and never leaves the device.
//
// Messages in:  { id, type: 'init' } | { id, type: 'check', bytes } | { id, type: 'fix', bytes, options }
// Messages out: { id, ok: true, ... } | { id, ok: false, error }
//               plus { type: 'progress', stage } while the engine loads.

import { createEngine } from './core.mjs';

let enginePromise = null;

function load() {
  if (!enginePromise) {
    enginePromise = (async () => {
      const t0 = performance.now();
      self.postMessage({ type: 'progress', stage: 'runtime' });
      const { loadPyodide } = await import('/pyodide/pyodide.mjs');
      const pyodide = await loadPyodide({ indexURL: '/pyodide/' });
      self.postMessage({ type: 'progress', stage: 'engine' });
      const [engineSource, configJson] = await Promise.all([
        fetch('/engine/mkfont.py').then((r) => r.text()),
        fetch('/engine/macedonian.json').then((r) => r.text()),
      ]);
      const engine = await createEngine({ pyodide, engineSource, configJson });
      return { engine, ms: Math.round(performance.now() - t0) };
    })();
    enginePromise.catch(() => { enginePromise = null; });
  }
  return enginePromise;
}

self.onmessage = async (e) => {
  const { id, type } = e.data;
  try {
    const { engine, ms } = await load();
    if (type === 'init') {
      self.postMessage({ id, ok: true, ms });
    } else if (type === 'check') {
      const report = engine.check(new Uint8Array(e.data.bytes));
      self.postMessage({ id, ok: true, report });
    } else if (type === 'fix') {
      const { font, log } = engine.fix(new Uint8Array(e.data.bytes), e.data.options || {});
      const after = engine.check(font);
      const out = font.slice().buffer;
      self.postMessage({ id, ok: true, font: out, log, after }, [out]);
    } else {
      throw new Error('unknown message ' + type);
    }
  } catch (err) {
    self.postMessage({ id, ok: false, error: String((err && err.message) || err) });
  }
};
