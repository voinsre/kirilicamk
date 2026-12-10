// Site search: the header dialog (button, "/" and Ctrl+K, results, arrows, Enter, Escape, focus return,
// empty state, phone width) and the search field in the motion library.
// BASE=http://localhost:3200 node scripts/site-checks/search.mjs [screenshot-folder]
import puppeteer from 'puppeteer-core';

const BASE = process.env.BASE || 'http://localhost:3100';
const SHOTS = process.argv[2];
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
let fails = 0;
const ok = (name, cond, detail = '') => { if (!cond) fails++; console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}${detail ? '  ' + detail : ''}`); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = async (name) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png` }); };
const open = () => page.$eval('.sdlg', (d) => d.open);
const titles = () => page.$$eval('.sdlg [role=option] b', (els) => els.map((e) => e.textContent));
const groups = () => page.$$eval('.sdlg .s-label', (els) => els.map((e) => e.textContent));
const type = async (text) => {
  await page.$eval('.sdlg input', (el) => el.focus());
  await page.keyboard.down('Control'); await page.keyboard.press('a'); await page.keyboard.up('Control');
  await page.keyboard.press('Backspace');
  if (text) await page.keyboard.type(text);
  await wait(250);
};

await page.setViewport({ width: 1440, height: 900 });
await page.goto(`${BASE}/mk`, { waitUntil: 'networkidle0' });

// the button
const btn = await page.$('header.top .sbtn');
ok('header has a search button', !!btn);
ok('button has a visible name', (await page.$eval('.sbtn span', (e) => e.textContent)) === 'Барај');
await btn.click(); await wait(300);
ok('click opens the dialog', await open());
ok('focus is in the field', await page.evaluate(() => document.activeElement?.getAttribute('role') === 'combobox'));
ok('empty query shows shortcuts', (await titles()).length === 4, (await groups()).join(' | '));
await shot('1-open');

// fonts by Latin and by Cyrillic typing
await type('noto');
let t = await titles();
ok('"noto" finds the four Noto families and nothing else', t.length === 4 && t.every((x) => /Noto/.test(x)), t.join(', '));
await shot('2-noto');
await type('ното');
ok('"ното" (Cyrillic keyboard) finds the same fonts', JSON.stringify(await titles()) === JSON.stringify(t));
await type('dejavu serif');
t = await titles();
ok('"dejavu serif" finds both DejaVu Serif families', t.filter((x) => /DejaVu Serif/.test(x)).length === 2, t.join(', '));
await type('моно');
t = await titles();
ok('"моно" finds monospace fonts', t.some((x) => /Mono/.test(x)), t.slice(0, 8).join(', '));

// motions and pages
await type('бран');
ok('"бран" finds the motion', (await groups()).includes('Движење') && (await titles()).includes('Бран'), (await titles()).join(', '));
await type('лиценц');
ok('"лиценц" finds the licences page', (await titles()).includes('Лиценци'), (await titles()).join(', '));
await type('инсталира');
ok('"инсталира" finds the install guide', (await titles()).some((x) => /инсталира/.test(x)), (await titles()).join(', '));

// nothing found
await type('qqqzzz');
ok('no results: message and two ways on', (await titles()).length === 0 && (await page.$$('.sdlg .s-links a')).length === 2, await page.$eval('.sdlg .s-msg', (e) => e.textContent.slice(0, 60)));
await shot('3-none');

// keyboard: arrows move the highlight, Enter opens the result
await type('roboto');
t = await titles();
const sel = () => page.$eval('.sdlg [role=option][aria-selected=true] b', (e) => e.textContent);
ok('first result is highlighted', (await sel()) === t[0], t.join(', '));
await page.keyboard.press('ArrowDown');
ok('ArrowDown moves to the second', (await sel()) === t[1]);
ok('the field points at it (aria-activedescendant)', await page.evaluate(() => {
  const i = document.querySelector('.sdlg input'); const o = document.querySelector('.sdlg [aria-selected=true]');
  return !!o && i.getAttribute('aria-activedescendant') === o.id;
}));
await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowUp');
ok('ArrowUp wraps to the last', (await sel()) === t[t.length - 1]);
await page.keyboard.press('ArrowDown');
await Promise.all([page.waitForFunction(() => /\/mk\/fonts\/roboto/.test(location.pathname), { timeout: 15000 }), page.keyboard.press('Enter')]);
await wait(500);
ok('Enter opens the font page', /\/mk\/fonts\/roboto/.test(page.url()), page.url());
ok('dialog is closed after navigating', !(await open()));

