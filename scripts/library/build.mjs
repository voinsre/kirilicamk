// Builds the kirilicamk.com font library.
//
//   node scripts/library/build.mjs            (or: npm run library)
//   node scripts/library/build.mjs --fresh    (forget cached family results and test everything again)
//   node scripts/library/build.mjs --only lora,playfair-display
//        re-test and rebuild just these families (slug, Google name, folder or "ofl/<folder>"); every other
//        family is taken from the cache; the whole catalog, report and verification are written again
//   node scripts/library/build.mjs --only lora --engine-dir path/to/engine
//        same, with another engine version (a folder holding mkfont.py and config/macedonian.json)
//   node scripts/library/build.mjs --no-verify
//   LIBRARY_WORKERS=6 (default) sets how many families are tested at once, each in its own process
//   with its own engine. Finished families are cached in scripts/library/.cache/, so an interrupted
//   run resumes. After changing a rule for every family, run with --fresh.
//
// 1. Downloads the families in families.mjs from github.com/google/fonts (skips what is already in fonts-src/google).
// 2. Checks every file with the engine (engine/mkfont.py), runs the default fix (tiers 1 and 2, never tier 3)
//    where needed, and applies the owner's library rules (see REPORT.md).
// 3. Writes public/fonts/<slug>/ (fonts, woff2 previews, licence, README, zip) and src/data/fonts.json.
// 4. Verifies the result (verify.mjs) and writes scripts/library/REPORT.md.
import { readFile, writeFile, mkdir, rm, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fork } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { zipSync } from 'fflate';
import { FAMILIES } from './families.mjs';
import { ensureFamily, DEJAVU_URL } from './lib/download.mjs';
import { loadLibraryEngine } from './lib/engine.mjs';
import { shape, deShape, gjeShape, nonStandardDefaults, BULGARIAN_PROBE_UPRIGHT, BULGARIAN_PROBE_ITALIC, clearShapeCache } from './lib/shape.mjs';
import { parseMetadata, mapCategory, licenceId, reservedNamesFromLicence, slugify } from './lib/meta.mjs';
import { describeChanges, REASON } from './lib/describe.mjs';
import { verifyCatalog } from './verify.mjs';
import { writeReport } from './report.mjs';
import { writeItalicSheet } from './sheet.mjs';

const require = createRequire(import.meta.url);
const wawoff2 = require('wawoff2');

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const SRC = path.join(ROOT, 'fonts-src', 'google');
const PUB = path.join(ROOT, 'public', 'fonts');
const DATA = path.join(ROOT, 'src', 'data', 'fonts.json');
const AUDIT = path.join(ROOT, 'scripts', 'library', 'audit.json');
const CACHE = path.join(ROOT, 'scripts', 'library', '.cache', 'families');
const NAMES = path.join(ROOT, 'scripts', 'library', 'names.json');
const SUFFIX = 'KMK'; // owner decision: "Noto Serif KMK"
const CATEGORY_WORD = { serif: 'Serif', 'sans-serif': 'Sans', monospace: 'Mono', display: 'Display', cursive: 'Script' };
const readNames = async () => (existsSync(NAMES) ? JSON.parse(await readFile(NAMES, 'utf8')) : { families: {} });
const WORKERS = Number(process.env.LIBRARY_WORKERS) || 6;
const TESTED_AT = new Date().toISOString().slice(0, 10);
const REPO = 'google/fonts';

// Upright files whose letters are joined handwriting (the engine's own test: т has three stems at
// mid height) show г п т in their handwritten shapes. Russian handwritten т looks like m, which is
// wrong for Macedonian. true = such files fail with "wrong-cursive-forms"; false = treat them as
// plain uprights (coverage only), as the owner rules say for upright files. See REPORT.md.
const STRICT_SCRIPT_FORMS = true;

const args = process.argv.slice(2);
const argValue = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
const only = argValue('--only')?.split(',').map((x) => x.trim()).filter(Boolean) ?? null;
if (argValue('--engine-dir')) process.env.LIBRARY_ENGINE_DIR = path.resolve(argValue('--engine-dir')); // inherited by workers
const doVerify = !args.includes('--no-verify');

const CYR_REQUIRED = (cfg) => cfg.letters.upper + cfg.letters.lower + cfg.letters.accented;
const isMacedonianForm = (e) => !!e && e.status === 'ok' && (e.defaultIsLocalized || /Macedonian/.test(e.default?.shape ?? ''));
const IT_LETTERS = ['г', 'п', 'т'];

/**
 * Italic д (owner decisions, 2026-12-09 evening): a cursive italic needs the g-like д (tail below the line,
 * printed or looped); a printed italic (slanted upright) needs the printed д on its foot bar; the round ∂ is
 * wrong in both. Primary signal: the engine's outline reading of the candidate file (forms.д.default.shape,
 * forms.д.wanted). Text tagged mk must show the same glyph as untagged. Geometry (lib/shape.mjs deShape) is a
 * second opinion only: a disagreement is recorded for the report, it does not decide.
 */
