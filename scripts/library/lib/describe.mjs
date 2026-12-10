// Plain-English text for the site and the READMEs (no em dashes: this text reaches visitors).

const LANG = { MKD: 'Macedonian', SRB: 'Serbian' };
const list = (chars) => [...chars].join(', ');

/** What the fixer changed, from its change log. */
export function describeChanges(log, { renamedOnlyFor, reconNotes } = {}) {
  const out = [];
  const built = log.reconstructed ?? [];
  if (built.length) {
    const names = built.length > 1 ? `${built.slice(0, -1).join(', ')} and ${built[built.length - 1]}` : built[0];
    out.push(`${names} built from the font's own letters and accents, because the font has no correct Macedonian italic form for ${built.length > 1 ? 'them' : 'it'}. Made by kirilicamk.com, not by the font's designer.`);
    if (reconNotes) out.push(reconNotes);
  }
  const remaps = log.actions.filter((a) => a.type === 'cmap-remap' && !built.includes(a.char));
  const bySource = new Map();
  for (const a of remaps) {
    const lang = LANG[(a.source ?? '').replace('locl ', '')] ?? a.source;
    if (!bySource.has(lang)) bySource.set(lang, []);
    bySource.get(lang).push(a.char);
  }
  for (const [lang, chars] of bySource) {
    const forms = chars.filter((c) => c !== 'б' && c !== 'ѓ');
    if (forms.length) {
      out.push(`Macedonian italic forms of ${list(forms)} made the default, so they show in every app with no language setting (the font's own designs, from its ${lang} rules).`);
    }
    if (chars.includes('б')) out.push(`Italic б now shows the font's own Serbian-type form (like a Greek delta) by default.`);
    if (chars.includes('ѓ')) out.push(`Italic ѓ now shows the font's own Macedonian form by default.`);
  }
  const deFixed = log.actions.some((a) => a.type === 'locl-remove' && a.char === 'д');
  if (deFixed) {
    out.push('Text marked as Macedonian now shows the same italic д as unmarked text.');
  }
  if (log.actions.some((a) => a.type === 'add-langsys')) {
    out.push('Added a Macedonian language entry, so text marked as Macedonian shows the same forms.');
  }
  const aliases = log.actions.filter((a) => a.type === 'cmap-add' && a.method === 'alias');
  if (aliases.length) out.push(`${list(aliases.map((a) => a.char).join(''))} now use the font's identical Latin letters.`);
  const accented = log.actions.filter((a) => a.type === 'cmap-add' && a.method === 'alias-latin-accented');
  if (accented.length) out.push(`${list(accented.map((a) => a.char).join(''))} now use the font's identical Latin accented letters.`);
  const mapped = log.actions.filter((a) => a.type === 'cmap-add' && a.method === 'map-existing-glyph');
  if (mapped.length) out.push(`${list(mapped.map((a) => a.char).join(''))} linked to glyphs that were already in the font but not reachable.`);
  const added = log.actions.filter((a) => a.type === 'add-glyph');
  if (added.length) {
    out.push(`Added ${list(added.map((a) => a.char).join(''))}, built from the font's own letters and accents, with the same widths and kerning as the base letters.`);
  }
  const rename = log.actions.find((a) => a.type === 'rename');
  if (rename) {
    out.push(renamedOnlyFor
      ? `Family renamed to "${rename.to}" so it installs together with the rebuilt styles of ${renamedOnlyFor}. No letters were changed.`
      : `Family renamed to "${rename.to}". Copyright, designer and licence details are unchanged.`);
  }
  if (log.actions.some((a) => a.type === 'drop-table' && a.table === 'DSIG')) {
    out.push('Removed the old digital signature, which no longer matches a changed file.');
  }
  return out;
}

const missingText = (letters) => ([...letters].length > 20 ? 'Has no Macedonian Cyrillic letters' : `Missing ${list(letters)}`);

export const REASON = {
  missing: missingText,
  missingNeedsName: (letters) => `${missingText(letters)}. They can be added, but the font reserves its name, so a fixed copy needs a new name first`,
  italicForms: (letters) => `Italic ${list(letters)} have Russian shapes and the font has no Macedonian forms for them`,
  italicNeedsName: (letters) => `Italic ${list(letters)} show Macedonian forms only when text is marked as Macedonian or Serbian. A fixed copy is possible, but the font reserves its name, so it needs a new name first`,
  deNotG: (label) => `Italic д should be the Macedonian g-like form (tail below the line); it is the ${label}`,
  dePrintedWrong: (label) => `This italic keeps printed letters, so its д should be the printed д on its foot bar, slanted; it is the ${label}`,
  gje: (why) => `Italic ѓ should be the barred г with the accent above the bar; ${why}`,
  deMkDiffers: 'Italic д changes when text is marked as Macedonian',
  awaitingName:'Needs a fix, and the font reserves its name: waiting for a new name for the fixed copy',
  bulgarian: (letters, alsoTagged) => `Upright ${list(letters)} show Bulgarian shapes by default${alsoTagged ? ', also when text is marked as Macedonian' : ''}`,
  cursive: (letters) => `Script letters ${list(letters)} have Russian handwritten shapes and the font has no Macedonian forms`,
  licence: 'The licence is not OFL 1.1, Apache 2.0 or the Bitstream Vera (DejaVu) licence',
};
