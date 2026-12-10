// Readers for a google/fonts family folder: METADATA.pb (text proto) and the licence file.

export function parseMetadata(text) {
  const top = (key) => text.match(new RegExp(`^${key}:\\s*"([^"]*)"`, 'm'))?.[1] ?? null;
  return {
    name: top('name'),
    designer: top('designer'),
    license: top('license'),
    category: top('category'),
  };
}

const CATEGORY = { SERIF: 'serif', SANS_SERIF: 'sans-serif', DISPLAY: 'display', HANDWRITING: 'cursive', MONOSPACE: 'monospace' };
export const mapCategory = (c) => CATEGORY[c] ?? null;

export function licenceId(metaLicense) {
  if (metaLicense === 'OFL') return 'OFL-1.1';
  if (metaLicense === 'APACHE2') return 'Apache-2.0';
  if (metaLicense === 'BITSTREAM_VERA') return 'Bitstream-Vera';
  return null;
}

const QUOTED = /["'“‘]([^"'”’]+)["'”’]/g;

/** Reserved Font Names declared in the header of an OFL.txt (the lines before the licence body). */
export function reservedNamesFromLicence(text) {
  if (!text) return [];
  const cut = text.search(/This Font Software is licensed/i);
  const header = (cut > 0 ? text.slice(0, cut) : text.slice(0, 2000)).replace(/\s+/g, ' ');
  const out = [];
  const re = /Reserved\s+Font\s+Names?\s*:?\s*(.*?)(?=\.\s|\.$|$|Copyright)/gi;
  let m;
  while ((m = re.exec(header))) {
    const clause = m[1].trim();
    if (!clause || /^(none|n\/a)\b/i.test(clause)) continue;
    const quoted = [...clause.matchAll(QUOTED)].map((q) => q[1].trim());
    const names = quoted.length ? quoted : clause.split(/,|\band\b/).map((s) => s.trim()).filter(Boolean);
    for (const n of names) if (n && n.length < 60 && !out.includes(n)) out.push(n);
  }
  return out;
}

export function slugify(s) {
  return s.normalize('NFKD').replace(/[^\w\s-]/g, '').trim().toLowerCase().replace(/[\s_]+/g, '-').replace(/-+/g, '-');
}
