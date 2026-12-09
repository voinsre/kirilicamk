// Writes scripts/library/REPORT.md from the catalog, the audit trail and the verification result.
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import fs from 'node:fs';
import { dirSize } from './verify.mjs';

const mb = (n) => `${(n / 1048576).toFixed(1)} MB`;
const esc = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');

export async function writeReport({ root, catalog, audit, verification, strictScript, sheet, previous }) {
  const L = [];
  const fonts = catalog.fonts;
  const failed = catalog.failed;
  const published = fonts.filter((f) => f.status === 'as-published');
  const rebuilt = fonts.filter((f) => f.status === 'rebuilt-mk');
  const isPartial = (f) => f.excludedStyles.some((e) => !e.reason.startsWith('Not included yet'));
  const partly = fonts.filter(isPartial);
  const srcBytes = await dirSize(path.join(root, 'fonts-src', 'google'));
  const pubBytes = verification?.publicFontsBytes ?? (await dirSize(path.join(root, 'public', 'fonts')));
  const cats = ['serif', 'sans-serif', 'monospace', 'display', 'cursive'];

  L.push('# Font library build report', '');
  L.push(`Generated ${catalog.generatedAt} by \`node scripts/library/build.mjs\` (\`npm run library\`). Test date on every entry: ${fonts[0]?.testedAt ?? failed[0]?.testedAt}.`, '');
  L.push('## Totals', '');
  L.push(`| | Count |`, `|---|---|`);
  L.push(`| Families downloaded and tested | ${audit.families.length} (${mb(srcBytes)} in \`fonts-src/google/\`) |`);
  L.push(`| Offered, every offered file as published | ${published.length} |`);
  L.push(`| Offered, rebuilt (at least one file changed; named "<original> KMK", or "KMK <Category> <n>" when the original reserves its name) | ${rebuilt.length} |`);
  L.push(`| Offered but partly (some styles excluded for a reason; counted in the two rows above) | ${partly.length} |`);
  L.push(`| Failed (listed publicly in \`failed\`) | ${failed.length} |`);
  L.push(`| Styles offered | ${fonts.reduce((n, f) => n + f.styles.length, 0)} (${fonts.reduce((n, f) => n + f.styles.filter((s) => s.rebuilt).length, 0)} rebuilt) |`);
  L.push(`| Size of \`public/fonts/\` | ${mb(pubBytes)}${pubBytes > 300 * 1048576 ? ' (OVER the 300 MB flag)' : ''} |`);
  L.push('');
  L.push('| Category | Offered | Failed |', '|---|---|---|');
  for (const c of cats) L.push(`| ${c} | ${fonts.filter((f) => f.category === c).length} | ${failed.filter((f) => f.category === c).length} |`);
  L.push('');

  L.push('## Rules applied', '');
  L.push('- Default fix only (tiers 1 and 2). Tier 3 never runs; the build stops if a fix log ever reports it.');
  L.push('- Upright: all 31 Macedonian letters upper and lower plus ѐ ѝ (tier 2 may add missing ones), and no Bulgarian default forms. Bulgarian forms are found by shaping вгджзиклптцшДЛФ (Macedonian letters only) with HarfBuzz untagged and tagged `mk`, and comparing with the font\'s own `ru` output; a т drawn like m in an upright, non-script font counts too.');
  L.push('- Italic: offered only if, after the default fix, г п т show Macedonian forms with no language tag, or the italic keeps upright letter structure (`macedonianItalic: "not-needed"`). д (owner decisions, evening of 2026-12-09): a cursive italic needs the g-like д (tail below the line, printed or looped), a printed italic (slanted upright) needs the printed д on its foot bar, and the round ∂ is wrong in both. The primary signal is the engine\'s outline reading of the file (`forms.д.default.shape`, engine configVersion 5, `forms.italic.д = "by-style"`); tagged mk must show the same glyph as untagged; a geometric test is a second opinion and any disagreement is listed. Italic б is Serbian-type where the font has one; a standard б is allowed and recorded in `italicBe`.');
  L.push('- Naming (owner decision, 2026-12-09): Reserved Font Names are read from the name table AND the header of the family\'s OFL.txt. A family that reserves no name and has any rebuilt style is published as "<original> KMK". A family that reserves its name and needs any change is published entirely as "KMK <Category> <n>" (Serif, Sans, Mono, Display, Script), with stable numbers kept in scripts/library/names.json; it still credits the original, whose copyright and licence are kept. A family that needs no change keeps its original name and files. In a rebuilt family every offered style is renamed, so the family installs under one name.');
  L.push('- Reconstruction (engine tier 4): run only when the default fix is not enough, on the original file, and published only when the output is library-eligible AND the family is "pass" or "pass with notes" in engine/recon-verdicts.json. Letters built this way are listed per style in `reconstructedLetters` and named in `changes`. A ѓ built by the default fix (barred г plus the font\'s acute) needs the family under gjeBuiltByDefaultFix or a pass verdict.');
  L.push('- A family with no passing style goes to `failed`, with the original\'s faults in plain words.');
  L.push(`- Script fonts (switch \`STRICT_SCRIPT_FORMS\` in build.mjs, now ${strictScript ? 'ON' : 'OFF'}): upright files with joined handwritten letters are judged like italics. See "Overrides and judgement calls".`);
  L.push('');

  L.push('## Families', '');
  L.push('| Family | Category | Outcome | Styles offered | Excluded (why) | Rebuilt: what changed | Italic б |', '|---|---|---|---|---|---|---|');
  for (const fa of audit.families) {
    const f = fonts.find((x) => x.source.path === fa.dir);
    const fl = failed.find((x) => x.sourceUrl.endsWith('/' + fa.dir));
    const changes = (f?.styles ?? []).filter((s) => s.rebuilt).map((s) => `${s.label}: ${s.changes.filter((c) => !/^Family renamed|^Removed the old digital/.test(c)).join(' ') || 'renamed only'}`).join(' / ');
    if (f) {
      const offered = f.styles.map((s) => `${s.label}${s.variable ? ' (var)' : ''}${s.rebuilt ? '*' : ''}`).join(', ');
      const excl = f.excludedStyles.map((e) => `${e.label}: ${e.reasonCode}`).join('; ') || '-';
      const be = f.styles.filter((s) => s.italic).map((s) => `${s.italicBe}${s.macedonianItalic === 'not-needed' ? ' (slanted upright)' : ''}`).join(', ') || '-';
      L.push(`| ${esc(f.name)}${f.name !== f.originalName ? ` (from ${esc(f.originalName)})` : ''} | ${f.category} | ${f.status}${isPartial(f) ? ', partly' : ''} | ${esc(offered)} | ${esc(excl)} | ${esc(changes || '-')} | ${esc(be)} |`);
    } else if (fl) {
      L.push(`| ${esc(fl.name)} | ${fl.category} | failed | - | ${esc(fl.reasons.join('; '))} | - | - |`);
    }
  }
  L.push('', '`*` = rebuilt file. "What changed" is the plain text the site shows (`changes`); every rebuilt file was also renamed and lost its old digital signature.', '');

  // every failed or partly offered family, style by style, so they can be targeted for reconstruction
  L.push('## Reconstruction targets (failed and partly offered families)', '');
  L.push('Re-run any of these alone with `node scripts/library/build.mjs --only <slug or folder>[,...]` (add `--engine-dir <folder>` for another engine version). Source files stay in `fonts-src/google/<folder>/`.', '');
  L.push('| Family (folder) | Style (file) | Status | Exact reason |', '|---|---|---|---|');
  const describeFault = (f) => `${f.code}${f.letters ? ` ${f.letters}` : ''}${f.text ? `: ${f.text}` : ''}`;
  for (const fa of audit.families) {
    const f = fonts.find((x) => x.source.path === fa.dir);
    const targeted = fa.outcome === 'failed' || (f && isPartial(f));
    if (!targeted) continue;
    for (const s of fa.styles) {
      if (s.decision === 'rebuilt' || s.decision === 'as-published') continue;
      const why = s.decision === 'awaiting-new-name'
        ? `passes after the default fix, but the family reserves its name; faults as published: ${s.faultsBefore.map(describeFault).join('; ')}`
        : `${s.faultsAfter.map(describeFault).join('; ')}${s.fixError ? ` (engine error during the fix: ${s.fixError})` : ''}`;
      L.push(`| ${esc(fa.name)} (${fa.dir}) | ${esc(s.label)} (${esc(s.file)}) | ${s.decision} | ${esc(why)} |`);
    }
  }
  L.push('', 'Codes: `missing-letters` (letters listed), `no-macedonian-italic` (letters still Russian after the default fix), `bulgarian-forms-default`, `wrong-cursive-forms` (script letters in Russian handwritten shapes), `other`. Engine version per family is in `scripts/library/audit.json` (`engineVersion`, a hash of mkfont.py plus the config).', '');

  const rfn = audit.families.filter((f) => (f.reservedFromNameTable?.length || f.reservedFromLicence?.length));
  L.push('## Reserved Font Names found', '');
  L.push('| Family | In the name table | In OFL.txt |', '|---|---|---|');
  for (const f of rfn) L.push(`| ${esc(f.name)} | ${esc(f.reservedFromNameTable.join(', ') || '-')} | ${esc(f.reservedFromLicence.join(', ') || '-')} |`);
  L.push('', 'Families reserving a name only in OFL.txt (missed by the engine alone): ' + (rfn.filter((f) => !f.reservedFromNameTable.length).map((f) => f.name).join(', ') || 'none') + '.', '');
  const names = fs.existsSync(path.join(root, 'scripts', 'library', 'names.json')) ? JSON.parse(fs.readFileSync(path.join(root, 'scripts', 'library', 'names.json'), 'utf8')).families : {};
  L.push('## New names for families that reserve their name', '', '| Original | Reserved names | New name | Slug | Published now |', '|---|---|---|---|---|');
  for (const [orig, n] of Object.entries(names).sort((a, b) => a[1].name.localeCompare(b[1].name, 'en', { numeric: true }))) {
    const pub = fonts.find((f) => f.name === n.name);
    L.push(`| ${esc(orig)} | ${esc(n.reservedFontNames.join(', '))} | ${esc(n.name)} | ${n.slug} | ${pub ? 'yes' : 'no (fails, or needs no change)'} |`);
  }
  L.push('', 'Numbers are kept in scripts/library/names.json and never reused; a new family gets the next free number in its category.', '');
  const built = fonts.flatMap((f) => f.styles.filter((s) => s.reconstructedLetters.length).map((s) => `| ${esc(f.name)} (${esc(f.originalName)}) | ${esc(s.label)} | ${s.reconstructedLetters.join(' ')} |`));
  L.push('## Letters built by the tool (reconstructedLetters)', '', '| Family | Style | Letters |', '|---|---|---|', ...(built.length ? built : ['| none | | |']), '');
  if (previous) {
    const was = new Set(previous.fonts.map((f) => f.originalName));
    const newly = fonts.filter((f) => !was.has(f.originalName)).map((f) => `${f.originalName} as ${f.name}`);
    const itWas = new Set(previous.fonts.flatMap((f) => f.styles.filter((s) => s.italic).map((s) => f.originalName + ' ' + s.label)));
    const itNew = fonts.flatMap((f) => f.styles.filter((s) => s.italic).map((s) => f.originalName + ' ' + s.label)).filter((x) => !itWas.has(x));
    L.push(`Compared with the previous catalog: ${previous.fonts.length} offered and ${previous.failed.length} failed before, ${fonts.length} and ${failed.length} now. Newly offered families: ${newly.join(', ') || 'none'}. Newly offered italics: ${itNew.join(', ') || 'none'}.`, '');
  }

  L.push('## Overrides and judgement calls', '');
  const overrides = audit.families.filter((f) => f.categoryOverride);
  for (const f of overrides) L.push(`- Category: ${f.name} set to "${f.categoryOverride}" (METADATA.pb says ${f.metaCategory}).`);
  L.push('- Category otherwise straight from METADATA.pb (first `category` line). Several families I picked as "display" are SANS_SERIF or SERIF there (Unbounded, Russo One, Tektur, Rubik Mono One, Oswald, Alice) and were left as published; Noto Serif Display is DISPLAY there (SERIF second) and stays display; Shantell Sans is DISPLAY.');
  L.push('- Script fonts: the owner rule says upright files only need letter coverage, but joined script faces draw г д п т in handwritten shapes, and Russian handwritten т looks like m, п like n, г like a mirrored s. Publishing those as Macedonian fonts would be wrong, and `catalog.ts` already has the reason code `wrong-cursive-forms`, so with `STRICT_SCRIPT_FORMS` on such files fail. Found automatically when the engine sees an m-like т (Caveat, Pacifico, Comforter, Marck Script); found by eye where it does not (Bad Script: г п; Great Vibes: г д п, its т is the barred Macedonian form; Lobster: г п т), recorded as `russianScript` in families.mjs. Comfortaa (display, not a script) draws upright т like m and г, п in Bulgarian shapes: failed as `bulgarian-forms-default`. Set the switch to false to treat script faces as plain uprights.');
  L.push('- Playpen Sans (print handwriting) passes: its д is the ∂-like handwritten form, which is closer to Russian handwriting than to Macedonian, but its т п г are print forms and the upright rule is coverage only. Worth an owner look.');
  L.push('- Static families: only Regular, Bold, Italic and Bold Italic were taken (size). The other weights are listed in `excludedStyles` with reasonCode "other" and the reason "Not included yet". They were not tested.');
  L.push('- Variable files are labelled "Regular" / "Italic" with their axes, as in the sample catalog. Files with a `slnt` axis (Roboto Flex, Commissioner, Geologica) and Geologica\'s `CRSV` axis were judged at their default (upright) instance only; slanted or cursive instances were not tested as italics.');
  L.push('- Public file names drop the `[axes]` part of Google\'s names (brackets in URLs): `NotoSerif[wdth,wght].ttf` becomes `NotoSerif-Variable.ttf`; a rebuilt file starts with its new family name (`NotoSerifKMK-Italic-Variable.ttf`, `KMKSerif1-Italic.ttf`). Unchanged files keep their bytes exactly.');
  L.push('');

  L.push('## Verification', '');
  const italicExcl = audit.families.flatMap((f) => f.styles.filter((s) => s.italic && s.decision === 'fail' && s.faultsAfter.some((x) => x.code === 'no-macedonian-italic')).map((s) => `${f.name} ${s.label}`));
  const italicAwaiting = audit.families.flatMap((f) => f.styles.filter((s) => s.italic && s.decision === 'awaiting-new-name').map((s) => `${f.name} ${s.label}`));
  const italicOther = audit.families.flatMap((f) => f.styles.filter((s) => s.italic && s.decision === 'fail' && !s.faultsAfter.some((x) => x.code === 'no-macedonian-italic')).map((s) => `${f.name} ${s.label}`));
  if (verification) {
    L.push(`${verification.checks} checks, ${verification.failures.length} failures. Italic shaping checks ran at ${verification.italicChecks.length} file/instance combinations (shipped .ttf and decompressed .woff2; default instance plus wght min and max of variable italics).`);
    if (verification.italicStyles) {
      L.push('', `**Italics.** Offered: ${verification.italicStyles.yes + verification.italicStyles.notNeeded} (${verification.italicStyles.yes} with \`macedonianItalic: "yes"\`, ${verification.italicStyles.notNeeded} slanted uprights with "not-needed"), every one verified on the files actually written to public/fonts. Excluded because г д п т stay Russian after the default fix (no-macedonian-italic): ${italicExcl.length} (${italicExcl.join(', ') || 'none'}). Excluded while waiting for a new name (the fix would work): ${italicAwaiting.length} (${italicAwaiting.join(', ') || 'none'}). Excluded for other reasons: ${italicOther.length} (${italicOther.join(', ') || 'none'}).`);
      L.push('', '**Italic д per offered italic style.** Cursive italics (`yes`) need the g-like д, printed italics (`not-needed`) the printed д on its foot bar. Checked on the shipped .ttf and the decompressed .woff2: the engine reads the default instance, mk-tagged and untagged must match at every tested instance, and the geometry (descends more than 15% of the x-height and stays under 1.1 x-height = g-like; rises above 1.1 x-height = round) is shown as a second opinion:', '');
      L.push('| Style | Italic kind | д result per file and instance |', '|---|---|---|');
      for (const d of verification.deChecks ?? []) L.push(`| ${esc(d.style)} | ${d.kind} | ${esc(d.results.join('; '))} |`);
      const deExcl = audit.families.flatMap((f) => f.styles.filter((s) => s.italic && s.decision !== 'rebuilt' && s.decision !== 'as-published' && s.faultsAfter.some((x) => x.letters === 'д')).map((s) => `${f.name} ${s.label}`));
      L.push('', `Italic styles excluded or failed because д is not g-like after the default fix (untagged or tagged mk): ${deExcl.length} (${[...new Set(deExcl)].join(', ') || 'none'}).`);
      L.push('', `Engine and geometry disagree on д: ${(verification.deDisagreements ?? []).length ? '' : 'nowhere.'}`);
      for (const x of verification.deDisagreements ?? []) L.push(`- ${esc(x)}`);
      L.push('', '**Italic ѓ** (cursive italics: the barred г plus the font\'s acute, above the bar and not touching it, the same untagged and tagged mk):', '');
      for (const g of verification.gjeChecks ?? []) L.push(`- ${esc(g)}`);
      if (sheet) L.push('', sheet.error ? `Italic contact sheet: could not render (${esc(sheet.error)}).` : `Italic contact sheet: scripts/library/italic-sheet.html and italic-sheet.png (${sheet.rows} italics, ${sheet.fontsLoaded ?? '?'} web fonts loaded), from the shipped woff2 files. Close-up of ѓ next to г at about 200 px: scripts/library/gje-sheet.png (${sheet.gje?.cells ?? '?'} cursive italic weights).`);
      const gm = sheet?.gje?.measured ?? [];
      if (gm.length) {
        const min = gm.reduce((a, b) => (b.gap < a.gap ? b : a));
        L.push('', `**ѓ in rendered pixels** (canvas, 200 px, white between the accent and the rest of the letter, shortest distance; at least 13 px required): ${gm.filter((m) => m.ok).length} of ${gm.length} pass; smallest ${min.gap} px in ${esc(min.name)} ${esc(min.label)} at weight ${min.weight}.`, '');
        for (const m of gm) L.push(`- ${esc(m.name)} ${esc(m.label)} @${m.weight}: ${m.gap} px${m.ok ? '' : ' FAIL' + (m.why ? ' (' + esc(m.why) + ')' : '')}`);
      }
      const warns = audit.families.flatMap((f) => f.styles.filter((x) => x.decision === 'rebuilt' && x.warnings?.length).flatMap((x) => x.warnings.map((w) => `${f.name} ${x.label}: ${w}`)));
      L.push('', '**Engine warnings on shipped files** (do not block):', '', ...(warns.length ? warns.map((w) => `- ${esc(w)}`) : ['- none']));
      L.push('', `**Uprights.** ${verification.uprightStyles} offered upright styles checked on .ttf and .woff2 for Bulgarian default forms (untagged and tagged mk against the font's own ru output) and for an m-like т: none found (any hit would be listed under failures).`);
    }
    L.push('', 'Checked: every catalog file exists with the catalog size; loads in HarfBuzz and shapes Macedonian text with no missing glyph; the cmap has all 31 letters upper and lower plus ѐ ѝ; every woff2 decompresses to the same character set; unchanged files are byte-identical to the download; rebuilt files carry no Reserved Font Name in name IDs 1, 3, 4, 6, 16, 17, 18, 21, 25 and their family name equals the catalog name; every offered italic with `macedonianItalic: "yes"`, in BOTH the shipped .ttf and the decompressed .woff2, shows г п т untagged equal to the original\'s own `mk` or `sr` output, identical when tagged `mk`, with the barred Macedonian outline (an outline test independent of the engine), and the engine sees them as Macedonian; every "not-needed" italic passes the engine\'s stem test (no cursive structure, no Russian italic г п т) in both files; д is g-like in every cursive italic and the printed form in every printed italic by the engine\'s outline reading of the shipped file, identical untagged and tagged mk, with geometry as a second opinion; offered uprights show no Bulgarian default forms and no m-like т in both files; every zip holds the fonts, licence and README; slugs and cssFamily values are unique.');
    if (verification.failures.length) {
      L.push('', 'Failures:');
      for (const f of verification.failures) L.push(`- ${esc(f)}`);
    }
  } else {
    L.push('Not run (--no-verify).');
  }
  L.push('');
  const fixErrors = audit.families.flatMap((f) => f.styles.filter((s) => s.fixError).map((s) => `${f.name} ${s.label} (${s.file}): ${s.fixError}`));
  L.push('## Engine errors', '');
  if (fixErrors.length) {
    L.push('The default fix raised an error on these files, so they were judged as published (and fail where they need a fix). The engine is not part of this pipeline and was not changed:', '');
    for (const e of fixErrors) L.push(`- ${esc(e)}`);
    if (fixErrors.some((e) => /VarIdxMap/.test(e))) {
      L.push('', 'Cause of the VarIdxMap error (checked on Literata): the font has a VVAR table with an AdvHeightMap. Tier 2 adds the new glyph to HVAR\'s maps (`_add_hvar` in engine/mkfont.py) but not to VVAR, so fontTools cannot save the font. Fix in the engine: give the new glyph its base glyph\'s entry in VVAR.AdvHeightMap (and VVAR\'s other maps) as `_add_hvar` does for HVAR.');
    }
  } else {
    L.push('None.');
  }
  L.push('');
  L.push('## Not done or not verified', '');
  L.push('- No visual check of rebuilt italics in this run; the shaping comparison against the font\'s own localized output is the proof (as in the prototype). Script fonts were rendered once in Edge to judge their letter shapes.');
  L.push('- Small-size hinted rendering and other apps (Word, Canva) were not tested.');
  L.push('- The engine loads the fontTools package through Pyodide, which fetches it from the Pyodide CDN (cdn.jsdelivr.net) on first use. No project information is sent; font files themselves came only from github.com/google/fonts.');
  L.push('');
  await writeFile(path.join(root, 'scripts', 'library', 'REPORT.md'), L.join('\n'));
}
