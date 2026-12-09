#!/usr/bin/env node
// IndexNow ping tool — zero dependencies, Node >= 18.
// Usage:
//   node ping.mjs --host <domain> --sitemap <sitemap-url>
//   node ping.mjs --host <domain> --urls <file-with-one-url-per-line>
//   node ping.mjs --host <domain> --urls "https://a/x,https://a/y"
// Optional: --key <key> (defaults to key.txt next to this script)
// The key is PUBLIC BY DESIGN (IndexNow spec) — see README.md.

import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const args = {};
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  if (argv[i].startsWith("--")) {
    args[argv[i].slice(2)] = argv[i + 1];
    i++;
  }
}

const host = (args.host || "").replace(/^https?:\/\//, "").replace(/\/.*$/, "");
if (!host || (!args.urls && !args.sitemap)) {
  console.error(
    "Usage: node ping.mjs --host <domain> (--urls <file|url1,url2,...> | --sitemap <sitemap-url>)"
  );
  process.exit(1);
}

const key = (
  args.key ||
  readFileSync(join(dirname(fileURLToPath(import.meta.url)), "key.txt"), "utf8")
).trim();

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Transient-network resilience (incident 2026-07-11: GitHub-hosted runners
// intermittently hit UND_ERR_CONNECT_TIMEOUT against a healthy host): up to
// 3 attempts with ~10s backoff, a 30s cap per attempt, and 5xx/429 treated
// as retryable alongside network errors.
async function fetchRetry(url, options = {}, tries = 3) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { ...options, signal: AbortSignal.timeout(30_000) });
      if (res.status >= 500 || res.status === 429) {
        throw new Error(`HTTP ${res.status}`);
      }
      return res;
    } catch (err) {
      if (attempt >= tries) throw err;
      console.error(
        `  attempt ${attempt}/${tries} failed (${err.cause?.code || err.message}), retrying in ${10 * attempt}s…`
      );
      await sleep(10_000 * attempt);
    }
  }
}

async function fetchText(url) {
  const res = await fetchRetry(url, { headers: { "user-agent": "indexnow-ping/1.0" } });
  if (!res.ok) throw new Error(`GET ${url} -> ${res.status}`);
  return res.text();
}

function parseLocs(xml) {
  return [...xml.matchAll(/<loc>\s*([^<\s][^<]*?)\s*<\/loc>/g)].map((m) =>
    m[1]
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
  );
}

// Handles plain urlsets and sitemap indexes (recurses one extra level).
async function collectFromSitemap(url, depth = 0) {
  const xml = await fetchText(url);
  const locs = parseLocs(xml);
  if (/<sitemapindex[\s>]/i.test(xml)) {
    if (depth >= 2) return [];
    const all = [];
    for (const child of locs) {
      try {
        all.push(...(await collectFromSitemap(child, depth + 1)));
      } catch (e) {
        console.error(`  ! ${child}: ${e.message}`);
      }
    }
    return all;
  }
  return locs;
}

let urls = [];
if (args.sitemap) {
  urls = await collectFromSitemap(args.sitemap);
} else if (existsSync(args.urls)) {
  urls = readFileSync(args.urls, "utf8")
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
} else {
  urls = args.urls
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

const bare = (h) => h.replace(/^www\./, "");
const before = urls.length;
urls = [...new Set(urls)].filter((u) => {
  try {
    return bare(new URL(u).hostname) === bare(host);
  } catch {
    return false;
  }
});
if (urls.length < before) {
  console.log(`dropped ${before - urls.length} URL(s) not on ${host} (or duplicates)`);
}
if (!urls.length) {
  console.error("No URLs to submit.");
  process.exit(1);
}
console.log(`${urls.length} URL(s) for ${host}`);

const BATCH = 10000;
for (let i = 0; i < urls.length; i += BATCH) {
  const batch = urls.slice(i, i + BATCH);
  const res = await fetchRetry("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host,
      key,
      keyLocation: `https://${host}/${key}.txt`,
      urlList: batch,
    }),
  });
  const ok = res.status === 200 || res.status === 202;
  console.log(
    `batch ${Math.floor(i / BATCH) + 1} (${batch.length} URLs): HTTP ${res.status} ${ok ? "accepted" : "FAILED"}`
  );
  if (!ok) {
    const body = await res.text().catch(() => "");
    if (body) console.log(body.slice(0, 500));
    process.exitCode = 1;
  }
}
