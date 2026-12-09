// What leaves the site: the code snippet, the prompt for an AI assistant and the files of the zip.
// All of them are assembled from the same strings the preview renders (see motions.ts).

import { buildHtml, fontFace, motionNo, presetCss, presetJs, type Motion, type MotionFont } from "./motions";

const SITE = "https://kirilicamk.com";
const FREE = "Free to use in any project, personal or commercial. No credit needed.";

export const fileOf = (url: string) => decodeURIComponent(url.split("/").pop() || url);
const pageUrl = (m: Motion) => `${SITE}/en/motion/${m.id}`;
const indent = (s: string, by = "  ") => s.split("\n").map((l) => (l ? by + l : l)).join("\n");
const stage = (m: Motion, text: string, speed: number) => `<div class="km-stage">\n${indent(buildHtml(m, text, speed))}\n</div>`;
const styleName = (f: MotionFont) => `${f.italic ? "italic" : "upright"}, weight ${f.weight}${f.wght ? `, variable from ${f.wght[0]} to ${f.wght[1]}` : ""}`;

/** CSS with the font loaded from kirilicamk.com. */
export const hostedCss = (m: Motion, f: MotionFont) => `${fontFace(f, SITE + f.webFile)}\n\n${presetCss(m, f)}`;

/** "Copy code": one block to paste into a page. */
export function buildSnippet(m: Motion, f: MotionFont, text: string, speed: number): string {
  const js = presetJs(m);
  return [
    `<!-- "${m.name.en}", motion preset ${motionNo(m.id)} from ${pageUrl(m)}\n     ${FREE} -->`,
    `<style>\n${hostedCss(m, f)}\n</style>`,
    stage(m, text, speed),
    js ? `<script>\n${js}\n</script>` : "",
  ].filter(Boolean).join("\n\n") + "\n";
}

const TEXT_RULES: Record<Motion["input"], string> = {
  plain: "",
  lines: "Each line of text is its own element, so add or remove whole lines.",
  last: "The word that carries the effect is the one with the class km-em (now the last word).",
  strike: "The first line is the word that gets struck, the second line is the correction.",
  swap: "The lead-in line is .km-lead. Every other entry is one of the words that take turns; add as many as you like and keep km-on on the first one only.",
  counter: "The target number is in data-to on .km-num (and repeated as its text, which is what shows without JavaScript).",
};

const SPLIT_RULES: Record<Motion["split"], string> = {
  letters: "Every letter is its own span. Number --i from 0 across the whole text and skip one number at each space between words. Keep the letters of one word together in one .km-w so a word never breaks across lines, and keep km-end on the last letter.",
  words: "Every word is its own element, numbered with --i from 0.",
  lines: "Every line is its own element, numbered with --i from 0.",
};

/** "Copy for AI": one self-contained prompt an assistant can act on. */
export function buildPrompt(m: Motion, f: MotionFont, text: string, speed: number): string {
  const html = stage(m, text, speed);
  const js = presetJs(m);
  const kt = +(1 / speed).toFixed(3);
  const rows = m.timing.map(([a, b, c, d]) => `| ${a} | ${b} | ${c || "n/a"} | ${d} |`).join("\n");
  const hasLabel = html.includes("aria-label=");
  const hasN = /--n:\d/.test(html);
  const out: string[] = [];

  out.push(
    `Add this kinetic typography animation to my project. It is "${m.name.en}", motion preset ${motionNo(m.id)} from kirilicamk.com (${pageUrl(m)}), a free library of open-licence fonts with correct Macedonian Cyrillic. Everything needed is in this message. Use the HTML, CSS${js ? " and JavaScript" : ""} below as they are, fit them into my page, and change only what I ask for.`,
    `## What it does\n\n${m.what}${m.loop ? " It keeps running until the element is removed." : " It plays once when the element is rendered and stays on its last frame."}`,
    `## Timing\n\n| Part | Duration | Delay | Easing |\n|---|---|---|---|\n${rows}\n\nEvery duration and delay is multiplied by the CSS variable --km-t (the time scale), which is ${kt} here${kt === 1 ? "" : `, so the times in the table are multiplied by ${kt}`}. The values in the table are CSS variables at the top of the .km-${m.id} rule. With prefers-reduced-motion: reduce nothing animates and the finished frame is shown.`,
    `## HTML\n\n\`\`\`html\n${html}\n\`\`\`\n\n${m.structure}`,
    `## CSS\n\n\`\`\`css\n${hostedCss(m, f)}\n\`\`\``,
  );
  if (js) out.push(`## JavaScript\n\nPlain JavaScript with no dependencies. Run it after the HTML is on the page (end of body, or after your framework has rendered the element).\n\n\`\`\`js\n${js}\n\`\`\``);
  out.push(
    `## Font\n\nThe text is set in "${f.name}" (${styleName(f)}), served by kirilicamk.com under the ${f.licence}. The @font-face rule at the top of the CSS loads it from ${SITE + f.webFile}. To host it yourself, download that file, keep the licence text (${SITE + f.licenceFile}) next to it, and point src at your copy.`,
    `## Keep lang="mk"\n\nKeep lang="mk" on the animated element (or on a parent). The text is Macedonian. The language tag lets the browser choose Macedonian letterforms where a font holds more than one design for a letter (in italics, Macedonian г, д, п, т and ѓ are not the Russian shapes), and it keeps uppercase conversion, hyphenation and screen readers correct. This font carries the correct Macedonian letterforms, so do not replace it with a system font or a Latin-only font: Cyrillic would fall back to whatever the device has, often with Russian or Bulgarian shapes.`,
    `## How to change it\n\n- Text: edit the text inside the elements and keep the structure. ${["strike", "swap", "counter"].includes(m.input) ? "" : SPLIT_RULES[m.split] + " "}${TEXT_RULES[m.input]}${hasN ? " --n on the root is the number of letters in the longest line or word; it sizes the text, so update it." : ""}${hasLabel ? " The root has role=\"img\" and an aria-label so screen readers read the text once and whole: update the aria-label too." : ""}\n- Colours: three variables on .km-stage. --km-bg is the background, --km-ink the text, --km-red the bar.\n- Speed: set --km-t on the .km element. 1 is the designed speed, 0.5 is twice as fast, 2 is half speed. For finer control change the duration variables at the top of the .km-${m.id} rule.\n- Size: font-size on .km-${m.id}. It uses container query units (cqw), so the text scales with the width of .km-stage.\n- Placement: .km-stage is only the dark panel. The .km element works in any container that defines the three colour variables and has container-type: inline-size.\n- Replay: the animation starts when the element is inserted. To play it again, remove the .km element and insert it again${js ? ", then run the script again" : ""}.`,
    `## Licence\n\nThe animation: ${FREE} The font is licensed separately under the ${f.licence}; keep its licence text with the font file if you redistribute it.`,
  );
  return out.join("\n\n") + "\n";
}

