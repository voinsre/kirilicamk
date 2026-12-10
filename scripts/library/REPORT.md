# Font library build report

Generated 2026-12-10T16:04:17.120Z by `node scripts/library/build.mjs` (`npm run library`). Test date on every entry: 2026-12-09.

## Totals

| | Count |
|---|---|
| Families downloaded and tested | 70 (72.0 MB in `fonts-src/google/`) |
| Offered, every offered file as published | 22 |
| Offered, rebuilt (at least one file changed; named "<original> KMK", or "KMK <Category> <n>" when the original reserves its name) | 40 |
| Offered but partly (some styles excluded for a reason; counted in the two rows above) | 5 |
| Failed (listed publicly in `failed`) | 8 |
| Styles offered | 121 (95 rebuilt) |
| Size of `public/fonts/` | 130.9 MB |

| Category | Offered | Failed |
|---|---|---|
| serif | 19 | 0 |
| sans-serif | 26 | 0 |
| monospace | 8 | 0 |
| display | 5 | 2 |
| cursive | 4 | 6 |

## Rules applied

- Default fix only (tiers 1 and 2). Tier 3 never runs; the build stops if a fix log ever reports it.
- Upright: all 31 Macedonian letters upper and lower plus ѐ ѝ (tier 2 may add missing ones), and no Bulgarian default forms. Bulgarian forms are found by shaping вгджзиклптцшДЛФ (Macedonian letters only) with HarfBuzz untagged and tagged `mk`, and comparing with the font's own `ru` output; a т drawn like m in an upright, non-script font counts too.
- Italic: offered only if, after the default fix, г п т show Macedonian forms with no language tag, or the italic keeps upright letter structure (`macedonianItalic: "not-needed"`). д (owner decisions, evening of 2026-12-09): a cursive italic needs the g-like д (tail below the line, printed or looped), a printed italic (slanted upright) needs the printed д on its foot bar, and the round ∂ is wrong in both. The primary signal is the engine's outline reading of the file (`forms.д.default.shape`, engine configVersion 5, `forms.italic.д = "by-style"`); tagged mk must show the same glyph as untagged; a geometric test is a second opinion and any disagreement is listed. Italic б is Serbian-type where the font has one; a standard б is allowed and recorded in `italicBe`.
- Naming (owner decision, 2026-12-09): Reserved Font Names are read from the name table AND the header of the family's OFL.txt. A family that reserves no name and has any rebuilt style is published as "<original> KMK". A family that reserves its name and needs any change is published entirely as "KMK <Category> <n>" (Serif, Sans, Mono, Display, Script), with stable numbers kept in scripts/library/names.json; it still credits the original, whose copyright and licence are kept. A family that needs no change keeps its original name and files. In a rebuilt family every offered style is renamed, so the family installs under one name.
- Reconstruction (engine tier 4): run only when the default fix is not enough, on the original file, and published only when the output is library-eligible AND the family is "pass" or "pass with notes" in engine/recon-verdicts.json. Letters built this way are listed per style in `reconstructedLetters` and named in `changes`. A ѓ built by the default fix (barred г plus the font's acute) needs the family under gjeBuiltByDefaultFix or a pass verdict.
- A family with no passing style goes to `failed`, with the original's faults in plain words.
- Script fonts (switch `STRICT_SCRIPT_FORMS` in build.mjs, now ON): upright files with joined handwritten letters are judged like italics. See "Overrides and judgement calls".

## Families

| Family | Category | Outcome | Styles offered | Excluded (why) | Rebuilt: what changed | Italic б |
|---|---|---|---|---|---|---|
| DejaVu Sans KMK (from DejaVu Sans) | sans-serif | rebuilt-mk | Book*, Bold*, Oblique*, Bold Oblique* | Extra Light: other | Book: renamed only / Bold: renamed only / Oblique: Italic б now shows the font's own Serbian-type form (like a Greek delta) by default. / Bold Oblique: Italic б now shows the font's own Serbian-type form (like a Greek delta) by default. | serbian-type (slanted upright), serbian-type (slanted upright) |
| DejaVu Sans Condensed KMK (from DejaVu Sans Condensed) | sans-serif | rebuilt-mk | Condensed*, Condensed Bold*, Condensed Oblique*, Condensed Bold Oblique* | - | Condensed: renamed only / Condensed Bold: renamed only / Condensed Oblique: Italic б now shows the font's own Serbian-type form (like a Greek delta) by default. / Condensed Bold Oblique: Italic б now shows the font's own Serbian-type form (like a Greek delta) by default. | serbian-type (slanted upright), serbian-type (slanted upright) |
| DejaVu Sans Mono KMK (from DejaVu Sans Mono) | monospace | rebuilt-mk | Book*, Bold*, Oblique*, Bold Oblique* | - | Book: renamed only / Bold: renamed only / Oblique: Italic б now shows the font's own Serbian-type form (like a Greek delta) by default. Added a Macedonian language entry, so text marked as Macedonian shows the same forms. / Bold Oblique: Italic б now shows the font's own Serbian-type form (like a Greek delta) by default. Added a Macedonian language entry, so text marked as Macedonian shows the same forms. | serbian-type (slanted upright), serbian-type (slanted upright) |
| DejaVu Serif KMK (from DejaVu Serif) | serif | rebuilt-mk | Book*, Bold*, Italic*, Bold Italic* | - | Book: renamed only / Bold: renamed only / Italic: ѓ built from the font's own letters and accents, because the font has no correct Macedonian italic form for it. Made by kirilicamk.com, not by the font's designer. Macedonian italic forms of г, д, п, т made the default, so they show in every app with no language setting (the font's own designs, from its Macedonian rules). Italic б now shows the font's own Serbian-type form (like a Greek delta) by default. / Bold Italic: ѓ built from the font's own letters and accents, because the font has no correct Macedonian italic form for it. Made by kirilicamk.com, not by the font's designer. Macedonian italic forms of г, д, п, т made the default, so they show in every app with no language setting (the font's own designs, from its Macedonian rules). Italic б now shows the font's own Serbian-type form (like a Greek delta) by default. | serbian-type, serbian-type |
| DejaVu Serif Condensed KMK (from DejaVu Serif Condensed) | serif | rebuilt-mk | Condensed*, Condensed Bold*, Condensed Italic*, Condensed Bold Italic* | - | Condensed: renamed only / Condensed Bold: renamed only / Condensed Italic: ѓ built from the font's own letters and accents, because the font has no correct Macedonian italic form for it. Made by kirilicamk.com, not by the font's designer. Macedonian italic forms of г, д, п, т made the default, so they show in every app with no language setting (the font's own designs, from its Macedonian rules). Italic б now shows the font's own Serbian-type form (like a Greek delta) by default. / Condensed Bold Italic: ѓ built from the font's own letters and accents, because the font has no correct Macedonian italic form for it. Made by kirilicamk.com, not by the font's designer. Macedonian italic forms of г, д, п, т made the default, so they show in every app with no language setting (the font's own designs, from its Macedonian rules). Italic б now shows the font's own Serbian-type form (like a Greek delta) by default. | serbian-type, serbian-type |
| Noto Serif KMK (from Noto Serif) | serif | rebuilt-mk | Regular (var)*, Italic (var)* | - | Regular: renamed only / Italic: ѓ built from the font's own letters and accents, because the font has no correct Macedonian italic form for it. Made by kirilicamk.com, not by the font's designer. Macedonian italic forms of г, д, п, т made the default, so they show in every app with no language setting (the font's own designs, from its Macedonian rules). Italic б now shows the font's own Serbian-type form (like a Greek delta) by default. | serbian-type |
| Noto Serif Display KMK (from Noto Serif Display) | display | rebuilt-mk | Regular (var)*, Italic (var)* | - | Regular: renamed only / Italic: ѓ built from the font's own letters and accents, because the font has no correct Macedonian italic form for it. Made by kirilicamk.com, not by the font's designer. Macedonian italic forms of г, д, п, т made the default, so they show in every app with no language setting (the font's own designs, from its Macedonian rules). Italic б now shows the font's own Serbian-type form (like a Greek delta) by default. | serbian-type |
| KMK Serif 7 (from Source Serif 4) | serif | rebuilt-mk | Regular (var)*, Italic (var)* | - | Regular: renamed only / Italic: ѓ built from the font's own letters and accents, because the font has no correct Macedonian italic form for it. Made by kirilicamk.com, not by the font's designer. Macedonian italic forms of г, д, п, т made the default, so they show in every app with no language setting (the font's own designs, from its Macedonian rules). Italic б now shows the font's own Serbian-type form (like a Greek delta) by default. | serbian-type |
| KMK Serif 2 (from Lora) | serif | rebuilt-mk | Regular (var)*, Italic (var)* | - | Regular: renamed only / Italic: ѓ built from the font's own letters and accents, because the font has no correct Macedonian italic form for it. Made by kirilicamk.com, not by the font's designer. Macedonian italic forms of г, д, п, т made the default, so they show in every app with no language setting (the font's own designs, from its Serbian rules). Italic б now shows the font's own Serbian-type form (like a Greek delta) by default. | serbian-type |
| Literata KMK (from Literata) | serif | rebuilt-mk, partly | Italic (var)* | Regular: missing-letters | Italic: г, п, т, ѓ and д built from the font's own letters and accents, because the font has no correct Macedonian italic form for them. Made by kirilicamk.com, not by the font's designer. Added a Macedonian language entry, so text marked as Macedonian shows the same forms. Added ѐ, Ѐ, built from the font's own letters and accents, with the same widths and kerning as the base letters. | standard |
| KMK Serif 6 (from PT Serif) | serif | rebuilt-mk | Regular*, Bold*, Italic*, Bold Italic* | - | Regular: Added ѐ, ѝ, Ѐ, Ѝ, built from the font's own letters and accents, with the same widths and kerning as the base letters. / Bold: Added ѐ, ѝ, Ѐ, Ѝ, built from the font's own letters and accents, with the same widths and kerning as the base letters. / Italic: г, п, т, ѓ and д built from the font's own letters and accents, because the font has no correct Macedonian italic form for them. Made by kirilicamk.com, not by the font's designer. д is composed from the font's own q (bowl and stem) and the tail of its j, because the font's only g is the two-storey form. Added a Macedonian language entry, so text marked as Macedonian shows the same forms. Added ѐ, ѝ, Ѐ, Ѝ, built from the font's own letters and accents, with the same widths and kerning as the base letters. / Bold Italic: г, п, т, ѓ and д built from the font's own letters and accents, because the font has no correct Macedonian italic form for them. Made by kirilicamk.com, not by the font's designer. д is composed from the font's own q (bowl and stem) and the tail of its j, because the font's only g is the two-storey form. Added a Macedonian language entry, so text marked as Macedonian shows the same forms. Added ѐ, ѝ, Ѐ, Ѝ, built from the font's own letters and accents, with the same widths and kerning as the base letters. | standard, standard |
| EB Garamond KMK (from EB Garamond) | serif | rebuilt-mk | Regular (var)*, Italic (var)* | - | Regular: renamed only / Italic: г, п, т, ѓ and д built from the font's own letters and accents, because the font has no correct Macedonian italic form for them. Made by kirilicamk.com, not by the font's designer. д is composed from the font's own q and the tail of its j. The font's macron is tapered; the drawn bar is a plain bar of the same weight. | standard |
| KMK Serif 5 (from Playfair Display) | serif | rebuilt-mk | Regular (var)*, Italic (var)* | - | Regular: renamed only / Italic: г, п, т, ѓ and д built from the font's own letters and accents, because the font has no correct Macedonian italic form for them. Made by kirilicamk.com, not by the font's designer. д is composed from the font's own q and the tail of its j. The bar on г п т is a hairline, as thin as the font's own macron: right at display sizes, faint in small text. | standard |
| Alegreya KMK (from Alegreya) | serif | rebuilt-mk | Regular (var)*, Italic (var)* | - | Regular: renamed only / Italic: ѓ built from the font's own letters and accents, because the font has no correct Macedonian italic form for it. Made by kirilicamk.com, not by the font's designer. Macedonian italic forms of г, д, п, т made the default, so they show in every app with no language setting (the font's own designs, from its Serbian rules). Italic б now shows the font's own Serbian-type form (like a Greek delta) by default. | serbian-type |
| Cormorant KMK (from Cormorant) | serif | rebuilt-mk | Regular (var)*, Italic (var)* | - | Regular: renamed only / Italic: ѓ built from the font's own letters and accents, because the font has no correct Macedonian italic form for it. Made by kirilicamk.com, not by the font's designer. Macedonian italic forms of г, д, п, т made the default, so they show in every app with no language setting (the font's own designs, from its Serbian rules). Italic б now shows the font's own Serbian-type form (like a Greek delta) by default. | serbian-type |
| Spectral KMK (from Spectral) | serif | rebuilt-mk | Regular*, Bold*, Italic*, Bold Italic* | Extra Bold, Extra Bold Italic, Extra Light, Extra Light Italic, Light, Light Italic, Medium, Medium Italic, Semi Bold, Semi Bold Italic: other | Regular: Added ѐ, ѝ, Ѐ, Ѝ, built from the font's own letters and accents, with the same widths and kerning as the base letters. / Bold: Added ѐ, ѝ, Ѐ, Ѝ, built from the font's own letters and accents, with the same widths and kerning as the base letters. / Italic: ѓ built from the font's own letters and accents, because the font has no correct Macedonian italic form for it. Made by kirilicamk.com, not by the font's designer. Macedonian italic forms of г, д, п, т made the default, so they show in every app with no language setting (the font's own designs, from its Serbian rules). Italic б now shows the font's own Serbian-type form (like a Greek delta) by default. Added a Macedonian language entry, so text marked as Macedonian shows the same forms. Added ѐ, ѝ, Ѐ, Ѝ, built from the font's own letters and accents, with the same widths and kerning as the base letters. / Bold Italic: ѓ built from the font's own letters and accents, because the font has no correct Macedonian italic form for it. Made by kirilicamk.com, not by the font's designer. Macedonian italic forms of г, д, п, т made the default, so they show in every app with no language setting (the font's own designs, from its Serbian rules). Italic б now shows the font's own Serbian-type form (like a Greek delta) by default. Added a Macedonian language entry, so text marked as Macedonian shows the same forms. Added ѐ, ѝ, Ѐ, Ѝ, built from the font's own letters and accents, with the same widths and kerning as the base letters. | serbian-type, serbian-type |
| KMK Serif 3 (from Merriweather) | serif | rebuilt-mk | Regular (var)*, Italic (var)* | - | Regular: renamed only / Italic: ѓ built from the font's own letters and accents, because the font has no correct Macedonian italic form for it. Made by kirilicamk.com, not by the font's designer. Macedonian italic forms of г, д, п, т made the default, so they show in every app with no language setting (the font's own designs, from its Serbian rules). Italic б now shows the font's own Serbian-type form (like a Greek delta) by default. | serbian-type |
| KMK Serif 4 (from Oranienbaum) | serif | rebuilt-mk | Regular* | - | Regular: Added ѐ, ѝ, Ѐ, Ѝ, built from the font's own letters and accents, with the same widths and kerning as the base letters. | - |
| Vollkorn KMK (from Vollkorn) | serif | rebuilt-mk | Regular (var)*, Italic (var)* | - | Regular: renamed only / Italic: ѓ built from the font's own letters and accents, because the font has no correct Macedonian italic form for it. Made by kirilicamk.com, not by the font's designer. Macedonian italic forms of г, д, п, т made the default, so they show in every app with no language setting (the font's own designs, from its Serbian rules). Italic б now shows the font's own Serbian-type form (like a Greek delta) by default. Added a Macedonian language entry, so text marked as Macedonian shows the same forms. | serbian-type |
| KMK Serif 1 (from IBM Plex Serif) | serif | rebuilt-mk | Regular*, Bold*, Italic*, Bold Italic* | Extra Light, Extra Light Italic, Light, Light Italic, Medium, Medium Italic, Semi Bold, Semi Bold Italic, Thin, Thin Italic: other | Regular: renamed only / Bold: renamed only / Italic: г, п, т, ѓ and д built from the font's own letters and accents, because the font has no correct Macedonian italic form for them. Made by kirilicamk.com, not by the font's designer. д is composed from the font's own q (bowl and stem) and the tail of its j, because the font's only g is the two-storey form. Added a Macedonian language entry, so text marked as Macedonian shows the same forms. / Bold Italic: г, п, т, ѓ and д built from the font's own letters and accents, because the font has no correct Macedonian italic form for them. Made by kirilicamk.com, not by the font's designer. д is composed from the font's own q (bowl and stem) and the tail of its j, because the font's only g is the two-storey form. Added a Macedonian language entry, so text marked as Macedonian shows the same forms. | standard, standard |
| Old Standard TT KMK (from Old Standard TT) | serif | rebuilt-mk | Regular*, Bold*, Italic* | - | Regular: renamed only / Bold: renamed only / Italic: г, п, т, ѓ and д built from the font's own letters and accents, because the font has no correct Macedonian italic form for them. Made by kirilicamk.com, not by the font's designer. | standard |
| Inter | sans-serif | as-published | Regular (var), Italic (var) | - | - | standard (slanted upright) |
| Golos Text KMK (from Golos Text) | sans-serif | rebuilt-mk | Regular (var)* | - | Regular: Added ѐ, ѝ, Ѐ, Ѝ, built from the font's own letters and accents, with the same widths and kerning as the base letters. | - |
| Roboto | sans-serif | as-published | Regular (var), Italic (var) | - | - | standard (slanted upright) |
| Roboto Flex KMK (from Roboto Flex) | sans-serif | rebuilt-mk | Regular (var)* | - | Regular: Added ѐ, Ѐ, built from the font's own letters and accents, with the same widths and kerning as the base letters. | - |
| Montserrat KMK (from Montserrat) | sans-serif | rebuilt-mk | Regular (var)*, Italic (var)* | - | Regular: renamed only / Italic: Italic б now shows the font's own Serbian-type form (like a Greek delta) by default. | serbian-type (slanted upright) |
| Manrope | sans-serif | as-published | Regular (var) | - | - | - |
| Onest KMK (from Onest) | sans-serif | rebuilt-mk | Regular (var)* | - | Regular: Added ѐ, ѝ, Ѐ, Ѝ, built from the font's own letters and accents, with the same widths and kerning as the base letters. | - |
| IBM Plex Sans | sans-serif | as-published, partly | Regular (var) | Italic: other | - | - |
| Open Sans KMK (from Open Sans) | sans-serif | rebuilt-mk | Regular (var)*, Italic (var)* | - | Regular: renamed only / Italic: ѓ built from the font's own letters and accents, because the font has no correct Macedonian italic form for it. Made by kirilicamk.com, not by the font's designer. Macedonian italic forms of г, д, п, т made the default, so they show in every app with no language setting (the font's own designs, from its Macedonian rules). Italic б now shows the font's own Serbian-type form (like a Greek delta) by default. | serbian-type |
| Noto Sans KMK (from Noto Sans) | sans-serif | rebuilt-mk | Regular (var)*, Italic (var)* | - | Regular: renamed only / Italic: ѓ built from the font's own letters and accents, because the font has no correct Macedonian italic form for it. Made by kirilicamk.com, not by the font's designer. Macedonian italic forms of г, д, п, т made the default, so they show in every app with no language setting (the font's own designs, from its Macedonian rules). Italic б now shows the font's own Serbian-type form (like a Greek delta) by default. | serbian-type |
| Fira Sans KMK (from Fira Sans) | sans-serif | rebuilt-mk | Regular*, Bold*, Italic*, Bold Italic* | Black, Black Italic, Extra Bold, Extra Bold Italic, Extra Light, Extra Light Italic, Light, Light Italic, Medium, Medium Italic, Semi Bold, Semi Bold Italic, Thin, Thin Italic: other | Regular: renamed only / Bold: renamed only / Italic: г, п, т, ѓ, б and д built from the font's own letters and accents, because the font has no correct Macedonian italic form for them. Made by kirilicamk.com, not by the font's designer. Added a Macedonian language entry, so text marked as Macedonian shows the same forms. / Bold Italic: г, п, т, ѓ, б and д built from the font's own letters and accents, because the font has no correct Macedonian italic form for them. Made by kirilicamk.com, not by the font's designer. Added a Macedonian language entry, so text marked as Macedonian shows the same forms. | serbian-type, serbian-type |
| Rubik | sans-serif | as-published, partly | Regular (var) | Italic: other | - | - |
| Commissioner | sans-serif | as-published | Regular (var) | - | - | - |
| Exo 2 KMK (from Exo 2) | sans-serif | rebuilt-mk | Regular (var)*, Italic (var)* | - | Regular: renamed only / Italic: г, п, т, ѓ and д built from the font's own letters and accents, because the font has no correct Macedonian italic form for them. Made by kirilicamk.com, not by the font's designer. | standard |
| Geologica | sans-serif | as-published | Regular (var) | - | - | - |
| KMK Sans 2 (from Raleway) | sans-serif | rebuilt-mk | Regular (var)*, Italic (var)* | - | Regular: renamed only / Italic: т and ѓ built from the font's own letters and accents, because the font has no correct Macedonian italic form for them. Made by kirilicamk.com, not by the font's designer. г п б д are the designer's own forms, made the default. т was drawn, with a bar matched to the designer's own barred п, and ѓ was rebuilt on the designer's г because the accent of the font's own ѓ is too close to the bar in the Black weight. Macedonian italic forms of г, д, п made the default, so they show in every app with no language setting (the font's own designs, from its Serbian rules). Italic б now shows the font's own Serbian-type form (like a Greek delta) by default. | serbian-type |
| Sofia Sans KMK (from Sofia Sans) | sans-serif | rebuilt-mk | Regular (var)*, Italic (var)* | - | Regular: Macedonian italic forms of Љ, Д, Л, Ф, в, г, д, ж, з, и, к, л, п, т, ц, ш, љ, њ, ќ, ѝ, џ made the default, so they show in every app with no language setting (the font's own designs, from its locl RUS (traditional form; the default was the Bulgarian form) rules). Italic ѓ now shows the font's own Macedonian form by default. Added a Macedonian language entry, so text marked as Macedonian shows the same forms. / Italic: г, п, т, ѓ and б built from the font's own letters and accents, because the font has no correct Macedonian italic form for them. Made by kirilicamk.com, not by the font's designer. The font's own traditional letterforms were made the default in place of its Bulgarian ones. In the italic, г п т ѓ were drawn and б uses the font's delta; д is the designer's own. Macedonian italic forms of Љ, Д, Л, Ф, в, ж, з, к, л, љ, ќ made the default, so they show in every app with no language setting (the font's own designs, from its locl RUS (traditional form; the default was the Bulgarian form) rules). Added a Macedonian language entry, so text marked as Macedonian shows the same forms. | serbian-type |
| KMK Sans 1 (from PT Sans) | sans-serif | rebuilt-mk | Regular*, Bold*, Italic*, Bold Italic* | - | Regular: Added ѐ, ѝ, Ѐ, Ѝ, built from the font's own letters and accents, with the same widths and kerning as the base letters. / Bold: Added ѐ, ѝ, Ѐ, Ѝ, built from the font's own letters and accents, with the same widths and kerning as the base letters. / Italic: г, п, т, ѓ and д built from the font's own letters and accents, because the font has no correct Macedonian italic form for them. Made by kirilicamk.com, not by the font's designer. Added a Macedonian language entry, so text marked as Macedonian shows the same forms. Added ѐ, ѝ, Ѐ, Ѝ, built from the font's own letters and accents, with the same widths and kerning as the base letters. / Bold Italic: г, п, т, ѓ and д built from the font's own letters and accents, because the font has no correct Macedonian italic form for them. Made by kirilicamk.com, not by the font's designer. Added a Macedonian language entry, so text marked as Macedonian shows the same forms. Added ѐ, ѝ, Ѐ, Ѝ, built from the font's own letters and accents, with the same widths and kerning as the base letters. | standard, standard |
| Philosopher KMK (from Philosopher) | sans-serif | rebuilt-mk | Regular*, Bold*, Italic*, Bold Italic* | - | Regular: renamed only / Bold: renamed only / Italic: г, п, т, ѓ and д built from the font's own letters and accents, because the font has no correct Macedonian italic form for them. Made by kirilicamk.com, not by the font's designer. The font has no Latin letters with a macron, so the bar follows its combining macron: square ends, not slanted. / Bold Italic: г, п, т, ѓ and д built from the font's own letters and accents, because the font has no correct Macedonian italic form for them. Made by kirilicamk.com, not by the font's designer. The font has no Latin letters with a macron, so the bar follows its combining macron: square ends, not slanted. | standard, standard |
| JetBrains Mono KMK (from JetBrains Mono) | monospace | rebuilt-mk, partly | Regular (var)* | Italic: no-macedonian-italic | Regular: Added ѐ, ѝ, Ѐ, Ѝ, built from the font's own letters and accents, with the same widths and kerning as the base letters. | - |
| KMK Mono 1 (from IBM Plex Mono) | monospace | rebuilt-mk | Regular*, Bold*, Italic*, Bold Italic* | Extra Light, Extra Light Italic, Light, Light Italic, Medium, Medium Italic, Semi Bold, Semi Bold Italic, Thin, Thin Italic: other | Regular: renamed only / Bold: renamed only / Italic: г, п, т, ѓ and д built from the font's own letters and accents, because the font has no correct Macedonian italic form for them. Made by kirilicamk.com, not by the font's designer. Fixed width is kept. The barred г is built on the mono dotless i, which has a flag and a slab foot. Added a Macedonian language entry, so text marked as Macedonian shows the same forms. / Bold Italic: г, п, т, ѓ and д built from the font's own letters and accents, because the font has no correct Macedonian italic form for them. Made by kirilicamk.com, not by the font's designer. Fixed width is kept. The barred г is built on the mono dotless i, which has a flag and a slab foot. Added a Macedonian language entry, so text marked as Macedonian shows the same forms. | standard, standard |
| Fira Code | monospace | as-published | Regular (var) | - | - | - |
| Roboto Mono | monospace | as-published | Regular (var), Italic (var) | - | - | standard (slanted upright) |
| KMK Mono 2 (from PT Mono) | monospace | rebuilt-mk | Regular* | - | Regular: Added ѐ, ѝ, Ѐ, Ѝ, built from the font's own letters and accents, with the same widths and kerning as the base letters. | - |
| Source Code Pro | monospace | as-published, partly | Regular (var) | Italic: missing-letters | - | - |
| Noto Sans Mono | monospace | as-published | Regular (var) | - | - | - |
| Unbounded | sans-serif | as-published | Regular (var) | - | - | - |
| KMK Sans 3 (from Russo One) | sans-serif | rebuilt-mk | Regular* | - | Regular: Added ѐ, ѝ, Ѐ, Ѝ, built from the font's own letters and accents, with the same widths and kerning as the base letters. | - |
| Tektur | sans-serif | as-published | Regular (var) | - | - | - |
| Rubik Mono One | sans-serif | as-published | Regular | - | - | - |
| Alice | serif | as-published | Regular | - | - | - |
| Oswald | sans-serif | as-published | Regular (var) | - | - | - |
| Yeseva One | display | as-published | Regular | - | - | - |
| Forum | display | as-published | Regular | - | - | - |
| Comfortaa | display | failed | - | Regular: Upright г, п, т show Bulgarian shapes by default, also when text is marked as Macedonian | - | - |
| Lobster | display | failed | - | Regular: Script letters г, п, т have Russian handwritten shapes and the font has no Macedonian forms | - | - |
| KMK Display 1 (from Ruslan Display) | display | rebuilt-mk | Regular* | - | Regular: Added ѐ, ѝ, Ѐ, Ѝ, built from the font's own letters and accents, with the same widths and kerning as the base letters. | - |
| Marck Script | cursive | failed | - | Regular: Script letters г, п, т have Russian handwritten shapes and the font has no Macedonian forms | - | - |
| Great Vibes | cursive | failed | - | Regular: Script letters г, п have Russian handwritten shapes and the font has no Macedonian forms | - | - |
| Caveat | cursive | failed | - | Regular: Script letters г, п, т have Russian handwritten shapes and the font has no Macedonian forms | - | - |
| Neucha KMK (from Neucha) | cursive | rebuilt-mk | Regular* | - | Regular: Added ѐ, ѝ, Ѐ, Ѝ, built from the font's own letters and accents, with the same widths and kerning as the base letters. | - |
| Bad Script | cursive | failed | - | Regular: Script letters г, п have Russian handwritten shapes and the font has no Macedonian forms | - | - |
| Pacifico | cursive | failed | - | Regular: Script letters г, п, т have Russian handwritten shapes and the font has no Macedonian forms | - | - |
| Comforter | cursive | failed | - | Regular: Script letters г, п, т have Russian handwritten shapes and the font has no Macedonian forms | - | - |
| Amatic SC | cursive | as-published | Regular, Bold | - | - | - |
| Kurale | serif | as-published | Regular | - | - | - |
| Playpen Sans | cursive | as-published | Regular (var) | - | - | - |
| Pangolin | cursive | as-published | Regular | - | - | - |
| Shantell Sans KMK (from Shantell Sans) | display | rebuilt-mk | Regular (var)*, Italic (var)* | - | Regular: renamed only / Italic: Italic б now shows the font's own Serbian-type form (like a Greek delta) by default. | serbian-type (slanted upright) |

`*` = rebuilt file. "What changed" is the plain text the site shows (`changes`); every rebuilt file was also renamed and lost its old digital signature.

## Reconstruction targets (failed and partly offered families)

Re-run any of these alone with `node scripts/library/build.mjs --only <slug or folder>[,...]` (add `--engine-dir <folder>` for another engine version). Source files stay in `fonts-src/google/<folder>/`.

| Family (folder) | Style (file) | Status | Exact reason |
|---|---|---|---|
| Literata (ofl/literata) | Regular (Literata[opsz,wght].ttf) | fail | missing-letters ѐ (engine error during the fix: KeyError: ('uni0450', 'VarIdxMap')) |
| IBM Plex Sans (ofl/ibmplexsans) | Italic (IBMPlexSans-Italic[wdth,wght].ttf) | fail | other: д: the font has no form of the right kind; no-macedonian-italic д: This italic keeps printed letters, so its д should be the printed д on its foot bar, slanted; it is the round form with ascender (Russian italic) |
| Rubik (ofl/rubik) | Italic (Rubik-Italic[wght].ttf) | fail | other: д: the font has no form of the right kind; no-macedonian-italic д: This italic keeps printed letters, so its д should be the printed д on its foot bar, slanted; it is the round form with ascender (Russian italic) |
| JetBrains Mono (ofl/jetbrainsmono) | Italic (JetBrainsMono-Italic[wght].ttf) | fail | no-macedonian-italic г; no-macedonian-italic д: This italic keeps printed letters, so its д should be the printed д on its foot bar, slanted; it is the round form with ascender (Russian italic) |
| Source Code Pro (ofl/sourcecodepro) | Italic (SourceCodePro-Italic[wght].ttf) | fail | missing-letters АБВГДЃЕЖЗИКЛЉМНЊОПРСТЌУФХЦЧЏШабвгдѓежзиклљмнњопрстќуфхцчџшѐѝ; no-macedonian-italic д: This italic keeps printed letters, so its д should be the printed д on its foot bar, slanted; it is the missing |
| Comfortaa (ofl/comfortaa) | Regular (Comfortaa[wght].ttf) | fail | bulgarian-forms-default гпт |
| Lobster (ofl/lobster) | Regular (Lobster-Regular.ttf) | fail | wrong-cursive-forms гпт |
| Marck Script (ofl/marckscript) | Regular (MarckScript-Regular.ttf) | fail | wrong-cursive-forms гпт |
| Great Vibes (ofl/greatvibes) | Regular (GreatVibes-Regular.ttf) | fail | wrong-cursive-forms гп |
| Caveat (ofl/caveat) | Regular (Caveat[wght].ttf) | fail | wrong-cursive-forms гпт |
| Bad Script (ofl/badscript) | Regular (BadScript-Regular.ttf) | fail | wrong-cursive-forms гп |
| Pacifico (ofl/pacifico) | Regular (Pacifico-Regular.ttf) | fail | wrong-cursive-forms гпт |
| Comforter (ofl/comforter) | Regular (Comforter-Regular.ttf) | fail | wrong-cursive-forms гпт |

Codes: `missing-letters` (letters listed), `no-macedonian-italic` (letters still Russian after the default fix), `bulgarian-forms-default`, `wrong-cursive-forms` (script letters in Russian handwritten shapes), `other`. Engine version per family is in `scripts/library/audit.json` (`engineVersion`, a hash of mkfont.py plus the config).

## Reserved Font Names found

| Family | In the name table | In OFL.txt |
|---|---|---|
| Source Serif 4 | Source | - |
| Lora | Lora | Lora |
| PT Serif | PT Sans, PT Serif, ParaType | PT Sans, PT Serif, ParaType |
| Playfair Display | Playfair Display | Playfair Display |
| Merriweather | Merriweather | Merriweather |
| Oranienbaum | Oranienbaum | Oranienbaum |
| IBM Plex Serif | - | Plex |
| IBM Plex Sans | - | Plex |
| Raleway | Raleway | Raleway |
| PT Sans | PT Sans, PT Serif, ParaType | PT Sans, ParaType |
| IBM Plex Mono | - | Plex |
| PT Mono | PT Sans, PT Serif, PT Mono, ParaType | PT Sans, PT Serif, PT Mono, ParaType |
| Source Code Pro | Source | Source |
| Russo One | Russo | Russo |
| Yeseva One | Yeseva | Yeseva |
| Forum | - | Forum |
| Comfortaa | Comfortaa | Comfortaa |
| Lobster | Lobster | Lobster |
| Ruslan Display | - | Ruslan, Ruslan Display |
| Marck Script | Marck Script | Marck Script |

Families reserving a name only in OFL.txt (missed by the engine alone): IBM Plex Serif, IBM Plex Sans, IBM Plex Mono, Forum, Ruslan Display.

## New names for families that reserve their name

| Original | Reserved names | New name | Slug | Published now |
|---|---|---|---|---|
| Ruslan Display | Ruslan, Ruslan Display | KMK Display 1 | kmk-display-1 | yes |
| IBM Plex Mono | Plex | KMK Mono 1 | kmk-mono-1 | yes |
| PT Mono | PT Sans, PT Serif, PT Mono, ParaType | KMK Mono 2 | kmk-mono-2 | yes |
| PT Sans | PT Sans, PT Serif, ParaType | KMK Sans 1 | kmk-sans-1 | yes |
| Raleway | Raleway | KMK Sans 2 | kmk-sans-2 | yes |
| Russo One | Russo | KMK Sans 3 | kmk-sans-3 | yes |
| IBM Plex Serif | Plex | KMK Serif 1 | kmk-serif-1 | yes |
| Lora | Lora | KMK Serif 2 | kmk-serif-2 | yes |
| Merriweather | Merriweather | KMK Serif 3 | kmk-serif-3 | yes |
| Oranienbaum | Oranienbaum | KMK Serif 4 | kmk-serif-4 | yes |
| Playfair Display | Playfair Display | KMK Serif 5 | kmk-serif-5 | yes |
| PT Serif | PT Sans, PT Serif, ParaType | KMK Serif 6 | kmk-serif-6 | yes |
| Source Serif 4 | Source | KMK Serif 7 | kmk-serif-7 | yes |

Numbers are kept in scripts/library/names.json and never reused; a new family gets the next free number in its category.

## Letters built by the tool (reconstructedLetters)

| Family | Style | Letters |
|---|---|---|
| Alegreya KMK (Alegreya) | Italic | ѓ |
| Cormorant KMK (Cormorant) | Italic | ѓ |
| DejaVu Serif Condensed KMK (DejaVu Serif Condensed) | Condensed Italic | ѓ |
| DejaVu Serif Condensed KMK (DejaVu Serif Condensed) | Condensed Bold Italic | ѓ |
| DejaVu Serif KMK (DejaVu Serif) | Italic | ѓ |
| DejaVu Serif KMK (DejaVu Serif) | Bold Italic | ѓ |
| EB Garamond KMK (EB Garamond) | Italic | г п т ѓ д |
| KMK Serif 1 (IBM Plex Serif) | Italic | г п т ѓ д |
| KMK Serif 1 (IBM Plex Serif) | Bold Italic | г п т ѓ д |
| KMK Serif 2 (Lora) | Italic | ѓ |
| KMK Serif 3 (Merriweather) | Italic | ѓ |
| KMK Serif 5 (Playfair Display) | Italic | г п т ѓ д |
| KMK Serif 6 (PT Serif) | Italic | г п т ѓ д |
| KMK Serif 6 (PT Serif) | Bold Italic | г п т ѓ д |
| KMK Serif 7 (Source Serif 4) | Italic | ѓ |
| Literata KMK (Literata) | Italic | г п т ѓ д |
| Noto Serif KMK (Noto Serif) | Italic | ѓ |
| Old Standard TT KMK (Old Standard TT) | Italic | г п т ѓ д |
| Spectral KMK (Spectral) | Italic | ѓ |
| Spectral KMK (Spectral) | Bold Italic | ѓ |
| Vollkorn KMK (Vollkorn) | Italic | ѓ |
| Exo 2 KMK (Exo 2) | Italic | г п т ѓ д |
| Fira Sans KMK (Fira Sans) | Italic | г п т ѓ б д |
| Fira Sans KMK (Fira Sans) | Bold Italic | г п т ѓ б д |
| KMK Sans 1 (PT Sans) | Italic | г п т ѓ д |
| KMK Sans 1 (PT Sans) | Bold Italic | г п т ѓ д |
| KMK Sans 2 (Raleway) | Italic | т ѓ |
| Noto Sans KMK (Noto Sans) | Italic | ѓ |
| Open Sans KMK (Open Sans) | Italic | ѓ |
| Philosopher KMK (Philosopher) | Italic | г п т ѓ д |
| Philosopher KMK (Philosopher) | Bold Italic | г п т ѓ д |
| Sofia Sans KMK (Sofia Sans) | Italic | г п т ѓ б |
| KMK Mono 1 (IBM Plex Mono) | Italic | г п т ѓ д |
| KMK Mono 1 (IBM Plex Mono) | Bold Italic | г п т ѓ д |
| Noto Serif Display KMK (Noto Serif Display) | Italic | ѓ |

Compared with the previous catalog: 62 offered and 8 failed before, 62 and 8 now. Newly offered families: none. Newly offered italics: none.

## Overrides and judgement calls

- Category: Noto Sans Mono set to "monospace" (METADATA.pb says SANS_SERIF).
- Category otherwise straight from METADATA.pb (first `category` line). Several families I picked as "display" are SANS_SERIF or SERIF there (Unbounded, Russo One, Tektur, Rubik Mono One, Oswald, Alice) and were left as published; Noto Serif Display is DISPLAY there (SERIF second) and stays display; Shantell Sans is DISPLAY.
- Script fonts: the owner rule says upright files only need letter coverage, but joined script faces draw г д п т in handwritten shapes, and Russian handwritten т looks like m, п like n, г like a mirrored s. Publishing those as Macedonian fonts would be wrong, and `catalog.ts` already has the reason code `wrong-cursive-forms`, so with `STRICT_SCRIPT_FORMS` on such files fail. Found automatically when the engine sees an m-like т (Caveat, Pacifico, Comforter, Marck Script); found by eye where it does not (Bad Script: г п; Great Vibes: г д п, its т is the barred Macedonian form; Lobster: г п т), recorded as `russianScript` in families.mjs. Comfortaa (display, not a script) draws upright т like m and г, п in Bulgarian shapes: failed as `bulgarian-forms-default`. Set the switch to false to treat script faces as plain uprights.
- Playpen Sans (print handwriting) passes: its д is the ∂-like handwritten form, which is closer to Russian handwriting than to Macedonian, but its т п г are print forms and the upright rule is coverage only. Worth an owner look.
- Static families: only Regular, Bold, Italic and Bold Italic were taken (size). The other weights are listed in `excludedStyles` with reasonCode "other" and the reason "Not included yet". They were not tested.
- Variable files are labelled "Regular" / "Italic" with their axes, as in the sample catalog. Files with a `slnt` axis (Roboto Flex, Commissioner, Geologica) and Geologica's `CRSV` axis were judged at their default (upright) instance only; slanted or cursive instances were not tested as italics.
- Public file names drop the `[axes]` part of Google's names (brackets in URLs): `NotoSerif[wdth,wght].ttf` becomes `NotoSerif-Variable.ttf`; a rebuilt file starts with its new family name (`NotoSerifKMK-Italic-Variable.ttf`, `KMKSerif1-Italic.ttf`). Unchanged files keep their bytes exactly.

## Verification

4262 checks, 0 failures. Italic shaping checks ran at 176 file/instance combinations (shipped .ttf and decompressed .woff2; default instance plus wght min and max of variable italics).

**Italics.** Offered: 46 (35 with `macedonianItalic: "yes"`, 11 slanted uprights with "not-needed"), every one verified on the files actually written to public/fonts. Excluded because г д п т stay Russian after the default fix (no-macedonian-italic): 4 (IBM Plex Sans Italic, Rubik Italic, JetBrains Mono Italic, Source Code Pro Italic). Excluded while waiting for a new name (the fix would work): 0 (none). Excluded for other reasons: 0 (none).

**Italic д per offered italic style.** Cursive italics (`yes`) need the g-like д, printed italics (`not-needed`) the printed д on its foot bar. Checked on the shipped .ttf and the decompressed .woff2: the engine reads the default instance, mk-tagged and untagged must match at every tested instance, and the geometry (descends more than 15% of the x-height and stays under 1.1 x-height = g-like; rises above 1.1 x-height = round) is shown as a second opinion:

| Style | Italic kind | д result per file and instance |
|---|---|---|
| alegreya-kmk/italic | yes | ttf: ok, engine g-like, geometry g-like, mk same; ttf @wght 400: ok, engine g-like, geometry g-like, mk same; ttf @wght 900: ok, engine g-like, geometry g-like, mk same; woff2: ok, engine g-like, geometry g-like, mk same; woff2 @wght 400: ok, engine g-like, geometry g-like, mk same; woff2 @wght 900: ok, engine g-like, geometry g-like, mk same |
| cormorant-kmk/italic | yes | ttf: ok, engine g-like, geometry g-like, mk same; ttf @wght 300: ok, engine g-like, geometry g-like, mk same; ttf @wght 700: ok, engine g-like, geometry g-like, mk same; woff2: ok, engine g-like, geometry g-like, mk same; woff2 @wght 300: ok, engine g-like, geometry g-like, mk same; woff2 @wght 700: ok, engine g-like, geometry g-like, mk same |
| dejavu-serif-condensed-kmk/condensed-italic | yes | ttf: ok, engine g-like, geometry g-like, mk same; woff2: ok, engine g-like, geometry g-like, mk same |
| dejavu-serif-condensed-kmk/condensed-bold-italic | yes | ttf: ok, engine g-like, geometry g-like, mk same; woff2: ok, engine g-like, geometry g-like, mk same |
| dejavu-serif-kmk/italic | yes | ttf: ok, engine g-like, geometry g-like, mk same; woff2: ok, engine g-like, geometry g-like, mk same |
| dejavu-serif-kmk/bold-italic | yes | ttf: ok, engine g-like, geometry g-like, mk same; woff2: ok, engine g-like, geometry g-like, mk same |
| kmk-serif-1/italic | yes | ttf: ok, engine g-like, geometry g-like, mk same; woff2: ok, engine g-like, geometry g-like, mk same |
| kmk-serif-1/bold-italic | yes | ttf: ok, engine g-like, geometry g-like, mk same; woff2: ok, engine g-like, geometry g-like, mk same |
| kmk-serif-2/italic | yes | ttf: ok, engine g-like, geometry g-like, mk same; ttf @wght 400: ok, engine g-like, geometry g-like, mk same; ttf @wght 700: ok, engine g-like, geometry g-like, mk same; woff2: ok, engine g-like, geometry g-like, mk same; woff2 @wght 400: ok, engine g-like, geometry g-like, mk same; woff2 @wght 700: ok, engine g-like, geometry g-like, mk same |
| eb-garamond-kmk/italic | yes | ttf: ok, engine g-like, geometry g-like, mk same; ttf @wght 400: ok, engine g-like, geometry g-like, mk same; ttf @wght 800: ok, engine g-like, geometry g-like, mk same; woff2: ok, engine g-like, geometry g-like, mk same; woff2 @wght 400: ok, engine g-like, geometry g-like, mk same; woff2 @wght 800: ok, engine g-like, geometry g-like, mk same |
| kmk-serif-5/italic | yes | ttf: ok, engine g-like, geometry g-like, mk same; ttf @wght 400: ok, engine g-like, geometry g-like, mk same; ttf @wght 900: ok, engine g-like, geometry g-like, mk same; woff2: ok, engine g-like, geometry g-like, mk same; woff2 @wght 400: ok, engine g-like, geometry g-like, mk same; woff2 @wght 900: ok, engine g-like, geometry g-like, mk same |
| kmk-serif-6/italic | yes | ttf: ok, engine g-like, geometry g-like, mk same; woff2: ok, engine g-like, geometry g-like, mk same |
| kmk-serif-6/bold-italic | yes | ttf: ok, engine g-like, geometry g-like, mk same; woff2: ok, engine g-like, geometry g-like, mk same |
| kmk-serif-7/italic | yes | ttf: ok, engine g-like, geometry g-like, mk same; ttf @wght 200: ok, engine g-like, geometry g-like, mk same; ttf @wght 900: ok, engine g-like, geometry g-like, mk same; woff2: ok, engine g-like, geometry g-like, mk same; woff2 @wght 200: ok, engine g-like, geometry g-like, mk same; woff2 @wght 900: ok, engine g-like, geometry g-like, mk same |
| kmk-serif-3/italic | yes | ttf: ok, engine g-like, geometry g-like, mk same; ttf @wght 300: ok, engine g-like, geometry g-like, mk same; ttf @wght 900: ok, engine g-like, geometry g-like, mk same; woff2: ok, engine g-like, geometry g-like, mk same; woff2 @wght 300: ok, engine g-like, geometry g-like, mk same; woff2 @wght 900: ok, engine g-like, geometry g-like, mk same |
| literata-kmk/italic | yes | ttf: ok, engine g-like, geometry g-like, mk same; ttf @wght 200: ok, engine g-like, geometry g-like, mk same; ttf @wght 900: ok, engine g-like, geometry g-like, mk same; woff2: ok, engine g-like, geometry g-like, mk same; woff2 @wght 200: ok, engine g-like, geometry g-like, mk same; woff2 @wght 900: ok, engine g-like, geometry g-like, mk same |
| old-standard-tt-kmk/italic | yes | ttf: ok, engine g-like, geometry g-like, mk same; woff2: ok, engine g-like, geometry g-like, mk same |
| spectral-kmk/italic | yes | ttf: ok, engine g-like, geometry g-like, mk same; woff2: ok, engine g-like, geometry g-like, mk same |
| spectral-kmk/bold-italic | yes | ttf: ok, engine g-like, geometry g-like, mk same; woff2: ok, engine g-like, geometry g-like, mk same |
| vollkorn-kmk/italic | yes | ttf: ok, engine g-like, geometry g-like, mk same; ttf @wght 400: ok, engine g-like, geometry g-like, mk same; ttf @wght 900: ok, engine g-like, geometry g-like, mk same; woff2: ok, engine g-like, geometry g-like, mk same; woff2 @wght 400: ok, engine g-like, geometry g-like, mk same; woff2 @wght 900: ok, engine g-like, geometry g-like, mk same |
| noto-serif-kmk/italic | yes | ttf: ok, engine g-like, geometry g-like, mk same; ttf @wght 100: ok, engine g-like, geometry g-like, mk same; ttf @wght 900: ok, engine g-like, geometry g-like, mk same; woff2: ok, engine g-like, geometry g-like, mk same; woff2 @wght 100: ok, engine g-like, geometry g-like, mk same; woff2 @wght 900: ok, engine g-like, geometry g-like, mk same |
| dejavu-sans-condensed-kmk/condensed-oblique | not-needed | ttf: ok, engine printed, geometry g-like, mk same; woff2: ok, engine printed, geometry g-like, mk same |
| dejavu-sans-condensed-kmk/condensed-bold-oblique | not-needed | ttf: ok, engine printed, geometry g-like, mk same; woff2: ok, engine printed, geometry g-like, mk same |
| exo-2-kmk/italic | yes | ttf: ok, engine g-like, geometry g-like, mk same; ttf @wght 100: ok, engine g-like, geometry g-like, mk same; ttf @wght 900: ok, engine g-like, geometry g-like, mk same; woff2: ok, engine g-like, geometry g-like, mk same; woff2 @wght 100: ok, engine g-like, geometry g-like, mk same; woff2 @wght 900: ok, engine g-like, geometry g-like, mk same |
| dejavu-sans-kmk/oblique | not-needed | ttf: ok, engine printed, geometry g-like, mk same; woff2: ok, engine printed, geometry g-like, mk same |
| dejavu-sans-kmk/bold-oblique | not-needed | ttf: ok, engine printed, geometry g-like, mk same; woff2: ok, engine printed, geometry g-like, mk same |
| fira-sans-kmk/italic | yes | ttf: ok, engine g-like, geometry g-like, mk same; woff2: ok, engine g-like, geometry g-like, mk same |
| fira-sans-kmk/bold-italic | yes | ttf: ok, engine g-like, geometry g-like, mk same; woff2: ok, engine g-like, geometry g-like, mk same |
| kmk-sans-1/italic | yes | ttf: ok, engine g-like, geometry g-like, mk same; woff2: ok, engine g-like, geometry g-like, mk same |
| kmk-sans-1/bold-italic | yes | ttf: ok, engine g-like, geometry g-like, mk same; woff2: ok, engine g-like, geometry g-like, mk same |
| kmk-sans-2/italic | yes | ttf: ok, engine g-like, geometry g-like, mk same; ttf @wght 100: ok, engine g-like, geometry g-like, mk same; ttf @wght 900: ok, engine g-like, geometry g-like, mk same; woff2: ok, engine g-like, geometry g-like, mk same; woff2 @wght 100: ok, engine g-like, geometry g-like, mk same; woff2 @wght 900: ok, engine g-like, geometry g-like, mk same |
| inter/italic | not-needed | ttf: ok, engine printed, geometry g-like, mk same; ttf @wght 100: ok, engine printed, geometry g-like, mk same; ttf @wght 900: ok, engine printed, geometry g-like, mk same; woff2: ok, engine printed, geometry g-like, mk same; woff2 @wght 100: ok, engine printed, geometry g-like, mk same; woff2 @wght 900: ok, engine printed, geometry g-like, mk same |
| montserrat-kmk/italic | not-needed | ttf: ok, engine printed, geometry g-like, mk same; ttf @wght 100: ok, engine printed, geometry g-like, mk same; ttf @wght 900: ok, engine printed, geometry g-like, mk same; woff2: ok, engine printed, geometry g-like, mk same; woff2 @wght 100: ok, engine printed, geometry g-like, mk same; woff2 @wght 900: ok, engine printed, geometry g-like, mk same |
| open-sans-kmk/italic | yes | ttf: ok, engine g-like, geometry g-like, mk same; ttf @wght 300: ok, engine g-like, geometry g-like, mk same; ttf @wght 800: ok, engine g-like, geometry g-like, mk same; woff2: ok, engine g-like, geometry g-like, mk same; woff2 @wght 300: ok, engine g-like, geometry g-like, mk same; woff2 @wght 800: ok, engine g-like, geometry g-like, mk same |
| philosopher-kmk/italic | yes | ttf: ok, engine g-like, geometry g-like, mk same; woff2: ok, engine g-like, geometry g-like, mk same |
| philosopher-kmk/bold-italic | yes | ttf: ok, engine g-like, geometry g-like, mk same; woff2: ok, engine g-like, geometry g-like, mk same |
| roboto/italic | not-needed | ttf: ok, engine printed, geometry g-like, mk same; ttf @wght 100: ok, engine printed, geometry g-like, mk same; ttf @wght 900: ok, engine printed, geometry g-like, mk same; woff2: ok, engine printed, geometry g-like, mk same; woff2 @wght 100: ok, engine printed, geometry g-like, mk same; woff2 @wght 900: ok, engine printed, geometry g-like, mk same |
| noto-sans-kmk/italic | yes | ttf: ok, engine g-like, geometry g-like, mk same; ttf @wght 100: ok, engine g-like, geometry g-like, mk same; ttf @wght 900: ok, engine g-like, geometry g-like, mk same; woff2: ok, engine g-like, geometry g-like, mk same; woff2 @wght 100: ok, engine g-like, geometry g-like, mk same; woff2 @wght 900: ok, engine g-like, geometry g-like, mk same |
| sofia-sans-kmk/italic | yes | ttf: ok, engine g-like, geometry g-like, mk same; ttf @wght 1: ok, engine g-like, geometry g-like, mk same; ttf @wght 1000: ok, engine g-like, geometry g-like, mk same; woff2: ok, engine g-like, geometry g-like, mk same; woff2 @wght 1: ok, engine g-like, geometry g-like, mk same; woff2 @wght 1000: ok, engine g-like, geometry g-like, mk same |
| kmk-mono-1/italic | yes | ttf: ok, engine g-like, geometry g-like, mk same; woff2: ok, engine g-like, geometry g-like, mk same |
| kmk-mono-1/bold-italic | yes | ttf: ok, engine g-like, geometry g-like, mk same; woff2: ok, engine g-like, geometry g-like, mk same |
| dejavu-sans-mono-kmk/oblique | not-needed | ttf: ok, engine printed, geometry g-like, mk same; woff2: ok, engine printed, geometry g-like, mk same |
| dejavu-sans-mono-kmk/bold-oblique | not-needed | ttf: ok, engine printed, geometry g-like, mk same; woff2: ok, engine printed, geometry g-like, mk same |
| roboto-mono/italic | not-needed | ttf: ok, engine printed, geometry g-like, mk same; ttf @wght 100: ok, engine printed, geometry g-like, mk same; ttf @wght 700: ok, engine printed, geometry g-like, mk same; woff2: ok, engine printed, geometry g-like, mk same; woff2 @wght 100: ok, engine printed, geometry g-like, mk same; woff2 @wght 700: ok, engine printed, geometry g-like, mk same |
| shantell-sans-kmk/italic | not-needed | ttf: ok, engine printed, geometry g-like, mk same; ttf @wght 300: ok, engine printed, geometry g-like, mk same; ttf @wght 800: ok, engine printed, geometry g-like, mk same; woff2: ok, engine printed, geometry g-like, mk same; woff2 @wght 300: ok, engine printed, geometry g-like, mk same; woff2 @wght 800: ok, engine printed, geometry g-like, mk same |
| noto-serif-display-kmk/italic | yes | ttf: ok, engine g-like, geometry g-like, mk same; ttf @wght 100: ok, engine g-like, geometry g-like, mk same; ttf @wght 900: ok, engine g-like, geometry g-like, mk same; woff2: ok, engine g-like, geometry g-like, mk same; woff2 @wght 100: ok, engine g-like, geometry g-like, mk same; woff2 @wght 900: ok, engine g-like, geometry g-like, mk same |

Italic styles excluded or failed because д is not g-like after the default fix (untagged or tagged mk): 4 (IBM Plex Sans Italic, Rubik Italic, JetBrains Mono Italic, Source Code Pro Italic).

Engine and geometry disagree on д: nowhere.

**Italic ѓ** (cursive italics: the barred г plus the font's acute, above the bar and not touching it, the same untagged and tagged mk):

- alegreya-kmk/italic (ttf): ok, accent gap 80 units above the bar
- alegreya-kmk/italic (ttf @wght 400): ok, accent gap 80 units above the bar
- alegreya-kmk/italic (ttf @wght 900): ok, accent gap 100 units above the bar
- alegreya-kmk/italic (woff2): ok, accent gap 80 units above the bar
- alegreya-kmk/italic (woff2 @wght 400): ok, accent gap 80 units above the bar
- alegreya-kmk/italic (woff2 @wght 900): ok, accent gap 100 units above the bar
- cormorant-kmk/italic (ttf): ok, accent gap 78 units above the bar
- cormorant-kmk/italic (ttf @wght 300): ok, accent gap 78 units above the bar
- cormorant-kmk/italic (ttf @wght 700): ok, accent gap 98 units above the bar
- cormorant-kmk/italic (woff2): ok, accent gap 78 units above the bar
- cormorant-kmk/italic (woff2 @wght 300): ok, accent gap 78 units above the bar
- cormorant-kmk/italic (woff2 @wght 700): ok, accent gap 98 units above the bar
- dejavu-serif-condensed-kmk/condensed-italic (ttf): ok, accent gap 199 units above the bar
- dejavu-serif-condensed-kmk/condensed-italic (woff2): ok, accent gap 199 units above the bar
- dejavu-serif-condensed-kmk/condensed-bold-italic (ttf): ok, accent gap 199 units above the bar
- dejavu-serif-condensed-kmk/condensed-bold-italic (woff2): ok, accent gap 199 units above the bar
- dejavu-serif-kmk/italic (ttf): ok, accent gap 199 units above the bar
- dejavu-serif-kmk/italic (woff2): ok, accent gap 199 units above the bar
- dejavu-serif-kmk/bold-italic (ttf): ok, accent gap 199 units above the bar
- dejavu-serif-kmk/bold-italic (woff2): ok, accent gap 199 units above the bar
- kmk-serif-1/italic (ttf): ok, accent gap 80 units above the bar
- kmk-serif-1/italic (woff2): ok, accent gap 80 units above the bar
- kmk-serif-1/bold-italic (ttf): ok, accent gap 80 units above the bar
- kmk-serif-1/bold-italic (woff2): ok, accent gap 80 units above the bar
- kmk-serif-2/italic (ttf): ok, accent gap 80 units above the bar
- kmk-serif-2/italic (ttf @wght 400): ok, accent gap 80 units above the bar
- kmk-serif-2/italic (ttf @wght 700): ok, accent gap 93 units above the bar
- kmk-serif-2/italic (woff2): ok, accent gap 80 units above the bar
- kmk-serif-2/italic (woff2 @wght 400): ok, accent gap 80 units above the bar
- kmk-serif-2/italic (woff2 @wght 700): ok, accent gap 93 units above the bar
- eb-garamond-kmk/italic (ttf): ok, accent gap 80 units above the bar
- eb-garamond-kmk/italic (ttf @wght 400): ok, accent gap 80 units above the bar
- eb-garamond-kmk/italic (ttf @wght 800): ok, accent gap 86 units above the bar
- eb-garamond-kmk/italic (woff2): ok, accent gap 80 units above the bar
- eb-garamond-kmk/italic (woff2 @wght 400): ok, accent gap 80 units above the bar
- eb-garamond-kmk/italic (woff2 @wght 800): ok, accent gap 86 units above the bar
- kmk-serif-5/italic (ttf): ok, accent gap 80 units above the bar
- kmk-serif-5/italic (ttf @wght 400): ok, accent gap 80 units above the bar
- kmk-serif-5/italic (ttf @wght 900): ok, accent gap 80 units above the bar
- kmk-serif-5/italic (woff2): ok, accent gap 80 units above the bar
- kmk-serif-5/italic (woff2 @wght 400): ok, accent gap 80 units above the bar
- kmk-serif-5/italic (woff2 @wght 900): ok, accent gap 80 units above the bar
- kmk-serif-6/italic (ttf): ok, accent gap 80 units above the bar
- kmk-serif-6/italic (woff2): ok, accent gap 80 units above the bar
- kmk-serif-6/bold-italic (ttf): ok, accent gap 80 units above the bar
- kmk-serif-6/bold-italic (woff2): ok, accent gap 80 units above the bar
- kmk-serif-7/italic (ttf): ok, accent gap 80 units above the bar
- kmk-serif-7/italic (ttf @wght 200): ok, accent gap 80 units above the bar
- kmk-serif-7/italic (ttf @wght 900): ok, accent gap 86 units above the bar
- kmk-serif-7/italic (woff2): ok, accent gap 80 units above the bar
- kmk-serif-7/italic (woff2 @wght 200): ok, accent gap 80 units above the bar
- kmk-serif-7/italic (woff2 @wght 900): ok, accent gap 86 units above the bar
- kmk-serif-3/italic (ttf): ok, accent gap 160 units above the bar
- kmk-serif-3/italic (ttf @wght 300): ok, accent gap 160 units above the bar
- kmk-serif-3/italic (ttf @wght 900): ok, accent gap 200 units above the bar
- kmk-serif-3/italic (woff2): ok, accent gap 160 units above the bar
- kmk-serif-3/italic (woff2 @wght 300): ok, accent gap 160 units above the bar
- kmk-serif-3/italic (woff2 @wght 900): ok, accent gap 200 units above the bar
- literata-kmk/italic (ttf): ok, accent gap 80 units above the bar
- literata-kmk/italic (ttf @wght 200): ok, accent gap 80 units above the bar
- literata-kmk/italic (ttf @wght 900): ok, accent gap 100 units above the bar
- literata-kmk/italic (woff2): ok, accent gap 80 units above the bar
- literata-kmk/italic (woff2 @wght 200): ok, accent gap 80 units above the bar
- literata-kmk/italic (woff2 @wght 900): ok, accent gap 100 units above the bar
- old-standard-tt-kmk/italic (ttf): ok, accent gap 80 units above the bar
- old-standard-tt-kmk/italic (woff2): ok, accent gap 80 units above the bar
- spectral-kmk/italic (ttf): ok, accent gap 80 units above the bar
- spectral-kmk/italic (woff2): ok, accent gap 80 units above the bar
- spectral-kmk/bold-italic (ttf): ok, accent gap 80 units above the bar
- spectral-kmk/bold-italic (woff2): ok, accent gap 80 units above the bar
- vollkorn-kmk/italic (ttf): ok, accent gap 80 units above the bar
- vollkorn-kmk/italic (ttf @wght 400): ok, accent gap 80 units above the bar
- vollkorn-kmk/italic (ttf @wght 900): ok, accent gap 81 units above the bar
- vollkorn-kmk/italic (woff2): ok, accent gap 80 units above the bar
- vollkorn-kmk/italic (woff2 @wght 400): ok, accent gap 80 units above the bar
- vollkorn-kmk/italic (woff2 @wght 900): ok, accent gap 81 units above the bar
- noto-serif-kmk/italic (ttf): ok, accent gap 80 units above the bar
- noto-serif-kmk/italic (ttf @wght 100): ok, accent gap 80 units above the bar
- noto-serif-kmk/italic (ttf @wght 900): ok, accent gap 94 units above the bar
- noto-serif-kmk/italic (woff2): ok, accent gap 80 units above the bar
- noto-serif-kmk/italic (woff2 @wght 100): ok, accent gap 80 units above the bar
- noto-serif-kmk/italic (woff2 @wght 900): ok, accent gap 94 units above the bar
- exo-2-kmk/italic (ttf): ok, accent gap 80 units above the bar
- exo-2-kmk/italic (ttf @wght 100): ok, accent gap 80 units above the bar
- exo-2-kmk/italic (ttf @wght 900): ok, accent gap 100 units above the bar
- exo-2-kmk/italic (woff2): ok, accent gap 80 units above the bar
- exo-2-kmk/italic (woff2 @wght 100): ok, accent gap 80 units above the bar
- exo-2-kmk/italic (woff2 @wght 900): ok, accent gap 100 units above the bar
- fira-sans-kmk/italic (ttf): ok, accent gap 111 units above the bar
- fira-sans-kmk/italic (woff2): ok, accent gap 111 units above the bar
- fira-sans-kmk/bold-italic (ttf): ok, accent gap 100 units above the bar
- fira-sans-kmk/bold-italic (woff2): ok, accent gap 100 units above the bar
- kmk-sans-1/italic (ttf): ok, accent gap 80 units above the bar
- kmk-sans-1/italic (woff2): ok, accent gap 80 units above the bar
- kmk-sans-1/bold-italic (ttf): ok, accent gap 92 units above the bar
- kmk-sans-1/bold-italic (woff2): ok, accent gap 92 units above the bar
- kmk-sans-2/italic (ttf): ok, accent gap 126 units above the bar
- kmk-sans-2/italic (ttf @wght 100): ok, accent gap 126 units above the bar
- kmk-sans-2/italic (ttf @wght 900): ok, accent gap 100 units above the bar
- kmk-sans-2/italic (woff2): ok, accent gap 126 units above the bar
- kmk-sans-2/italic (woff2 @wght 100): ok, accent gap 126 units above the bar
- kmk-sans-2/italic (woff2 @wght 900): ok, accent gap 100 units above the bar
- open-sans-kmk/italic (ttf): ok, accent gap 164 units above the bar
- open-sans-kmk/italic (ttf @wght 300): ok, accent gap 164 units above the bar
- open-sans-kmk/italic (ttf @wght 800): ok, accent gap 205 units above the bar
- open-sans-kmk/italic (woff2): ok, accent gap 164 units above the bar
- open-sans-kmk/italic (woff2 @wght 300): ok, accent gap 164 units above the bar
- open-sans-kmk/italic (woff2 @wght 800): ok, accent gap 205 units above the bar
- philosopher-kmk/italic (ttf): ok, accent gap 80 units above the bar
- philosopher-kmk/italic (woff2): ok, accent gap 80 units above the bar
- philosopher-kmk/bold-italic (ttf): ok, accent gap 85 units above the bar
- philosopher-kmk/bold-italic (woff2): ok, accent gap 85 units above the bar
- noto-sans-kmk/italic (ttf): ok, accent gap 80 units above the bar
- noto-sans-kmk/italic (ttf @wght 100): ok, accent gap 80 units above the bar
- noto-sans-kmk/italic (ttf @wght 900): ok, accent gap 100 units above the bar
- noto-sans-kmk/italic (woff2): ok, accent gap 80 units above the bar
- noto-sans-kmk/italic (woff2 @wght 100): ok, accent gap 80 units above the bar
- noto-sans-kmk/italic (woff2 @wght 900): ok, accent gap 100 units above the bar
- sofia-sans-kmk/italic (ttf): ok, accent gap 80 units above the bar
- sofia-sans-kmk/italic (ttf @wght 1): ok, accent gap 84 units above the bar
- sofia-sans-kmk/italic (ttf @wght 1000): ok, accent gap 100 units above the bar
- sofia-sans-kmk/italic (woff2): ok, accent gap 80 units above the bar
- sofia-sans-kmk/italic (woff2 @wght 1): ok, accent gap 84 units above the bar
- sofia-sans-kmk/italic (woff2 @wght 1000): ok, accent gap 100 units above the bar
- kmk-mono-1/italic (ttf): ok, accent gap 80 units above the bar
- kmk-mono-1/italic (woff2): ok, accent gap 80 units above the bar
- kmk-mono-1/bold-italic (ttf): ok, accent gap 100 units above the bar
- kmk-mono-1/bold-italic (woff2): ok, accent gap 100 units above the bar
- noto-serif-display-kmk/italic (ttf): ok, accent gap 80 units above the bar
- noto-serif-display-kmk/italic (ttf @wght 100): ok, accent gap 80 units above the bar
- noto-serif-display-kmk/italic (ttf @wght 900): ok, accent gap 83 units above the bar
- noto-serif-display-kmk/italic (woff2): ok, accent gap 80 units above the bar
- noto-serif-display-kmk/italic (woff2 @wght 100): ok, accent gap 80 units above the bar
- noto-serif-display-kmk/italic (woff2 @wght 900): ok, accent gap 83 units above the bar

Italic contact sheet: scripts/library/italic-sheet.html and italic-sheet.png (46 italics, 46 web fonts loaded), from the shipped woff2 files. Close-up of ѓ next to г at about 200 px: scripts/library/gje-sheet.png (51 cursive italic weights).

**ѓ in rendered pixels** (canvas, 200 px, white between the accent and the rest of the letter, shortest distance; at least 13 px required): 51 of 51 pass; smallest 15 px in KMK Serif 1 Bold Italic at weight 700.

- Alegreya KMK Italic @400: 17 px
- Alegreya KMK Italic @900: 20 px
- Cormorant KMK Italic @400: 19 px
- Cormorant KMK Italic @700: 23 px
- DejaVu Serif Condensed KMK Condensed Italic @400: 20 px
- DejaVu Serif Condensed KMK Condensed Bold Italic @700: 21 px
- DejaVu Serif KMK Italic @400: 20 px
- DejaVu Serif KMK Bold Italic @700: 21 px
- EB Garamond KMK Italic @400: 16 px
- EB Garamond KMK Italic @800: 17 px
- KMK Serif 1 Italic @400: 16 px
- KMK Serif 1 Bold Italic @700: 15 px
- KMK Serif 2 Italic @400: 17 px
- KMK Serif 2 Italic @700: 20 px
- KMK Serif 3 Italic @400: 17 px
- KMK Serif 3 Italic @900: 18 px
- KMK Serif 5 Italic @400: 17 px
- KMK Serif 5 Italic @900: 17 px
- KMK Serif 6 Italic @400: 15 px
- KMK Serif 6 Bold Italic @700: 17 px
- KMK Serif 7 Italic @400: 16 px
- KMK Serif 7 Italic @900: 17 px
- Literata KMK Italic @400: 16 px
- Literata KMK Italic @900: 20 px
- Noto Serif KMK Italic @400: 17 px
- Noto Serif KMK Italic @900: 18 px
- Old Standard TT KMK Italic @400: 18 px
- Spectral KMK Italic @400: 17 px
- Spectral KMK Bold Italic @700: 16 px
- Vollkorn KMK Italic @400: 16 px
- Vollkorn KMK Italic @900: 16 px
- Exo 2 KMK Italic @400: 16 px
- Exo 2 KMK Italic @900: 21 px
- Fira Sans KMK Italic @400: 23 px
- Fira Sans KMK Bold Italic @700: 20 px
- KMK Sans 1 Italic @400: 17 px
- KMK Sans 1 Bold Italic @700: 20 px
- KMK Sans 2 Italic @400: 20 px
- KMK Sans 2 Italic @900: 22 px
- Noto Sans KMK Italic @400: 15 px
- Noto Sans KMK Italic @900: 20 px
- Open Sans KMK Italic @400: 17 px
- Open Sans KMK Italic @800: 20 px
- Philosopher KMK Italic @400: 17 px
- Philosopher KMK Bold Italic @700: 18 px
- Sofia Sans KMK Italic @400: 16 px
- Sofia Sans KMK Italic @1000: 20 px
- KMK Mono 1 Italic @400: 16 px
- KMK Mono 1 Bold Italic @700: 20 px
- Noto Serif Display KMK Italic @400: 16 px
- Noto Serif Display KMK Italic @900: 17 px

**Engine warnings on shipped files** (do not block):

- DejaVu Sans Oblique: This font does not declare the SIL Open Font License. A modified copy may only be used within the terms of its own licence; do not redistribute it.
- DejaVu Sans Bold Oblique: This font does not declare the SIL Open Font License. A modified copy may only be used within the terms of its own licence; do not redistribute it.
- DejaVu Sans Condensed Condensed Oblique: This font does not declare the SIL Open Font License. A modified copy may only be used within the terms of its own licence; do not redistribute it.
- DejaVu Sans Condensed Condensed Bold Oblique: This font does not declare the SIL Open Font License. A modified copy may only be used within the terms of its own licence; do not redistribute it.
- DejaVu Sans Mono Oblique: This font does not declare the SIL Open Font License. A modified copy may only be used within the terms of its own licence; do not redistribute it.
- DejaVu Sans Mono Bold Oblique: This font does not declare the SIL Open Font License. A modified copy may only be used within the terms of its own licence; do not redistribute it.
- DejaVu Serif Italic: ѓ: the accent reaches 2101 units, above the font's Windows ascent (1901). Some Windows applications may clip its tip; the font's vertical metrics were left unchanged.
- DejaVu Serif Italic: ѓ was composed by this tool from the font's own barred г and its own acute; the font's designer did not draw it that way. Check the accent at text and display sizes.
- DejaVu Serif Italic: This font does not declare the SIL Open Font License. A modified copy may only be used within the terms of its own licence; do not redistribute it.
- DejaVu Serif Bold Italic: ѓ: the accent reaches 2138 units, above the font's Windows ascent (1923). Some Windows applications may clip its tip; the font's vertical metrics were left unchanged.
- DejaVu Serif Bold Italic: ѓ was composed by this tool from the font's own barred г and its own acute; the font's designer did not draw it that way. Check the accent at text and display sizes.
- DejaVu Serif Bold Italic: This font does not declare the SIL Open Font License. A modified copy may only be used within the terms of its own licence; do not redistribute it.
- DejaVu Serif Condensed Condensed Italic: ѓ: the accent reaches 2101 units, above the font's Windows ascent (1901). Some Windows applications may clip its tip; the font's vertical metrics were left unchanged.
- DejaVu Serif Condensed Condensed Italic: ѓ was composed by this tool from the font's own barred г and its own acute; the font's designer did not draw it that way. Check the accent at text and display sizes.
- DejaVu Serif Condensed Condensed Italic: This font does not declare the SIL Open Font License. A modified copy may only be used within the terms of its own licence; do not redistribute it.
- DejaVu Serif Condensed Condensed Bold Italic: ѓ: the accent reaches 2138 units, above the font's Windows ascent (1923). Some Windows applications may clip its tip; the font's vertical metrics were left unchanged.
- DejaVu Serif Condensed Condensed Bold Italic: ѓ was composed by this tool from the font's own barred г and its own acute; the font's designer did not draw it that way. Check the accent at text and display sizes.
- DejaVu Serif Condensed Condensed Bold Italic: This font does not declare the SIL Open Font License. A modified copy may only be used within the terms of its own licence; do not redistribute it.
- Noto Serif Italic: ѓ was composed by this tool from the font's own barred г and its own acute; the font's designer did not draw it that way. Check the accent at text and display sizes.
- Noto Serif Display Italic: ѓ was composed by this tool from the font's own barred г and its own acute; the font's designer did not draw it that way. Check the accent at text and display sizes.
- Source Serif 4 Italic: ѓ: the accent reaches 1030 units, above the font's Windows ascent (1009). Some Windows applications may clip its tip; the font's vertical metrics were left unchanged.
- Source Serif 4 Italic: ѓ was composed by this tool from the font's own barred г and its own acute; the font's designer did not draw it that way. Check the accent at text and display sizes.
- Lora Italic: ѓ was composed by this tool from the font's own barred г and its own acute; the font's designer did not draw it that way. Check the accent at text and display sizes.
- Literata Italic: Reconstructed letters (г п т ѓ д) were drawn by this tool to match the font, not by its designer. Look at them at text and display sizes before publishing.
- PT Serif Bold Italic: Reconstructed letters (г п т ѓ д) were drawn by this tool to match the font, not by its designer. Look at them at text and display sizes before publishing.
- PT Serif Italic: Reconstructed letters (г п т ѓ д) were drawn by this tool to match the font, not by its designer. Look at them at text and display sizes before publishing.
- EB Garamond Italic: Reconstruction: the font's macron is not a plain bar (it is curved or tapered); the drawn bar matches its weight and height but is a plain bar
- EB Garamond Italic: Reconstructed letters (г п т ѓ д) were drawn by this tool to match the font, not by its designer. Look at them at text and display sizes before publishing.
- Playfair Display Italic: Reconstruction: the bar is a hairline (0.025 em), like the font's own macron: right for a high-contrast display face, but it thins out in small text
- Playfair Display Italic: Reconstructed letters (г п т ѓ д) were drawn by this tool to match the font, not by its designer. Look at them at text and display sizes before publishing.
- Alegreya Italic: ѓ was composed by this tool from the font's own barred г and its own acute; the font's designer did not draw it that way. Check the accent at text and display sizes.
- Cormorant Italic: ѓ was composed by this tool from the font's own barred г and its own acute; the font's designer did not draw it that way. Check the accent at text and display sizes.
- Spectral Bold Italic: ѓ was composed by this tool from the font's own barred г and its own acute; the font's designer did not draw it that way. Check the accent at text and display sizes.
- Spectral Italic: ѓ was composed by this tool from the font's own barred г and its own acute; the font's designer did not draw it that way. Check the accent at text and display sizes.
- Merriweather Italic: ѓ was composed by this tool from the font's own barred г and its own acute; the font's designer did not draw it that way. Check the accent at text and display sizes.
- Vollkorn Italic: ѓ was composed by this tool from the font's own barred г and its own acute; the font's designer did not draw it that way. Check the accent at text and display sizes.
- IBM Plex Serif Bold Italic: Reconstructed letters (г п т ѓ д) were drawn by this tool to match the font, not by its designer. Look at them at text and display sizes before publishing.
- IBM Plex Serif Italic: Reconstructed letters (г п т ѓ д) were drawn by this tool to match the font, not by its designer. Look at them at text and display sizes before publishing.
- Old Standard TT Italic: Reconstructed letters (г п т ѓ д) were drawn by this tool to match the font, not by its designer. Look at them at text and display sizes before publishing.
- Open Sans Italic: ѓ was composed by this tool from the font's own barred г and its own acute; the font's designer did not draw it that way. Check the accent at text and display sizes.
- Noto Sans Italic: ѓ was composed by this tool from the font's own barred г and its own acute; the font's designer did not draw it that way. Check the accent at text and display sizes.
- Fira Sans Bold Italic: ѓ: the accent reaches 1078 units, above the font's Windows ascent (935). Some Windows applications may clip its tip; the font's vertical metrics were left unchanged.
- Fira Sans Bold Italic: Reconstructed letters (г п т ѓ б д) were drawn by this tool to match the font, not by its designer. Look at them at text and display sizes before publishing.
- Fira Sans Italic: ѓ: the accent reaches 1010 units, above the font's Windows ascent (935). Some Windows applications may clip its tip; the font's vertical metrics were left unchanged.
- Fira Sans Italic: Reconstructed letters (г п т ѓ б д) were drawn by this tool to match the font, not by its designer. Look at them at text and display sizes before publishing.
- Exo 2 Italic: Reconstructed letters (г п т ѓ д) were drawn by this tool to match the font, not by its designer. Look at them at text and display sizes before publishing.
- Raleway Italic: Reconstruction: the bar is a hairline (0.020 em), like the font's own macron: right for a high-contrast display face, but it thins out in small text
- Raleway Italic: Reconstructed letters (т ѓ) were drawn by this tool to match the font, not by its designer. Look at them at text and display sizes before publishing.
- Sofia Sans Italic: Reconstruction: the font's macron is not a plain bar (it is curved or tapered); the drawn bar matches its weight and height but is a plain bar
- Sofia Sans Italic: Reconstructed letters (г п т ѓ б) were drawn by this tool to match the font, not by its designer. Look at them at text and display sizes before publishing.
- PT Sans Bold Italic: Reconstructed letters (г п т ѓ д) were drawn by this tool to match the font, not by its designer. Look at them at text and display sizes before publishing.
- PT Sans Italic: Reconstructed letters (г п т ѓ д) were drawn by this tool to match the font, not by its designer. Look at them at text and display sizes before publishing.
- Philosopher Bold Italic: Reconstructed letters (г п т ѓ д) were drawn by this tool to match the font, not by its designer. Look at them at text and display sizes before publishing.
- Philosopher Italic: Reconstructed letters (г п т ѓ д) were drawn by this tool to match the font, not by its designer. Look at them at text and display sizes before publishing.
- IBM Plex Mono Bold Italic: ѓ: the accent reaches 1054 units, above the font's Windows ascent (1025). Some Windows applications may clip its tip; the font's vertical metrics were left unchanged.
- IBM Plex Mono Bold Italic: Reconstructed letters (г п т ѓ д) were drawn by this tool to match the font, not by its designer. Look at them at text and display sizes before publishing.
- IBM Plex Mono Italic: Reconstructed letters (г п т ѓ д) were drawn by this tool to match the font, not by its designer. Look at them at text and display sizes before publishing.

**Uprights.** 75 offered upright styles checked on .ttf and .woff2 for Bulgarian default forms (untagged and tagged mk against the font's own ru output) and for an m-like т: none found (any hit would be listed under failures).

Checked: every catalog file exists with the catalog size; loads in HarfBuzz and shapes Macedonian text with no missing glyph; the cmap has all 31 letters upper and lower plus ѐ ѝ; every woff2 decompresses to the same character set; unchanged files are byte-identical to the download; rebuilt files carry no Reserved Font Name in name IDs 1, 3, 4, 6, 16, 17, 18, 21, 25 and their family name equals the catalog name; every offered italic with `macedonianItalic: "yes"`, in BOTH the shipped .ttf and the decompressed .woff2, shows г п т untagged equal to the original's own `mk` or `sr` output, identical when tagged `mk`, with the barred Macedonian outline (an outline test independent of the engine), and the engine sees them as Macedonian; every "not-needed" italic passes the engine's stem test (no cursive structure, no Russian italic г п т) in both files; д is g-like in every cursive italic and the printed form in every printed italic by the engine's outline reading of the shipped file, identical untagged and tagged mk, with geometry as a second opinion; offered uprights show no Bulgarian default forms and no m-like т in both files; every zip holds the fonts, licence and README; slugs and cssFamily values are unique.

## Engine errors

The default fix raised an error on these files, so they were judged as published (and fail where they need a fix). The engine is not part of this pipeline and was not changed:

- Literata Regular (Literata[opsz,wght].ttf): KeyError: ('uni0450', 'VarIdxMap')

Cause of the VarIdxMap error (checked on Literata): the font has a VVAR table with an AdvHeightMap. Tier 2 adds the new glyph to HVAR's maps (`_add_hvar` in engine/mkfont.py) but not to VVAR, so fontTools cannot save the font. Fix in the engine: give the new glyph its base glyph's entry in VVAR.AdvHeightMap (and VVAR's other maps) as `_add_hvar` does for HVAR.

## Not done or not verified

- No visual check of rebuilt italics in this run; the shaping comparison against the font's own localized output is the proof (as in the prototype). Script fonts were rendered once in Edge to judge their letter shapes.
- Small-size hinted rendering and other apps (Word, Canva) were not tested.
- The engine loads the fontTools package through Pyodide, which fetches it from the Pyodide CDN (cdn.jsdelivr.net) on first use. No project information is sent; font files themselves came only from github.com/google/fonts.
