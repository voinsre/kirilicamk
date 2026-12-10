// Verifies the built library against src/data/fonts.json.
//   node scripts/library/verify.mjs      (also run at the end of build.mjs)
//
// Every file exists and has the size the catalog says; every font loads in HarfBuzz and has all
// 31 Macedonian letters (upper and lower) plus ѐ ѝ; every woff2 decompresses and has the same
// letters; unchanged files are byte-identical to the download; rebuilt files carry no Reserved
// Font Name in their naming records; every offered italic shows Macedonian г д п т with no
// language tag (equal to the original's own Macedonian/Serbian output, also at the wght extremes);
// offered uprights show no Bulgarian forms; every zip holds the family's files, licence and README.
import { readFile, readdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { unzipSync } from 'fflate';
import { shape, bbox, deShape, gjeShape, unicodes, nonStandardDefaults, BULGARIAN_PROBE_UPRIGHT, clearShapeCache } from './lib/shape.mjs';

const require = createRequire(import.meta.url);
const wawoff2 = require('wawoff2');

const NAME_IDS = [1, 2, 3, 4, 6, 16, 17, 18, 21, 25];
const ITALIC_TEST = 'бгдпт ѓќѕљњџј';


/**
 * The same drawing, allowing the whole glyph to sit up to 2 font units left or right. Saving a font
 * recalculates each glyph's left edge; where the original's stored edge was off by a unit (DejaVu
 * Serif Bold Italic), the unchanged glyph lands one unit over, which is 1/2048 of the type size.
 */
function sameOutline(a, b) {
  if (a === b) return true;
  const shapeOf = (d) => d.replace(/-?\d+(\.\d+)?/g, '#');
  if (shapeOf(a) !== shapeOf(b)) return false;
  const na = a.match(/-?\d+(\.\d+)?/g).map(Number), nb = b.match(/-?\d+(\.\d+)?/g).map(Number);
  const dx = na[0] - nb[0];
  if (Math.abs(dx) > 2) return false;
  // coordinates come in x,y pairs: every x moves by the same amount, no y moves
  return na.every((v, i) => (i % 2 === 0 ? v - nb[i] === dx : v === nb[i]));
}

export async function dirSize(dir) {
  let total = 0;
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    total += e.isDirectory() ? await dirSize(p) : (await stat(p)).size;
  }
  return total;
}

/**
 * slugs: only run the per-font checks for these families (default: all).
 * global: run the catalog-wide checks (unique slugs and CSS names, failed entries, folder size). Default true.
 * build.mjs runs the per-font part in parallel workers and the global part once.
 */
