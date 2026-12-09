// The motion library: kinetic type presets for Macedonian text.
//
// A preset is three strings: HTML (built from the visitor's text), CSS and, for two presets, a
// little vanilla JS. The site previews a preset by rendering those same strings, and "Copy code",
// "Copy for AI" and the zip export them unchanged, so what people copy is what they saw.
//
// Rules every preset follows:
//  - the resting style is the END state; keyframes only describe where things come from. With
//    animations off (reduced motion, or a card that is not playing) the finished frame shows.
//  - durations, delays and easing are CSS variables on the preset's root, all multiplied by --km-t
//    (the time scale), so speed is one number.
//  - colours are the three variables on .km-stage.
//
// This file is imported by client components, so it must not import the font catalog.
// Fonts are resolved on the server in motions-fonts.ts.

export type MotionCategory = "reveal" | "letters" | "variable" | "scale" | "bar" | "script" | "loop" | "emphasis" | "swap";
export type MotionSplit = "letters" | "words" | "lines";
/** What a preset needs from its font. "italic" means a cursive italic with Macedonian forms. */
export type FontNeed = "any" | "italic" | "wght" | "wdth" | "script";
/** A font by catalog slug and style id (never a file path). `weight` picks a weight on a variable axis. */
export type FontRef = { slug: string; style: string; weight?: number };

/** A catalog style resolved for a preset (see motions-fonts.ts). Plain data, safe to pass to the client. */
export interface MotionFont {
  slug: string;
  /** Family name as it is installed and exported, e.g. "Alegreya KMK". */
  name: string;
  style: string;
  italic: boolean;
  /** Weight the text is set in. */
  weight: number;
  /** Weight of the file itself (the @font-face descriptor for a static file). */
  fileWeight: number;
  wght: [number, number] | null;
  wdth: [number, number] | null;
  /** Site-relative URL of the web font, from the catalog. */
  webFile: string;
  /** Site-relative URL of the licence text, from the catalog. */
  licenceFile: string;
  licence: string;
  copyright: string;
  fallback: string;
}

export interface Motion {
  id: string;
  name: { mk: string; en: string };
  desc: { mk: string; en: string };
  category: MotionCategory;
  split: MotionSplit;
  need: FontNeed;
  /** Preferred fonts, the default first. The font picker offers the ones the catalog has. */
  fonts: FontRef[];
  /** Weight range the animation travels, clamped to the font's axis. */
  weights?: [number, number];
  /** Default Macedonian text. "/" starts a new line in line-based presets. */
  text: string;
  /** How the text field is read, for the hint under it. */
  input: "plain" | "lines" | "last" | "strike" | "swap" | "counter";
  loop?: boolean;
  css: string;
  html: (text: string) => Built;
  /** Body of `function (root) { ... }`, run once per .km element. Only where CSS cannot do it. */
  js?: string;
  /** Plain-English description for the AI prompt. */
  what: string;
  /** Rows of [part, duration, delay, easing] for the AI prompt. */
  timing: Array<[string, string, string, string]>;
  /** Notes on the markup for the AI prompt. */
  structure: string;
}

type Built = { inner: string; label?: string; style?: string };

