// Screenshots of library states that a plain page load does not show: a filter dropdown open, and
// active filters as chips. node scripts/site-checks/states.mjs <outDir> [--w=1440,390]
import puppeteer from 'puppeteer-core';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const BASE = process.env.BASE || 'http://localhost:3100';
const out = process.argv[2];
const wArg = process.argv.find((a) => a.startsWith('--w='));
const widths = (wArg ? wArg.slice(4) : '1440,390').split(',').map(Number);
await mkdir(out, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
for (const w of widths) {
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: w < 600 ? 844 : 900 });
  // dropdown open
  await page.goto(`${BASE}/mk/fonts?style=serif`, { waitUntil: 'networkidle0' });
  await wait(800);
  await page.evaluate(() => window.scrollTo(0, document.querySelector('.libbar, .fbar').getBoundingClientRect().top + window.scrollY - (innerWidth < 600 ? 0 : 120)));
  await wait(300);
  await page.click('.dd-btn[data-group="style"]');
  await wait(400);
  await page.screenshot({ path: join(out, `library-dropdown-${w}.png`) });
  // chips
  await page.goto(`${BASE}/mk/fonts?style=serif,display&form=italic&q=kmk`, { waitUntil: 'networkidle0' });
  await wait(1200);
  await page.evaluate(() => window.scrollTo(0, document.querySelector('.controls').getBoundingClientRect().top + window.scrollY - 24));
  await wait(800);
  await page.screenshot({ path: join(out, `library-chips-${w}.png`) });
  console.log('ok', w);
  await page.close();
}
await browser.close();
