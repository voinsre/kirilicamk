// Logo behaviour (DESIGN.md "Logo") and reduced motion.
// Normal motion: rests in print, writes itself once after load, returns to print, writes on hover and on
// keyboard focus, accessible name never changes. Reduced motion: printed at every moment, hover does nothing,
// and the page's CSS animations/transitions collapse to 1 ms.
// node scripts/site-checks/logo-motion.mjs <outDir>
import puppeteer from 'puppeteer-core';
import { join } from 'node:path';

const BASE = process.env.BASE || 'http://localhost:3100';
const out = process.argv[2] || '.';
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
let fails = 0;
const expect = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails++; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const state = (page) => page.$eval('a.km-logo', (a) => ({ p: Number(a.dataset.kmP), s: a.dataset.kmState || 'writing', label: a.getAttribute('aria-label') }));

// normal motion
let page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });
await page.goto(`${BASE}/mk`, { waitUntil: 'domcontentloaded' });
await page.waitForSelector('a.km-logo[data-km-p]');
const s0 = await state(page);
expect(s0.p === 0 && s0.s === 'print', `rests in print at load (p=${s0.p})`);
const seen = [];
for (let t = 0; t < 6000; t += 150) { seen.push((await state(page)).p); await wait(150); }
const max = Math.max(...seen);
expect(max === 1, `writes itself to cursive once after load (max p=${max})`);
expect(seen.some((p, i) => i > 0 && p > 0 && p < 1), 'passes through written-on frames, not a jump');
await wait(2500);
expect((await state(page)).s === 'print', 'returns to print after the hold');
await page.screenshot({ path: join(out, 'logo-print.png'), clip: { x: 0, y: 0, width: 420, height: 80 } });
await page.hover('a.km-logo');
await wait(900);
const mid = await state(page);
await page.screenshot({ path: join(out, 'logo-writing.png'), clip: { x: 0, y: 0, width: 420, height: 80 } });
expect(mid.p > 0 && mid.p < 1, `hover writes (p=${mid.p.toFixed(2)} after 0.9 s)`);
await wait(1200);
expect((await state(page)).s === 'cursive', 'hover reaches cursive');
await page.screenshot({ path: join(out, 'logo-cursive.png'), clip: { x: 0, y: 0, width: 420, height: 80 } });
await page.mouse.move(900, 600);
await wait(1300);
expect((await state(page)).s === 'print', 'leaving returns to print');
await page.focus('a.km-logo');
await wait(2000);
expect((await state(page)).s === 'cursive', 'keyboard focus writes it');
expect([s0, mid].every((x) => x.label === 'КирилицаМК'), 'accessible name is constant: КирилицаМК');
await page.close();

// reduced motion
page = await browser.newPage();
await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
await page.setViewport({ width: 1440, height: 900 });
await page.goto(`${BASE}/mk`, { waitUntil: 'networkidle0' });
const ps = [];
for (let t = 0; t < 3000; t += 200) { ps.push((await state(page)).p); await wait(200); }
await page.hover('a.km-logo'); await wait(1200); ps.push((await state(page)).p);
expect(ps.every((p) => p === 0), 'reduced motion: logo stays printed, also on hover');
const dur = await page.evaluate(() => {
  const strike = getComputedStyle(document.querySelector('.wrong .word'), '::after');
  const bar = getComputedStyle(document.querySelector('.bar'), '::before');
  return { anim: strike.animationDuration, trans: bar.transitionDuration };
});
expect(dur.anim === '0.001s' && dur.trans === '0.001s', `reduced motion: animations and transitions 1 ms (${JSON.stringify(dur)})`);
await page.screenshot({ path: join(out, 'home-reduced-motion.png') });
await page.close();
await browser.close();
console.log(fails ? `${fails} failure(s)` : 'logo and motion: all passed');
process.exit(fails ? 1 : 0);
