// The italic rules, checked in a real browser (Edge, puppeteer-core). FAILS when:
//  (a) visible Cyrillic text is set in an italic catalog face whose style's macedonianItalic in
//      src/data/fonts.json is not "yes" or "not-needed";
//  (b) visible text with г п т (or б ѓ) is set in an italic catalog face that renders г п т differently
//      under lang="mk" and lang="sr" (its Macedonian forms exist only behind the Serbian tag, so the
//      reader sees the Russian ones);
//  (c) any visible italic text whose language is mk (in ANY face, the site's own included) and that is
//      not inside a [data-example="wrong"] block contains д, and that д, drawn in the element's own face,
//      weight and language, is the round Russian ∂: Macedonian italic д is g-like, with a tail going down
//      (owner decision). The shape test: the g-like д hangs below the baseline, the round ∂ does not.
//      Catalog styles marked "not-needed" (slanted uprights) are exempt.
// Glyphs are compared as pixels on a canvas that applies the language tag (ctx.lang).
// The home page is checked twice: as loaded, and after pressing "Поправи го зборот".
// node scripts/site-checks/italic-rule.mjs [extra paths...]
import puppeteer from 'puppeteer-core';
import { readFile } from 'node:fs/promises';

const BASE = process.env.BASE || 'http://localhost:3100';
const catalog = JSON.parse(await readFile('src/data/fonts.json', 'utf8'));
const styles = {};
for (const f of catalog.fonts) for (const s of f.styles) styles[s.cssFamily] = { italic: s.italic, mi: s.macedonianItalic };

const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
const allPaths = ['/mk', '/en', '/mk/learn', '/en/learn', '/mk/fonts', '/en/fonts', '/mk/fonts?form=italic',
  ...catalog.fonts.flatMap((f) => [`/mk/fonts/${f.slug}`]), ...process.argv.slice(2)];
const paths = only || allPaths;

const audit = (styles) => {
  const out = [];
  const cyr = /[\u0400-\u04FF]/, varying = /[бгптѓБГПТЃ]/;
  const cache = {};
  const same = (fam, text, a, b) => {
    const k = [fam, text, a, b].join('|');
    if (k in cache) return cache[k];
    const c = document.createElement('canvas'); c.width = 900; c.height = 260;
    const ctx = c.getContext('2d');
    if (!('lang' in ctx)) throw new Error('canvas lang not supported in this browser');
    const draw = (lang) => { ctx.clearRect(0, 0, 900, 260); ctx.lang = lang; ctx.font = `italic 160px "${fam}"`; ctx.fillText(text, 20, 190); return ctx.getImageData(0, 0, 900, 260).data; };
    const x = draw(a), y = draw(b);
    let diff = 0;
    for (let i = 3; i < x.length; i += 4) if (Math.abs(x[i] - y[i]) > 64) diff++;
    return (cache[k] = diff < 40);
  };
  const gLike = (fam, weight, lang) => {
    const k = ['g', fam, weight, lang].join('|');
    if (k in cache) return cache[k];
    const c = document.createElement('canvas'); c.width = 300; c.height = 320;
    const ctx = c.getContext('2d');
    ctx.lang = lang; ctx.font = `italic ${weight} 160px "${fam}"`;
    ctx.fillText('д', 40, 190);
    const px = ctx.getImageData(0, 0, 300, 320).data;
    let below = 0, all = 0;
    for (let y = 0; y < 320; y++) for (let x = 0; x < 300; x++) if (px[(y * 300 + x) * 4 + 3] > 128) { all++; if (y > 190 + 16) below++; }
    return (cache[k] = all > 0 && below / all > 0.02);
  };
  for (const el of document.querySelectorAll('body *')) {
    const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.nodeValue).join('');
    if (!cyr.test(own)) continue;
    const cs = getComputedStyle(el);
    if (cs.fontStyle !== 'italic' || cs.visibility === 'hidden' || cs.display === 'none' || cs.color === 'rgba(0, 0, 0, 0)') continue;
    if (!el.getClientRects().length) continue;
    const fam = cs.fontFamily.split(',')[0].trim().replace(/^["']|["']$/g, '');
    const lang = (el.closest('[lang]')?.getAttribute('lang') || '').toLowerCase();
    const wrongExample = !!el.closest('[data-example="wrong"]');
    const why = [];
    const st = styles[fam];
    if (st) {
      if (st.mi !== 'yes' && st.mi !== 'not-needed') why.push(`(a) macedonianItalic=${st.mi}`);
      if (varying.test(own) && st.mi !== 'not-needed' && !same(fam, 'гпт', 'mk', 'sr')) why.push('(b) г п т are not Macedonian under lang=mk');
    }
    if (/д/.test(own) && lang.startsWith('mk') && !wrongExample && !(st && st.mi === 'not-needed') && !gLike(fam, cs.fontWeight, lang)) why.push('(c) д renders the round Russian ∂, not the Macedonian g-like form');
    if (why.length) out.push(`${el.tagName.toLowerCase()} [${fam}] ${why.join('; ')}: "${own.trim().slice(0, 50)}"`);
  }
  return out;
};

const browser = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
let fails = 0;
const report = (label, found) => {
  console.log(`${found.length ? 'FAIL' : 'ok  '} ${label}`);
  for (const f of found) console.log('     ' + f);
  fails += found.length;
};
for (const p of paths) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto(BASE + p, { waitUntil: 'networkidle0', timeout: 90000 });
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 80)); }
    await document.fonts.ready;
  });
  await new Promise((r) => setTimeout(r, 1500));
  report(p, await page.evaluate(audit, styles));
  if (await page.$('.fix')) {
    await page.click('.fix');
    await new Promise((r) => setTimeout(r, 900));
    report(`${p} after "fix the word"`, await page.evaluate(audit, styles));
  }
  await page.close();
}
await browser.close();
console.log(fails ? `${fails} violation(s) of the italic rules` : 'italic rules: no violations');
process.exit(fails ? 1 : 0);
