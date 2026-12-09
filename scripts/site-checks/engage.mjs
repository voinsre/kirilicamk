// End-to-end checks of the engagement API (likes, downloads, comments, reports, moderation,
// held-comment emails) against the local dev server and the kmk_dev schema.
//   node scripts/site-checks/engage.mjs            (BASE defaults to http://localhost:3100)
// Needs `next dev`: the "x-engage-simulate" switches used here exist only in development.
// No email is sent: outside production the notifier records the Resend request instead, and this
// script reads that record back through the admin API.
import { neon } from '@neondatabase/serverless';
import { randomBytes } from 'node:crypto';

process.loadEnvFile('.env.local');
const BASE = process.env.BASE || 'http://localhost:3100';
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) throw new Error('engage.mjs only runs against a local server');
const SCHEMA = 'kmk_dev'; // the only schema this script ever touches
const sql = neon(process.env.DATABASE_URL);
const db = (text, params = []) => sql.query(text.replaceAll('{s}', SCHEMA), params);

const run = randomBytes(4).toString('hex');
const VPREFIX = '00000000-7e57-4000-8000-'; // every visitor id this script uses
const visitor = () => VPREFIX + randomBytes(6).toString('hex');
let ipN = 0;
const newIp = () => `2001:db8:${run.slice(0, 4)}:${run.slice(4)}::${(++ipN).toString(16)}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let failed = 0, passed = 0;
function check(name, ok, detail = '') {
  if (ok) passed++; else failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || !detail ? '' : '  -> ' + detail}`);
}
const section = (t) => console.log(`\n# ${t}`);

