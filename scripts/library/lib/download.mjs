// Downloads unmodified files from github.com/google/fonts, and DejaVu from its own release (see ensureDejaVu):
//   - the repo tree, once, from the GitHub API (api.github.com/repos/google/fonts/...)
//   - files from raw.githubusercontent.com/google/fonts/main/...
// A family folder is skipped when it already holds a `.complete` marker.
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { unzipSync } from 'fflate';

const UA = { 'User-Agent': 'font-library-build' };
const RAW = 'https://raw.githubusercontent.com/google/fonts/main/';
const TREE = 'https://api.github.com/repos/google/fonts/git/trees/main?recursive=1';

let treeCache = null;
async function repoTree() {
  if (treeCache) return treeCache;
  const r = await fetch(TREE, { headers: { ...UA, Accept: 'application/vnd.github+json' } });
  if (!r.ok) throw new Error(`GitHub tree request failed: ${r.status}`);
  const j = await r.json();
  if (j.truncated) throw new Error('GitHub tree listing was truncated');
  treeCache = j.tree.filter((e) => e.type === 'blob');
  return treeCache;
}

/** Which font files to take from a family folder (top level only, never static/ subfolders). */
export function pickFontFiles(names) {
  const fonts = names.filter((n) => /\.(ttf|otf)$/i.test(n));
  const variable = fonts.filter((n) => n.includes('['));
  if (variable.length) return variable;
  const ribbi = fonts.filter((n) => /-(Regular|Bold|Italic|BoldItalic)\.(ttf|otf)$/i.test(n));
  if (ribbi.length) return ribbi;
  return fonts.slice(0, 4);
}

async function get(url) {
  for (let attempt = 1; ; attempt++) {
    try {
      const r = await fetch(url, { headers: UA });
      if (!r.ok) throw new Error(`${r.status} for ${url}`);
      return new Uint8Array(await r.arrayBuffer());
    } catch (e) {
      if (attempt >= 3) throw e;
      await new Promise((res) => setTimeout(res, 1500 * attempt));
    }
  }
}

// ---- DejaVu: not on Google Fonts. Files come unmodified from the project's own release archive.
const DEJAVU_VERSION = '2.37';
export const DEJAVU_URL = 'https://github.com/dejavu-fonts/dejavu-fonts';
const DEJAVU_ZIP = `${DEJAVU_URL}/releases/download/version_${DEJAVU_VERSION.replace('.', '_')}/dejavu-fonts-ttf-${DEJAVU_VERSION}.zip`;
// regular, bold and the two slanted styles of each family (the same four the library takes elsewhere)
const four = (base, slant) => [`${base}.ttf`, `${base}-Bold.ttf`, `${base}-${slant}.ttf`, `${base}-Bold${slant}.ttf`];
const DEJAVU = {
  dejavusans: { name: 'DejaVu Sans', category: 'SANS_SERIF', files: four('DejaVuSans', 'Oblique'), all: [...four('DejaVuSans', 'Oblique'), 'DejaVuSans-ExtraLight.ttf'] },
  dejavusanscondensed: { name: 'DejaVu Sans Condensed', category: 'SANS_SERIF', files: four('DejaVuSansCondensed', 'Oblique') },
  dejavusansmono: { name: 'DejaVu Sans Mono', category: 'MONOSPACE', files: four('DejaVuSansMono', 'Oblique') },
  dejavuserif: { name: 'DejaVu Serif', category: 'SERIF', files: four('DejaVuSerif', 'Italic') },
  dejavuserifcondensed: { name: 'DejaVu Serif Condensed', category: 'SERIF', files: four('DejaVuSerifCondensed', 'Italic') },
};

