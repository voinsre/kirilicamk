// Read-only helpers over the catalog written by the font pipeline (src/data/fonts.json).
// Works for any number of fonts; nothing here names a font.

import data from "@/data/fonts.json";
import type { Catalog, FontStyle, LibraryFont, FailedFont } from "./catalog";

const catalog = data as unknown as Catalog;

export const MK_UPPER = "АБВГДЃЕЖЗЅИЈКЛЉМНЊОПРСТЌУФХЦЧЏШ";
export const MK_LOWER = "абвгдѓежзѕијклљмнњопрстќуфхцчџш";
/** The 31 letter pairs, plus ѐ and ѝ (used in Macedonian to tell words apart). */
export const MK_PAIRS: Array<[string, string]> = [...MK_UPPER].map((u, i) => [u, MK_LOWER[i]]);
export const MK_EXTRA = ["ѐ", "ѝ"];
/** The seven letters Russian Cyrillic lacks. */
export const SEVEN = ["Ѓ", "Ќ", "Ѕ", "Љ", "Њ", "Џ", "Ј"];

export const cp = (ch: string) => "U+" + ch.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0");
export const cpShort = (ch: string) => ch.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0");

export function getFonts(): LibraryFont[] {
  return [...catalog.fonts].sort((a, b) => a.name.localeCompare(b.name, "en"));
}

export function getFont(slug: string): LibraryFont | undefined {
  return catalog.fonts.find((f) => f.slug === slug);
}

export function getFailed(): FailedFont[] {
  return [...catalog.failed].sort((a, b) => a.name.localeCompare(b.name, "en"));
}

// ---------------------------------------------------------------------------------------------
// THE ITALIC RULE (one place for the whole site).
// Cyrillic text is never shown in an italic style unless the catalog says that style's italic is
// Macedonian ("yes") or keeps upright structure ("not-needed"). An italic that fails, or that the
// browser shows with non-Macedonian forms (see useItalicGuard), only ever shows letters whose
// shape does not vary between Russian, Bulgarian, Serbian and Macedonian italic: SAFE_TEXT.
// The hero's hand-built "wrong" example is the only place Russian forms appear on purpose.
// ---------------------------------------------------------------------------------------------

/** Letters whose italic shape is the same in every Cyrillic tradition. */
export const SAFE_TEXT = "Ѕѕ Џџ Љљ Њњ Јј Жж Фф";
/** Letters whose italic shape differs: the ones a wrong italic gets wrong. */
export const VARYING = /[бгдптѓБГДПТЃ]/;

/** True when Cyrillic may be set in this style. Upright styles always pass. */
export const italicTrusted = (s: Pick<FontStyle, "italic" | "macedonianItalic">) =>
  !s.italic || s.macedonianItalic === "yes" || s.macedonianItalic === "not-needed";

/** Text to set in a style: the given text when allowed, otherwise SAFE_TEXT.
 *  `guard` is the browser check from useItalicGuard ("bad" when lang=mk renders non-Macedonian forms). */
export function specimenText(s: Pick<FontStyle, "italic" | "macedonianItalic">, text: string, guard: "ok" | "bad" | "wait" = "ok"): string {
  if (!s.italic) return text;
  if (!italicTrusted(s) || guard === "bad") return VARYING.test(text) ? SAFE_TEXT : text;
  return text;
}

/** Whether the text may be set in this style as is (used for font names, which are not replaced). */
export const canSet = (s: Pick<FontStyle, "italic" | "macedonianItalic">, text: string, guard: "ok" | "bad" | "wait" = "ok") =>
  !s.italic || !VARYING.test(text) || (italicTrusted(s) && guard === "ok");

/** The style a specimen shows. Upright first (regular, else the first upright). An italic is chosen only
 *  when asked for (preferItalic) or when the family has no upright, and then a trusted italic first. */
export function previewStyle(font: LibraryFont, preferItalic = false): FontStyle {
  const s = font.styles;
  const trustedItalic = s.find((x) => x.italic && x.macedonianItalic === "yes") ?? s.find((x) => x.italic && italicTrusted(x));
  if (preferItalic && trustedItalic) return trustedItalic;
  const up = s.filter((x) => !x.italic);
  return up.find((x) => x.weight === 400) ?? up[0] ?? trustedItalic ?? s[0];
}

export const hasUpright = (f: LibraryFont) => f.styles.some((s) => !s.italic);

/** A few fonts for the home page strip: varied categories, Macedonian italics first. Deterministic. */
export function featured(n = 4): LibraryFont[] {
  const fonts = getFonts().sort(
    (a, b) => Number(b.hasMacedonianItalic) - Number(a.hasMacedonianItalic) || a.name.localeCompare(b.name, "en"),
  );
  const out: LibraryFont[] = [];
  const seen = new Set<string>();
  for (const f of fonts) {
    if (out.length < n && !seen.has(f.category)) { out.push(f); seen.add(f.category); }
  }
  for (const f of fonts) if (out.length < n && !out.includes(f)) out.push(f);
  return out;
}

export function formatBytes(n: number, lang: "mk" | "en"): string {
  const dec = lang === "mk" ? "," : ".";
  if (n >= 1024 * 1024) return (n / 1024 / 1024).toFixed(1).replace(".", dec) + " MB";
  return Math.max(1, Math.round(n / 1024)) + " KB";
}

/** "Variable, 100 to 900" style range text for a family. */
export function weightRange(font: LibraryFont): { min: number; max: number } {
  let min = Infinity, max = -Infinity;
  for (const s of font.styles) {
    const w = s.axes.find((a) => a.tag === "wght");
    min = Math.min(min, w ? w.min : s.weight);
    max = Math.max(max, w ? w.max : s.weight);
  }
  return { min, max };
}

export const fileName = (url: string) => decodeURIComponent(url.split("/").pop() || url);