export const wantedDe = (cursive) => (cursive ? 'g-like' : 'printed');
const engineDeKind = (label) => (/g-like/.test(label) ? 'g-like' : /round/.test(label) ? 'round' : /printed|upright form/.test(label) ? 'printed' : 'other');
export function deInfo(candidate, rep) {
  const cursive = !!rep.verdicts.italicForms.cursiveItalic;
  const label = rep.forms['д']?.default?.shape ?? 'missing';
  const x = shape(candidate, 'х')[0].path;
  const none = shape(candidate, 'д')[0];
  const mk = shape(candidate, 'д', { language: 'mk' })[0];
  const geo = deShape(none.path, x);
  const engineKind = engineDeKind(label);
  const want = wantedDe(cursive);
  // geometry cannot tell printed feet from a g tail, so for printed italics it can only object to a round ∂
  const geoAgrees = want === 'g-like' ? (geo.kind === 'g-like') === (engineKind === 'g-like') : geo.kind.startsWith('round') === (engineKind === 'round');
  return { cursive, want, engineLabel: label, engineKind, geometry: geo, mkSame: none.path === mk.path, geoAgrees };
}
export function deFaults(candidate, rep) {
  const d = deInfo(candidate, rep);
  if (d.engineKind !== d.want) {
    return [{ code: 'no-macedonian-italic', letters: 'д', text: d.cursive ? REASON.deNotG(d.engineLabel) : REASON.dePrintedWrong(d.engineLabel) }];
  }
  if (!d.mkSame) return [{ code: 'no-macedonian-italic', letters: 'д', text: REASON.deMkDiffers }];
  return [];
}

/**
 * Italic ѓ (owner decision): in a cursive italic it is the barred г plus the font's own acute, the accent
 * above the bar and not touching it, the same untagged and tagged mk (geometry in lib/shape.mjs gjeShape).
 */
export function gjeFaults(candidate, rep) {
  if (!rep.verdicts.italicForms.cursiveItalic) return [];
  const x = shape(candidate, 'х')[0].path;
  const g = gjeShape(shape(candidate, 'г')[0].path, shape(candidate, 'ѓ')[0].path, x);
  if (!g.ok) return [{ code: 'no-macedonian-italic', letters: 'ѓ', text: REASON.gje(g.why) }];
  if (shape(candidate, 'ѓ')[0].path !== shape(candidate, 'ѓ', { language: 'mk' })[0].path) {
    return [{ code: 'no-macedonian-italic', letters: 'ѓ', text: REASON.gje('it changes when text is marked as Macedonian') }];
  }
  return [];
}

function styleMeta(rep, probe) {
  const variable = probe.axes.length > 0;
  const italic = !!rep.style.italic;
  const wght = probe.axes.find((a) => a.tag === 'wght');
  if (variable) {
    return { id: italic ? 'italic' : 'regular', label: italic ? 'Italic' : 'Regular', italic, variable,
      axes: probe.axes.map((a) => ({ tag: a.tag, min: a.min, max: a.max, default: a.default })),
      weight: wght ? wght.default : probe.weightClass };
  }
  const sub = (rep.font.subfamily || 'Regular').trim();
  return { id: slugify(sub), label: sub, italic, variable, axes: [], weight: probe.weightClass };
}

/** Public file name: Google's name without the [axes] part; a rebuilt file starts with its new family name. */
function outFileName(orig, newFamily) {
  const ext = path.extname(orig).toLowerCase();
  let base = path.basename(orig, path.extname(orig)).replace(/\[[^\]]*\]/, '-Variable');
  if (newFamily) base = base.replace(/^[^-]+/, newFamily.replace(/[^A-Za-z0-9]/g, ''));
  return base + ext;
}

/**
 * Judge one file (original or fixed) against the library rules. Returns a list of faults.
 * `bulgarian` = HarfBuzz comparison with the font's own Russian-tagged forms (shape.mjs).
 */
function faultsOf(rep, bulgarian, cfg, fam, category) {
  const faults = [];
  const italic = !!rep.style.italic;
  const missing = [...CYR_REQUIRED(cfg)].filter((c) => rep.coverage.missing.includes(c));
  if (missing.length) faults.push({ code: 'missing-letters', letters: missing.join('') });
  if (italic) {
    const cursive = rep.verdicts.italicForms.cursiveItalic;
    // Cursive italic: г п т must be the Macedonian (barred) forms. Slanted upright: none of them may be
    // a Russian italic form. д is judged by geometry in deFaults (it must be g-like).
    const wrong = IT_LETTERS.filter((c) => (cursive ? !isMacedonianForm(rep.forms[c]) : /Russian/.test(rep.forms[c]?.default?.shape ?? '')));
    if (wrong.length) faults.push({ code: 'no-macedonian-italic', letters: wrong.join('') });
    else if (fam.italicRussian) faults.push({ code: 'no-macedonian-italic', letters: fam.italicRussian });
  } else {
    let bulg = bulgarian.untagged + bulgarian.mkTagged;
    let alsoTagged = bulgarian.mkTagged.length > 0;
    if (STRICT_SCRIPT_FORMS) {
      const russianLabelled = IT_LETTERS.filter((c) => /Russian/.test(rep.forms[c]?.default?.shape ?? '')).join('');
      const mLikeTe = /m-like/.test(rep.forms['т']?.default?.shape ?? '');
      if (fam.russianScript) {
        faults.push({ code: 'wrong-cursive-forms', letters: fam.russianScript });
      } else if (mLikeTe && category === 'cursive') {
        faults.push({ code: 'wrong-cursive-forms', letters: russianLabelled });
      } else if (mLikeTe) {
        // an upright, non-script font whose т looks like m: the Bulgarian upright form
        bulg += russianLabelled;
        alsoTagged ||= !(rep.openType.locl.MKD?.substitutes?.['т']);
      }
    }
    const letters = [...new Set(bulg)].join('');
    if (letters) faults.push({ code: 'bulgarian-forms-default', letters, alsoTagged });
  }
  // the engine must agree too: a file it does not call library-eligible never ships
  if (!faults.length && !rep.library.eligible) faults.push({ code: 'other', text: rep.library.reasons.join('; ') });
  return faults;
}