// shortcuts and Escape
await page.keyboard.press('/'); await wait(300);
ok('"/" opens the dialog', await open());
await page.keyboard.press('Escape'); await wait(200);
ok('Escape closes it', !(await open()));
ok('focus returns to the button', await page.evaluate(() => document.activeElement?.classList.contains('sbtn')));
await page.keyboard.down('Control'); await page.keyboard.press('k'); await page.keyboard.up('Control'); await wait(300);
ok('Ctrl+K opens the dialog', await open());
ok('reopened dialog starts empty', (await page.$eval('.sdlg input', (e) => e.value)) === '');
await page.mouse.click(20, 500); await wait(200);
ok('click on the backdrop closes it', !(await open()));

// "/" typed into another field must not open the search
await page.goto(`${BASE}/mk/fonts`, { waitUntil: 'networkidle0' });
await page.click('.search input[type=search]'); await page.keyboard.type('a/b'); await wait(200);
ok('"/" typed in another field does not open it', !(await open()));

// English
await page.goto(`${BASE}/en`, { waitUntil: 'networkidle0' });
await page.click('.sbtn'); await wait(300);
await type('licence');
ok('English: "licence" finds Licences', (await titles()).includes('Licences'), (await titles()).join(', '));
await type('wave');
ok('English: "wave" finds the motion', (await titles()).includes('Weight Wave'), (await titles()).join(', '));
const href = await page.$eval('.sdlg [role=option]', (e) => e.getAttribute('href'));
ok('English results link to /en', href.startsWith('/en/'), href);
await page.keyboard.press('Escape');

// phone width
await page.setViewport({ width: 375, height: 812, isMobile: true, hasTouch: true });
await page.goto(`${BASE}/mk`, { waitUntil: 'networkidle0' });
const box = await (await page.$('.sbtn')).boundingBox();
ok('phone: button is at least 44 by 44', box.width >= 44 && box.height >= 44, `${Math.round(box.width)}x${Math.round(box.height)}`);
ok('phone: no sideways scroll', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
const rowOf = (sel) => page.$eval(sel, (e) => Math.round(e.getBoundingClientRect().top));
ok('phone: logo, search and language share one row', (await rowOf('header.top .mark')) === (await rowOf('header.top .lang')) && (await rowOf('.sbtn')) === (await rowOf('header.top .lang')));
ok('phone: icon button keeps its name', (await page.$eval('.sbtn', (e) => e.getAttribute('aria-label'))) === 'Барај низ сајтот');
await shot('4-phone-header');
await page.tap('.sbtn'); await wait(300);
await type('serif');
const d = await (await page.$('.sdlg')).boundingBox();
ok('phone: dialog fits the screen', d.x >= 0 && d.x + d.width <= 375 && d.y + d.height <= 812, `${Math.round(d.width)}x${Math.round(d.height)} at ${Math.round(d.x)},${Math.round(d.y)}`);
ok('phone: field text is 16px or more (no zoom on focus)', (await page.$eval('.sdlg input', (e) => parseFloat(getComputedStyle(e).fontSize))) >= 16);
const row = await (await page.$('.sdlg [role=option]')).boundingBox();
ok('phone: result rows are at least 44 high', row.height >= 44, String(Math.round(row.height)));
await shot('5-phone-results');
await page.tap('.sdlg .iconbtn'); await wait(200);
ok('phone: close button closes it', !(await open()));

// tablet widths: the row must not squeeze the logo
for (const w of [861, 940, 1001]) {
  await page.setViewport({ width: w, height: 800 });
  await page.goto(`${BASE}/mk`, { waitUntil: 'networkidle0' });
  const fit = await page.evaluate(() => {
    const r = (q) => document.querySelector(q).getBoundingClientRect();
    return r('header.top .mark').width >= r('header.top .km-svg').width - 1 && r('header.top .mark').right <= r('header.top nav').left && r('header.top .lang').right <= window.innerWidth;
  });
  ok(`${w}px: header fits without squeezing the logo`, fit);
}

// motion library search
await page.setViewport({ width: 1440, height: 900 });
await page.goto(`${BASE}/mk/motion`, { waitUntil: 'networkidle0' });
const all = (await page.$$('.mgrid > *')).length;
await page.click('.msearch input'); await page.keyboard.type('буква'); await wait(300);
const some = (await page.$$('.mgrid > *')).length;
ok('motion library: "буква" narrows the list', some > 0 && some < all, `${some} of ${all}`);
ok('motion library: count updates', /^\d+/.test(await page.$eval('.resbar .count', (e) => e.textContent)), await page.$eval('.resbar .count', (e) => e.textContent));
await shot('6-motion');
await page.keyboard.type('qqq'); await wait(300);
ok('motion library: nothing found shows a message', (await page.$$('.mgrid > *')).length === 0 && !!(await page.$('.mnone')));
await page.click('.mnone button'); await wait(300);
ok('motion library: Clear brings everything back', (await page.$$('.mgrid > *')).length === all);

ok('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close();
console.log(fails ? `search: ${fails} FAILED` : 'search: all passed');
process.exit(fails ? 1 : 0);
