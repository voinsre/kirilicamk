// The contract between the font pipeline (scripts/library) and the site.
// The pipeline writes src/data/fonts.json in this shape; pages only read it.

export type FontCategory = 'serif' | 'sans-serif' | 'monospace' | 'display' | 'cursive';

/** Kind of italic б a style shows by default. */
export type ItalicBe = 'serbian-type' | 'standard';

export interface FontAxis {
  tag: string; // e.g. "wght"
  min: number;
  max: number;
  default: number;
}

export interface FontStyle {
  /** Unique within the family, e.g. "regular", "italic". */
  id: string;
  /** English label, e.g. "Regular", "Italic". The UI translates it. */
  label: string;
  italic: boolean;
  variable: boolean;
  /** Empty for static files. */
  axes: FontAxis[];
  /** Weight of a static file, or the default wght of a variable one. */
  weight: number;
  /** Public URL of the file people download, e.g. "/fonts/noto-serif-mk/NotoSerifMK-Italic.ttf". */
  file: string;
  /** Public URL used for on-page previews (woff2 when available, otherwise the same as `file`). */
  webFile: string;
  /** Unique CSS font-family to declare in @font-face for previews, e.g. "kmk-noto-serif-mk-italic". */
  cssFamily: string;
  /** Size of `file` in bytes. */
  bytes: number;
  /** True when the fixer changed this file. */
  rebuilt: boolean;
  /** Plain-English list of what the fixer changed. Empty when not rebuilt. */
  changes: string[];
  /**
   * Letters that kirilicamk.com built for this style from the font's own shapes (strokes, bars, accents),
   * because the designer drew no Macedonian form, e.g. ["г", "п", "т", "ѓ", "д"]. Empty when every letter
   * is the designer's own. Say so on the font page wherever this is not empty.
   */
  reconstructedLetters: string[];
  /**
   * For italic styles: "yes" when г д п т show Macedonian forms by default,
   * "not-needed" for slanted uprights that keep upright letter structure.
   * Null for upright styles.
   */
  macedonianItalic: 'yes' | 'not-needed' | null;
  /** Null for upright styles. */
  italicBe: ItalicBe | null;
}

/** Licences the library accepts. Bitstream Vera is the licence of the DejaVu fonts. */
export type Licence = 'OFL-1.1' | 'Apache-2.0' | 'Bitstream-Vera';
export const LICENCE_SHORT: Record<Licence, string> = { 'OFL-1.1': 'OFL 1.1', 'Apache-2.0': 'Apache 2.0', 'Bitstream-Vera': 'Bitstream Vera' };
export const LICENCE_LONG: Record<Licence, string> = { 'OFL-1.1': 'SIL Open Font License 1.1', 'Apache-2.0': 'Apache License 2.0', 'Bitstream-Vera': 'Bitstream Vera Licence' };

export interface LibraryFont {
  /** URL slug, lowercase ASCII with hyphens. */
  slug: string;
  /** Name shown on the site and in font menus, e.g. "Noto Serif MK". */
  name: string;
  /** Name of the font this is, or is built from, e.g. "Noto Serif". */
  originalName: string;
  category: FontCategory;
  /** "as-published": files are untouched. "rebuilt-mk": at least one file was changed by the fixer. */
  status: 'as-published' | 'rebuilt-mk';
  licence: Licence;
  /** Public URL of the licence text shipped with the font. */
  licenceFile: string;
  /** Copyright line from the font or its licence file. */
  copyright: string;
  /** Reserved Font Names declared by the original, if any. */
  reservedFontNames: string[];
  source: {
    /** e.g. "google/fonts" */
    repo: string;
    /** Path inside the repo, e.g. "ofl/notoserif" */
    path: string;
    /** Link a visitor can open. */
    url: string;
  };
  weights: 'single' | 'multiple' | 'variable';
  hasItalic: boolean;
  /** True when the family has an italic whose г д п т show Macedonian forms by default. */
  hasMacedonianItalic: boolean;
  /** Kind of italic б across the family's italics. Null when there is no italic. */
  italicBe: ItalicBe | null;
  styles: FontStyle[];
  /**
   * Styles of the original family that are NOT offered here, with the reason,
   * e.g. { label: "Italic", reason: "No Macedonian forms of г, д, п, т", reasonCode: "no-macedonian-italic" }.
   */
  excludedStyles: Array<{
    label: string;
    reason: string;
    reasonCode: 'no-macedonian-italic' | 'missing-letters' | 'awaiting-new-name' | 'other';
  }>;
  /** Public URL of a zip with every file of the family plus the licence. */
  zipFile: string;
  /** ISO date (YYYY-MM-DD) the files were tested. */
  testedAt: string;
}

export interface FailedFont {
  name: string;
  category: FontCategory;
  /** Plain-English reasons, e.g. "Missing Ѕ, Ј, Љ, Њ, Џ". */
  reasons: string[];
  /** Machine codes for the same reasons, for translation. */
  reasonCodes: Array<
    | 'missing-letters'
    | 'no-macedonian-italic'
    | 'bulgarian-forms-default'
    | 'wrong-cursive-forms'
    | 'licence'
    | 'other'
  >;
  /** Letters that are missing, when that is the reason. */
  missingLetters?: string;
  sourceUrl: string;
  /** ISO date (YYYY-MM-DD) the font was tested. */
  testedAt: string;
}

export interface Catalog {
  /** ISO timestamp. */
  generatedAt: string;
  fonts: LibraryFont[];
  /** Fonts that were tested and did not qualify. Shown publicly with their test date. */
  failed: FailedFont[];
}
