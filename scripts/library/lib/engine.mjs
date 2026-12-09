// Loads the project engine (engine/mkfont.py, unchanged) and adds one read-only helper,
// `probe`, that returns facts the check report does not carry: variable axes, weight class
// and the naming records, so the pipeline can name files and verify Reserved Font Names.
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { loadPyodide } from 'pyodide';
import { createEngine } from '../../../engine/core.mjs';

const root = new URL('../../../', import.meta.url);

const PROBE = `
import io, json
from fontTools.ttLib import TTFont
import mkfont

def lib_clean_unique_id(data, reserved_json):
    """Name ID 3 (unique font identifier) keeps the old PostScript name and vendor after a rename; when that
    contains a Reserved Font Name, replace it with 'KMK;<new PostScript name>;<revision>'. Nothing else changes."""
    reserved = [r.lower() for r in json.loads(reserved_json)]
    font = TTFont(io.BytesIO(mkfont._bytes(data)), lazy=False)
    name = font["name"]
    ps = name.getDebugName(6) or "KMK"
    rev = "%.3f" % font["head"].fontRevision
    changed = 0
    for rec in name.names:
        if rec.nameID != 3:
            continue
        try:
            text = rec.toUnicode()
        except Exception:
            continue
        if any(r in text.lower() for r in reserved):
            rec.string = "KMK;%s;%s" % (ps, rev)
            changed += 1
    if not changed:
        return None
    buf = io.BytesIO()
    font.save(buf)
    return buf.getvalue()

def lib_probe(data):
    font = TTFont(io.BytesIO(mkfont._bytes(data)), lazy=False)
    axes = []
    if "fvar" in font:
        for a in font["fvar"].axes:
            axes.append({"tag": a.axisTag, "min": a.minValue, "max": a.maxValue, "default": a.defaultValue})
    names = []
    for rec in font["name"].names:
        try:
            names.append({"id": rec.nameID, "platform": rec.platformID, "text": rec.toUnicode()})
        except Exception:
            pass
    return json.dumps({
        "axes": axes,
        "weightClass": font["OS/2"].usWeightClass if "OS/2" in font else 400,
        "names": names,
        "glyphCount": len(font.getGlyphOrder()),
    }, ensure_ascii=False)
`;

/** engineDir: optional folder with another engine version (mkfont.py + config/macedonian.json). */
export async function loadLibraryEngine({ engineDir } = {}) {
  const pyodide = await loadPyodide();
  const base = engineDir ? pathToFileURL(engineDir.replace(/[\\/]*$/, '/')) : new URL('engine/', root);
  const engineSource = await readFile(new URL('mkfont.py', base), 'utf8');
  const configJson = await readFile(new URL('config/macedonian.json', base), 'utf8');
  const engine = await createEngine({ pyodide, engineSource, configJson });
  pyodide.runPython(PROBE);
  const probeFn = pyodide.globals.get('lib_probe');
  engine.probe = (bytes) => JSON.parse(probeFn(bytes));
  const cleanFn = pyodide.globals.get('lib_clean_unique_id');
  /** Returns new bytes when name ID 3 carried a Reserved Font Name, else the same bytes. */
  engine.cleanUniqueId = (bytes, reserved) => {
    const res = cleanFn(bytes, JSON.stringify(reserved));
    if (res === undefined || res === null) return bytes;
    const out = res.toJs();
    res.destroy();
    return out;
  };
  engine.config = JSON.parse(configJson);
  engine.version = createHash('sha256').update(engineSource).update(configJson).digest('hex').slice(0, 12);
  engine.dir = engineDir ?? 'engine/';
  return engine;
}
