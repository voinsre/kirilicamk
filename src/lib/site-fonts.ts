// The site's own type, self-hosted by next/font (downloaded at build time; no request goes to Google).
// Noto Serif Display: display, headings and the hero (its italic carries the Macedonian forms through locl MKD).
// Golos Text: interface and body. Sofia Sans: only the print demonstration on the home page and in Learn,
// where it shows Bulgarian shapes for Macedonian text (so it is not preloaded).
import { Golos_Text, Noto_Sans, Noto_Serif_Display, Sofia_Sans } from "next/font/google";

export const serif = Noto_Serif_Display({
  subsets: ["cyrillic", "latin"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

export const sans = Golos_Text({
  subsets: ["cyrillic", "latin"],
  variable: "--font-sans",
  display: "swap",
  // no Arial-metric fallback face: it would catch ѐ, ѝ and δ, which Golos does not have, before Noto Sans
  adjustFontFallback: false,
});

// Golos Text has no ѐ, ѝ or Greek. Noto Sans fills those single glyphs; the browser downloads it
// only on pages that use one of them.
export const sansFill = Noto_Sans({
  subsets: ["cyrillic", "greek"],
  variable: "--font-sans-fill",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

export const sofia = Sofia_Sans({
  subsets: ["cyrillic"],
  variable: "--font-sofia",
  display: "swap",
  preload: false,
});

export const fontVars = `${serif.variable} ${sans.variable} ${sansFill.variable} ${sofia.variable}`;