let dejavuArchive = null;
async function ensureDejaVu(srcRoot, repoDir) {
  const key = path.basename(repoDir);
  const fam = DEJAVU[key];
  if (!fam) throw new Error(`unknown DejaVu family: ${repoDir}`);
  const folder = path.join(srcRoot, key);
  const marker = path.join(folder, '.complete');
  if (existsSync(marker)) return { dir: folder, ...JSON.parse(await readFile(marker, 'utf8')), downloaded: 0 };
  let downloaded = 0;
  if (!dejavuArchive) {
    const bytes = await get(DEJAVU_ZIP);
    downloaded = bytes.length;
    dejavuArchive = unzipSync(bytes);
  }
  const entry = (name) => {
    const hit = Object.keys(dejavuArchive).find((k) => k.endsWith('/' + name));
    if (!hit) throw new Error(`${name} is not in the DejaVu ${DEJAVU_VERSION} archive`);
    return dejavuArchive[hit];
  };
  await mkdir(folder, { recursive: true });
  for (const n of fam.files) await writeFile(path.join(folder, n), entry(n));
  await writeFile(path.join(folder, 'LICENSE.txt'), entry('LICENSE'));
  // the same few fields the build reads from a google/fonts METADATA.pb
  await writeFile(path.join(folder, 'METADATA.pb'), `name: "${fam.name}"\ndesigner: "DejaVu fonts team, Bitstream, Tavmjong Bah"\nlicense: "BITSTREAM_VERA"\ncategory: "${fam.category}"\n`);
  const info = { fontFiles: fam.files, allFontFiles: fam.all ?? fam.files, licenceFile: 'LICENSE.txt' };
  await writeFile(marker, JSON.stringify(info));
  return { dir: folder, ...info, downloaded };
}

/**
 * Make sure fonts-src/google/<folder>/ holds the family's chosen font files, METADATA.pb and licence.
 * Returns { dir, fontFiles, licenceFile, downloaded }.
 */
export async function ensureFamily(srcRoot, repoDir) {
  if (repoDir.startsWith('dejavu/')) return ensureDejaVu(srcRoot, repoDir);
  const folder = path.join(srcRoot, path.basename(repoDir));
  const marker = path.join(folder, '.complete');
  const prefix = repoDir + '/';
  const listing = async () => {
    const tree = await repoTree();
    const entries = tree.filter((e) => e.path.startsWith(prefix) && !e.path.slice(prefix.length).includes('/'));
    if (!entries.length) throw new Error(`folder not found in google/fonts: ${repoDir}`);
    return entries;
  };
  if (existsSync(marker)) {
    const info = JSON.parse(await readFile(marker, 'utf8'));
    if (!info.allFontFiles) {
      info.allFontFiles = (await listing()).map((e) => e.path.slice(prefix.length)).filter((n) => /\.(ttf|otf)$/i.test(n));
      await writeFile(marker, JSON.stringify(info));
    }
    return { dir: folder, ...info, downloaded: 0 };
  }
  const entries = await listing();
  const names = entries.map((e) => e.path.slice(prefix.length));
  const fontFiles = pickFontFiles(names);
  const allFontFiles = names.filter((n) => /\.(ttf|otf)$/i.test(n));
  const licenceFile = ['OFL.txt', 'LICENSE.txt', 'UFL.txt'].find((n) => names.includes(n)) ?? null;
  const want = [...fontFiles, 'METADATA.pb', ...(licenceFile ? [licenceFile] : [])];
  await mkdir(folder, { recursive: true });
  let downloaded = 0;
  for (const n of want) {
    const target = path.join(folder, n);
    const entry = entries.find((e) => e.path === prefix + n);
    if (existsSync(target) && entry && (await readFile(target)).length === entry.size) continue;
    const bytes = await get(RAW + prefix + encodeURIComponent(n).replace(/%2F/g, '/'));
    if (entry && bytes.length !== entry.size) throw new Error(`size mismatch for ${n}: ${bytes.length} != ${entry.size}`);
    await writeFile(target, bytes);
    downloaded += bytes.length;
  }
  const info = { fontFiles, allFontFiles, licenceFile };
  await writeFile(marker, JSON.stringify(info));
  return { dir: folder, ...info, downloaded };
}
