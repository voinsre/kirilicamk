// Contact sheet of every offered italic, from the woff2 files the site loads:
//   scripts/library/italic-sheet.html (open in a browser) and italic-sheet.png (rendered in Edge).
//   node scripts/library/sheet.mjs      (also run at the end of build.mjs)
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');

export async function writeItalicSheet(root) {
  const catalog = JSON.parse(await readFile(path.join(root, 'src', 'data', 'fonts.json'), 'utf8'));
  const rows = catalog.fonts.flatMap((f) => f.styles.filter((s) => s.italic).map((s) => ({ f, s })));
  const faces = rows.map(({ s }, i) => `@font-face{font-family:"f${i}";src:url("../../public${s.webFile}") format("woff2");font-style:italic}`).join('\n');
  const sample = 'бгдпт ѓ <span class=s>гитара, вода, Струга, пладне, труд, Ѓорѓи</span>';
  const body = rows.map(({ f, s }, i) => `<tr><td class=n>${esc(f.name)}<br><small>${esc(s.label)} · ${s.macedonianItalic === 'yes' ? 'cursive italic' : 'printed italic'}${s.reconstructedLetters.length ? ` · built: ${esc(s.reconstructedLetters.join(' '))}` : ''}</small></td>`
    + `<td lang=mk style="font-family:f${i};font-style:italic">${sample}</td><td style="font-family:f${i};font-style:italic" class=nt>бгдпт ѓ</td></tr>`).join('\n');
  const html = `<!doctype html><meta charset=utf-8><title>Offered italics</title><style>${faces}
body{margin:0;padding:20px;background:#F2EFE9;color:#16130F;font-family:Segoe UI,sans-serif;width:1600px}table{border-collapse:collapse;width:100%}td{border-bottom:1px solid #16130F;padding:6px 10px;font-size:44px;white-space:nowrap}td.n{font-size:14px;width:230px;white-space:normal}.s{font-size:28px}small{color:#555}</style>
<h3>Every offered italic, from the shipped woff2: lang=mk (middle) and NO language tag (right). Generated ${esc(catalog.generatedAt)}</h3>
<p>Cursive italics: г п т barred, д g-like, ѓ = barred г with the accent above the bar. Printed italics: printed letters, slanted.</p>
<table>${body}</table>`;
  const htmlPath = path.join(root, 'scripts', 'library', 'italic-sheet.html');
  await writeFile(htmlPath, html);
  const shot = await screenshot(htmlPath, path.join(root, 'scripts', 'library', 'italic-sheet.png'));
  const gje = await writeGjeSheet(root, catalog);
  return { htmlPath, ...shot, rows: rows.length, gje };
}

/**
 * Close-up of ѓ next to г (about 200 px) for every offered cursive italic, at its regular weight and the
 * heaviest weight offered, from the shipped woff2: scripts/library/gje-sheet.html and gje-sheet.png.
 */
async function writeGjeSheet(root, catalog) {
  const entries = [];
  for (const f of catalog.fonts) {
    const its = f.styles.filter((s) => s.macedonianItalic === 'yes');
    if (!its.length) continue;
    const wghtOf = (s) => s.axes?.find((a) => a.tag === 'wght');
    const picks = [];
    for (const s of its) {
      const w = wghtOf(s);
      if (w) picks.push({ s, weight: Math.min(Math.max(400, w.min), w.max) }, { s, weight: w.max });
      else picks.push({ s, weight: s.weight });
    }
    const regular = picks.reduce((a, b) => (Math.abs(b.weight - 400) < Math.abs(a.weight - 400) ? b : a));
    const heaviest = picks.reduce((a, b) => (b.weight > a.weight ? b : a));
    for (const p of heaviest.weight > regular.weight ? [regular, heaviest] : [regular]) entries.push({ f, ...p });
  }
  const files = [...new Set(entries.map((e) => e.s.webFile))];
  const faces = files.map((u, i) => `@font-face{font-family:"g${i}";src:url("../../public${u}") format("woff2");font-style:italic;font-weight:1 1000}`).join('\n');
  const cells = entries.map((e) => `<div class=c><div class=g style="font-family:g${files.indexOf(e.s.webFile)};font-style:italic;font-weight:${e.weight};font-variation-settings:'wght' ${e.weight}">гѓ</div><div class=n>${esc(e.f.name)} · ${esc(e.s.label)} · ${e.weight}${e.s.reconstructedLetters.includes('ѓ') ? ' · ѓ built' : ''}</div></div>`).join('\n');
  const html = `<!doctype html><meta charset=utf-8><title>Italic ѓ close-up</title><style>${faces}
body{margin:0;padding:20px;background:#F2EFE9;color:#16130F;font-family:Segoe UI,sans-serif;width:1600px}.w{display:flex;flex-wrap:wrap;gap:8px}.c{width:500px;border:1px solid #16130F;padding:4px 10px 8px}.g{font-size:200px;line-height:1.6;white-space:nowrap;padding-left:20px}.n{font-size:13px}</style>
<h3>Italic ѓ next to г, about 200 px, every offered cursive italic (regular and heaviest weight offered), from the shipped woff2. Generated ${esc(catalog.generatedAt)}</h3>
<p>Owner rule: ѓ is the barred г with the font's acute above the bar, not touching it.</p><div class=w>${cells}</div>`;
  const htmlPath = path.join(root, 'scripts', 'library', 'gje-sheet.html');
  await writeFile(htmlPath, html);
  return { htmlPath, cells: entries.length, ...(await screenshot(htmlPath, path.join(root, 'scripts', 'library', 'gje-sheet.png'))) };
}

async function screenshot(htmlPath, pngPath) {
  const exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
  if (!exe) return { pngPath: null };
  const puppeteer = require('puppeteer-core');
  const browser = await puppeteer.launch({ executablePath: exe, headless: true, args: ['--allow-file-access-from-files'] });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1640, height: 200 });
    await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    const loaded = await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').length);
    await page.screenshot({ path: pngPath, fullPage: true });
    return { pngPath, fontsLoaded: loaded };
  } finally {
    await browser.close();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = fileURLToPath(new URL('../../', import.meta.url));
  console.log(await writeItalicSheet(root));
}
