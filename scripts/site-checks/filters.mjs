// Library filters: for single filters and combinations, the rows the page shows must equal the fonts
// computed here straight from src/data/fonts.json (OR inside a group, AND across groups, plus search).
// Also drives the dropdown bar: open and close, keyboard, Escape, outside click, chips, clear all, sticky bar.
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
// same table as src/lib/search.ts: a query typed on a Macedonian keyboard also finds Latin names
const TR = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ѓ: 'gj', е: 'e', ж: 'zh', з: 'z', ѕ: 'dz', и: 'i', ј: 'j', к: 'k', л: 'l', љ: 'lj', м: 'm', н: 'n', њ: 'nj', о: 'o', п: 'p', р: 'r', с: 's', т: 't', ќ: 'kj', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'ch', џ: 'dzh', ш: 'sh' };
const latin = (s) => [...s].map((ch) => TR[ch] ?? ch).join('');
const expected = (q) => {
  const sp = new URLSearchParams(q);
  return fonts.filter((f) => {
    for (const g of Object.keys(test)) {
      const vs = (sp.get(g) || '').split(',').filter(Boolean);
      if (vs.length && !vs.some((v) => test[g](f, v))) return false;
    }
    const hay = `${f.name} ${f.originalName}`.toLowerCase();
    return (sp.get('q') || '').toLowerCase().split(/\s+/).filter(Boolean).every((w) => hay.includes(w) || hay.includes(latin(w)));
  }).map((f) => f.name).sort();
};

const cases = [
  '', 'style=serif', 'style=sans-serif', 'style=monospace', 'style=display', 'style=cursive', 'style=serif,monospace',
  'form=upright', 'form=italic', 'form=upright,italic', 'status=published', 'status=rebuilt',
  'be=serbian', 'be=standard', 'weights=single', 'weights=multiple', 'weights=variable',
  'style=serif&form=italic', 'style=sans-serif&weights=variable&status=published', 'form=italic&be=standard',
  'style=serif&form=italic&status=rebuilt&be=serbian&weights=variable', 'q=noto', 'q=ното', 'q=робото моно', 'q=sans noto', 'q=lora', 'q=pt serif', 'q=kmk', 'q=mono&style=monospace', 'style=cursive&form=italic',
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
// The filter bar: dropdowns open one at a time, close on Escape (focus back on the button) and on an
// outside click; ticking options writes the query; active filters show as chips that remove themselves;
// "clear all" empties the query. Run at desktop and phone widths (the panel is a sheet on phones).
const wait = (ms = 250) => new Promise((r) => setTimeout(r, ms));
const rows = () => page.$$eval('.fonts .meta h3', (els) => els.length);
const check = (ok, msg) => { if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); };
for (const [w, h] of [[1440, 900], [390, 844]]) {
  await page.setViewport({ width: w, height: h });
  await page.goto(`${BASE}/en/fonts`, { waitUntil: 'networkidle0' });
  await wait();
  const openPanels = () => page.$$eval('.dd-panel', (ps) => ps.filter((x) => !x.hidden).map((x) => x.id));
  await page.click('.dd-btn[data-group="style"]'); await wait();
  check((await page.$eval('.dd-btn[data-group="style"]', (b) => b.getAttribute('aria-expanded'))) === 'true' && JSON.stringify(await openPanels()) === '["filter-style"]', `@${w} style dropdown opens (aria-expanded)`);
  check(await page.evaluate(() => !!document.activeElement?.closest('#filter-style')), `@${w} focus moves into the panel`);
  const counts = await page.$$eval('#filter-style .opt', (os) => os.map((o) => [o.querySelector('input').value, Number(o.querySelector('.opt-n').textContent)]));
  check(counts.every(([v, n]) => n === expected('style=' + v).length), `@${w} style option counts match the catalog (${counts.map((c) => c.join(' ')).join(', ')})`);
  await page.click('#filter-style input[value="serif"]'); await wait();
  check(/style=serif/.test(page.url()) && (await rows()) === expected('style=serif').length, `@${w} ticking writes the query: ${page.url().replace(BASE, '')}`);
  await page.keyboard.press('Escape'); await wait();
  check((await openPanels()).length === 0 && (await page.evaluate(() => document.activeElement?.dataset?.group)) === 'style', `@${w} Escape closes and focus returns to the button`);
  await page.focus('.dd-btn[data-group="form"]'); await page.keyboard.press('Enter'); await wait();
  await page.keyboard.press('Space'); await wait();
  const q1 = page.url().split('?')[1] || '';
  check(/form=upright/.test(q1) && (await rows()) === expected(q1).length, `@${w} keyboard opens a panel and ticks an option: ?${q1}`);
  if (w > 860) {
    await page.click('.dd-btn[data-group="status"]'); await wait();
    check(JSON.stringify(await openPanels()) === '["filter-status"]', `@${w} one panel open at a time`);
    await page.mouse.click(30, 800);
  } else {
    await page.click('#filter-form .dd-done'); await wait();
    check((await openPanels()).length === 0, `@${w} the sheet's Done button closes it`);
    await page.click('.dd-btn[data-group="status"]'); await wait();
    await page.mouse.click(195, 40);
  }
  await wait();
  check((await openPanels()).length === 0, `@${w} outside click closes the panel`);
  const chips = await page.$$eval('.achip', (cs) => cs.map((c) => c.dataset.group + '=' + c.dataset.value));
  check(JSON.stringify(chips) === JSON.stringify(['style=serif', 'form=upright']), `@${w} active filters as chips: ${chips.join(', ')}`);
  await page.click('.achip[data-value="serif"]'); await wait();
  const q2 = page.url().split('?')[1] || '';
  check(!/style=/.test(q2) && (await rows()) === expected(q2).length, `@${w} removing a chip: ?${q2}`);
  await page.type('.search input', 'lora'); await wait(400);
  check((await page.$$('.achip[data-group="q"]')).length === 1, `@${w} search shows as a chip`);
  await page.click('.clear-all'); await wait();
  check(!page.url().includes('?') && (await rows()) === fonts.length && (await page.$$('.achip')).length === 0, `@${w} clear all`);
  await page.evaluate(() => window.scrollTo(0, 3000)); await wait();
  const top = await page.$eval(w > 860 ? '.libbar' : '.fbar', (e) => Math.round(e.getBoundingClientRect().top));
  check(top === 0, `@${w} filter bar sticks to the top while scrolling (top=${top})`);
  const small = await page.$$eval('.dd-btn, .sort select, .achip', (els) => els.filter((e) => e.offsetParent && e.getBoundingClientRect().height < 44).length);
  check(small === 0, `@${w} filter controls are at least 44 px tall`);
}
await browser.close();
console.log(fails ? `${fails} filter failure(s)` : 'filters: all passed');
process.exit(fails ? 1 : 0);
