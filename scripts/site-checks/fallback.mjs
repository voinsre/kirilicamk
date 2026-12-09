// Lists every element whose own text is rendered (partly) in a font other than the intended ones,
// with the characters involved. node scripts/site-checks/fallback.mjs /mk/learn [/en/...]
import puppeteer from 'puppeteer-core';
import { readFileSync } from 'node:fs';
// library faces count as intended: the platform reports them by their own family name (e.g. "Cormorant MK Light")
const names = JSON.parse(readFileSync('src/data/fonts.json', 'utf8')).fonts.flatMap((f) => [f.name, f.originalName]);
const BASE = process.env.BASE || 'http://localhost:3100';
const SITE = /^(Golos Text|Noto Sans|Noto Serif Display|Sofia Sans|Consolas)$/;
const OK = { test: (fam) => SITE.test(fam) || names.some((n) => fam === n || fam.startsWith(n + ' ')) };
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
let bad = 0;
for (const p of process.argv.slice(2)) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto(BASE + p, { waitUntil: 'networkidle0' });
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 50)); } await document.fonts.ready; });
  await new Promise((r) => setTimeout(r, 800));
  const cdp = await page.createCDPSession();
  await cdp.send('DOM.enable'); await cdp.send('CSS.enable');
  const { root } = await cdp.send('DOM.getDocument', { depth: -1, pierce: false });
  const found = [];
  const walk = async (n) => {
    if (n.nodeType === 1 && !['SCRIPT', 'STYLE', 'svg'].includes(n.nodeName)) {
      const own = (n.children || []).filter((c) => c.nodeType === 3).map((c) => c.nodeValue).join('').trim();
      if (own) {
        try {
          const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId: n.nodeId });
          const off = fonts.filter((f) => !OK.test(f.familyName));
          if (off.length) found.push(`${n.nodeName.toLowerCase()} [${off.map((f) => f.familyName + ':' + f.glyphCount).join(',')}] "${own.slice(0, 80)}"`);
        } catch {}
      }
    }
    for (const c of n.children || []) await walk(c);
  };
  await walk(root);
  console.log(`${found.length ? 'FAIL' : 'ok  '} ${p}`);
  for (const f of found) console.log('     ' + f);
  bad += found.length;
  await page.close();
}
await browser.close();
process.exit(bad ? 1 : 0);
