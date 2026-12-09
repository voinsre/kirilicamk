// Screenshots + basic checks with Edge (puppeteer-core).
// node scripts/site-checks/shot.mjs <outDir> <path> [path...] [--w=1440,390] [--full] [--reduced]
// For each path and width: full-page (or viewport) PNG, console errors, failed requests,
// horizontal overflow, and fonts actually used to render text (via CDP) to catch fallbacks.
import puppeteer from 'puppeteer-core';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const BASE = process.env.BASE || 'http://localhost:3100';
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const args = process.argv.slice(2);
const out = args.shift();
const flags = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
const paths = args.filter((a) => !a.startsWith('--'));
const widths = String(flags.w || '1440,390').split(',').map(Number);
await mkdir(out, { recursive: true });

const browser = await puppeteer.launch({ executablePath: EDGE, headless: true, args: ['--no-sandbox', '--font-render-hinting=none'] });
let problems = 0;
for (const p of paths) {
  for (const w of widths) {
    const page = await browser.newPage();
    if (flags.reduced) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`${m.type()}: ${m.text()}`); });
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('requestfailed', (r) => errors.push('requestfailed: ' + r.url() + ' ' + (r.failure()?.errorText || '')));
    page.on('response', (r) => { if (r.status() >= 400 && !r.url().includes('/_next/webpack-hmr')) errors.push(`http ${r.status()}: ${r.url()}`); });
    await page.setViewport({ width: w, height: w < 600 ? 844 : 900, deviceScaleFactor: 1 });
    const res = await page.goto(BASE + p, { waitUntil: 'networkidle0', timeout: 90000 });
    await page.evaluate(async () => { await document.fonts.ready; });
    // scroll through so lazy rows load, then back to top
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); }
      window.scrollTo(0, 0);
    });
    await new Promise((r) => setTimeout(r, Number(flags.wait || 1500)));
    const overflow = await page.evaluate(() => {
      const W = document.documentElement.clientWidth;
      const wide = [];
      for (const el of document.querySelectorAll('body *')) {
        const r = el.getBoundingClientRect();
        if (r.width && r.right > W + 1 && getComputedStyle(el).position !== 'fixed') {
          let a = el.parentElement, clipped = false;
          while (a) { const o = getComputedStyle(a).overflowX; if (o === 'hidden' || o === 'clip' || o === 'auto' || o === 'scroll') { clipped = true; break; } a = a.parentElement; }
          if (!clipped) wide.push(`${el.tagName.toLowerCase()}.${el.className && el.className.baseVal === undefined ? String(el.className).split(' ')[0] : ''} right=${Math.round(r.right)}`);
        }
      }
      return { scrollW: document.documentElement.scrollWidth, W, wide: wide.slice(0, 6) };
    });
    // fonts used to render text
    const cdp = await page.createCDPSession();
    await cdp.send('DOM.enable'); await cdp.send('CSS.enable');
    const { root } = await cdp.send('DOM.getDocument', { depth: -1 });
    const used = new Map();
    const sel = String(flags.fontsel || 'body');
    const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: sel === 'body' ? 'h1,h2,p,span,a,b,li,strong,small,div' : sel });
    for (const id of nodeIds.slice(0, 1500)) {
      try {
        const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId: id });
        for (const f of fonts) used.set(f.familyName, (used.get(f.familyName) || 0) + f.glyphCount);
      } catch {}
    }
    const file = join(out, `${p.replace(/[\/?=&]+/g, '_').replace(/^_|_$/g, '') || 'root'}-${w}.png`);
    await page.screenshot({ path: file, fullPage: !!flags.full });
    const bad = overflow.scrollW > overflow.W || errors.length;
    if (bad) problems++;
    console.log(`${bad ? 'FAIL' : 'ok  '} ${p} @${w} status=${res?.status()} scrollW=${overflow.scrollW}/${overflow.W} ${overflow.wide.join(' | ')}`);
    console.log('     fonts: ' + [...used].map(([k, v]) => `${k}(${v})`).join(', '));
    for (const e of errors.slice(0, 8)) console.log('     ' + e);
    await page.close();
  }
}
await browser.close();
console.log(problems ? `${problems} problem(s)` : 'all clean');
