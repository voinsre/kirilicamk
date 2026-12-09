// GET /api/catalog
// The library as plain JSON for scripts and AI agents: every font with its names, category,
// licence, page URLs and download URLs, and every motion preset with its name and page URLs.
// Built from src/data/fonts.json and src/lib/motions.ts; changes only on deploy.
import data from "@/data/fonts.json";
import { getFonts } from "@/lib/fonts";
import { SITE } from "@/lib/meta";
import { motions } from "@/lib/motions";

const abs = (path: string) => (path.startsWith("http") ? path : SITE + encodeURI(path));

export function GET() {
  const fonts = getFonts().map((f) => ({
    slug: f.slug,
    name: f.name,
    originalName: f.originalName,
    category: f.category,
    licence: f.licence,
    licenceUrl: abs(f.licenceFile),
    status: f.status,
    weights: f.weights,
    hasItalic: f.hasItalic,
    hasMacedonianItalic: f.hasMacedonianItalic,
    testedAt: f.testedAt,
    sourceUrl: f.source.url,
    pageUrl: `${SITE}/mk/fonts/${f.slug}`,
    pageUrlEn: `${SITE}/en/fonts/${f.slug}`,
    downloadZipUrl: abs(f.zipFile),
    files: f.styles.map((s) => ({ style: s.label, italic: s.italic, variable: s.variable, weight: s.weight, bytes: s.bytes, url: abs(s.file) })),
  }));
  return Response.json({
    site: SITE,
    description: "Free open-licence fonts checked letter by letter for correct Macedonian Cyrillic.",
    languages: ["mk", "en"],
    generatedAt: data.generatedAt,
    count: fonts.length,
    fonts,
    motions: motions.map((m) => ({
      id: m.id,
      name: m.name,
      description: m.desc,
      category: m.category,
      pageUrl: `${SITE}/mk/motion/${m.id}`,
      pageUrlEn: `${SITE}/en/motion/${m.id}`,
    })),
  });
}
