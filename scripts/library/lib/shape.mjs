// HarfBuzz helpers (same approach as _prototypes/fixer-prototype/test/run.mjs).
import * as hb from 'harfbuzzjs';

const faces = new Map();

export function clearShapeCache() {
  faces.clear();
}

function hbFont(bytes, variations) {
  if (!faces.has(bytes)) faces.set(bytes, { face: new hb.Face(new hb.Blob(bytes), 0), fonts: new Map() });
  const entry = faces.get(bytes);
  const key = JSON.stringify(variations ?? null);
  if (!entry.fonts.has(key)) {
    const font = new hb.Font(entry.face);
    if (variations) font.setVariations(Object.entries(variations).map(([t, v]) => new hb.Variation(t, v)));
    entry.fonts.set(key, font);
  }
  return entry.fonts.get(key);
}

/** Unicode code points in the font's cmap. */
export function unicodes(bytes) {
  hbFont(bytes);
  return new Set(faces.get(bytes).face.collectUnicodes());
}

/**
 * Shape Cyrillic text with NO language unless one is given (what Word, Canva and most
 * design tools do). Returns one entry per character: glyph name, outline path, advance.
 */
export function shape(bytes, text, { language, variations } = {}) {
  const font = hbFont(bytes, variations);
  const buf = new hb.Buffer();
  buf.addText(text);
  buf.setDirection(hb.Direction.LTR);
  buf.setScript('Cyrl');
  if (language) buf.setLanguage(language);
  hb.shape(font, buf, []);
  const infos = buf.getGlyphInfos();
  const pos = buf.getGlyphPositions();
  const run = [...text].map((ch) => ({ ch, n: 0, gid: -1, name: '', adv: 0, path: '' }));
  infos.forEach((g, i) => {
    const r = run[g.cluster];
    r.n += 1;
    r.gid = r.n === 1 ? g.codepoint : -2;
    r.notdef = r.notdef || g.codepoint === 0;
    r.name += (r.name ? '+' : '') + font.glyphName(g.codepoint);
    r.adv += pos[i].xAdvance;
    r.path += font.glyphToPath(g.codepoint) + '|';
  });
  return run;
}

export const samePath = (a, b) => a.path === b.path;

/**
 * Letters whose untagged (or mk-tagged) glyph differs from the font's own Russian-tagged glyph.
 * Macedonian uses the same upright forms as Russian, so any difference among these letters means
 * the default (or Macedonian-tagged) forms are another language's, in practice Bulgarian.
 */
export const BULGARIAN_PROBE_UPRIGHT = 'вгджзиклптцшДЛФ'; // ю is not a Macedonian letter
export const BULGARIAN_PROBE_ITALIC = 'вжзиклцшДЛФ'; // б г д п т are judged by the italic rule

export function nonStandardDefaults(bytes, letters, variations) {
  const ru = shape(bytes, letters, { language: 'ru', variations });
  const bg = shape(bytes, letters, { language: 'bg', variations });
  const none = shape(bytes, letters, { variations });
  const mk = shape(bytes, letters, { language: 'mk', variations });
  const out = { untagged: '', mkTagged: '', hasRussianForms: false, hasBulgarianForms: false };
  for (let i = 0; i < none.length; i++) {
    if (ru[i].path !== bg[i].path) {
      out.hasRussianForms = true;
      out.hasBulgarianForms = true;
    }
    if (none[i].path !== ru[i].path) out.untagged += none[i].ch;
    if (mk[i].path !== ru[i].path) out.mkTagged += mk[i].ch;
  }
  return out;
}

/** Vertical extent of a HarfBuzz SVG path (y values are every second number). */
export function bbox(svgPath) {
  const nums = (svgPath.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
  const ys = nums.filter((_, i) => i % 2 === 1);
  return { yMin: Math.min(...ys), yMax: Math.max(...ys) };
}

/**
 * Shape of an italic д by geometry (owner decision, 2026-12-09 evening: Macedonian italic д is g-like).
 * g-like: descends clearly below the baseline (more than 15% of the x-height) and does not rise above
 * the x-height (10% overshoot allowed). round: rises above the x-height (the ∂ with an ascender).
 */
export function deShape(dePath, xPath) {
  const xh = bbox(xPath).yMax;
  const b = bbox(dePath);
  const kind = b.yMin < -0.15 * xh && b.yMax < 1.1 * xh ? 'g-like' : b.yMax >= 1.1 * xh ? 'round (∂, ascender)' : 'print (no tail, no ascender)';
  return { kind, top: Math.round(b.yMax), bottom: Math.round(b.yMin), xHeight: Math.round(xh) };
}
export const isGLike = (dePath, xPath) => deShape(dePath, xPath).kind === 'g-like';

/** Vertical extent of every closed contour of a HarfBuzz SVG path. */
export function contourBoxes(svgPath) {
  return svgPath.split('M').filter((p) => p.trim()).map((p) => bbox('M' + p));
}

/**
 * Italic ѓ (owner decision): the barred г plus the font's acute, placed above the bar without touching it.
 * gePath / gjePath / xPath: outlines of г, ѓ and х as shaped. Returns { ok, why, ... } in font units.
 */
export function gjeShape(gePath, gjePath, xPath) {
  const xh = bbox(xPath).yMax;
  const geTop = bbox(gePath).yMax;
  const boxes = contourBoxes(gjePath);
  const accent = boxes.filter((b) => b.yMax > geTop + 0.03 * xh);
  const body = boxes.filter((b) => !accent.includes(b));
  const bodyTop = body.length ? Math.max(...body.map((b) => b.yMax)) : -Infinity;
  const gap = accent.length ? Math.min(...accent.map((b) => b.yMin)) - bodyTop : null;
  const barredGe = geTop > 1.12 * xh;
  const bodyIsBarred = Math.abs(bodyTop - geTop) <= 0.03 * xh;
  let why = null;
  if (!barredGe) why = 'г has no bar';
  else if (!bodyIsBarred) why = 'ѓ is not built on the barred г';
  else if (!accent.length) why = 'ѓ has no accent above the bar';
  else if (gap <= 0) why = 'the accent touches the bar';
  return { ok: !why, why, geTop: Math.round(geTop), bodyTop: Math.round(bodyTop), gap: gap === null ? null : Math.round(gap), xHeight: Math.round(xh) };
}
