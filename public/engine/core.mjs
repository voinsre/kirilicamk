// Environment-neutral wrapper around the Python engine (engine/mkfont.py).
// Works the same in Node and in a browser: the caller supplies a Pyodide
// instance, the engine source and the config. Plain data in, plain data out,
// so a UI, a CLI, tests or an MCP server can all call the same two functions.

export async function createEngine({ pyodide, engineSource, configJson }) {
  await pyodide.loadPackage('fonttools', { messageCallback() {} });
  pyodide.FS.mkdirTree('/mkfont');
  pyodide.FS.writeFile('/mkfont/mkfont.py', engineSource);
  pyodide.runPython('import sys\nif "/mkfont" not in sys.path: sys.path.insert(0, "/mkfont")');
  const mod = pyodide.pyimport('mkfont');
  const cfg = typeof configJson === 'string' ? configJson : JSON.stringify(configJson);

  return {
    /** check(fontBytes, options?) -> report object */
    check(fontBytes, options = {}) {
      return JSON.parse(mod.check_json(fontBytes, cfg, JSON.stringify(options)));
    },
    /** fix(fontBytes, options?) -> { font: Uint8Array, log: object } */
    fix(fontBytes, options = {}) {
      const res = mod.fix_json(fontBytes, cfg, JSON.stringify(options));
      const [font, log] = res.toJs();
      res.destroy();
      return { font, log: JSON.parse(log) };
    },
    /** TEST FIXTURES ONLY: copy of the font with the given characters removed from cmap. */
    stripChars(fontBytes, chars, options = {}) {
      const res = mod.strip_chars(fontBytes, chars, JSON.stringify(options));
      const out = res.toJs();
      res.destroy();
      return out;
    },
    /** TEST FIXTURES ONLY: copy of the font without the given Cyrillic language systems, e.g. 'MKD,SRB'. */
    /** TEST FIXTURES ONLY: copy of the font whose Cyrillic locl rules no longer change the given letters. */
    stripLoclChars(fontBytes, chars, options = {}) {
      const res = mod.strip_locl_chars(fontBytes, chars, JSON.stringify(options));
      const out = res.toJs();
      res.destroy();
      return out;
    },
    stripLangsys(fontBytes, tags, options = {}) {
      const res = mod.strip_langsys(fontBytes, tags, JSON.stringify(options));
      const out = res.toJs();
      res.destroy();
      return out;
    },
    /** glyphOrder(fontBytes) -> string[] (glyph names by glyph id) */
    glyphOrder(fontBytes, options = {}) {
      return JSON.parse(mod.glyph_order_json(fontBytes, JSON.stringify(options)));
    },
  };
}
