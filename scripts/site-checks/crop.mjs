// Crops a region of a screenshot for a closer look: node scripts/site-checks/crop.mjs in.png out.png x y w h
import puppeteer from 'puppeteer-core';
import { readFileSync } from 'node:fs';
const [inp, out, x, y, w, h] = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
const p = await b.newPage();
await p.setViewport({ width: +w, height: +h });
await p.setContent(`<body style="margin:0;overflow:hidden"><img src="data:image/png;base64,${readFileSync(inp).toString('base64')}" style="position:absolute;left:-${x}px;top:-${y}px"></body>`);
await p.screenshot({ path: out });
await b.close();
