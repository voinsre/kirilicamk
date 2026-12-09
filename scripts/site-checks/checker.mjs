// End-to-end test of the in-browser checker and fixer at /<lang>/check (Edge, puppeteer-core).
// 1. Lora Italic: expect "fixable automatically" before, Fix, then "ok" after, download link present.
// 2. Playfair Display Italic: expect "not fixable", the experimental switch offered and off by default;
//    turn it on, fix, expect the output family to contain "Experimental".
// 3. Every request the page made: none leaves localhost, none carries the font (no POST/PUT, no blob fetch of it to a server).
// node scripts/site-checks/checker.mjs <outDir> [lang]
import puppeteer from 'puppeteer-core';
import { mkdir, copyFile, readdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const BASE = process.env.BASE || 'http://localhost:3100';
const out = process.argv[2] || '.';
const lang = process.argv[3] || 'mk';
await mkdir(out, { recursive: true });
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 1000 });
const requests = [];
const errors = [];
page.on('request', (r) => requests.push({ url: r.url(), method: r.method(), type: r.resourceType() }));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(e.message));

let fails = 0;
const expect = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails++; };

const t0 = Date.now();
await page.goto(`${BASE}/${lang}/check`, { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => /Подготвено|Ready/.test(document.querySelector('.engine-state')?.textContent || ''), { timeout: 120000 });
console.log(`engine ready in ${Date.now() - t0} ms (cold, dev server)`);

// puppeteer cannot hand Edge a path with [ ] in it, so the test fonts are copied first
async function find(name, dir = 'fonts-src') {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) { const r = await find(name, p); if (r) return r; } else if (e.name === name) return p;
  }
  return null;
}
async function upload(name) {
  const src = await find(name);
  if (!src) throw new Error('test font not found under fonts-src: ' + name);
  const file = join(out, name.replace(/[\[\]]/g, ''));
  await copyFile(src, file);
  const input = await page.$('input[type=file]');
  await input.uploadFile(resolve(file));
  await page.waitForSelector('.rep-h', { timeout: 60000 });
  await page.waitForFunction(() => !document.querySelector('.abc.scan'), { timeout: 10000 });
}
const verdict = () => page.$eval('.verdict p', (e) => e.textContent);
const statuses = () => page.$$eval('.checks dd.st', (els) => els.map((e) => e.textContent));

// 1. Lora
await upload('Lora-Italic[wght].ttf');
let v = await verdict();
console.log('Lora before:', v, await statuses());
expect(/автоматски|automatically/.test(v), 'Lora: fixable automatically');
await page.screenshot({ path: join(out, `check-lora-report-${lang}.png`), fullPage: true });
await page.click('.verdict .btn');
await page.waitForSelector('.ab', { timeout: 60000 });
await new Promise((r) => setTimeout(r, 500));
v = await page.$$eval('.verdict p', (els) => els.map((e) => e.textContent));
console.log('Lora after:', v);
expect(/Подготвен е|Ready for/.test(v[1] || ''), 'Lora: ok after the fix');
const dl = await page.$eval('.after-acts a[download]', (a) => ({ href: a.href, name: a.download }));
expect(dl.href.startsWith('blob:') && /\.ttf$/.test(dl.name), `Lora: download is a blob (${dl.name})`);
const changes = await page.$$eval('.changes li', (els) => els.map((e) => e.textContent));
console.log('changes:', changes);
await page.screenshot({ path: join(out, `check-lora-fixed-${lang}.png`), fullPage: true });

// 2. Playfair
await page.click('.after-acts .linkbtn').catch(() => {});
await upload('PlayfairDisplay-Italic[wght].ttf');
v = await verdict();
console.log('Playfair before:', v, await statuses());
expect(/Не е подготвен за македонски|Not ready for Macedonian/.test(v), 'Playfair: not fixable');
const exp = await page.$('.exp input');
expect(!!exp, 'Playfair: experimental switch offered');
expect(exp && !(await exp.evaluate((e) => e.checked)), 'Playfair: switch off by default');
expect(await page.$eval('.verdict .btn', (b) => b.disabled), 'Playfair: Fix disabled until experimental is on');
const sim = await page.$$eval('.similar li', (els) => els.length);
console.log('similar fonts suggested:', sim);
await page.screenshot({ path: join(out, `check-playfair-report-${lang}.png`), fullPage: true });
await exp.click();
await page.click('.verdict .btn');
await page.waitForSelector('.ab', { timeout: 60000 });
await new Promise((r) => setTimeout(r, 500));
const fam = await page.$eval('.ab > div:nth-child(2) .cap span:last-child', (e) => e.textContent);
console.log('Playfair experimental output:', fam);
expect(/Experimental/.test(fam), 'Playfair: output name says Experimental');
await page.screenshot({ path: join(out, `check-playfair-experimental-${lang}.png`), fullPage: true });

// 3. network
const external = requests.filter((r) => !r.url.startsWith(BASE) && !r.url.startsWith('blob:') && !r.url.startsWith('data:'));
const writes = requests.filter((r) => r.method !== 'GET' && r.method !== 'HEAD');
const fontReq = requests.filter((r) => /Lora|Playfair/i.test(r.url) && !r.url.startsWith('blob:'));
expect(external.length === 0, `no request outside ${BASE} (${external.map((r) => r.url).join(', ')})`);
expect(writes.length === 0, `no upload requests (${writes.map((r) => r.method + ' ' + r.url).join(', ')})`);
expect(fontReq.length === 0, `no network request for the font itself (${fontReq.map((r) => r.url).join(', ')})`);
console.log('engine files fetched:', requests.filter((r) => /pyodide|engine/.test(r.url)).map((r) => r.url.replace(BASE, '')).join(', '));
expect(errors.length === 0, `no console errors ${errors.join(' | ')}`);
await browser.close();
console.log(fails ? `${fails} failure(s)` : 'checker: all passed');
process.exit(fails ? 1 : 0);
