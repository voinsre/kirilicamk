// Renders public/og.png (1200x630): the approved printed КирилицаМК mark on paper, from public/logo-print.svg.
// The logo is outlines only, so no web font is needed. Run once after a logo change: node scripts/make-og.mjs
import puppeteer from 'puppeteer-core';
import { readFile } from 'node:fs/promises';

const svg = await readFile('public/logo-print.svg', 'utf8');
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
const page = await browser.newPage();
await page.setViewport({ width: 1200, height: 630 });
await page.setContent(`<!doctype html><html><body style="margin:0;width:1200px;height:630px;background:#F2EFE9;display:grid;place-items:center">
  <div style="width:860px;border-top:1px solid #16130F;border-bottom:1px solid #16130F;padding:72px 0 64px">${svg.replace('<svg ', '<svg style="display:block;width:100%;height:auto" ')}</div>
</body></html>`);
await page.screenshot({ path: 'public/og.png' });
await browser.close();
console.log('public/og.png written');