let cookie = '';
async function api(method, path, { body, ip, sim, origin, admin } = {}) {
  const headers = { 'x-forwarded-for': ip || '2001:db8::1' };
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (sim) headers['x-engage-simulate'] = sim;
  if (origin) headers.origin = origin;
  if (admin && cookie) headers.cookie = cookie;
  const r = await fetch(BASE + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  let data = null;
  try { data = await r.json(); } catch {}
  return { status: r.status, data, headers: r.headers };
}
const stats = async (kind, id) => (await api('GET', `/api/engage/stats?kind=${kind}`)).data.items[id];

async function cleanup(items) {
  await db(`DELETE FROM {s}.comments WHERE visitor_id LIKE $1`, [VPREFIX + '%']);
  await db(`DELETE FROM {s}.likes WHERE visitor_id LIKE $1`, [VPREFIX + '%']);
  await db(`DELETE FROM {s}.rate_events WHERE key LIKE $1`, ['%' + VPREFIX + '%']);
  for (const [kind, id, downloads] of items) {
    await db(
      `UPDATE {s}.item_stats SET
         likes = (SELECT count(*) FROM {s}.likes WHERE kind = $1 AND item_id = $2),
         comments = (SELECT count(*) FROM {s}.comments WHERE kind = $1 AND item_id = $2 AND status = 'published'),
         downloads = GREATEST(0, downloads - $3)
       WHERE kind = $1 AND item_id = $2`, [kind, id, downloads]);
  }
}

// ---------------------------------------------------------------------------------------------
const catalog = (await api('GET', '/api/catalog')).data;
const FONT = catalog.fonts.at(-1).slug;
const MOTION = catalog.motions.at(-1).id;
let addedDownloads = 0;
await cleanup([['font', FONT, 0], ['motion', MOTION, 0]]);
// so the hourly email cap starts from zero whatever was held in kmk_dev earlier
await db(`UPDATE {s}.comments SET notified_at = NULL WHERE notified_at > now() - interval '1 hour'`);
console.log(`run ${run} on ${BASE}, schema ${SCHEMA}, font "${FONT}", motion "${MOTION}"`);

try {
  section('stats');
  {
    const r = await api('GET', '/api/engage/stats?kind=font');
    check('font stats list every catalog font', r.status === 200 && r.data.enabled === true && catalog.fonts.every((f) => r.data.items[f.slug]));
    const cc = r.headers.get('cache-control') || '';
    check('stats may be kept briefly by the CDN, never by the browser', /max-age=0/.test(cc) && /s-maxage=\d+/.test(cc) && !/stale-while-revalidate/.test(cc), cc);
    const m = await api('GET', '/api/engage/stats?kind=motion');
    check('motion stats list every preset', m.data.enabled === true && catalog.motions.every((x) => m.data.items[x.id]));
    check('unknown kind is refused', (await api('GET', '/api/engage/stats?kind=nope')).status === 400);
  }

  section('likes');
  {
    const a = visitor(), b = visitor(), ip = newIp();
    const base = (await stats('font', FONT)).likes;
    const like = (vid, on, extra = {}) => api('POST', '/api/engage/like', { body: { kind: 'font', id: FONT, vid, on }, ip, ...extra });
    let r = await like(a, true);
    check('like adds one', r.status === 200 && r.data.likes === base + 1 && r.data.liked === true, JSON.stringify(r.data));
    r = await like(a, true);
    check('the same visitor cannot like twice', r.data.likes === base + 1, JSON.stringify(r.data));
    r = await like(b, true);
    check('a second visitor adds another', r.data.likes === base + 2);
    r = await like(a, false);
    check('unlike takes it back', r.data.likes === base + 1 && r.data.liked === false);
    r = await like(a, false);
    check('unlike twice changes nothing', r.data.likes === base + 1);
    check('stats show the new count', (await stats('font', FONT)).likes === base + 1);
    r = await api('POST', '/api/engage/like', { body: { kind: 'motion', id: MOTION, vid: a, on: true }, ip });
    check('motions can be liked too', r.status === 200 && r.data.liked === true, JSON.stringify(r.data));
    check('unknown font is refused', (await api('POST', '/api/engage/like', { body: { kind: 'font', id: 'no-such-font', vid: a, on: true }, ip })).status === 400);
    check('bad visitor id is refused', (await api('POST', '/api/engage/like', { body: { kind: 'font', id: FONT, vid: 'abc', on: true }, ip })).status === 400);
    check('a request from another site is refused', (await like(a, true, { origin: 'https://evil.example' })).status === 403);
    const ip2 = newIp();
    let last = 200, n = 0;
    while (last === 200 && n < 40) { last = (await api('POST', '/api/engage/like', { body: { kind: 'font', id: FONT, vid: b, on: n % 2 === 1 }, ip: ip2 })).status; n++; }
    check('likes are rate-limited per address (30 in 10 minutes)', last === 429 && n === 31, `status ${last} after ${n}`);
  }

  section('downloads');
  {
    const a = visitor(), b = visitor(), ip = newIp();
    const base = (await stats('font', FONT)).downloads;
    const dl = (vid) => api('POST', '/api/engage/download', { body: { kind: 'font', id: FONT, vid }, ip });
    let r = await dl(a);
    check('first download is counted', r.status === 200 && r.data.counted === true); addedDownloads++;
    r = await dl(a);
    check('the same visitor within the hour is not counted again', r.status === 200 && r.data.counted === false);
    r = await dl(b);
    check('another visitor is counted', r.data.counted === true); addedDownloads++;
    check('stats show two more downloads', (await stats('font', FONT)).downloads === base + 2);
  }

  section('admin sign-in');
  {
    const ip = newIp();
    check('queue is closed without the cookie', (await api('GET', '/api/engage/admin')).status === 401);
    check('a wrong token is refused', (await api('POST', '/api/engage/admin', { body: { action: 'login', token: 'wrong-token-wrong-token' }, ip })).status === 401);
    const r = await api('POST', '/api/engage/admin', { body: { action: 'login', token: process.env.ADMIN_TOKEN }, ip });
    const set = r.headers.get('set-cookie') || '';
    cookie = set.split(';')[0];
    check('the right token sets an httpOnly, SameSite=Strict cookie', r.status === 200 && /HttpOnly/i.test(set) && /SameSite=Strict/i.test(set));
    check('the cookie does not contain the token', !set.includes(process.env.ADMIN_TOKEN));
    const q = await api('GET', '/api/engage/admin', { admin: true });
    check('queue opens with the cookie', q.status === 200 && Array.isArray(q.data.held) && Array.isArray(q.data.recent));
    const page = await (await fetch(BASE + '/mk/admin')).text();
    check('admin page is noindex', /<meta name="robots" content="noindex/.test(page));
  }
  const queue = async () => (await api('GET', '/api/engage/admin', { admin: true })).data;
  const mailFor = async (marker, waitMs = 4000) => {
    for (let t = 0; t <= waitMs; t += 250) {
      const box = (await api('GET', '/api/engage/admin?outbox=1', { admin: true })).data.outbox;
      const hit = box.filter((m) => m.body.text.includes(marker));
      if (hit.length || t >= waitMs) return hit;
      await sleep(250);
    }
  };

  section('comments: human check');
  const list = async () => (await api('GET', `/api/engage/comments?kind=font&id=${FONT}`)).data;
  const first = await list();
  const token = first.token;
  check('comment list comes with a form token', first.enabled === true && typeof token === 'string' && Array.isArray(first.comments));
  check('BotID is not asked for off Vercel', first.botid === false);
  const send = (fields, opts = {}) => api('POST', '/api/engage/comments', {
    body: { kind: 'font', id: FONT, lang: 'mk', vid: opts.vid || visitor(), name: 'Тест Посетител', website: '', token, ...fields },
    ip: opts.ip || newIp(), sim: opts.sim,
  });
  {
    let r = await send({ body: `Пребрзо ${run}` });
    check('a submission faster than 3 seconds is rejected', r.status === 400 && r.data.error === 'too_fast', JSON.stringify(r.data));
    await sleep(3300);
    r = await send({ body: `Стапица ${run}`, website: 'https://spam.example' });
    check('a filled honeypot field is rejected', r.status === 422 && r.data.error === 'rejected', JSON.stringify(r.data));
    r = await send({ body: `Без токен ${run}`, token: `${Date.now() - 10000}.00000000000000000000000000000000` });
    check('a forged form token is rejected', r.status === 422 && r.data.error === 'rejected');
    r = await send({ body: `Без токен ${run}`, token: undefined });
    check('a missing form token is rejected', r.status === 422);
    r = await send({ body: '' });
    check('an empty comment is refused', r.status === 400 && r.data.error === 'invalid');
    r = await send({ body: 'а'.repeat(1001) });
    check('a comment over 1000 characters is refused', r.status === 400 && r.data.error === 'invalid');
    r = await send({ name: '', body: `Без име ${run}` });
    check('a comment without a name is refused', r.status === 400);
    check('none of the rejected attempts was stored', (await db(`SELECT count(*) AS n FROM {s}.comments WHERE visitor_id LIKE $1`, [VPREFIX + '%']))[0].n === '0');
  }

  section('comments: publish or hold');
  let publishedId;
  {
    const base = (await stats('font', FONT)).comments;
    const vid = visitor(), ip = newIp();
    // real path: the AI filter if credentials exist, else the heuristics
    let r = await send({ body: `Одличен фонт, ги има сите букви. Фала! ${run}` }, { vid, ip });
    check('a normal comment is published at once', r.status === 200 && r.data.status === 'published' && r.data.comment?.body.includes(run), JSON.stringify(r.data));
    publishedId = r.data.comment?.id;
    check('it is in the public list', (await list()).comments.some((c) => c.id === publishedId));
    check('the comment count went up', (await stats('font', FONT)).comments === base + 1);
    check('no email for a published comment', (await mailFor(`Фала! ${run}`, 750)).length === 0);

    r = await send({ body: `Истиот коментар уште еднаш? Одличен фонт, ги има сите букви. Фала! ${run}` }, { vid, ip, sim: 'ai-off' });
    check('with the AI filter off, a clean comment is still published', r.data.status === 'published', JSON.stringify(r.data));

    // held without the mail key: no email, and the comment is not marked as notified
    r = await send({ body: `Најдобри цени на https://spam.example/casino ${run}-link` }, { sim: 'no-mail-key' });
    check('a comment with a link is held', r.status === 200 && r.data.status === 'held' && !r.data.comment, JSON.stringify(r.data));
    check('a held comment is not in the public list', !(await list()).comments.some((c) => c.body.includes(`${run}-link`)));
    check('a held comment does not change the count', (await stats('font', FONT)).comments === base + 2);
    const held = (await queue()).held.find((c) => c.body.includes(`${run}-link`));
    check('it waits in the admin queue with its reason', held?.reason === 'contains a link', held?.reason);
    check('without RESEND_API_KEY nothing is sent', (await mailFor(`${run}-link`, 1000)).length === 0);
    check('and the comment is not marked as notified', (await db(`SELECT notified_at FROM {s}.comments WHERE id = $1`, [held.id]))[0].notified_at === null);

    r = await send({ body: `<script>alert(1)</script> & "поздрав" ${run}-markup` });
    check('markup is held, not published', r.data.status === 'held');
    r = await send({ body: `Убав фонт, го користам за наслови ${run}-ai` }, { sim: 'ai-suspicious' });
    check('a comment the AI filter finds suspicious is held', r.data.status === 'held');
    check('with the AI reason', (await queue()).held.find((c) => c.body.includes(`${run}-ai`))?.reason.startsWith('AI filter:'));
    r = await send({ body: `ОВОЈ ФОНТ Е НАЈДОБАР НА ЦЕЛИОТ СВЕТ ${run}-caps`.toUpperCase() }, { sim: 'ai-off' });
    check('with the AI filter off, a doubtful comment is held', r.data.status === 'held');
    check('and says the AI filter was unavailable', (await queue()).held.find((c) => c.body.includes(`${run.toUpperCase()}-CAPS`))?.reason === 'all capitals (AI filter unavailable)');
    r = await send({ body: `Одличен фонт, ги има сите букви. Фала! ${run}` }, { vid, ip, sim: 'ai-off' });
    check('the same comment again from the same visitor is held', r.data.status === 'held', JSON.stringify(r.data));
    r = await send({ body: `Четврти обид ${run}` }, { vid, ip });
    check('a fourth comment in 10 minutes from one address is rate-limited', r.status === 429 && r.data.error === 'rate_limited', JSON.stringify(r.data));
  }

  section('held-comment email (recorded, not sent)');
  {
    const markup = await mailFor(`${run}-markup`);
    check('one email for the held comment', markup.length === 1, `found ${markup.length}`);
    const m = markup[0];
    if (m) {
      const all = [m.body.subject, m.body.text, m.body.html].join('\n');
      check('it goes to Resend with an explicit User-Agent', m.url === 'https://api.resend.com/emails' && !!m.headers['user-agent'] && m.headers.authorization === '<redacted>');
      check('To, From and one BCC are set', m.body.to.length === 1 && m.body.to[0] === (process.env.NOTIFY_EMAIL_TO || 'hello@affluenss.com')
        && m.body.from === (process.env.NOTIFY_EMAIL_FROM || 'КирилицаМК <notify@kirilicamk.com>') && m.body.bcc.length === 1 && m.body.bcc[0].includes('@'), JSON.stringify([m.body.to, m.body.from, m.body.bcc.length]));
      check('text part has the item, its page, the name, the reason and the admin link',
        m.body.text.includes(catalog.fonts.at(-1).name) && m.body.text.includes(`https://kirilicamk.com/mk/fonts/${FONT}`) && m.body.text.includes('Name: Тест Посетител')
        && m.body.text.includes('Reason: contains markup') && m.body.text.includes('https://kirilicamk.com/mk/admin') && m.body.text.includes('<script>alert(1)</script>'));
      check('the comment is escaped in the HTML part', m.body.html.includes('&lt;script&gt;alert(1)&lt;/script&gt; &amp; &quot;поздрав&quot;') && !m.body.html.includes('<script'));
      check('no em dashes', !all.includes('—'));
    }
    check('one email each for the other held comments', (await mailFor(`${run}-ai`)).length === 1 && (await mailFor(`${run.toUpperCase()}-CAPS`)).length === 1);
    // the duplicate was the 4th notified comment of the hour: the last one before the pause
    const fourth = await mailFor(`Reason: the same comment again`);
    const lastOne = fourth.find((x) => x.body.text.includes(run));
    check('the fourth email of the hour says it is the last and how many more are waiting',
      !!lastOne && lastOne.body.text.includes('last notification for up to an hour') && /\d+ more held comments? (is|are) waiting/.test(lastOne.body.text), lastOne?.body.text.split('\n').slice(-2).join(' | '));
    const r = await send({ body: `Посети www.spam.example ${run}-fifth` });
    check('a fifth held comment in the hour is still held', r.data.status === 'held');
    check('but sends no email', (await mailFor(`${run}-fifth`, 1500)).length === 0);
    // age this run's notifications, so the report email below has room under the hourly cap
    await db(`UPDATE {s}.comments SET notified_at = now() - interval '2 hours' WHERE visitor_id LIKE $1 AND notified_at IS NOT NULL`, [VPREFIX + '%']);
  }

  section('reports');
  {
    const base = (await stats('font', FONT)).comments;
    const rep = (vid, ip) => api('POST', '/api/engage/report', { body: { id: publishedId, vid }, ip });
    const v1 = visitor(), ip1 = newIp();
    check('a report is accepted', (await rep(v1, ip1)).status === 200);
    await rep(v1, ip1); await rep(visitor(), ip1); await rep(v1, newIp());
    const row = async () => (await db(`SELECT status, report_count, reason FROM {s}.comments WHERE id = $1`, [publishedId]))[0];
    check('the same visitor or address counts once', (await row()).report_count === 1, JSON.stringify(await row()));
    await rep(visitor(), newIp());
    check('two reports leave it published', (await row()).status === 'published' && (await row()).report_count === 2);
    await rep(visitor(), newIp());
    const after = await row();
    check('three reports move it to held', after.status === 'held' && after.reason === 'reported by 3 visitors', JSON.stringify(after));
    check('it left the public list', !(await list()).comments.some((c) => c.id === publishedId));
    check('and the count', (await stats('font', FONT)).comments === base - 1);
    const mail = (await mailFor('Reason: reported by 3 visitors')).filter((x) => x.body.text.includes(run));
    check('the owner is emailed once about it', mail.length === 1, `found ${mail.length}`);
    check('a bad comment id is refused', (await api('POST', '/api/engage/report', { body: { id: 'x', vid: v1 }, ip: ip1 })).status === 400);

    section('moderation');
    let r = await api('POST', '/api/engage/admin', { body: { action: 'approve', id: publishedId } });
    check('approve needs the cookie', r.status === 401);
    r = await api('POST', '/api/engage/admin', { body: { action: 'approve', id: publishedId }, admin: true });
    check('approve publishes a held comment', r.status === 200 && r.data.ok === true && (await row()).status === 'published');
    check('it is back in the list and the count', (await list()).comments.some((c) => c.id === publishedId) && (await stats('font', FONT)).comments === base);
    for (let i = 0; i < 3; i++) await rep(visitor(), newIp());
    check('an approved comment is not held again by reports', (await row()).status === 'published');
    check('and no second email is sent for it', (await mailFor('Reason: reported by', 1000)).filter((x) => x.body.text.includes(run)).length === 1);
    const q = await queue();
    check('recent published comments are listed for the admin', q.recent.some((c) => c.id === publishedId));
    r = await api('POST', '/api/engage/admin', { body: { action: 'delete', id: publishedId }, admin: true });
    check('delete removes a published comment', r.data.ok === true && (await row()).status === 'deleted');
    check('it is gone from the list and the count', !(await list()).comments.some((c) => c.id === publishedId) && (await stats('font', FONT)).comments === base - 1);
    const heldOne = q.held.find((c) => c.body.includes(`${run}-markup`));
    r = await api('POST', '/api/engage/admin', { body: { action: 'delete', id: heldOne.id }, admin: true });
    check('delete removes a held comment', r.data.ok === true && !(await queue()).held.some((c) => c.id === heldOne.id));
    check('nothing was deleted from the database', (await db(`SELECT count(*) AS n FROM {s}.comments WHERE id = ANY($1::bigint[])`, [[publishedId, heldOne.id]]))[0].n === '2');
    r = await api('POST', '/api/engage/admin', { body: { action: 'logout' }, admin: true });
    check('sign out clears the cookie', r.status === 200 && /kmk_admin=;/.test(r.headers.get('set-cookie') || ''));
  }

  section('no database configured');
  {
    const sim = 'no-db', vid = visitor(), ip = newIp();
    let r = await api('GET', '/api/engage/stats?kind=font', { sim });
    check('stats say the layer is off', r.status === 200 && r.data.enabled === false && !r.data.items);
    r = await api('GET', `/api/engage/comments?kind=font&id=${FONT}`, { sim });
    check('comments say the layer is off', r.status === 200 && r.data.enabled === false && !r.data.comments);
    check('like answers 503', (await api('POST', '/api/engage/like', { body: { kind: 'font', id: FONT, vid, on: true }, ip, sim })).status === 503);
    check('download answers 503', (await api('POST', '/api/engage/download', { body: { kind: 'font', id: FONT, vid }, ip, sim })).status === 503);
    check('comment answers 503', (await send({ body: `Без база ${run}` }, { sim })).status === 503);
    check('report answers 503', (await api('POST', '/api/engage/report', { body: { id: '1', vid }, ip, sim })).status === 503);
  }

  section('for agents: catalog, llms.txt, robots');
  {
    const f = catalog.fonts[0];
    check('catalog lists every font with names, category, licence, page and downloads',
      catalog.count === catalog.fonts.length && catalog.fonts.every((x) => x.slug && x.name && x.originalName && x.category && x.licence
        && x.pageUrl.startsWith('https://kirilicamk.com/mk/fonts/') && x.downloadZipUrl.startsWith('https://kirilicamk.com/fonts/') && x.files.length && x.files.every((s) => s.url.startsWith('https://kirilicamk.com/fonts/'))));
    const local = (u) => u.replace('https://kirilicamk.com', BASE);
    check('a zip and a font file from the catalog are really there', (await fetch(local(f.downloadZipUrl), { method: 'HEAD' })).ok && (await fetch(local(f.files[0].url), { method: 'HEAD' })).ok, f.downloadZipUrl);
    const llms = await (await fetch(BASE + '/llms.txt')).text();
    check('llms.txt points at the catalog and both libraries', llms.includes('/api/catalog') && llms.includes('/en/fonts') && llms.includes('/en/motion') && !llms.includes('—'));
    const robots = await (await fetch(BASE + '/robots.txt')).text();
    check('robots.txt opens public pages and closes the admin page and the write API',
      /User-Agent: \*\nAllow: \//.test(robots) && robots.includes('Disallow: /mk/admin') && robots.includes('Disallow: /en/admin') && robots.includes('Disallow: /api/engage/') && robots.includes('Allow: /api/catalog') && robots.includes('GPTBot') && robots.includes('ClaudeBot'));
  }
} finally {
  await cleanup([['font', FONT, addedDownloads], ['motion', MOTION, 0]]);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
