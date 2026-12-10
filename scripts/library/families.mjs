// Candidate families for the library, from github.com/google/fonts unless marked otherwise.
// `dir` is the folder in that repo. Category comes from each family's METADATA.pb
// unless `category` is set here (an override, noted in REPORT.md).
//
// `russianScript`: joined-script fonts whose handwritten г д п т were checked by eye on
// 2026-12-09 (rendered in Edge) and show Russian handwritten shapes, which the engine's
// stem-count heuristic does not catch because their т is not m-like. The letters listed are
// the ones seen in Russian form. Script fonts whose т is m-like are caught automatically.
//
// `italicRussian`: slanted-upright italics (no cursive т) that still draw some of г п т in a Russian
// italic shape, found by eye on the rendered files. Those italics are excluded.
export const FAMILIES = [
  // DejaVu: not on Google Fonts; taken from the project's own release (lib/download.mjs).
  // Bitstream Vera licence with public-domain DejaVu changes: free to use, change and share,
  // a changed font must not be named "Bitstream" or "Vera".
  { dir: 'dejavu/dejavusans' },
  { dir: 'dejavu/dejavusanscondensed' },
  { dir: 'dejavu/dejavusansmono' },
  { dir: 'dejavu/dejavuserif' },
  { dir: 'dejavu/dejavuserifcondensed' },
  // serif
  { dir: 'ofl/notoserif' },
  { dir: 'ofl/notoserifdisplay' },
  { dir: 'ofl/sourceserif4' },
  { dir: 'ofl/lora' },
  { dir: 'ofl/literata' },
  { dir: 'ofl/ptserif' },
  { dir: 'ofl/ebgaramond' },
  { dir: 'ofl/playfairdisplay' },
  { dir: 'ofl/alegreya' },
  { dir: 'ofl/cormorant' },
  { dir: 'ofl/spectral' },
  { dir: 'ofl/merriweather' },
  { dir: 'ofl/oranienbaum' },
  { dir: 'ofl/vollkorn' },
  { dir: 'ofl/ibmplexserif' },
  { dir: 'ofl/oldstandardtt' },
  // sans-serif
  { dir: 'ofl/inter' },
  { dir: 'ofl/golostext' },
  { dir: 'ofl/roboto' },
  { dir: 'ofl/robotoflex' },
  { dir: 'ofl/montserrat' },
  { dir: 'ofl/manrope' },
  { dir: 'ofl/onest' },
  { dir: 'ofl/ibmplexsans' },
  { dir: 'ofl/opensans' },
  { dir: 'ofl/notosans' },
  { dir: 'ofl/firasans' },
  { dir: 'ofl/rubik' },
  { dir: 'ofl/commissioner' },
  { dir: 'ofl/exo2' },
  { dir: 'ofl/geologica' },
  { dir: 'ofl/raleway' },
  { dir: 'ofl/sofiasans' },
  { dir: 'ofl/ptsans' },
  { dir: 'ofl/philosopher' },
  // monospace
  // italic г is the reversed-s Russian italic form (checked by eye on the shipped file, 2026-12-09); the stem test misses it
  { dir: 'ofl/jetbrainsmono', italicRussian: 'г' },
  { dir: 'ofl/ibmplexmono' },
  { dir: 'ofl/firacode' },
  { dir: 'ofl/robotomono' },
  { dir: 'ofl/ptmono' },
  { dir: 'ofl/sourcecodepro' },
  { dir: 'ofl/notosansmono', category: 'monospace' }, // METADATA.pb says SANS_SERIF; every glyph has one width
  // display
  { dir: 'ofl/unbounded' },
  { dir: 'ofl/russoone' },
  { dir: 'ofl/tektur' },
  { dir: 'ofl/rubikmonoone' },
  { dir: 'ofl/alice' },
  { dir: 'ofl/oswald' },
  { dir: 'ofl/yesevaone' },
  { dir: 'ofl/forum' },
  { dir: 'ofl/comfortaa' },
  { dir: 'ofl/lobster', russianScript: 'гпт' },
  { dir: 'ofl/ruslandisplay' },
  // handwriting (shown as "cursive")
  { dir: 'ofl/marckscript' },
  { dir: 'ofl/greatvibes', russianScript: 'гп' }, // т is the Macedonian barred form and д the round ∂; г п are Russian
  { dir: 'ofl/caveat' },
  { dir: 'ofl/neucha' },
  { dir: 'ofl/badscript', russianScript: 'гп' }, // т is a print T; г and п are Russian handwritten
  { dir: 'ofl/pacifico' },
  { dir: 'ofl/comforter' },
  { dir: 'ofl/amaticsc' },
  { dir: 'ofl/kurale' },
  { dir: 'ofl/playpensans' },
  { dir: 'ofl/pangolin' },
  { dir: 'ofl/shantellsans' },
];
