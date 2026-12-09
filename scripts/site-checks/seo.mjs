// SEO audit of every page in the sitemap: status, title and description length, one h1, canonical,
// hreflang, Open Graph image, JSON-LD that parses. Usage: node scripts/site-checks/seo.mjs [base] [--all]
const base = (process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : "http://localhost:3200").replace(/\/$/, "");
const verbose = process.argv.includes("--all");
const SITE = "https://kirilicamk.com";
const xml = await (await fetch(base + "/sitemap.xml")).text();
const imageOk = new Map();
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(SITE, base));
const pick = (html, re) => (html.match(re) || [])[1];
const dec = (s) => (s || "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
let bad = 0; const titles = new Map(), descs = new Map(); const types = {};
for (const u of urls) {
  const res = await fetch(u, { redirect: "manual" });
  const html = await res.text();
  const title = dec(pick(html, /<title>([^<]*)<\/title>/));
  const desc = dec(pick(html, /<meta name="description" content="([^"]*)"/));
  const h1 = (html.match(/<h1[\s>]/g) || []).length;
  const canon = pick(html, /<link rel="canonical" href="([^"]*)"/);
  const hreflang = (html.match(/<link rel="alternate" hrefLang="[^"]*"/gi) || []).length;
  const og = pick(html, /<meta property="og:image" content="([^"]*)"/);
  const lds = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  let ldOk = lds.length > 0;
  for (const l of lds) { try { const j = JSON.parse(l); for (const n of j["@graph"] || [j]) for (const t of [].concat(n["@type"])) types[t] = (types[t] || 0) + 1; } catch { ldOk = false; } }
  const want = u.replace(base, SITE);
  const p = [];
  if (res.status !== 200) p.push("status " + res.status);
  if (!title || title.length > 65) p.push(`title ${title.length}`);
  if (!desc || desc.length < 110 || desc.length > 165) p.push(`desc ${desc.length}`);
  if (h1 !== 1) p.push(`h1 x${h1}`);
  if (canon !== want) p.push(`canonical ${canon}`);
  if (hreflang < 3) p.push(`hreflang ${hreflang}`);
  if (!og || !og.startsWith("https://")) p.push("og:image");
  else {
    // the image must exist, and a font page must carry its own
    const src = og.replace(SITE, base);
    if (!imageOk.has(src)) { const r = await fetch(src, { method: "HEAD" }); imageOk.set(src, r.status === 200 && (r.headers.get("content-type") || "").startsWith("image/")); }
    if (!imageOk.get(src)) p.push("og:image does not load");
    const slug = (u.match(/\/fonts\/([^/]+)$/) || [])[1];
    if (slug && slug !== "failed" && !og.endsWith(`/og/fonts/${slug}.png`)) p.push("og:image is not this font");
  }
  if (!ldOk) p.push(lds.length ? "ld+json invalid" : "no ld+json");
  if (/[—]/.test(title + desc)) p.push("em dash");
  if (titles.has(title)) p.push("dup title with " + titles.get(title)); else titles.set(title, u);
  if (desc && descs.has(desc)) p.push("dup desc with " + descs.get(desc)); else descs.set(desc, u);
  if (p.length) { bad++; console.log("FAIL", u.replace(base, ""), "->", p.join("; ")); }
  else if (verbose) console.log("ok  ", u.replace(base, ""), `| ${title.length} | ${desc.length}`);
}
console.log(`\n${urls.length} pages, ${bad} with problems`); console.log("schema types:", JSON.stringify(types));
process.exit(bad ? 1 : 0);
