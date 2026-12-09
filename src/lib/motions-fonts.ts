// Server side of the motion library: turns a preset's font references (slug + style id) into
// plain MotionFont data read from the catalog. No font path is written anywhere else.

import { getFont, getFonts } from "./fonts";
import type { FontStyle, LibraryFont } from "./catalog";
import type { FontNeed, FontRef, Motion, MotionFont } from "./motions";

const axis = (s: FontStyle, tag: string): [number, number] | null => {
  const a = s.axes.find((x) => x.tag === tag);
  return a ? [a.min, a.max] : null;
};

/** Whether a style can carry a preset. An italic is only ever used when its Macedonian forms are the default. */
function fits(need: FontNeed, font: LibraryFont, s: FontStyle): boolean {
  if (s.italic && s.macedonianItalic !== "yes") return false;
  if (need === "italic") return s.italic;
  if (s.italic) return false;
  if (need === "wght") return !!axis(s, "wght");
  if (need === "wdth") return !!axis(s, "wdth");
  if (need === "script") return font.category === "cursive";
  return true;
}

const FALLBACK: Record<LibraryFont["category"], string> = {
  serif: "serif",
  "sans-serif": "sans-serif",
  monospace: "monospace",
  display: "serif",
  cursive: "cursive",
};

function toMotionFont(font: LibraryFont, s: FontStyle, weight?: number): MotionFont {
  const wght = axis(s, "wght");
  return {
    slug: font.slug,
    name: font.name,
    style: s.id,
    italic: s.italic,
    weight: wght ? Math.min(wght[1], Math.max(wght[0], weight ?? s.weight)) : s.weight,
    fileWeight: s.weight,
    wght,
    wdth: axis(s, "wdth"),
    webFile: s.webFile,
    licenceFile: font.licenceFile,
    licence: font.licence === "OFL-1.1" ? "SIL Open Font License 1.1" : "Apache License 2.0",
    copyright: font.copyright,
    fallback: FALLBACK[font.category],
  };
}

function resolve(need: FontNeed, ref: FontRef): MotionFont | null {
  const font = getFont(ref.slug);
  const s = font?.styles.find((x) => x.id === ref.style);
  return font && s && fits(need, font, s) ? toMotionFont(font, s, ref.weight) : null;
}

/** The fonts a preset can be set in, its default first. If the catalog no longer has any of the
 *  preferred ones, the first fonts in the catalog that fit are used instead. */
export function fontsFor(m: Motion): MotionFont[] {
  const out = m.fonts.map((r) => resolve(m.need, r)).filter((f): f is MotionFont => !!f);
  if (out.length) return out;
  for (const font of getFonts()) {
    const s = font.styles.find((x) => fits(m.need, font, x));
    if (s) out.push(toMotionFont(font, s));
    if (out.length === 3) break;
  }
  return out;
}

export const fontFor = (m: Motion): MotionFont => fontsFor(m)[0];