function reasonText(f, { needsName } = {}) {
  switch (f.code) {
    case 'missing-letters': return needsName ? REASON.missingNeedsName(f.letters) : REASON.missing(f.letters);
    case 'no-macedonian-italic':
      if (f.text) return f.text;
      return needsName ? REASON.italicNeedsName(f.letters) : REASON.italicForms(f.letters);
    case 'bulgarian-forms-default': return REASON.bulgarian(f.letters, f.alsoTagged);
    case 'wrong-cursive-forms': return REASON.cursive(f.letters);
    case 'licence': return REASON.licence;
    default: return f.text ?? 'Did not pass the Macedonian checks';
  }
}

/**
 * Test, judge and (where allowed) rebuild one family, and write its public/fonts/<slug>/ folder.
 * Returns { font | null, failed | null, famAudit, auditStyles } (all plain JSON).
 */
async function processFamily(fam, engine) {
  const cfg = engine.config;
  const auditStyles = {};
  {
    const t0 = Date.now();
    const dl = await ensureFamily(SRC, fam.dir);
    const meta = parseMetadata(await readFile(path.join(dl.dir, 'METADATA.pb'), 'utf8'));
    const licenceText = dl.licenceFile ? await readFile(path.join(dl.dir, dl.licenceFile), 'utf8') : '';
    const category = fam.category ?? mapCategory(meta.category);
    const licence = licenceId(meta.license);
    const dejavu = fam.dir.startsWith('dejavu/');
    const sourceUrl = dejavu ? DEJAVU_URL : `https://github.com/${REPO}/tree/main/${fam.dir}`;
    const famAudit = { dir: fam.dir, name: meta.name, category, metaCategory: meta.category, categoryOverride: fam.category ?? null,
      licence: meta.license, files: dl.fontFiles, allFontFiles: dl.allFontFiles ?? dl.fontFiles, outcome: null, styles: [],
      engineVersion: engine.version, engineDir: engine.dir, testedAt: TESTED_AT };

    if (!licence) {
      famAudit.outcome = 'failed';
      return { font: null, failed: { name: meta.name, category, reasons: [REASON.licence], reasonCodes: ['licence'], sourceUrl, testedAt: TESTED_AT }, famAudit, auditStyles };
    }

    // ---- test every file -------------------------------------------------------------------
    const styles = [];
    const rfnFromLicence = reservedNamesFromLicence(licenceText);
    // reviewed verdicts for the reconstruction tier, shipped with the engine (engine/recon-verdicts.json)
    const verdictsPath = path.resolve(ROOT, engine.dir, 'recon-verdicts.json');
    const verdicts = existsSync(verdictsPath) ? JSON.parse(await readFile(verdictsPath, 'utf8')) : {};
    const v = verdicts.families?.[meta.name];
    const gjeList = verdicts.gjeBuiltByDefaultFix ?? {};
    const recon = { passes: !!v && /^pass/.test(v.verdict), verdict: v?.verdict ?? null, notes: v?.notes ?? null,
      // every list under gjeBuiltByDefaultFix names fonts whose ѓ was checked by eye (except localTestOnly)
      gjeChecked: Object.entries(gjeList).filter(([k, x]) => Array.isArray(x) && k !== 'localTestOnly').flatMap(([, x]) => x).map((n) => n.replace(/ \(.*\)$/, '')).includes(meta.name) };
    famAudit.reconVerdict = recon.verdict;
    let rfnFromNames = [];
    let copyright = '';
    const firstChecks = new Map();
    for (const file of dl.fontFiles) {
      const rep0 = engine.check(new Uint8Array(await readFile(path.join(dl.dir, file))));
      firstChecks.set(file, rep0);
      rfnFromNames = [...new Set([...rfnFromNames, ...rep0.licence.reservedFontNames])];
    }
    const reservedEarly = [...new Set([...rfnFromNames, ...rfnFromLicence])];
    const names = await readNames();
    // the family name any modified file gets; a reserved family without an assigned name uses a
    // stand-in for testing only (never published: the parent assigns a name and runs the family again)
    const assigned = names.families[meta.name]?.name ?? null;
    const familyName = reservedEarly.length ? (assigned ?? 'KMK Pending') : `${meta.name} ${SUFFIX}`;
    for (const file of dl.fontFiles) {
      const srcPath = path.join(dl.dir, file);
      const bytes = new Uint8Array(await readFile(srcPath));
      const before = firstChecks.get(file);
      const probe = engine.probe(bytes);
      const italic = !!before.style.italic;
      const bulgarian = nonStandardDefaults(bytes, italic ? BULGARIAN_PROBE_ITALIC : BULGARIAN_PROBE_UPRIGHT);
      clearShapeCache();
      rfnFromNames = [...new Set([...rfnFromNames, ...before.licence.reservedFontNames])];
      copyright ||= before.licence.copyright;
      // judge(): the library rules for one candidate file (the original or a fixed copy)
      const judge = (rep, fontBytes, log, viaReconstruct) => {
        // Bulgarian forms are judged on THIS candidate file (a fix can make the font's traditional forms the default)
        const bulgarianHere = fontBytes === bytes ? bulgarian : nonStandardDefaults(fontBytes, italic ? BULGARIAN_PROBE_ITALIC : BULGARIAN_PROBE_UPRIGHT);
        const faults = faultsOf(rep, bulgarianHere, cfg, fam, category);
        if (italic) {
          const add = (more) => { for (const f of more) if (!faults.some((g) => g.letters === f.letters && g.code === f.code)) faults.push(f); };
          add(deFaults(fontBytes, rep));
          add(gjeFaults(fontBytes, rep));
          clearShapeCache();
        }
        if (log?.experimental) faults.push({ code: 'other', text: 'The engine marked this output experimental' });
        const built = log?.reconstructed ?? [];
        if (built.length) {
          const reviewed = viaReconstruct ? recon.passes : recon.passes || recon.gjeChecked;
          if (!reviewed) faults.push({ code: 'other', text: `${built.join(', ')} would be built by the tool, and this family's result has not been reviewed yet` });
        }
        return faults;
      };
      const faultsBefore = judge(before, bytes, null, false);
      const cursiveBefore = italic && !!before.verdicts.italicForms.cursiveItalic;
      const needsFix = faultsBefore.length > 0 || before.coverage.missing.length > 0 || cursiveBefore ||
        (italic && Object.values(before.forms).some((e) => e.target)) || !!before.traditional;
      let fixed = null;
      let after = before;
      let faultsAfter = faultsBefore;
      let fixError = null;
      let reconFaults = null;
      if (needsFix) {
        const attempt = (options) => {
          const r = engine.fix(bytes, options);
          if (r.log.experimental || r.log.tiersApplied.includes(3)) throw new Error(`tier 3 ran on ${file}`);
          const a = engine.check(r.font);
          return { bytes: r.font, log: r.log, after: a, faults: judge(a, r.font, r.log, !!options.reconstruct), viaReconstruct: !!options.reconstruct };
        };
        try {
          // 1. the default fix (tiers 1 and 2); 2. only if that is not enough, and only for a family whose
          // reconstruction was reviewed as a pass, the reconstruction tier on the ORIGINAL file
          let r = attempt({ familyName });
          if ((r.faults.length || !r.after.library.eligible) && recon.passes) {
            const r4 = attempt({ reconstruct: true, familyName });
            if (!r4.faults.length && r4.after.library.eligible) r = r4;
            else reconFaults = r4.faults;
          }
          if (r.log.changedAnything) {
            fixed = { bytes: r.bytes, log: r.log, viaReconstruct: r.viaReconstruct };
            after = r.after;
            faultsAfter = r.faults;
          }
        } catch (e) {
          if (/tier 3/.test(e.message)) throw e;
          // an engine error: the file cannot be rebuilt, so it is judged as published
          fixError = String(e.message ?? e).split('\n').filter((l) => /Error/.test(l)).slice(-1)[0] ?? String(e).slice(0, 200);
          console.log(`  fix failed for ${file}: ${fixError}`);
        }
      }
      const deRecord = italic ? deInfo(fixed ? fixed.bytes : bytes, after) : null;
      clearShapeCache();
      const sm = styleMeta(before, probe);
      styles.push({ file, srcPath, bytes, before, after, fixed, needsFix: !!fixed, fixError, faultsBefore, faultsAfter, reconFaults, sm, bulgarian, deRecord });
    }
    const reserved = [...new Set([...rfnFromNames, ...rfnFromLicence])];
    famAudit.reservedFromNameTable = rfnFromNames;
    famAudit.reservedFromLicence = rfnFromLicence;

    // ---- decide per style ----------------------------------------------------------------------
    // fail: still faulty after the default fix (and after reconstruction, where reviewed).
    // must fix (faulty as published): rebuilt. A family that reserves its name is then published under
    //   "KMK <Category> <n>"; one that does not, under "<original> KMK".
    // fine as published but the fix would only improve it (Serbian-type б): rebuilt when the family reserves
    //   no name; in a reserved family only if the family is renamed anyway.
    const reservesName = reserved.length > 0;
    const familyMustChange = styles.some((s) => !s.faultsAfter.length && s.faultsBefore.length > 0);
    for (const s of styles) {
      const mustFix = s.faultsBefore.length > 0;
      if (s.faultsAfter.length) s.decision = 'fail';
      else if (mustFix) s.decision = 'rebuilt';
      else s.decision = s.needsFix && (!reservesName || familyMustChange) ? 'rebuilt' : 'as-published';
      // the report that describes the file that would ship
      const shipped = s.decision === 'as-published' ? s.before : s.after;
      s.italicKind = s.sm.italic ? (shipped.verdicts.italicForms.cursiveItalic ? 'yes' : 'not-needed') : null;
      s.be = s.sm.italic ? (shipped.italicBe.now === 'serbian-type' ? 'serbian-type' : 'standard') : null;
    }
    const offered = styles.filter((s) => s.decision === 'rebuilt' || s.decision === 'as-published');
    const anyRebuilt = offered.some((s) => s.decision === 'rebuilt');

    if (!offered.length) {
      // every style fails: describe the ORIGINAL's faults
      const codes = [];
      const reasons = [];
      const missing = new Set();
      for (const s of styles) {
        // awaiting a name: say what is wrong with the original; otherwise: what the default fix cannot cure
        const needsName = s.decision === 'awaiting-new-name';
        for (const f of needsName ? s.faultsBefore : s.faultsAfter) {
          const text = `${s.sm.label}: ${reasonText(f, { needsName })}`;
          if (!reasons.includes(text)) reasons.push(text);
          const code = f.code === 'other' ? 'other' : f.code;
          if (!codes.includes(code)) codes.push(code);
          if (f.code === 'missing-letters') for (const c of f.letters) missing.add(c);
        }
      }
      const entry = { name: meta.name, category, reasons: compactReasons(reasons), reasonCodes: codes, sourceUrl, testedAt: TESTED_AT };
      if (missing.size) entry.missingLetters = [...CYR_REQUIRED(cfg)].filter((c) => missing.has(c)).join('');
      famAudit.outcome = 'failed';
      famAudit.styles = styles.map((s) => auditStyle(s));
      console.log(`${fam.dir}: FAILED (${codes.join(', ')}) ${Date.now() - t0} ms`);
      return { font: null, failed: entry, famAudit, auditStyles };
    }

    // ---- build the offered family ----------------------------------------------------------------
    const rebuiltFamily = anyRebuilt;
    if (rebuiltFamily && reservesName && !assigned) {
      // no stable number yet: the parent assigns one (names.json) and runs this family again
      return { needsName: { original: meta.name, category, reserved }, famAudit, auditStyles };
    }
    if (rebuiltFamily && familyName === 'KMK Pending') throw new Error('stand-in name would be published');
    const name = rebuiltFamily ? familyName : meta.name;
    const slug = slugify(name);
    const outDir = path.join(PUB, slug);
    await rm(outDir, { recursive: true, force: true });
    await mkdir(outDir, { recursive: true });

    const catalogStyles = [];
    const zipFiles = {};
    const usedIds = new Set();
    for (const s of offered) {
      let bytes = s.bytes;
      let changes = [];
      let rebuilt = false;
      let reconstructedLetters = [];
      if (rebuiltFamily) {
        if (s.decision === 'rebuilt') {
          bytes = s.fixed.bytes;
          changes = describeChanges(s.fixed.log, { reconNotes: s.fixed.viaReconstruct ? recon.notes : null });
          reconstructedLetters = [...(s.fixed.log.reconstructed ?? [])];
        } else {
          // rename only, so every style of the family installs under one name
          const r = engine.fix(s.bytes, { familyName });
          if (r.log.experimental) throw new Error('tier 3 ran');
          s.fixed = { bytes: r.font, log: r.log };
          bytes = r.font;
          changes = describeChanges(r.log, { renamedOnlyFor: 'this family' });
          reconstructedLetters = [...(r.log.reconstructed ?? [])];
          const recheck = engine.check(bytes);
          if (faultsOf(recheck, nonStandardDefaults(bytes, s.sm.italic ? BULGARIAN_PROBE_ITALIC : BULGARIAN_PROBE_UPRIGHT), cfg, fam, category).length) throw new Error(`rename-only fix broke ${s.file}`);
          s.after = recheck;
        }
        rebuilt = true;
        const fam1 = s.fixed.log.output?.family ?? s.after.font.family;
        if (fam1 !== name) throw new Error(`unexpected family name ${fam1} (wanted ${name}) for ${s.file}`);
        if (fam1.includes(cfg.naming.reservedFallback)) throw new Error(`placeholder family name ${fam1} would be published`);
        // the engine keeps the old PostScript name and vendor inside name ID 3; scrub a reserved word there
        if (reserved.length) bytes = engine.cleanUniqueId(bytes, reserved);
      }
      const outName = outFileName(s.file, rebuilt ? name : null);
      await writeFile(path.join(outDir, outName), bytes);
      const woffName = outName.replace(/\.(ttf|otf)$/i, '.woff2');
      const woff = await wawoff2.compress(bytes);
      await writeFile(path.join(outDir, woffName), woff);
      zipFiles[outName] = bytes;
      let id = s.sm.id;
      for (let i = 2; usedIds.has(id); i++) id = `${s.sm.id}-${i}`;
      usedIds.add(id);
      const style = {
        id, label: s.sm.label, italic: s.sm.italic, variable: s.sm.variable, axes: s.sm.axes, weight: s.sm.weight,
        file: `/fonts/${slug}/${outName}`, webFile: `/fonts/${slug}/${woffName}`, cssFamily: `kmk-${slug}-${id}`,
        bytes: bytes.length, rebuilt, changes, reconstructedLetters,
        macedonianItalic: s.italicKind, italicBe: s.be,
      };
      catalogStyles.push(style);
      auditStyles[style.file] = { source: path.relative(ROOT, s.srcPath).replace(/\\/g, '/'), rebuilt, italicKind: s.italicKind,
        remaps: (s.fixed?.log.actions ?? []).filter((a) => a.type === 'cmap-remap').map((a) => ({ char: a.char, source: a.source })) };
    }
    catalogStyles.sort((a, b) => Number(a.italic) - Number(b.italic) || a.weight - b.weight);

    const excludedStyles = [];
    for (const s of styles.filter((x) => !offered.includes(x))) {
      if (s.decision === 'awaiting-new-name') {
        excludedStyles.push({ label: s.sm.label, reason: REASON.awaitingName, reasonCode: 'awaiting-new-name' });
        continue;
      }
      const f = s.faultsAfter[0];
      const code = ['no-macedonian-italic', 'missing-letters'].includes(f.code) ? f.code : 'other';
      excludedStyles.push({ label: s.sm.label, reason: s.faultsAfter.map((x) => reasonText(x)).join('. '), reasonCode: code });
    }
    const skipped = (dl.allFontFiles ?? []).filter((f) => !dl.fontFiles.includes(f));
    if (skipped.length) {
      const labels = skipped.map((f) => path.basename(f, path.extname(f)).split('-').slice(1).join(' ').replace(/([a-z])([A-Z])/g, '$1 $2')).filter(Boolean);
      excludedStyles.push({ label: labels.join(', ') || `${skipped.length} more styles`,
        reason: 'Not included yet: for families published as separate weight files the library offers Regular, Bold, Italic and Bold Italic.',
        reasonCode: 'other' });
    }

    // licence, README, zip
    const licName = dl.licenceFile ?? 'OFL.txt';
    await writeFile(path.join(outDir, licName), licenceText);
    const readme = makeReadme({ name, meta, licence, licName, sourceUrl, copyright, reserved, catalogStyles, excludedStyles, rebuiltFamily, reservesName });
    await writeFile(path.join(outDir, 'README.txt'), readme);
    zipFiles[licName] = new TextEncoder().encode(licenceText);
    zipFiles['README.txt'] = new TextEncoder().encode(readme);
    const zipped = zipSync(Object.fromEntries(Object.entries(zipFiles).map(([k, v]) => [`${slug}/${k}`, [v, { level: 9 }]])));
    await writeFile(path.join(outDir, `${slug}.zip`), zipped);

    const italics = catalogStyles.filter((s) => s.italic);
    const weightsSet = new Set(catalogStyles.map((s) => s.weight));
    const entry = {
      slug, name, originalName: meta.name, category,
      status: catalogStyles.some((s) => s.rebuilt) ? 'rebuilt-mk' : 'as-published',
      licence, licenceFile: `/fonts/${slug}/${licName}`,
      copyright, reservedFontNames: reserved,
      source: { repo: dejavu ? 'dejavu-fonts/dejavu-fonts' : REPO, path: fam.dir, url: sourceUrl },
      weights: catalogStyles.some((s) => s.variable) ? 'variable' : weightsSet.size > 1 ? 'multiple' : 'single',
      hasItalic: italics.length > 0,
      hasMacedonianItalic: italics.some((s) => s.macedonianItalic === 'yes'),
      italicBe: italics.length ? (italics.some((s) => s.italicBe === 'serbian-type') && italics.every((s) => s.italicBe === 'serbian-type') ? 'serbian-type' : 'standard') : null,
      styles: catalogStyles,
      excludedStyles,
      zipFile: `/fonts/${slug}/${slug}.zip`,
      testedAt: TESTED_AT,
    };
    famAudit.outcome = entry.status;
    famAudit.slug = slug;
    famAudit.styles = styles.map((s) => auditStyle(s));
    console.log(`${fam.dir}: ${entry.status} as "${name}" (${catalogStyles.length} offered, ${excludedStyles.length} excluded) ${Date.now() - t0} ms`);
    return { font: entry, failed: null, famAudit, auditStyles };
  }
}