export async function verifyCatalog({ root, engine, slugs = null, global = true }) {
  const catalog = JSON.parse(await readFile(path.join(root, 'src', 'data', 'fonts.json'), 'utf8'));
  const audit = JSON.parse(await readFile(path.join(root, 'scripts', 'library', 'audit.json'), 'utf8'));
  const cfg = engine?.config ?? JSON.parse(await readFile(path.join(root, 'engine', 'config', 'macedonian.json'), 'utf8'));
  const required = [...(cfg.letters.upper + cfg.letters.lower + cfg.letters.accented)];
  const failures = [];
  let checks = 0;
  const ok = (cond, msg) => {
    checks++;
    if (!cond) failures.push(msg);
    return !!cond;
  };
  const pub = (url) => path.join(root, 'public', ...url.split('/').filter(Boolean));
  const isMk = (e) => !!e && e.status === 'ok' && (e.defaultIsLocalized || /Macedonian/.test(e.default?.shape ?? ''));

  const seenSlugs = new Set();
  const css = new Set();
  const italicChecks = [];
  const italicStyles = { yes: 0, notNeeded: 0 };
  let uprightStyles = 0;
  const deChecks = [];
  const deDisagreements = [];
  const gjeChecks = [];
  if (global) {
    for (const font of catalog.fonts) {
      ok(!seenSlugs.has(font.slug) && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(font.slug), `${font.slug}: slug unique and lowercase ASCII`);
      seenSlugs.add(font.slug);
      for (const s of font.styles) {
        ok(!css.has(s.cssFamily) && s.cssFamily.startsWith('kmk-'), `${font.slug}/${s.id}: cssFamily unique with kmk- prefix`);
        css.add(s.cssFamily);
      }
    }
  }
  for (const font of catalog.fonts) {
    if (slugs && !slugs.has(font.slug)) continue;
    ok(existsSync(pub(font.licenceFile)), `${font.slug}: licence file exists`);
    ok(font.styles.length > 0, `${font.slug}: has styles`);
    const ids = new Set(font.styles.map((s) => s.id));
    ok(ids.size === font.styles.length, `${font.slug}: style ids unique`);
    // zip
    if (ok(existsSync(pub(font.zipFile)), `${font.slug}: zip exists`)) {
      const entries = Object.keys(unzipSync(new Uint8Array(await readFile(pub(font.zipFile)))));
      for (const s of font.styles) ok(entries.includes(`${font.slug}/${path.basename(s.file)}`), `${font.slug}: zip holds ${path.basename(s.file)}`);
      ok(entries.includes(`${font.slug}/${path.basename(font.licenceFile)}`), `${font.slug}: zip holds the licence`);
      ok(entries.includes(`${font.slug}/README.txt`), `${font.slug}: zip holds README.txt`);
    }
    for (const s of font.styles) {
      const tag = `${font.slug}/${s.id}`;
      if (!ok(existsSync(pub(s.file)), `${tag}: file exists`)) continue;
      const bytes = new Uint8Array(await readFile(pub(s.file)));
      ok(bytes.length === s.bytes, `${tag}: size matches catalog`);
      const a = audit.styles[s.file];
      ok(!!a, `${tag}: audit record present`);
      // loads in HarfBuzz, full coverage
      let cps;
      try {
        cps = unicodes(bytes);
        // a letter may shape to base + mark when the font's own ccmp decomposes it (Playpen Sans does);
        // what matters is that nothing falls back to the missing-glyph box
        const run = shape(bytes, 'Македонија Ѓорѓи Ќоса Ѕвезда Љубов Њива Џеб ѐ ѝ');
        ok(run.every((g) => g.ch === ' ' || (g.n >= 1 && !g.notdef)), `${tag}: shapes Macedonian text with no missing glyph`);
      } catch (e) {
        ok(false, `${tag}: loads in HarfBuzz (${e.message})`);
        continue;
      }
      const missing = required.filter((c) => !cps.has(c.codePointAt(0)));
      ok(missing.length === 0, `${tag}: cmap has all required letters (missing ${missing.join('')})`);
      // woff2: decompress and run every form check below on it too (it is what the site previews load)
      let web = null;
      if (ok(existsSync(pub(s.webFile)) && s.webFile.endsWith('.woff2'), `${tag}: woff2 exists`)) {
        try {
          web = new Uint8Array(await wawoff2.decompress(new Uint8Array(await readFile(pub(s.webFile)))));
          const cps2 = unicodes(web);
          ok(cps2.size === cps.size && [...cps].every((c) => cps2.has(c)), `${tag}: woff2 decompresses to the same character set`);
        } catch (e) {
          ok(false, `${tag}: woff2 decompresses (${e.message})`);
        }
      }
      const shipped = [['ttf', bytes], ...(web ? [['woff2', web]] : [])];
      // unchanged files are the download, rebuilt files carry no reserved name
      if (a) {
        const orig = new Uint8Array(await readFile(path.join(root, a.source)));
        if (!s.rebuilt) {
          ok(Buffer.compare(Buffer.from(orig), Buffer.from(bytes)) === 0, `${tag}: unchanged file is byte-identical to the download`);
        } else {
          const probe = engine.probe(bytes);
          const naming = probe.names.filter((n) => NAME_IDS.includes(n.id));
          const bad = naming.filter((n) => font.reservedFontNames.some((r) => n.text.toLowerCase().includes(r.toLowerCase())));
          ok(bad.length === 0, `${tag}: no Reserved Font Name in naming records (${bad.map((n) => n.id + ':' + n.text).join('; ')})`);
          ok(!naming.some((n) => /MK Font [0-9A-F]{4}|KMK Pending/.test(n.text)), `${tag}: no placeholder family name`);
          ok(font.reservedFontNames.length === 0 || /^KMK (Serif|Sans|Mono|Display|Script) \d+$/.test(font.name), `${tag}: a family that reserves its name is published as KMK <Category> <n>`);
          const fam = (naming.find((n) => n.id === 16) ?? naming.find((n) => n.id === 1))?.text;
          ok(fam === font.name, `${tag}: family name in the file is "${font.name}" (found "${fam}")`);
        }
        // italic forms, checked on the shipped .ttf AND the decompressed .woff2
        if (s.italic) {
          ok(s.macedonianItalic === 'yes' || s.macedonianItalic === 'not-needed', `${tag}: italic has macedonianItalic set`);
          ok(Array.isArray(s.reconstructedLetters) && (s.rebuilt || s.reconstructedLetters.length === 0), `${tag}: reconstructedLetters set (empty for unchanged files)`);
          const wght = s.axes.find((x) => x.tag === 'wght');
          const instances = [undefined, ...(wght ? [{ wght: wght.min }, { wght: wght.max }] : [])];
          const deRow = { style: tag, kind: s.macedonianItalic, results: [] };
          for (const [kind, fb] of shipped) {
            const rep = engine.check(fb);
            if (s.macedonianItalic === 'yes') {
              ok(['г', 'п', 'т'].every((c) => isMk(rep.forms[c])), `${tag} ${kind}: engine sees Macedonian г п т as the default`);
            } else {
              // slanted upright: the engine's stem test must see no cursive structure and no Russian italic г п т
              ok(rep.verdicts.italicForms.cursiveItalic === false, `${tag} ${kind}: italic keeps upright letter structure (stem test)`);
              ok(['г', 'п', 'т'].every((c) => !/Russian/.test(rep.forms[c]?.default?.shape ?? '')), `${tag} ${kind}: no Russian italic г п т`);
            }
            for (const v of instances) {
              const at = `${kind}${v ? ` @wght ${v.wght}` : ''}`;
              const F0 = shape(fb, ITALIC_TEST, { variations: v });
              const Fmk = shape(fb, ITALIC_TEST, { variations: v, language: 'mk' });
              const Omk = shape(orig, ITALIC_TEST, { variations: v, language: 'mk' });
              const Osr = shape(orig, ITALIC_TEST, { variations: v, language: 'sr' });
              const xh = bbox(shape(fb, 'х', { variations: v })[0].path).yMax;
              if (s.macedonianItalic === 'yes') {
                for (const ch of 'гпт') {
                  const i = [...ITALIC_TEST].indexOf(ch);
                  // a letter the tool built has no counterpart in the original; the outline and engine tests judge it
                  if (!s.reconstructedLetters.includes(ch)) ok(sameOutline(F0[i].path, Omk[i].path) || sameOutline(F0[i].path, Osr[i].path), `${tag}: untagged ${ch} equals the original's own Macedonian/Serbian form (${at})`);
                  ok(F0[i].path === Fmk[i].path, `${tag}: ${ch} tagged mk equals untagged (${at})`);
                  // independent outline test: г п т carry a bar above the x-height
                  const b = bbox(F0[i].path);
                  ok(b.yMax > 1.12 * xh, `${tag}: untagged ${ch} has the barred Macedonian outline (${at}: top ${b.yMax}, x-height ${xh})`);
                }
              }
              // д (owner decisions, 2026-12-09 evening): cursive italic = g-like д, printed italic = printed д on
              // its foot bar; the round ∂ is wrong in both. Primary: the engine's outline reading of THIS shipped
              // file (default instance). Tagged mk must equal untagged at every instance. Geometry is a second
              // opinion; a disagreement is recorded, not decided.
              const di = [...ITALIC_TEST].indexOf('д');
              const want = s.macedonianItalic === 'yes' ? 'g-like' : 'printed';
              const label = rep.forms['д']?.default?.shape ?? 'missing';
              const engineKind = /g-like/.test(label) ? 'g-like' : /round/.test(label) ? 'round' : /printed|upright form/.test(label) ? 'printed' : 'other';
              const geo = deShape(F0[di].path, shape(fb, 'х', { variations: v })[0].path);
              const mkSame = F0[di].path === Fmk[di].path;
              if (!v) ok(engineKind === want, `${tag} ${kind}: engine reads д as ${want} (it says: ${label})`);
              ok(mkSame, `${tag}: д tagged mk equals untagged (${at})`);
              const geoAgrees = want === 'g-like' ? geo.kind === 'g-like' : !geo.kind.startsWith('round');
              if (!geoAgrees) deDisagreements.push(`${tag} (${at}): engine "${label}", geometry "${geo.kind}" (top ${geo.top}, bottom ${geo.bottom}, x-height ${geo.xHeight})`);
              deRow.results.push(`${at}: ${engineKind === want && mkSame ? 'ok' : 'FAIL'}, engine ${engineKind}, geometry ${geo.kind}, mk ${mkSame ? 'same' : 'DIFFERENT'}`);
              // ѓ (owner decision): cursive italics show the barred г plus the acute above the bar, not touching it
              if (s.macedonianItalic === 'yes') {
                const ge = shape(fb, 'г', { variations: v })[0].path;
                const gje = shape(fb, 'ѓ', { variations: v })[0].path;
                const gjeMk = shape(fb, 'ѓ', { variations: v, language: 'mk' })[0].path;
                const g = gjeShape(ge, gje, shape(fb, 'х', { variations: v })[0].path);
                ok(g.ok, `${tag}: ѓ is the barred г with the accent above the bar (${at}: ${g.why ?? 'ok'}, gap ${g.gap})`);
                ok(gje === gjeMk, `${tag}: ѓ tagged mk equals untagged (${at})`);
                gjeChecks.push(`${tag} (${at}): ${g.ok && gje === gjeMk ? 'ok' : 'FAIL'}, accent gap ${g.gap} units above the bar`);
              }
              ok(F0.every((g) => g.ch === ' ' || (g.n >= 1 && !g.notdef)), `${tag}: italic test string shapes with no missing glyph (${at})`);
              italicChecks.push(`${tag} ${at}`);
            }
          }
          deChecks.push(deRow);
          if (s.macedonianItalic === 'yes') italicStyles.yes++;
          else italicStyles.notNeeded++;
        } else {
          ok(s.macedonianItalic === null && s.italicBe === null, `${tag}: upright has null italic fields`);
          for (const [kind, fb] of shipped) {
            const b = nonStandardDefaults(fb, BULGARIAN_PROBE_UPRIGHT);
            ok(!b.untagged && !b.mkTagged, `${tag} ${kind}: no Bulgarian default forms (${b.untagged}/${b.mkTagged})`);
            const rep = engine.check(fb);
            ok(!/m-like/.test(rep.forms['т']?.default?.shape ?? ''), `${tag} ${kind}: upright т is not drawn like m`);
          }
          uprightStyles++;
        }
      }
      clearShapeCache();
    }
  }
  if (global) {
    for (const f of catalog.failed) {
      ok(f.reasons.length > 0 && f.reasonCodes.length > 0 && /^\d{4}-\d\d-\d\d$/.test(f.testedAt), `failed ${f.name}: has reasons, codes and a test date`);
    }
  }
  const size = global ? await dirSize(path.join(root, 'public', 'fonts')) : 0;
  return { checks, failures, italicChecks, deChecks, deDisagreements, gjeChecks, italicStyles, uprightStyles, publicFontsBytes: size };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { loadLibraryEngine } = await import('./lib/engine.mjs');
  const root = fileURLToPath(new URL('../../', import.meta.url));
  const r = await verifyCatalog({ root, engine: await loadLibraryEngine() });
  console.log(`${r.checks} checks, ${r.failures.length} failures, ${r.italicChecks.length} italic instances shaped, public/fonts = ${(r.publicFontsBytes / 1048576).toFixed(1)} MB`);
  for (const f of r.failures) console.log('FAIL', f);
  if (r.failures.length) process.exitCode = 1;
}
