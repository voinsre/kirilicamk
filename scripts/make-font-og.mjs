// Renders one share image per font: public/og/fonts/<slug>.png (1200x630), the family name and the
// seven Macedonian letters set in the font itself, from the same woff2 files the site serves.
// Run after the library changes: node scripts/make-font-og.mjs [slug ...]
import puppeteer from 'puppeteer-core';
import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const pub = (p) => pathToFileURL(path.join(root, 'public', p)).href;
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const catalog = JSON.parse(await readFile(path.join(root, 'src', 'data', 'fonts.json'), 'utf8'));
const logo = (await readFile(path.join(root, 'public', 'logo-print.svg'), 'utf8')).replace('<svg ', '<svg style="display:block;height:46px;width:auto" ');
const only = process.argv.slice(2);
const fonts = catalog.fonts.filter((f) => !only.length || only.includes(f.slug));
const ui = catalog.fonts.find((f) => f.slug === 'golos-text-kmk').styles.find((s) => !s.italic);

function html(font) {
  // the upright style nearest to regular weight; a variable font is set at 400 (or the nearest weight it has)
  const pool = font.styles.some((x) => !x.italic) ? font.styles.filter((x) => !x.italic) : font.styles;
  const axis = (x) => x.axes?.find((a) => a.tag === 'wght');
  const near = (x) => (axis(x) ? Math.min(Math.max(400, axis(x).min), axis(x).max) : x.weight);
  const s = [...pool].sort((p, q) => Math.abs(near(p) - 400) - Math.abs(near(q) - 400))[0];
  const w = axis(s);
  const weight = near(s);
  const licence = { 'OFL-1.1': 'OFL 1.1', 'Apache-2.0': 'Apache 2.0', 'Bitstream-Vera': 'Bitstream Vera' }[font.licence];
  return `<!doctype html><html lang="mk"><meta charset="utf-8"><style>
@font-face{font-family:"face";src:url("${pub(s.webFile)}") format("woff2");font-weight:${w ? `${w.min} ${w.max}` : s.weight};font-style:${s.italic ? 'italic' : 'normal'}}
@font-face{font-family:"ui";src:url("${pub(ui.webFile)}") format("woff2");font-weight:400 900}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;background:#F2EFE9;color:#16130F;padding:56px 72px;display:flex;flex-direction:column;font-family:"ui",sans-serif;overflow:hidden}
.row{display:flex;justify-content:space-between;align-items:center;font-size:24px;letter-spacing:.02em}
.top{padding-bottom:26px;border-bottom:1px solid #16130F}
.bottom{padding-top:24px;border-top:1px solid #16130F}
.mid{flex:1;display:flex;flex-direction:column;justify-content:center;min-height:0}
.bar{width:112px;height:10px;background:#D20000;margin-bottom:22px}
.name{font-family:"face",serif;font-weight:${weight};font-style:${s.italic ? 'italic' : 'normal'};font-size:150px;line-height:1.08;white-space:nowrap}
.letters{font-family:"face",serif;font-weight:${weight};font-style:${s.italic ? 'italic' : 'normal'};font-size:58px;line-height:1.2;margin-top:18px;white-space:nowrap;color:#16130F}
.letters i{font-style:normal;color:#D20000}
b{font-weight:600}
</style><body>
<div class="row top">${logo}<span>kirilicamk.com</span></div>
<div class="mid"><div class="bar"></div><div class="name" id="name">${esc(font.name)}</div>
<div class="letters" id="letters"><i>Ѓ Ќ Ѕ Љ Њ Џ Ј</i> &nbsp;ѓ ќ ѕ љ њ џ ј</div></div>
<div class="row bottom"><span><b>31 / 31</b></span><span>${licence}</span></div>
</body></html>`;
}

const exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
if (!exe) throw new Error('Edge not found');
await mkdir(path.join(root, 'public', 'og', 'fonts'), { recursive: true });
const browser = await puppeteer.launch({ executablePath: exe, headless: true, args: ['--allow-file-access-from-files'] });
const page = await browser.newPage();
await page.setViewport({ width: 1200, height: 630 });
const shell = path.join(root, 'scripts', '.og-shell.html');
let bad = 0;
for (const font of fonts) {
  const { writeFile, rm } = await import('node:fs/promises');
  await writeFile(shell, html(font));
  await page.goto(pathToFileURL(shell).href, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  // shrink each line until it fits the 1056 px measure and the block fits the space between the rules
  const fit = await page.evaluate(() => {
    const loaded = [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, ''));
    const shrink = (el, min) => { let px = parseFloat(getComputedStyle(el).fontSize); while (el.scrollWidth > 1056 && px > min) { px -= 2; el.style.fontSize = px + 'px'; } return px; };
    const name = document.getElementById('name'), letters = document.getElementById('letters'), mid = name.parentElement;
    let n = shrink(name, 56); let l = shrink(letters, 30);
    // a narrow face gets a larger size, so every image carries about the same weight of type
    const width = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().width; };
    while (width(name) < 760 && n < 230) { n += 2; name.style.fontSize = n + 'px'; }
    while (width(letters) < 620 && l < 84) { l += 2; letters.style.fontSize = l + 'px'; }
    while (mid.scrollHeight > mid.clientHeight && n > 56) { n -= 2; name.style.fontSize = n + 'px'; }
    return { loaded, n, l, overflow: mid.scrollHeight > mid.clientHeight || name.scrollWidth > 1056 };
  });
  if (!fit.loaded.includes('face') || fit.overflow) { bad++; console.log('CHECK', font.slug, JSON.stringify(fit)); }
  await page.screenshot({ path: path.join(root, 'public', 'og', 'fonts', `${font.slug}.png`), type: 'png' });
  await rm(shell);
}
await browser.close();
console.log(`${fonts.length} images written to public/og/fonts, ${bad} to check`);
process.exit(bad ? 1 : 0);