// ---- parallel run --------------------------------------------------------------------------------
// The parent forks WORKERS copies of this script (`--worker`), each with its own Pyodide engine, and
// hands them one family at a time. Each finished family is cached in .cache/families/<folder>.json,
// so an interrupted run resumes where it stopped (`--fresh` clears the cache and redoes everything).

async function workerMain() {
  const engine = await loadLibraryEngine({ engineDir: process.env.LIBRARY_ENGINE_DIR });
  process.on('message', async (msg) => {
    try {
      if (msg.task === 'family') {
        const fam = FAMILIES.find((f) => f.dir === msg.dir);
        const result = await processFamily(fam, engine);
        if (result.needsName) {
          process.send({ done: true, dir: msg.dir, needsName: result.needsName });
        } else {
          await writeFile(cacheFile(fam.dir), JSON.stringify(result));
          process.send({ done: true, dir: msg.dir });
        }
      } else if (msg.task === 'verify') {
        const r = await verifyCatalog({ root: ROOT, engine, slugs: new Set(msg.slugs), global: false });
        process.send({ done: true, verify: r });
      } else if (msg.task === 'exit') {
        process.exit(0);
      }
    } catch (e) {
      process.send({ done: true, dir: msg.dir, error: String(e.stack ?? e).slice(0, 3000) });
    }
  });
  process.send({ ready: true });
}