// ---------------------------------------------------------------------------------------------
// The zip
// ---------------------------------------------------------------------------------------------

/** motion.css of the zip: the font is loaded from the fonts folder next to it. */
export function buildZipCss(m: Motion, f: MotionFont): string {
  return `/* "${m.name.en}", motion preset ${motionNo(m.id)} from ${pageUrl(m)}\n   ${FREE}\n   Font: ${f.name}, ${f.licence} (see fonts/${fileOf(f.licenceFile)}). */\n\n${fontFace(f, "fonts/" + fileOf(f.webFile))}\n\n${presetCss(m, f)}\n`;
}

/** index.html of the zip: plays when opened from disk, replays on click. */
export function buildIndexHtml(m: Motion, text: string, speed: number): string {
  const js = presetJs(m);
  return `<!doctype html>
<html lang="mk">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${m.name.en} · kirilicamk.com</title>
<link rel="stylesheet" href="motion.css">
<style>
  html, body { height: 100%; margin: 0 }
  .km-stage { min-height: 100%; box-sizing: border-box; cursor: pointer }
</style>
</head>
<body>

${stage(m, text, speed)}

<script>
// Plays on load. Click anywhere to play it again.
var stage = document.querySelector(".km-stage");
var markup = stage.innerHTML;
function start() {${js ? "\n" + indent(js) + "\n" : ""}}
start();
stage.addEventListener("click", function () { stage.innerHTML = markup; start(); });
</script>
</body>
</html>
`;
}

export function buildReadme(m: Motion, f: MotionFont): string {
  return `${m.name.en.toUpperCase()}
Motion preset ${motionNo(m.id)} from kirilicamk.com
${pageUrl(m)}

${m.what}

FILES
  index.html              Open it in a browser. It plays at once; click to play it again.
  motion.css              The animation and the @font-face rule.
  fonts/${fileOf(f.webFile)}
                          ${f.name} (${styleName(f)}).
  fonts/${fileOf(f.licenceFile)}
                          The font's licence. Keep it with the font file.

USE IT
  1. Copy motion.css and the fonts folder into your project.
  2. Link motion.css and copy the <div class="km-stage"> block from index.html.${m.js ? "\n  3. Copy the script inside start() in index.html and run it after the block is on the page." : ""}
  Keep lang="mk" on the text: the font carries the correct Macedonian letterforms
  and the language tag keeps them, and screen readers, right.

CHANGE IT
  Colours   --km-bg, --km-ink and --km-red on .km-stage
  Speed     --km-t on the .km element (0.5 is twice as fast, 2 is half speed)
  Timing    the variables at the top of the .km-${m.id} rule
  Text      edit it in index.html and keep the structure of the spans

LICENCE
  The animation: ${FREE}
  The font: ${f.name}, ${f.licence}.
  ${f.copyright}
`;
}