// ---------------------------------------------------------------------------------------------
// HTML builders
// ---------------------------------------------------------------------------------------------

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const wordsOf = (t: string) => t.replace(/\//g, " ").trim().split(/\s+/).filter(Boolean);
const linesOf = (t: string) => t.split(/\s*[/\n]\s*/).map((s) => s.trim().replace(/\s+/g, " ")).filter(Boolean);
const count = (s: string) => Array.from(s).length;
const longest = (parts: string[]) => Math.max(1, ...parts.map(count));
const plain = (t: string) => linesOf(t).join(" ");

/** One element per line: <span class="km-line" style="--i:0">[<span class="km-m">]<span class="km-in">…</span>. */
function lines(text: string, mask: boolean): Built {
  const ls = linesOf(text);
  const inner = ls
    .map((l, i) => {
      const end = i === ls.length - 1 ? " km-end" : "";
      const body = `<span class="km-in">${esc(l)}</span>`;
      return `  <span class="km-line${end}" style="--i:${i}">${mask ? `<span class="km-m">${body}</span>` : body}</span>`;
    })
    .join("\n");
  return { inner, style: `--n:${longest(ls)}` };
}

/** One element per word. `em` marks the last word with km-em. */
function words(text: string, opts: { mask?: boolean; em?: boolean } = {}): Built {
  const ws = wordsOf(text);
  const inner = ws
    .map((w, i) => {
      const em = opts.em && i === ws.length - 1 ? " km-em" : "";
      return opts.mask
        ? `  <span class="km-m" style="--i:${i}"><span class="km-in">${esc(w)}</span></span>`
        : `  <span class="km-w${em}" style="--i:${i}">${esc(w)}</span>`;
    })
    .join("\n");
  return { inner, style: `--n:${longest(ws)}` };
}

/** One element per letter, grouped in words so a word never breaks. A space counts as one beat. */
function letters(text: string, opts: { mask?: boolean } = {}): Built {
  const ws = wordsOf(text);
  const total = ws.reduce((a, w) => a + count(w), 0) + ws.length - 1;
  let i = 0;
  const inner = ws
    .map((w) => {
      const ls = Array.from(w)
        .map((ch) => {
          const end = i === total - 1 ? " km-end" : "";
          return `<span class="km-l${end}" style="--i:${i++}">${esc(ch)}</span>`;
        })
        .join("");
      i++;
      return `  <span class="km-w${opts.mask ? " km-m" : ""}">${ls}</span>`;
    })
    .join("\n");
  return { inner, label: ws.join(" "), style: `--n:${longest(ws)}` };
}

// ---------------------------------------------------------------------------------------------
// CSS shared by every preset
// ---------------------------------------------------------------------------------------------

export const BASE_CSS = `/* The stage: the dark panel the text sits on. Change the three colours here. */
.km-stage {
  --km-bg: #16130F;  /* background */
  --km-ink: #F2EFE9; /* text */
  --km-red: #D20000; /* the bar */
  --km-pad: 24px;
  container-type: inline-size;
  display: grid;
  place-items: center;
  min-height: 320px;
  padding: var(--km-pad);
  background: var(--km-bg);
  color: var(--km-ink);
  overflow: hidden;
}
/* The animated text. --km-t is the time scale: .5 plays twice as fast, 2 at half speed. */
.km {
  --km-t: 1;
  --km-ease: cubic-bezier(.2, .7, .1, 1);
  margin: 0;
  max-width: 100%;
  font-size: clamp(28px, 8vw, 140px);
  font-size: clamp(28px, 10cqw, 140px);
  line-height: 1.12;
  text-align: center;
  font-kerning: normal;
}
.km-line { display: block }
.km-w, .km-l, .km-in { display: inline-block }
.km-w { white-space: nowrap }
/* A mask: what moves inside it is clipped at its edges. The padding keeps accents and descenders whole. */
.km-m { display: inline-block; overflow: hidden; vertical-align: top; padding: .2em .12em .26em; margin: -.2em -.12em -.26em }
/* Reduced motion: no animation, the finished frame shows. */
@media (prefers-reduced-motion: reduce) {
  .km, .km *, .km::before, .km::after, .km *::before, .km *::after { animation: none !important; transition: none !important }
}`;

const t = (x: string) => `calc(${x} * var(--km-t))`;
const EASE = "cubic-bezier(.2, .7, .1, 1)";
const EXPO = "cubic-bezier(.16, 1, .3, 1)";
const INOUT = "cubic-bezier(.65, 0, .35, 1)";
const ROLL = "cubic-bezier(.7, 0, .2, 1)";

// ---------------------------------------------------------------------------------------------
// The presets
// ---------------------------------------------------------------------------------------------

export const motions: Motion[] = [
  // ---------------- reveals ----------------
  {
    id: "bar-drop",
    name: { mk: "Црта", en: "The Bar" },
    desc: { mk: "Цртата се исцртува, зборовите паѓаат од неа.", en: "The bar draws, then the words drop from it." },
    category: "reveal",
    split: "words",
    need: "any",
    fonts: [{ slug: "cormorant-kmk", style: "regular", weight: 300 }, { slug: "spectral-kmk", style: "regular" }, { slug: "alice", style: "regular" }, { slug: "golos-text-kmk", style: "regular", weight: 500 }, { slug: "oswald", style: "regular", weight: 500 }],
    text: "Буквите се наши",
    input: "plain",
    css: `.km-bar-drop {
  --km-bar: 420ms;     /* the bar draws */
  --km-dur: 720ms;     /* one word drops */
  --km-stagger: 90ms;  /* between words */
  position: relative;
  padding-top: .1em;
}
.km-bar-drop::before {
  content: "";
  position: absolute; left: 0; right: 0; top: 0;
  height: max(2px, .03em);
  background: var(--km-red);
  transform-origin: left;
  animation: km-bar-drop-bar ${t("var(--km-bar)")} var(--km-ease) both;
}
.km-bar-drop .km-m { padding-top: .08em; margin-top: 0 }
.km-bar-drop .km-in {
  animation: km-bar-drop-in ${t("var(--km-dur)")} var(--km-ease) ${t("(var(--km-bar) + var(--i) * var(--km-stagger))")} both;
}
@keyframes km-bar-drop-bar { from { transform: scaleX(0) } }
@keyframes km-bar-drop-in { from { transform: translateY(-125%) } }`,
    html: (text) => words(text, { mask: true }),
    what: "A thin red bar draws from left to right across the top of the text. As soon as it is complete, the words drop down out of it one after another, each one sliding from behind the bar into its place. It ends as a line of text hanging under a red bar.",
    timing: [
      ["Red bar draws (scaleX 0 to 1, from the left)", "420 ms", "0", EASE],
      ["Each word drops (translateY -125% to 0, masked)", "720 ms", "420 ms + 90 ms per word", EASE],
    ],
    structure: "Each word is a mask (.km-m, overflow hidden) with the moving text inside (.km-in). The bar is the ::before of the root. --i is the word's index.",
  },
  {
    id: "rise",
    name: { mk: "Издигнување", en: "Rise" },
    desc: { mk: "Редовите се креваат од под основната линија.", en: "Lines rise from below the baseline." },
    category: "reveal",
    split: "lines",
    need: "any",
    fonts: [{ slug: "spectral-kmk", style: "regular" }, { slug: "cormorant-kmk", style: "regular", weight: 500 }, { slug: "old-standard-tt-kmk", style: "regular" }, { slug: "manrope", style: "regular", weight: 600 }, { slug: "rubik", style: "regular", weight: 500 }],
    text: "Ѕвездена ноќ / над Охрид",
    input: "lines",
    css: `.km-rise {
  --km-dur: 900ms;      /* one line rises */
  --km-stagger: 120ms;  /* between lines */
  --km-ease: ${EXPO};
}
.km-rise .km-in {
  animation: km-rise ${t("var(--km-dur)")} var(--km-ease) ${t("var(--i) * var(--km-stagger)")} both;
}
@keyframes km-rise { from { transform: translateY(125%) } }`,
    html: (text) => lines(text, true),
    what: "Each line of text rises into view from below its own baseline, as if lifted through a slot. The lines follow each other with a short delay and decelerate smoothly into place.",
    timing: [["Each line rises (translateY 125% to 0, masked)", "900 ms", "120 ms per line", EXPO]],
    structure: "Each line (.km-line) holds a mask (.km-m, overflow hidden) with the moving text inside (.km-in). --i is the line's index.",
  },
  {
    id: "wipe",
    name: { mk: "Завеса", en: "Mask Wipe" },
    desc: { mk: "Редот се открива одлево надесно, како да се трга завеса.", en: "The line is unveiled from left to right, like a curtain pulled aside." },
    category: "reveal",
    split: "lines",
    need: "any",
    fonts: [{ slug: "yeseva-one", style: "regular" }, { slug: "forum", style: "regular" }, { slug: "unbounded", style: "regular", weight: 600 }, { slug: "spectral-kmk", style: "bold" }, { slug: "oswald", style: "regular", weight: 600 }],
    text: "Ѓердан / од зборови",
    input: "lines",
    css: `.km-wipe {
  --km-dur: 1100ms;     /* one line is unveiled */
  --km-stagger: 180ms;  /* between lines */
  --km-ease: ${INOUT};
}
.km-wipe .km-in {
  animation: km-wipe ${t("var(--km-dur)")} var(--km-ease) ${t("var(--i) * var(--km-stagger)")} both;
}
@keyframes km-wipe {
  from { clip-path: inset(-40% 110% -40% -10%); transform: translateX(-.12em) }
  to { clip-path: inset(-40% -10% -40% -10%); transform: none }
}`,
    html: (text) => lines(text, false),
    what: "Each line is unveiled by a straight edge travelling from left to right (a clip-path wipe), while the line drifts a few pixels to the right into its final position. Slow in, slow out.",
    timing: [["Each line is wiped in (clip-path inset, plus translateX -0.12em to 0)", "1100 ms", "180 ms per line", INOUT]],
    structure: "Each line is a .km-line with the clipped text inside (.km-in). --i is the line's index.",
  },

  // ---------------- per letter ----------------
  {
    id: "letter-rise",
    name: { mk: "Буква по буква", en: "Letter by Letter" },
    desc: { mk: "Буквите се креваат една по една.", en: "Letters rise one after another." },
    category: "letters",
    split: "letters",
    need: "any",
    fonts: [{ slug: "manrope", style: "regular", weight: 700 }, { slug: "golos-text-kmk", style: "regular", weight: 600 }, { slug: "cormorant-kmk", style: "regular", weight: 500 }, { slug: "yeseva-one", style: "regular" }, { slug: "jetbrains-mono-kmk", style: "regular", weight: 500 }],
    text: "Љубопитност",
    input: "plain",
    css: `.km-letter-rise {
  --km-dur: 700ms;     /* one letter rises */
  --km-stagger: 38ms;  /* between letters */
  --km-ease: ${EXPO};
  font-size: clamp(28px, min(11cqw, calc(130cqw / var(--n))), 160px);
}
.km-letter-rise .km-l {
  animation: km-letter-rise ${t("var(--km-dur)")} var(--km-ease) ${t("var(--i) * var(--km-stagger)")} both;
}
@keyframes km-letter-rise { from { transform: translateY(125%) } }`,
    html: (text) => letters(text, { mask: true }),
    what: "The letters rise into place one after another from below the baseline, each word acting as a mask, so the text appears to be pushed up through a slot from left to right.",
    timing: [["Each letter rises (translateY 125% to 0, masked by its word)", "700 ms", "38 ms per letter", EXPO]],
    structure: "Each word is a mask (.km-w.km-m) holding one .km-l per letter. --i is the letter's index across the whole text (a space counts as one).",
  },
  {
    id: "focus",
    name: { mk: "Острина", en: "Focus Pull" },
    desc: { mk: "Буквите доаѓаат во фокус, од матно до остро.", en: "Letters come into focus, from soft to sharp." },
    category: "letters",
    split: "letters",
    need: "any",
    fonts: [{ slug: "alice", style: "regular" }, { slug: "cormorant-kmk", style: "regular", weight: 500 }, { slug: "forum", style: "regular" }, { slug: "manrope", style: "regular", weight: 500 }, { slug: "spectral-kmk", style: "regular" }],
    text: "Ќе се разјасни",
    input: "plain",
    css: `.km-focus {
  --km-dur: 1000ms;    /* one letter sharpens */
  --km-stagger: 45ms;  /* between letters */
}
.km-focus .km-l {
  animation: km-focus ${t("var(--km-dur)")} var(--km-ease) ${t("var(--i) * var(--km-stagger)")} both;
}
@keyframes km-focus { from { opacity: 0; filter: blur(.28em); transform: scale(1.18) } }`,
    html: (text) => letters(text),
    what: "The letters come into focus one after another: each starts invisible, blurred and slightly enlarged, then sharpens and shrinks to its final size, like a lens pulling focus across the line.",
    timing: [["Each letter sharpens (opacity 0 to 1, blur 0.28em to 0, scale 1.18 to 1)", "1000 ms", "45 ms per letter", EASE]],
    structure: "Each word is a .km-w holding one .km-l per letter. --i is the letter's index across the whole text (a space counts as one).",
  },
  {
    id: "typewriter",
    name: { mk: "Машина", en: "Typewriter" },
    desc: { mk: "Текстот се чука буква по буква, со црвен курсор.", en: "The text is typed letter by letter, with a red caret." },
    category: "letters",
    split: "letters",
    need: "any",
    loop: true,
    fonts: [{ slug: "jetbrains-mono-kmk", style: "regular", weight: 400 }, { slug: "source-code-pro", style: "regular", weight: 400 }, { slug: "kmk-mono-1", style: "regular" }, { slug: "fira-code", style: "regular", weight: 400 }, { slug: "golos-text-kmk", style: "regular", weight: 500 }],
    text: "Пишувам, значи постојам.",
    input: "plain",
    css: `.km-typewriter {
  --km-stagger: 85ms;  /* one keystroke */
  --km-blink: 1000ms;  /* the caret blinks */
  font-size: clamp(20px, 6.4cqw, 96px);
  line-height: 1.3;
}
.km-typewriter .km-l {
  position: relative;
  animation: km-typewriter-on 1ms steps(1) ${t("var(--i) * var(--km-stagger)")} backwards;
}
/* every letter carries a caret that shows only during its own keystroke; the last one stays and blinks */
.km-typewriter .km-l::after {
  content: "";
  position: absolute; left: calc(100% + .05em); top: .14em; bottom: .12em;
  width: max(2px, .07em);
  background: var(--km-red);
  opacity: 0;
  animation: km-typewriter-caret ${t("var(--km-stagger)")} steps(1) ${t("var(--i) * var(--km-stagger)")};
}
.km-typewriter .km-end::after {
  opacity: 1;
  animation:
    km-typewriter-on 1ms steps(1) ${t("var(--i) * var(--km-stagger)")} backwards,
    km-typewriter-blink ${t("var(--km-blink)")} steps(1) ${t("var(--i) * var(--km-stagger)")} infinite;
}
@keyframes km-typewriter-on { from { opacity: 0 } }
@keyframes km-typewriter-caret { from, to { opacity: 1 } }
@keyframes km-typewriter-blink { 50% { opacity: 0 } }`,
    html: (text) => letters(text),
    what: "The text is typed out one letter at a time at a steady rhythm, with a red bar as the caret travelling in front of the last typed letter. When the text is complete the caret stays after the last letter and blinks.",
    timing: [
      ["Each letter appears (instantly, no fade)", "0 (a step)", "85 ms per letter", "steps(1)"],
      ["Caret blinks after the last letter (loops)", "1000 ms", "after the last letter", "steps(1)"],
    ],
    structure: "Each word is a .km-w holding one .km-l per letter; the caret is the ::after of each letter, and the last letter has .km-end. --i is the letter's index (a space counts as one, which makes the pause between words).",
  },

  // ---------------- variable fonts ----------------
  {
    id: "weight-wave",
    name: { mk: "Бран", en: "Weight Wave" },
    desc: { mk: "Бран на тежина поминува низ зборот.", en: "A wave of weight travels through the word." },
    category: "variable",
    split: "letters",
    need: "wght",
    weights: [200, 900],
    fonts: [{ slug: "onest-kmk", style: "regular", weight: 300 }, { slug: "sofia-sans-kmk", style: "regular", weight: 300 }, { slug: "geologica", style: "regular", weight: 300 }, { slug: "manrope", style: "regular", weight: 300 }, { slug: "jetbrains-mono-kmk", style: "regular", weight: 300 }],
    text: "Нишање",
    input: "plain",
    css: `.km-weight-wave {
  --km-dur: 1300ms;    /* one letter swells and thins again */
  --km-stagger: 75ms;  /* between letters */
  --km-ease: cubic-bezier(.37, 0, .63, 1);
  font-size: clamp(32px, min(17cqw, calc(125cqw / var(--n))), 240px);
}
.km-weight-wave .km-l {
  animation: km-weight-wave ${t("var(--km-dur)")} var(--km-ease) ${t("var(--i) * var(--km-stagger)")} 2;
}
@keyframes km-weight-wave { 50% { font-weight: var(--km-w-hi) } }`,
    html: (text) => letters(text),
    what: "A wave of weight travels through the word from left to right: each letter in turn swells from light to black and thins again, using the variable font's weight axis. The wave passes twice, then the word rests at its light weight.",
    timing: [["Each letter: font-weight light to --km-w-hi and back, twice", "1300 ms per pass", "75 ms per letter", "cubic-bezier(.37, 0, .63, 1)"]],
    structure: "Each word is a .km-w holding one .km-l per letter. --i is the letter's index. Needs a variable font with a weight axis; --km-w-hi is the heaviest weight used.",
  },
  {
    id: "gain-weight",
    name: { mk: "Тежина", en: "Gaining Weight" },
    desc: { mk: "Зборот расте од тенок до црн додека се собира.", en: "The word grows from hairline to black as it tightens." },
    category: "variable",
    split: "lines",
    need: "wght",
    weights: [100, 900],
    fonts: [{ slug: "sofia-sans-kmk", style: "regular", weight: 900 }, { slug: "onest-kmk", style: "regular", weight: 900 }, { slug: "geologica", style: "regular", weight: 900 }, { slug: "exo-2-kmk", style: "regular", weight: 900 }, { slug: "unbounded", style: "regular", weight: 900 }],
    text: "Џин",
    input: "lines",
    css: `.km-gain-weight {
  --km-dur: 1700ms;  /* the whole change */
  --km-ease: cubic-bezier(.3, 0, .1, 1);
  font-size: clamp(36px, min(24cqw, calc(118cqw / var(--n))), 320px);
  line-height: 1.05;
}
.km-gain-weight .km-line { white-space: nowrap }
.km-gain-weight .km-in {
  letter-spacing: -.01em;
  animation: km-gain-weight ${t("var(--km-dur)")} var(--km-ease) both;
}
@keyframes km-gain-weight { from { font-weight: var(--km-w-lo); letter-spacing: .14em } }`,
    html: (text) => lines(text, false),
    what: "The word starts as a hairline with wide letter-spacing and grows steadily to a black weight while the spacing closes, using the variable font's weight axis. It ends heavy and tight.",
    timing: [["Whole text: font-weight --km-w-lo to full, letter-spacing 0.14em to -0.01em", "1700 ms", "0", "cubic-bezier(.3, 0, .1, 1)"]],
    structure: "Each line is a .km-line with the text inside (.km-in). Needs a variable font with a weight axis; --km-w-lo is the lightest weight used.",
  },
  {
    id: "width-open",
    name: { mk: "Ширина", en: "Width Opens" },
    desc: { mk: "Буквите се шират од тесни до широки.", en: "Letters open from condensed to wide." },
    category: "variable",
    split: "lines",
    need: "wdth",
    fonts: [{ slug: "roboto-flex-kmk", style: "regular", weight: 700 }, { slug: "roboto", style: "regular", weight: 700 }, { slug: "ibm-plex-sans", style: "regular", weight: 600 }, { slug: "open-sans-kmk", style: "regular", weight: 700 }, { slug: "tektur", style: "regular", weight: 600 }],
    text: "Ѕид до ѕид",
    input: "lines",
    css: `.km-width-open {
  --km-dur: 1500ms;  /* the whole change */
  font-size: clamp(24px, min(15cqw, calc(140cqw / var(--n))), 220px);
  font-variation-settings: "wght" var(--km-w), "wdth" var(--km-wd-hi);
}
.km-width-open .km-line { white-space: nowrap }
.km-width-open .km-in {
  animation: km-width-open ${t("var(--km-dur)")} var(--km-ease) both;
}
@keyframes km-width-open { from { font-variation-settings: "wght" var(--km-w), "wdth" var(--km-wd-lo) } }`,
    html: (text) => lines(text, false),
    what: "The text starts at the font's narrowest width and opens out to its widest, using the variable font's width axis, so the line grows sideways from its centre and decelerates into its final width.",
    timing: [["Whole text: width axis --km-wd-lo to --km-wd-hi", "1500 ms", "0", EASE]],
    structure: "Each line is a .km-line with the text inside (.km-in). Needs a variable font with a width (wdth) axis; --km-wd-lo and --km-wd-hi are the two ends, --km-w the weight.",
  },

  // ---------------- tracking and scale ----------------
  {
    id: "tracking-in",
    name: { mk: "Собирање", en: "Tracking In" },
    desc: { mk: "Раширените букви се собираат на своето место.", en: "Widely spaced letters gather into place." },
    category: "scale",
    split: "lines",
    need: "any",
    fonts: [{ slug: "forum", style: "regular" }, { slug: "oswald", style: "regular", weight: 400 }, { slug: "cormorant-kmk", style: "regular", weight: 500 }, { slug: "manrope", style: "regular", weight: 500 }, { slug: "yeseva-one", style: "regular" }],
    text: "Ноќна тишина",
    input: "lines",
    css: `.km-tracking-in {
  --km-dur: 1500ms;     /* one line gathers */
  --km-stagger: 140ms;  /* between lines */
  --km-ease: ${EXPO};
  max-width: none;
  text-transform: uppercase;
  font-size: clamp(18px, min(9cqw, calc(100cqw / var(--n))), 130px);
}
.km-tracking-in .km-line { white-space: nowrap }
.km-tracking-in .km-in {
  letter-spacing: .08em;
  padding-left: .08em; /* balances the space after the last letter, so the line stays centred */
  animation: km-tracking-in ${t("var(--km-dur)")} var(--km-ease) ${t("var(--i) * var(--km-stagger)")} both;
}
@keyframes km-tracking-in { from { letter-spacing: .5em; padding-left: .5em; opacity: 0 } }`,
    html: (text) => lines(text, false),
    what: "Capital letters start invisible and spread far apart, then fade in while the letter-spacing closes towards the centre until they sit in a calm, lightly tracked line.",
    timing: [["Each line: letter-spacing 0.5em to 0.08em, opacity 0 to 1", "1500 ms", "140 ms per line", EXPO]],
    structure: "Each line is a .km-line with the text inside (.km-in). The text is set in capitals with text-transform.",
  },
  {
    id: "settle",
    name: { mk: "Слегнување", en: "Settle" },
    desc: { mk: "Зборот доаѓа голем и се смирува на својата големина.", en: "The word arrives oversized and settles to its size." },
    category: "scale",
    split: "lines",
    need: "any",
    fonts: [{ slug: "oswald", style: "regular", weight: 700 }, { slug: "rubik", style: "regular", weight: 800 }, { slug: "unbounded", style: "regular", weight: 800 }, { slug: "yeseva-one", style: "regular" }, { slug: "sofia-sans-kmk", style: "regular", weight: 900 }],
    text: "Среќа",
    input: "lines",
    css: `.km-settle {
  --km-dur: 1300ms;     /* one line settles */
  --km-stagger: 110ms;  /* between lines */
  --km-ease: ${EXPO};
  text-transform: uppercase;
  font-size: clamp(36px, min(22cqw, calc(140cqw / var(--n))), 300px);
  line-height: 1.04;
}
.km-settle .km-line { white-space: nowrap }
.km-settle .km-in {
  animation: km-settle ${t("var(--km-dur)")} var(--km-ease) ${t("var(--i) * var(--km-stagger)")} both;
}
@keyframes km-settle { from { transform: scale(1.4); opacity: 0 } }`,
    html: (text) => lines(text, false),
    what: "The word appears oversized and transparent and settles back to its real size while it fades in, decelerating sharply, as if it lands on the surface.",
    timing: [["Each line: scale 1.4 to 1, opacity 0 to 1", "1300 ms", "110 ms per line", EXPO]],
    structure: "Each line is a .km-line with the scaled text inside (.km-in). The text is set in capitals with text-transform.",
  },

  // ---------------- the red bar ----------------
  {
    id: "underline",
    name: { mk: "Потцртано", en: "Underline" },
    desc: { mk: "Цртата го потцртува последниот збор.", en: "The bar underlines the last word." },
    category: "bar",
    split: "words",
    need: "italic",
    fonts: [{ slug: "spectral-kmk", style: "italic" }, { slug: "cormorant-kmk", style: "italic", weight: 500 }, { slug: "philosopher-kmk", style: "italic" }, { slug: "alegreya-kmk", style: "italic", weight: 500 }, { slug: "old-standard-tt-kmk", style: "italic" }],
    text: "Мајчин јазик",
    input: "last",
    css: `.km-underline {
  --km-dur: 600ms;     /* one word comes in */
  --km-stagger: 80ms;  /* between words */
  --km-bar: 700ms;     /* the bar draws */
}
.km-underline .km-w {
  animation: km-underline-in ${t("var(--km-dur)")} var(--km-ease) ${t("var(--i) * var(--km-stagger)")} both;
}
.km-underline .km-em { position: relative }
.km-underline .km-em::after {
  content: "";
  position: absolute; left: 0; right: 0; bottom: -.1em;
  height: max(2px, .045em);
  background: var(--km-red);
  transform-origin: left;
  animation: km-underline-bar ${t("var(--km-bar)")} var(--km-ease) ${t("(var(--km-dur) + var(--i) * var(--km-stagger))")} both;
}
@keyframes km-underline-in { from { opacity: 0; transform: translateY(.3em) } }
@keyframes km-underline-bar { from { transform: scaleX(0) } }`,
    html: (text) => words(text, { em: true }),
    what: "The words fade up into place one after another. When the last word has arrived, a red bar draws under it from left to right, underlining it.",
    timing: [
      ["Each word comes in (opacity 0 to 1, translateY 0.3em to 0)", "600 ms", "80 ms per word", EASE],
      ["Red bar draws under the last word (scaleX 0 to 1, from the left)", "700 ms", "600 ms after that word starts", EASE],
    ],
    structure: "Each word is a .km-w. The underlined word also has .km-em; the bar is its ::after. Move .km-em to underline another word.",
  },
  {
    id: "strike",
    name: { mk: "Прецртај и поправи", en: "Strike and Correct" },
    desc: { mk: "Цртата го прецртува погрешниот збор, а точниот се крева под него.", en: "The bar strikes the wrong word and the right one rises below." },
    category: "bar",
    split: "words",
    need: "any",
    fonts: [{ slug: "golos-text-kmk", style: "regular", weight: 600 }, { slug: "spectral-kmk", style: "regular" }, { slug: "cormorant-kmk", style: "regular", weight: 600 }, { slug: "manrope", style: "regular", weight: 700 }, { slug: "jetbrains-mono-kmk", style: "regular", weight: 500 }],
    text: "Туѓо Наше",
    input: "strike",
    css: `.km-strike {
  --km-wait: 500ms;  /* the wrong word stands alone */
  --km-bar: 420ms;   /* the bar strikes it */
  --km-dur: 720ms;   /* the right word rises */
}
.km-strike .km-x { position: relative; display: inline-block }
.km-strike .km-x::after {
  content: "";
  position: absolute; left: -.06em; right: -.06em; top: 58%;
  height: max(2px, .055em);
  background: var(--km-red);
  transform-origin: left;
  animation: km-strike-bar ${t("var(--km-bar)")} var(--km-ease) ${t("var(--km-wait)")} both;
}
.km-strike .km-x .km-in {
  opacity: .45;
  animation: km-strike-dim ${t("var(--km-bar)")} linear ${t("(var(--km-wait) + var(--km-bar))")} both;
}
.km-strike .km-ok .km-in {
  animation: km-strike-in ${t("var(--km-dur)")} var(--km-ease) ${t("(var(--km-wait) + var(--km-bar))")} both;
}
@keyframes km-strike-bar { from { transform: scaleX(0) } }
@keyframes km-strike-dim { from { opacity: 1 } }
@keyframes km-strike-in { from { transform: translateY(125%) } }`,
    html: (text) => {
      const [wrong, ...right] = wordsOf(text);
      const ok = right.length ? `\n  <span class="km-line km-ok"><span class="km-m"><span class="km-in">${esc(right.join(" "))}</span></span></span>` : "";
      return { inner: `  <span class="km-line"><span class="km-x"><span class="km-in">${esc(wrong ?? "")}</span></span></span>${ok}`, style: `--n:${longest([wrong ?? "", right.join(" ")])}` };
    },
    what: "The first word stands alone for a moment. Then a red bar strikes through it from left to right and the word dims. At the same moment the correction rises into place on the line below.",
    timing: [
      ["Wrong word stands alone", "500 ms", "0", "none"],
      ["Red bar strikes it (scaleX 0 to 1, from the left)", "420 ms", "500 ms", EASE],
      ["Wrong word dims (opacity 1 to 0.45)", "420 ms", "920 ms", "linear"],
      ["Right word rises (translateY 125% to 0, masked)", "720 ms", "920 ms", EASE],
    ],
    structure: "The first line holds the struck word (.km-x, the bar is its ::after). The second line (.km-ok) holds the correction inside a mask (.km-m).",
  },
  {
    id: "bar-wipe",
    name: { mk: "Бришење", en: "Bar Wipe" },
    desc: { mk: "Црвен блок поминува преку редот и го остава текстот зад себе.", en: "A red block sweeps across the line and leaves the text behind it." },
    category: "bar",
    split: "lines",
    need: "any",
    fonts: [{ slug: "rubik", style: "regular", weight: 800 }, { slug: "oswald", style: "regular", weight: 700 }, { slug: "manrope", style: "regular", weight: 800 }, { slug: "unbounded", style: "regular", weight: 700 }, { slug: "spectral-kmk", style: "bold" }],
    text: "Ќе биде / убаво",
    input: "lines",
    css: `.km-bar-wipe {
  --km-dur: 1100ms;     /* the block crosses one line: half to cover, half to uncover */
  --km-stagger: 160ms;  /* between lines */
  --km-ease: ${INOUT};
  line-height: 1.2;
}
.km-bar-wipe .km-b { position: relative; display: inline-block; margin: .05em 0; padding: 0 .16em }
.km-bar-wipe .km-b::after {
  content: "";
  position: absolute; inset: 0;
  background: var(--km-red);
  transform: scaleX(0);
  animation: km-bar-wipe-block ${t("var(--km-dur)")} var(--km-ease) ${t("var(--i) * var(--km-stagger)")} both;
}
.km-bar-wipe .km-in {
  animation: km-bar-wipe-text ${t("var(--km-dur)")} steps(1) ${t("var(--i) * var(--km-stagger)")} both;
}
@keyframes km-bar-wipe-block {
  0% { transform: scaleX(0); transform-origin: left }
  50% { transform: scaleX(1); transform-origin: left }
  50.01% { transform: scaleX(1); transform-origin: right }
  100% { transform: scaleX(0); transform-origin: right }
}
@keyframes km-bar-wipe-text { 0% { opacity: 0 } 50% { opacity: 1 } }`,
    html: (text) => {
      const ls = linesOf(text);
      return {
        inner: ls.map((l, i) => `  <span class="km-line"><span class="km-b" style="--i:${i}"><span class="km-in">${esc(l)}</span></span></span>`).join("\n"),
        style: `--n:${longest(ls)}`,
      };
    },
    what: "A solid red block grows from the left until it covers the whole line, then shrinks away to the right and leaves the text standing where the block was. Each line follows the one above.",
    timing: [
      ["Red block covers the line (scaleX 0 to 1, from the left)", "550 ms", "160 ms per line", INOUT],
      ["Text appears under the block (instantly)", "0 (a step)", "550 ms + 160 ms per line", "steps(1)"],
      ["Red block leaves (scaleX 1 to 0, towards the right)", "550 ms", "550 ms + 160 ms per line", INOUT],
    ],
    structure: "Each line holds a .km-b (the block is its ::after) with the text inside (.km-in). --i is the line's index.",
  },
  {
    id: "between-bars",
    name: { mk: "Меѓу црти", en: "Between Bars" },
    desc: { mk: "Две црти се отвораат од средината, текстот се крева меѓу нив.", en: "Two bars open from the centre and the text rises between them." },
    category: "bar",
    split: "lines",
    need: "italic",
    fonts: [{ slug: "old-standard-tt-kmk", style: "italic" }, { slug: "cormorant-kmk", style: "italic", weight: 500 }, { slug: "spectral-kmk", style: "italic" }, { slug: "philosopher-kmk", style: "italic" }, { slug: "alegreya-kmk", style: "italic", weight: 400 }],
    text: "Меѓу редови",
    input: "lines",
    css: `.km-between-bars {
  --km-bar: 800ms;      /* the two bars open */
  --km-dur: 800ms;      /* one line rises */
  --km-stagger: 110ms;  /* between lines */
  position: relative;
  padding: .3em .2em .36em;
}
.km-between-bars::before, .km-between-bars::after {
  content: "";
  position: absolute; left: 0; right: 0;
  height: max(2px, .03em);
  background: var(--km-red);
  animation: km-between-bars-bar ${t("var(--km-bar)")} var(--km-ease) both;
}
.km-between-bars::before { top: 0 }
.km-between-bars::after { bottom: 0 }
.km-between-bars .km-in {
  animation: km-between-bars-in ${t("var(--km-dur)")} var(--km-ease) ${t("(var(--km-bar) * .45 + var(--i) * var(--km-stagger))")} both;
}
@keyframes km-between-bars-bar { from { transform: scaleX(0) } }
@keyframes km-between-bars-in { from { transform: translateY(125%) } }`,
    html: (text) => lines(text, true),
    what: "Two red bars, one above and one below the text, open outwards from the centre at the same time. While they are still opening, the text rises into the space between them from behind the lower edge of its line.",
    timing: [
      ["Both bars open (scaleX 0 to 1, from the centre)", "800 ms", "0", EASE],
      ["Each line rises (translateY 125% to 0, masked)", "800 ms", "360 ms + 110 ms per line", EASE],
    ],
    structure: "The two bars are the ::before and ::after of the root. Each line (.km-line) holds a mask (.km-m) with the moving text inside (.km-in).",
  },

  // ---------------- writing on ----------------
  {
    id: "write-on",
    name: { mk: "Испис", en: "Writing On" },
    desc: { mk: "Курзивот се испишува збор по збор, по наклонот на буквите.", en: "The italic is written on word by word, along the slant of the letters." },
    category: "script",
    split: "words",
    need: "italic",
    fonts: [{ slug: "cormorant-kmk", style: "italic", weight: 500 }, { slug: "eb-garamond-kmk", style: "italic", weight: 400 }, { slug: "alegreya-kmk", style: "italic", weight: 400 }, { slug: "spectral-kmk", style: "italic" }, { slug: "vollkorn-kmk", style: "italic", weight: 400 }],
    text: "Љубов на прв поглед",
    input: "plain",
    css: `.km-write-on {
  --km-char: 85ms;  /* writing one letter; a word takes this times its length */
  --km-ease: cubic-bezier(.4, 0, .6, 1);
}
/* --len is the word's length, --at the number of characters written before it */
.km-write-on .km-w {
  animation: km-write-on ${t("var(--len) * var(--km-char)")} var(--km-ease) ${t("var(--at) * var(--km-char)")} both;
}
/* the clip edge leans with the italic */
@keyframes km-write-on {
  from { clip-path: polygon(-.2em -40%, -.2em -40%, -.62em 140%, -.62em 140%) }
  to { clip-path: polygon(-.2em -40%, calc(100% + .72em) -40%, calc(100% + .3em) 140%, -.62em 140%) }
}`,
    html: (text) => {
      const ws = wordsOf(text);
      let at = 0;
      const inner = ws
        .map((w) => {
          const s = `  <span class="km-w" style="--len:${count(w)};--at:${at}">${esc(w)}</span>`;
          at += count(w) + 1;
          return s;
        })
        .join("\n");
      return { inner, style: `--n:${longest(ws)}` };
    },
    what: "The italic text is written on from left to right, one word after another at the pace of handwriting. Each word is revealed by an edge that leans at the same angle as the italic letters, so it reads as a pen moving along the line.",
    timing: [["Each word is revealed (slanted clip-path, left to right)", "85 ms per letter of the word", "85 ms per character before it", "cubic-bezier(.4, 0, .6, 1)"]],
    structure: "Each word is a .km-w with two numbers in its style: --len (its length in letters) and --at (how many characters come before it). Recount both when the text changes.",
  },
  {
    id: "by-hand",
    name: { mk: "Рака", en: "By Hand" },
    desc: { mk: "Буквите се појавуваат како да се пишуваат со рака.", en: "Letters appear as if written by hand." },
    category: "script",
    split: "letters",
    need: "script",
    fonts: [{ slug: "neucha-kmk", style: "regular" }, { slug: "pangolin", style: "regular" }, { slug: "amatic-sc", style: "bold" }, { slug: "playpen-sans", style: "regular", weight: 500 }, { slug: "shantell-sans-kmk", style: "regular", weight: 500 }],
    text: "Среќен роденден!",
    input: "plain",
    css: `.km-by-hand {
  --km-dur: 260ms;      /* one letter is drawn */
  --km-stagger: 105ms;  /* between letters */
  --km-ease: cubic-bezier(.4, 0, .6, 1);
}
.km-by-hand .km-l {
  animation: km-by-hand ${t("var(--km-dur)")} var(--km-ease) ${t("var(--i) * var(--km-stagger)")} both;
}
@keyframes km-by-hand {
  from { clip-path: inset(-40% 120% -40% -20%) }
  to { clip-path: inset(-40% -20% -40% -20%) }
}`,
    html: (text) => letters(text),
    what: "The handwritten letters are drawn one at a time, each one revealed from its left side to its right, at the steady pace of someone writing a note with a marker. The pause at each space is one beat.",
    timing: [["Each letter is drawn (clip-path inset, left to right)", "260 ms", "105 ms per letter", "cubic-bezier(.4, 0, .6, 1)"]],
    structure: "Each word is a .km-w holding one .km-l per letter. --i is the letter's index across the whole text (a space counts as one).",
  },
  {
    id: "outline",
    name: { mk: "Контура", en: "Outline to Fill" },
    desc: { mk: "Прво се исцртува контурата, потоа буквите се полнат.", en: "The outline is drawn first, then the letters fill in." },
    category: "script",
    split: "lines",
    need: "italic",
    fonts: [{ slug: "spectral-kmk", style: "bold-italic" }, { slug: "philosopher-kmk", style: "bold-italic" }, { slug: "kmk-serif-1", style: "bold-italic" }, { slug: "kmk-serif-6", style: "bold-italic" }, { slug: "kmk-sans-1", style: "bold-italic" }],
    text: "Жолта дуња",
    input: "lines",
    css: `.km-outline {
  --km-dur: 1900ms;     /* one line: 60% to draw the outline, 40% to fill */
  --km-stagger: 200ms;  /* between lines */
  --km-line: .014em;    /* thickness of the outline */
  --km-ease: ${INOUT};
}
.km-outline .km-in {
  animation: km-outline ${t("var(--km-dur)")} var(--km-ease) ${t("var(--i) * var(--km-stagger)")} both;
}
@keyframes km-outline {
  0% { color: transparent; -webkit-text-stroke: var(--km-line) var(--km-ink); clip-path: inset(-40% 110% -40% -10%) }
  60% { color: transparent; -webkit-text-stroke: var(--km-line) var(--km-ink); clip-path: inset(-40% -10% -40% -10%) }
  100% { color: var(--km-ink); -webkit-text-stroke: 0 var(--km-ink); clip-path: inset(-40% -10% -40% -10%) }
}`,
    html: (text) => lines(text, false),
    what: "First only the outline of the letters appears, revealed from left to right as a thin line. Once the whole outline is there, the letters fill with solid colour and the outline disappears into them.",
    timing: [
      ["Outline is revealed (clip-path inset, left to right, text fill transparent)", "1140 ms", "200 ms per line", INOUT],
      ["Letters fill (colour transparent to solid, outline width to 0)", "760 ms", "1140 ms + 200 ms per line", INOUT],
    ],
    structure: "Each line is a .km-line with the text inside (.km-in). The outline is -webkit-text-stroke, so use a static (non-variable) font: variable fonts show their overlapping contours.",
  },

  // ---------------- loops ----------------
  {
    id: "marquee",
    name: { mk: "Лента", en: "Marquee" },
    desc: { mk: "Зборовите течат во бесконечна лента.", en: "Words run in an endless band." },
    category: "loop",
    split: "words",
    need: "any",
    loop: true,
    fonts: [{ slug: "oswald", style: "regular", weight: 600 }, { slug: "unbounded", style: "regular", weight: 600 }, { slug: "rubik", style: "regular", weight: 700 }, { slug: "cormorant-kmk", style: "regular", weight: 500 }, { slug: "jetbrains-mono-kmk", style: "regular", weight: 500 }],
    text: "Ѓердан Ќилим Ѕвезда Љубов Њива Џез Јазик",
    input: "plain",
    css: `.km-marquee {
  --km-dur: 2400ms;  /* time per word; one full pass takes this times the number of words (--count) */
  justify-self: stretch;
  max-width: none;
  margin-inline: calc(var(--km-pad) * -1);
  padding-block: .12em;
  overflow: hidden;
  white-space: nowrap;
  text-align: left;
  text-transform: uppercase;
  font-size: clamp(32px, 13cqw, 190px);
}
.km-marquee .km-track {
  display: inline-flex;
  animation: km-marquee ${t("var(--count) * var(--km-dur)")} linear infinite;
}
.km-marquee .km-set { display: inline-flex; flex: none; align-items: center }
.km-marquee .km-w { padding: 0 .28em }
.km-marquee .km-sep { flex: none; width: .42em; height: max(2px, .06em); background: var(--km-red) }
/* the track holds the words twice, so moving it by half its width loops without a seam */
@keyframes km-marquee { to { transform: translateX(-50%) } }`,
    html: (text) => {
      let ws = wordsOf(text);
      const base = ws;
      // a set must be wider than the stage, so short texts are repeated inside it
      while (ws.length && ws.reduce((a, w) => a + count(w) + 2, 0) < 28) ws = ws.concat(base);
      const set = (hidden: boolean) =>
        `    <span class="km-set"${hidden ? ' aria-hidden="true"' : ""}>${ws.map((w) => `<span class="km-w">${esc(w)}</span><i class="km-sep"></i>`).join("")}</span>`;
      return { inner: `  <span class="km-track">\n${set(false)}\n${set(true)}\n  </span>`, label: base.join(" "), style: `--count:${ws.length}` };
    },
    what: "The words run from right to left in one endless band across the full width of the stage, in capitals, separated by short red bars. The speed is constant and the loop has no seam.",
    timing: [["The band moves left by one full set of words (loops)", "2400 ms per word", "0", "linear"]],
    structure: "A track (.km-track) holds the same set of words twice (.km-set, the second one aria-hidden). Each word is a .km-w followed by a red separator (.km-sep). --count on the root is the number of words in one set. A set must be wider than the stage, so repeat a short text inside it.",
  },
  {
    id: "breathe",
    name: { mk: "Дишење", en: "Breathing" },
    desc: { mk: "Тежината на буквите полека расте и опаѓа.", en: "The weight of the letters slowly swells and falls." },
    category: "loop",
    split: "letters",
    need: "wght",
    weights: [200, 800],
    loop: true,
    fonts: [{ slug: "geologica", style: "regular", weight: 500 }, { slug: "onest-kmk", style: "regular", weight: 500 }, { slug: "sofia-sans-kmk", style: "regular", weight: 500 }, { slug: "rubik", style: "regular", weight: 500 }, { slug: "cormorant-kmk", style: "regular", weight: 500 }],
    text: "Дишење",
    input: "plain",
    css: `.km-breathe {
  --km-dur: 3400ms;     /* one breath: in and out */
  --km-stagger: 120ms;  /* between letters */
  --km-ease: cubic-bezier(.45, 0, .55, 1);
  font-size: clamp(32px, min(17cqw, calc(125cqw / var(--n))), 240px);
}
.km-breathe .km-l {
  animation: km-breathe ${t("var(--km-dur)")} var(--km-ease) ${t("var(--i) * var(--km-stagger)")} infinite backwards;
}
@keyframes km-breathe {
  0%, 100% { font-weight: var(--km-w-lo) }
  50% { font-weight: var(--km-w-hi) }
}`,
    html: (text) => letters(text),
    what: "The word breathes: the weight of its letters slowly swells from light to bold and falls back, over and over, using the variable font's weight axis. Each letter runs slightly behind the one before it, so the breath rolls through the word.",
    timing: [["Each letter: font-weight --km-w-lo to --km-w-hi and back (loops)", "3400 ms", "120 ms per letter", "cubic-bezier(.45, 0, .55, 1)"]],
    structure: "Each word is a .km-w holding one .km-l per letter. --i is the letter's index. Needs a variable font with a weight axis.",
  },

  // ---------------- emphasis and transitions ----------------
  {
    id: "highlight",
    name: { mk: "Маркер", en: "Highlight" },
    desc: { mk: "Светол блок го превртува последниот збор.", en: "A light block inverts the last word." },
    category: "emphasis",
    split: "words",
    need: "any",
    fonts: [{ slug: "golos-text-kmk", style: "regular", weight: 600 }, { slug: "manrope", style: "regular", weight: 700 }, { slug: "spectral-kmk", style: "regular" }, { slug: "rubik", style: "regular", weight: 600 }, { slug: "jetbrains-mono-kmk", style: "regular", weight: 500 }],
    text: "Секоја буква е важна",
    input: "last",
    css: `.km-highlight {
  --km-dur: 500ms;     /* one word comes in */
  --km-stagger: 70ms;  /* between words */
  --km-bar: 650ms;     /* the block sweeps */
  font-size: clamp(24px, 8cqw, 120px);
  line-height: 1.3;
}
.km-highlight .km-w {
  animation: km-highlight-in ${t("var(--km-dur)")} var(--km-ease) ${t("var(--i) * var(--km-stagger)")} both;
}
/* two gradients with one hard edge each: the first colours the letters, the second is the block behind them */
.km-highlight .km-em {
  padding: 0 .16em;
  color: transparent;
  background-image:
    linear-gradient(90deg, var(--km-bg) 50%, var(--km-ink) 50%),
    linear-gradient(90deg, var(--km-ink) 50%, transparent 50%);
  background-size: 200% 100%;
  background-position: 0 0;
  background-repeat: no-repeat;
  -webkit-background-clip: text, border-box;
  background-clip: text, border-box;
  animation:
    km-highlight-in ${t("var(--km-dur)")} var(--km-ease) ${t("var(--i) * var(--km-stagger)")} both,
    km-highlight-sweep ${t("var(--km-bar)")} ${INOUT} ${t("(var(--km-dur) + var(--i) * var(--km-stagger))")} both;
}
@keyframes km-highlight-in { from { opacity: 0; transform: translateY(.3em) } }
/* starts a little past 100% so no sliver of the block shows before the sweep */
@keyframes km-highlight-sweep { from { background-position: 102% 0 } }`,
    html: (text) => words(text, { em: true }),
    what: "The words fade up into place one after another. Then a light block sweeps from left to right behind the last word, and the letters turn dark exactly where the block has passed, so the word ends inverted: dark on light.",
    timing: [
      ["Each word comes in (opacity 0 to 1, translateY 0.3em to 0)", "500 ms", "70 ms per word", EASE],
      ["Block sweeps behind the last word and inverts it (background-position)", "650 ms", "500 ms after that word starts", INOUT],
    ],
    structure: "Each word is a .km-w. The highlighted word also has .km-em. Move .km-em to highlight another word.",
  },
  {
    id: "handover",
    name: { mk: "Смена", en: "Handover" },
    desc: { mk: "Редовите се сменуваат еден по друг, последниот останува.", en: "Lines hand over one after another and the last one stays." },
    category: "emphasis",
    split: "lines",
    need: "any",
    fonts: [{ slug: "alegreya-kmk", style: "regular", weight: 500 }, { slug: "spectral-kmk", style: "regular" }, { slug: "cormorant-kmk", style: "regular", weight: 500 }, { slug: "manrope", style: "regular", weight: 600 }, { slug: "oswald", style: "regular", weight: 500 }],
    text: "Ќе пишуваме / ќе читаме / ќе паметиме",
    input: "lines",
    css: `.km-handover {
  --km-dur: 760ms;   /* one changeover: a line rolls out as the next rolls in */
  --km-hold: 620ms;  /* a line stays */
  --km-ease: ${ROLL};
  display: grid;
  justify-items: center;
}
/* all lines share one grid cell; every line but the last rests above the mask, out of sight */
.km-handover .km-line { grid-area: 1 / 1 }
.km-handover .km-in {
  transform: translateY(-125%);
  animation:
    km-handover-in ${t("var(--km-dur)")} var(--km-ease) ${t("var(--i) * (var(--km-dur) + var(--km-hold))")} both,
    km-handover-out ${t("var(--km-dur)")} var(--km-ease) ${t("(var(--i) + 1) * (var(--km-dur) + var(--km-hold))")} forwards;
}
.km-handover .km-end .km-in {
  transform: none;
  animation: km-handover-in ${t("var(--km-dur)")} var(--km-ease) ${t("var(--i) * (var(--km-dur) + var(--km-hold))")} backwards;
}
@keyframes km-handover-in { from { transform: translateY(125%) } to { transform: translateY(0) } }
@keyframes km-handover-out { from { transform: translateY(0) } to { transform: translateY(-125%) } }`,
    html: (text) => lines(text, true),
    what: "Several lines take turns in the same place. Each line rolls in from below, holds, then rolls out upwards exactly in step with the next line rolling in under it, like a counter wheel turning one notch. The last line stays.",
    timing: [
      ["Each line rolls in (translateY 125% to 0, masked)", "760 ms", "1380 ms per line", ROLL],
      ["It holds", "620 ms", "", "none"],
      ["It rolls out upwards (translateY 0 to -125%), except the last line", "760 ms", "1380 ms after it started, in step with the next line", ROLL],
    ],
    structure: "All lines (.km-line) are stacked in one grid cell, each with a mask (.km-m) and the moving text inside (.km-in). The last line has .km-end. --i is the line's index.",
  },

  // ---------------- counters and swaps ----------------
  {
    id: "word-swap",
    name: { mk: "Замена", en: "Word Swap" },
    desc: { mk: "Еден збор се менува во круг, реченицата стои.", en: "One word keeps changing while the sentence stays." },
    category: "swap",
    split: "lines",
    need: "any",
    loop: true,
    fonts: [{ slug: "philosopher-kmk", style: "bold" }, { slug: "spectral-kmk", style: "regular" }, { slug: "cormorant-kmk", style: "regular", weight: 600 }, { slug: "golos-text-kmk", style: "regular", weight: 600 }, { slug: "oswald", style: "regular", weight: 600 }],
    text: "Фонт за секој / наслов / плакат / ѕид / џеб",
    input: "swap",
    css: `.km-word-swap {
  --km-dur: 760ms;    /* one swap: a word rolls out as the next rolls in */
  --km-hold: 1700ms;  /* time between swaps */
  --km-ease: ${ROLL};
  font-size: clamp(32px, min(15cqw, calc(140cqw / var(--n))), 200px);
}
.km-word-swap .km-lead { display: block; margin-bottom: .1em; font-size: .4em; line-height: 1.3 }
/* the words share one grid cell, so the slot is as wide as the longest word and nothing jumps */
.km-word-swap .km-slot { position: relative; display: inline-grid; justify-items: center }
.km-word-swap .km-slot::after {
  content: "";
  position: absolute; left: .12em; right: .12em; bottom: .06em;
  height: max(2px, .035em);
  background: var(--km-red);
}
.km-word-swap .km-slot .km-in { grid-area: 1 / 1; white-space: nowrap; transform: translateY(125%) }
.km-word-swap .km-slot .km-on {
  transform: none;
  animation: km-word-swap-in ${t("var(--km-dur)")} var(--km-ease) both;
}
.km-word-swap .km-slot .km-out {
  animation: km-word-swap-out ${t("var(--km-dur)")} var(--km-ease) both;
}
@keyframes km-word-swap-in { from { transform: translateY(125%) } }
@keyframes km-word-swap-out { from { transform: none } to { transform: translateY(-125%) } }`,
    html: (text) => {
      const [lead, ...rest] = linesOf(text);
      const ws = rest.length ? rest : [lead ?? ""];
      const head = rest.length ? `  <span class="km-lead">${esc(lead)}</span>\n` : "";
      const slot = ws.map((w, i) => `    <span class="km-in${i === 0 ? " km-on" : ""}">${esc(w)}</span>`).join("\n");
      return { inner: `${head}  <span class="km-m km-slot">\n${slot}\n  </span>`, label: `${rest.length ? lead + " " : ""}${ws.join(", ")}`, style: `--n:${longest(ws)}` };
    },
    js: `var items = root.querySelectorAll(".km-slot .km-in");
if (items.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
var cs = getComputedStyle(root);
var hold = parseFloat(cs.getPropertyValue("--km-hold")) * (parseFloat(cs.getPropertyValue("--km-t")) || 1);
var i = 0;
(function wait() {
  setTimeout(function () {
    if (!root.isConnected) return; // the element was removed: stop
    items[(i + items.length - 1) % items.length].classList.remove("km-out");
    items[i].classList.remove("km-on");
    items[i].classList.add("km-out");
    i = (i + 1) % items.length;
    items[i].classList.add("km-on");
    wait();
  }, hold);
})();`,
    what: "A short lead-in line stays still. Under it, in a slot above a red bar, one large word at a time rolls in from below, holds, then rolls out upwards exactly in step with the next word rolling in, like a counter wheel. The words cycle forever. The slot is as wide as the longest word, so nothing else moves.",
    timing: [
      ["A word rolls in (translateY 125% to 0, masked)", "760 ms", "every 1700 ms", ROLL],
      ["The previous word rolls out upwards (translateY 0 to -125%)", "760 ms", "at the same moment", ROLL],
    ],
    structure: "The lead-in is .km-lead. The slot (.km-m.km-slot) stacks one .km-in per word in a single grid cell. The script moves two classes: .km-on (the word in view) and .km-out (the word leaving). Without the script the first word simply stays.",
  },
  {
    id: "counter",
    name: { mk: "Бројач", en: "Counter" },
    desc: { mk: "Бројот брои до целта, цртата го следи.", en: "The number counts up to its target and the bar follows." },
    category: "swap",
    split: "words",
    need: "any",
    fonts: [{ slug: "source-code-pro", style: "regular", weight: 300 }, { slug: "jetbrains-mono-kmk", style: "regular", weight: 300 }, { slug: "manrope", style: "regular", weight: 300 }, { slug: "oswald", style: "regular", weight: 300 }, { slug: "cormorant-kmk", style: "regular", weight: 400 }],
    text: "31 буква",
    input: "counter",
    css: `.km-counter {
  --km-dur: 1800ms;  /* the count */
  --km-in: 700ms;    /* the label rises */
  font-variant-numeric: tabular-nums lining-nums;
  font-size: clamp(20px, 7cqw, 96px);
}
.km-counter .km-num { display: block; font-size: 3em; line-height: 1; letter-spacing: -.03em }
.km-counter .km-num::after {
  content: "";
  display: block;
  height: max(2px, .012em);
  margin-top: .08em;
  background: var(--km-red);
  transform-origin: left;
  animation: km-counter-bar ${t("var(--km-dur)")} cubic-bezier(.25, 1, .5, 1) both;
}
.km-counter .km-label { margin-top: 0 }
.km-counter .km-label .km-in {
  animation: km-counter-in ${t("var(--km-in)")} var(--km-ease) ${t("var(--km-dur) * .5")} both;
}
@keyframes km-counter-bar { from { transform: scaleX(0) } }
@keyframes km-counter-in { from { transform: translateY(125%) } }`,
    html: (text) => {
      const flat = plain(text);
      const m = flat.match(/\d+/);
      const to = m ? m[0] : String(count(flat.replace(/\s/g, "")));
      const label = (m ? flat.replace(m[0], "") : flat).trim().replace(/\s+/g, " ");
      const lab = label ? `\n  <span class="km-m km-label"><span class="km-in">${esc(label)}</span></span>` : "";
      return { inner: `  <span class="km-num" data-to="${to}">${to}</span>${lab}`, label: `${to} ${label}`.trim() };
    },
    js: `var num = root.querySelector(".km-num");
if (!num || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
var to = parseInt(num.getAttribute("data-to"), 10) || 0;
var cs = getComputedStyle(root);
var dur = parseFloat(cs.getPropertyValue("--km-dur")) * (parseFloat(cs.getPropertyValue("--km-t")) || 1);
var start = performance.now();
num.textContent = "0";
(function tick(now) {
  if (!root.isConnected) return; // the element was removed: stop
  var p = Math.min(1, Math.max(0, (now - start) / dur));
  num.textContent = String(Math.round(to * (1 - Math.pow(1 - p, 4)))); // ease out, same curve as the bar
  if (p < 1) requestAnimationFrame(tick);
})(start);`,
    what: "A large number counts up from zero to its target, fast at first and slowing to a stop. A red bar under it draws from left to right at the same pace, like a gauge. Halfway through, the label rises into place below the bar.",
    timing: [
      ["Number counts from 0 to its target (script)", "1800 ms", "0", "ease out quart"],
      ["Red bar draws under it (scaleX 0 to 1, from the left)", "1800 ms", "0", "cubic-bezier(.25, 1, .5, 1)"],
      ["Label rises (translateY 125% to 0, masked)", "700 ms", "900 ms", EASE],
    ],
    structure: "The number is .km-num with its target in data-to (the bar is its ::after). The label sits in a mask (.km-m.km-label) with the moving text inside (.km-in). Without the script the final number simply shows.",
  },
];

export const motionIds = motions.map((m) => m.id);
export const getMotion = (id: string) => motions.find((m) => m.id === id);
/** "01", "02", … in registry order. */
export const motionNo = (id: string) => String(motionIds.indexOf(id) + 1).padStart(2, "0");
export const CATEGORIES: MotionCategory[] = ["reveal", "letters", "variable", "scale", "bar", "script", "loop", "emphasis", "swap"];

// ---------------------------------------------------------------------------------------------
// Composing a preset: the same functions feed the preview and every export
// ---------------------------------------------------------------------------------------------

export const SPEEDS = [0.5, 0.75, 1, 1.5, 2];

/** The preset's markup for a text. `speed` 2 plays twice as fast (it becomes --km-t: .5). */
export function buildHtml(m: Motion, text: string, speed = 1): string {
  const b = m.html(text.trim() ? text : m.text);
  const style = [speed !== 1 ? `--km-t:${+(1 / speed).toFixed(3)}` : "", b.style ?? ""].filter(Boolean).join(";");
  const label = b.label ? ` role="img" aria-label="${esc(b.label)}"` : "";
  return `<div class="km km-${m.id}" lang="mk"${label}${style ? ` style="${style}"` : ""}>\n${b.inner}\n</div>`;
}

const clamp = (v: number, [a, b]: [number, number]) => Math.min(b, Math.max(a, v));

/** The rule that sets a preset in a font, with the weight and width numbers the keyframes use. */
export function fontRule(m: Motion, f: MotionFont): string {
  const d = [`font-family: "${f.name}", ${f.fallback}`, `font-style: ${f.italic ? "italic" : "normal"}`, `font-weight: ${f.weight}`];
  if (m.need === "wght" && m.weights) {
    const r = f.wght ?? [f.weight, f.weight];
    d.push(`--km-w-lo: ${clamp(m.weights[0], r)}`, `--km-w-hi: ${clamp(m.weights[1], r)}`);
  }
  if (m.need === "wdth") {
    const r = f.wdth ?? [100, 100];
    d.push(`--km-w: ${f.weight}`, `--km-wd-lo: ${r[0]}`, `--km-wd-hi: ${r[1]}`);
  }
  return `.km-${m.id} {\n  ${d.join(";\n  ")};\n}`;
}

/** @font-face for a font, pointing at `url`. */
export function fontFace(f: MotionFont, url: string): string {
  const fmt = /\.woff2$/i.test(url) ? "woff2" : /\.woff$/i.test(url) ? "woff" : "truetype";
  const d = [
    `font-family: "${f.name}"`,
    `src: url("${url}") format("${fmt}")`,
    `font-style: ${f.italic ? "italic" : "normal"}`,
    `font-weight: ${f.wght ? `${f.wght[0]} ${f.wght[1]}` : f.fileWeight}`,
  ];
  if (f.wdth) d.push(`font-stretch: ${f.wdth[0]}% ${f.wdth[1]}%`);
  d.push("font-display: swap");
  return `@font-face {\n  ${d.join(";\n  ")};\n}`;
}

/** Everything a preset needs except @font-face: shared rules, the font rule, the preset's own rules. */
export function presetCss(m: Motion, f: MotionFont, base = true): string {
  return [base ? BASE_CSS : "", fontRule(m, f), m.css].filter(Boolean).join("\n\n");
}

/** The preset's script, ready for a <script> element. Empty for CSS-only presets. */
export function presetJs(m: Motion): string {
  if (!m.js) return "";
  const body = m.js.split("\n").map((l) => "    " + l).join("\n");
  return `(function () {\n  function init(root) {\n${body}\n  }\n  document.querySelectorAll(".km-${m.id}").forEach(init);\n})();`;
}
