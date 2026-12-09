// Library filters: for single filters and combinations, the rows the page shows must equal the fonts
// computed here straight from src/data/fonts.json (OR inside a group, AND across groups, plus search).
// Also checks that clicking a filter writes the URL query and that "clear" empties it.
// node scripts/site-checks/filters.mjs
import puppeteer from 'puppeteer-core';
import { readFile } from 'node:fs/promises';

const BASE = process.env.BASE || 'http://localhost:3100';
const { fonts } = JSON.parse(await readFile('src/data/fonts.json', 'utf8'));
const test = {
  style: (f, v) => f.category === v,
  form: (f, v) => (v === 'upright' ? f.styles.some((s) => !s.italic) : f.hasMacedonianItalic),
  status: (f, v) => (v === 'published' ? f.status === 'as-published' : f.status === 'rebuilt-mk'),
  be: (f, v) => (v === 'serbian' ? f.italicBe === 'serbian-type' : f.italicBe === 'standard'),
  weights: (f, v) => f.weights === v,
};
const expected = (q) => {
  const sp = new URLSearchParams(q);
  return fonts.filter((f) => {
    for (const g of Object.keys(test)) {
      const vs = (sp.get(g) || '').split(',').filter(Boolean);
      if (vs.length && !vs.some((v) => test[g](f, v))) return false;
    }
    const s = (sp.get('q') || '').toLowerCase();
    return !s || f.name.toLowerCase().includes(s) || f.originalName.toLowerCase().includes(s);
  }).map((f) => f.name).sort();
};

const cases = [
  '', 'style=serif', 'style=sans-serif', 'style=monospace', 'style=display', 'style=cursive', 'style=serif,monospace',
  'form=upright', 'form=italic', 'form=upright,italic', 'status=published', 'status=rebuilt',
  'be=serbian', 'be=standard', 'weights=single', 'weights=multiple', 'weights=variable',
  'style=serif&form=italic', 'style=sans-serif&weights=variable&status=published', 'form=italic&be=standard',
  'style=serif&form=italic&status=rebuilt&be=serbian&weights=variable', 'q=noto', 'q=lora', 'q=pt serif', 'q=kmk', 'q=mono&style=monospace', 'style=cursive&form=italic',
];
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });
let fails = 0;
for (const q of cases) {
  await page.goto(`${BASE}/mk/fonts${q ? '?' + q : ''}`, { waitUntil: 'networkidle0' });
  await new Promise((r) => setTimeout(r, 300));
  const shown = (await page.$$eval('.fonts .meta h3', (els) => els.map((e) => e.textContent))).sort();
  const exp = expected(q);
  const empty = !!(await page.$('.empty'));
  const ok = JSON.stringify(shown) === JSON.stringify(exp) && (exp.length === 0) === empty;
  if (!ok) fails++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${q || '(none)'}: ${shown.length} shown, ${exp.length} expected${empty ? ', empty state' : ''}`);
}
// clicking writes the query; clear empties it
await page.goto(`${BASE}/en/fonts`, { waitUntil: 'networkidle0' });
const chips = await page.$$('.chip');
await chips[0].click(); await chips[5].click();
await new Promise((r) => setTimeout(r, 300));
const url = page.url();
const clicked = (await page.$$eval('.fonts .meta h3', (els) => els.length));
const q = url.split('?')[1] || '';
const okUrl = /style=/.test(q) && clicked === expected(q).length;
console.log(`${okUrl ? 'ok  ' : 'FAIL'} clicks write the query: ${url.replace(BASE, '')} (${clicked} rows)`);
await page.click('.resbar .linkbtn');
await new Promise((r) => setTimeout(r, 300));
const cleared = !page.url().includes('?') && (await page.$$eval('.fonts .meta h3', (els) => els.length)) === fonts.length;
console.log(`${cleared ? 'ok  ' : 'FAIL'} clear filters`);
fails += (okUrl ? 0 : 1) + (cleared ? 0 : 1);
await browser.close();
console.log(fails ? `${fails} filter failure(s)` : 'filters: all passed');
process.exit(fails ? 1 : 0);