const cacheFile = (dir) => path.join(CACHE, path.basename(dir) + '.json');

async function cachedResult(dir) {
  if (!existsSync(cacheFile(dir))) return null;
  const r = JSON.parse(await readFile(cacheFile(dir), 'utf8'));
  // an offered family is only reusable if its public files are still there
  if (r.font && !r.font.styles.every((s) => existsSync(path.join(ROOT, 'public', ...s.file.split('/').filter(Boolean))))) return null;
  return r;
}

async function startPool(n) {
  const workers = await Promise.all(Array.from({ length: n }, () => new Promise((resolve, reject) => {
    const child = fork(fileURLToPath(import.meta.url), ['--worker'], { stdio: 'inherit' });
    child.once('message', (m) => (m.ready ? resolve(child) : reject(new Error('worker did not start'))));
    child.once('error', reject);
  })));
  // run tasks on whichever worker is free
  async function run(tasks, onResult) {
    const queue = [...tasks];
    await Promise.all(workers.map(async (w) => {
      while (queue.length) {
        const task = queue.shift();
        const res = await new Promise((resolve) => {
          const onMsg = (m) => { if (m.done) { w.off('message', onMsg); resolve(m); } };
          w.on('message', onMsg);
          w.send(task);
        });
        await onResult(task, res);
      }
    }));
  }
  return { run, close: () => workers.forEach((w) => w.send({ task: 'exit' })) };
}

