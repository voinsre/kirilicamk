// Prints full console output of one page. node scripts/site-checks/console.mjs /mk/fonts/x
import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
const page = await browser.newPage();
page.on('console', (m) => console.log(m.type(), m.text()));
page.on('pageerror', (e) => console.log('pageerror', e.message));
await page.goto((process.env.BASE || 'http://localhost:3100') + process.argv[2], { waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 1500));
await browser.close();