async function main() {
  const t0 = Date.now();
  if (args.includes('--fresh')) await rm(CACHE, { recursive: true, force: true });
  await mkdir(CACHE, { recursive: true });
  await mkdir(PUB, { recursive: true });
  const families = FAMILIES;

  // downloads first, in this process (already-present families are skipped)
  let downloadedBytes = 0;
  for (const fam of families) downloadedBytes += (await ensureFamily(SRC, fam.dir)).downloaded;

  // --only: these families are tested again; the rest come from the cache
  const redo = new Set();
  if (only) {
    for (const want of only) {
      const w = want.toLowerCase();
      const hits = [];
      for (const f of families) {
        const meta = parseMetadata(await readFile(path.join(SRC, path.basename(f.dir), 'METADATA.pb'), 'utf8'));
        const keys = [f.dir, path.basename(f.dir), slugify(meta.name), slugify(meta.name + ' MK'), meta.name.toLowerCase()];
        if (keys.includes(w)) hits.push(f.dir);
      }
      if (!hits.length) throw new Error(`--only: no family matches "${want}"`);
      hits.forEach((d) => redo.add(d));
    }
    console.log(`re-testing: ${[...redo].join(', ')}${process.env.LIBRARY_ENGINE_DIR ? ` with the engine in ${process.env.LIBRARY_ENGINE_DIR}` : ''}`);
  }
  const results = new Map();
  for (const fam of families) {
    if (redo.has(fam.dir)) continue;
    const r = await cachedResult(fam.dir);
    if (r) results.set(fam.dir, r);
  }
  // biggest families first, so the slow ones do not start last
  const famBytes = async (f) => {
    const dir = path.join(SRC, path.basename(f.dir));
    const info = JSON.parse(await readFile(path.join(dir, '.complete'), 'utf8'));
    let n = 0;
    for (const file of info.fontFiles) n += (await readFile(path.join(dir, file))).length;
    return n;
  };
  const todo = families.filter((f) => !results.has(f.dir));
  const sizes = new Map(await Promise.all(todo.map(async (f) => [f.dir, await famBytes(f)])));
  todo.sort((a, b) => sizes.get(b.dir) - sizes.get(a.dir));
  console.log(`${families.length} families: ${results.size} cached, ${todo.length} to test with ${WORKERS} workers`);
  const pool = await startPool(Math.max(1, Math.min(WORKERS, Math.max(todo.length, 1))));
  const errors = [];
  try {
    const wantNames = [];
    const onResult = async (task, res) => {
      if (res.error) errors.push(`${task.dir}: ${res.error}`);
      else if (res.needsName) wantNames.push({ dir: task.dir, ...res.needsName });
      else results.set(task.dir, JSON.parse(await readFile(cacheFile(task.dir), 'utf8')));
    };
    await pool.run(todo.map((f) => ({ task: 'family', dir: f.dir })), onResult);
    if (errors.length) throw new Error('family runs failed:\n' + errors.join('\n'));
    if (wantNames.length) {
      // owner decision: "KMK <Category> <n>"; numbers are stable (names.json is kept with the code): new families
      // get the next free number in their category, first come in alphabetical order of the original name
      const names = await readNames();
      for (const w of wantNames.sort((a, b) => a.original.localeCompare(b.original, 'en'))) {
        if (names.families[w.original]) continue;
        const word = CATEGORY_WORD[w.category];
        const used = Object.values(names.families).filter((x) => x.name.startsWith(`KMK ${word} `)).map((x) => Number(x.name.split(' ').pop()));
        const n = (used.length ? Math.max(...used) : 0) + 1;
        const newName = `KMK ${word} ${n}`;
        if (w.reserved.some((r) => newName.toLowerCase().includes(r.toLowerCase()))) throw new Error(`${newName} contains a reserved name of ${w.original}`);
        names.families[w.original] = { name: newName, slug: slugify(newName), category: w.category, reservedFontNames: w.reserved, assigned: TESTED_AT };
        console.log(`name assigned: ${w.original} -> ${newName}`);
      }
      names._about = 'Stable public names for modified fonts whose originals reserve their name (owner decision, 2026-12-09: "KMK <Category> <n>"). Never renumber: a new family gets the next free number in its category.';
      await writeFile(NAMES, JSON.stringify(names, null, 2) + '\n');
      await pool.run(wantNames.map((w) => ({ task: 'family', dir: w.dir })), async (task, res) => {
        if (res.error || res.needsName) errors.push(`${task.dir}: ${res.error ?? 'still has no name'}`);
        else results.set(task.dir, JSON.parse(await readFile(cacheFile(task.dir), 'utf8')));
      });
      if (errors.length) throw new Error('family runs failed:\n' + errors.join('\n'));
    }

    const fonts = [];
    const failed = [];
    const audit = { generatedAt: new Date().toISOString(), styles: {}, families: [] };
    for (const fam of families) {
      const r = results.get(fam.dir);
      if (r.font) fonts.push(r.font);
      if (r.failed) failed.push(r.failed);
      audit.families.push(r.famAudit);
      Object.assign(audit.styles, r.auditStyles);
    }
    const CAT_ORDER = ['serif', 'sans-serif', 'monospace', 'display', 'cursive'];
    const byCat = (a, b) => CAT_ORDER.indexOf(a.category) - CAT_ORDER.indexOf(b.category) || a.name.localeCompare(b.name, 'en');
    fonts.sort(byCat);
    failed.sort(byCat);
    const catalog = { generatedAt: new Date().toISOString(), fonts, failed };
    const previous = existsSync(DATA) ? JSON.parse(await readFile(DATA, 'utf8')) : null;
    await writeFile(DATA, JSON.stringify(catalog, null, 2) + '\n');
    await writeFile(AUDIT, JSON.stringify(audit, null, 2) + '\n');
    // the catalog is written: drop anything in public/fonts it does not use (old slugs, the _sample folder)
    const keep = new Set(fonts.map((f) => f.slug));
    for (const e of await readdir(PUB)) if (!keep.has(e)) await rm(path.join(PUB, e), { recursive: true, force: true });
    console.log(`wrote ${fonts.length} fonts and ${failed.length} failed to src/data/fonts.json (downloaded ${(downloadedBytes / 1048576).toFixed(1)} MB this run) after ${((Date.now() - t0) / 1000).toFixed(0)} s`);

    let verification = null;
    if (doVerify) {
      // per-font checks in parallel, catalog-wide checks once
      const parts = [];
      await pool.run(fonts.map((f) => ({ task: 'verify', slugs: [f.slug] })), async (task, res) => {
        if (res.error) throw new Error(`verify ${task.slugs}: ${res.error}`);
        parts.push(res.verify);
      });
      const global = await verifyCatalog({ root: ROOT, engine: null, slugs: new Set(), global: true });
      verification = {
        checks: global.checks + parts.reduce((n, p) => n + p.checks, 0),
        failures: [...global.failures, ...parts.flatMap((p) => p.failures)],
        italicChecks: parts.flatMap((p) => p.italicChecks),
        deChecks: parts.flatMap((p) => p.deChecks),
        deDisagreements: parts.flatMap((p) => p.deDisagreements),
        gjeChecks: parts.flatMap((p) => p.gjeChecks),
        italicStyles: { yes: parts.reduce((n, p) => n + p.italicStyles.yes, 0), notNeeded: parts.reduce((n, p) => n + p.italicStyles.notNeeded, 0) },
        uprightStyles: parts.reduce((n, p) => n + p.uprightStyles, 0),
        publicFontsBytes: global.publicFontsBytes,
      };
      console.log(`verify: ${verification.checks} checks, ${verification.failures.length} failures`);
      for (const f of verification.failures.slice(0, 50)) console.log('  FAIL', f);
    }
    const sheet = await writeItalicSheet(ROOT).catch((e) => ({ error: String(e.message ?? e) }));
    console.log('italic sheet:', JSON.stringify(sheet));
    await writeReport({ root: ROOT, catalog, audit, verification, strictScript: STRICT_SCRIPT_FORMS, sheet, previous });
    console.log(`done in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    if (verification?.failures.length) process.exitCode = 1;
  } finally {
    pool.close();
  }
}

function compactReasons(reasons) {
  // "Regular: X" and "Bold: X" -> "Regular, Bold: X"
  const byText = new Map();
  for (const r of reasons) {
    const i = r.indexOf(': ');
    const label = r.slice(0, i);
    const text = r.slice(i + 2);
    if (!byText.has(text)) byText.set(text, []);
    byText.get(text).push(label);
  }
  return [...byText].map(([text, labels]) => `${labels.join(', ')}: ${text}`);
}

function auditStyle(s) {
  return {
    file: s.file, label: s.sm.label, italic: s.sm.italic, decision: s.decision, fixError: s.fixError, de: s.deRecord,
    viaReconstruct: !!s.fixed?.viaReconstruct, reconstructed: s.fixed?.log.reconstructed ?? [], reconFaults: s.reconFaults,
    warnings: s.fixed?.log.warnings ?? [],
    faultsBefore: s.faultsBefore, faultsAfter: s.faultsAfter,
    italicBe: s.be, macedonianItalic: s.italicKind,
    actions: (s.fixed?.log.actions ?? []).filter((a) => !['rename', 'drop-table'].includes(a.type)).map((a) => `${a.type}${a.char ? ' ' + a.char : ''}${a.source ? ' (' + a.source + ')' : ''}`),
    warnings: s.fixed?.log.warnings ?? [],
  };
}

function makeReadme({ name, meta, licence, licName, sourceUrl, copyright, reserved, catalogStyles, excludedStyles, rebuiltFamily, reservesName }) {
  const L = [];
  L.push(name, '='.repeat(name.length), '');
  L.push(`Macedonian Cyrillic font from kirilicamk.com, tested ${TESTED_AT}.`, '');
  L.push(`Original font: ${meta.name}${meta.designer ? ` by ${meta.designer}` : ''}`);
  L.push(`Source: ${sourceUrl} (${sourceUrl === DEJAVU_URL ? 'DejaVu fonts project' : 'Google Fonts repository'})`);
  L.push(`Licence: ${{ 'OFL-1.1': 'SIL Open Font License 1.1', 'Apache-2.0': 'Apache License 2.0', 'Bitstream-Vera': 'Bitstream Vera licence (DejaVu changes are in the public domain)' }[licence]}, see ${licName}`);
  if (copyright) L.push(`Copyright: ${copyright}`);
  if (reserved.length) L.push(`Reserved Font Names: ${reserved.join(', ')}`);
  L.push('');
  if (rebuiltFamily) {
    L.push(`This is a modified version of ${meta.name}, made so that Macedonian text shows the right letter forms`);
    L.push('in every app, with no language setting. It is published under the same licence as the original.');
    L.push(`It is not the original ${meta.name} and is not supported by its authors.`);
    if (reservesName) L.push(`It is based on ${meta.name}. The original reserves its name, so this modified version has a name of its own.`);
  } else {
    L.push(`These are the original ${meta.name} files, unchanged. They passed the Macedonian checks as published.`);
  }
  L.push('', 'Files:');
  for (const s of catalogStyles) {
    L.push(`- ${path.basename(s.file)} (${s.label}${s.variable ? ', variable' : ''}): ${s.rebuilt ? 'modified' : 'unchanged original'}`);
    for (const c of s.changes) L.push(`    ${c}`);
  }
  if (excludedStyles.length) {
    L.push('', 'Not included:');
    for (const e of excludedStyles) L.push(`- ${e.label}: ${e.reason}`);
  }
  L.push('');
  return L.join('\n');
}

if (args.includes('--worker')) await workerMain();
else await main();
