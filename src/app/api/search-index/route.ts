// GET /api/search-index
// The small index behind the header search: every font and motion preset with the words worth
// matching, in both languages. Loaded the first time the search opens; changes only on deploy.
import { LICENCE_SHORT } from "@/lib/catalog";
import { getFonts } from "@/lib/fonts";
import { getDict } from "@/lib/i18n";
import { motions } from "@/lib/motions";
import { motionDict } from "@/lib/motions-i18n";

export function GET() {
  const mk = getDict("mk"), en = getDict("en");
  const mmk = motionDict("mk"), men = motionDict("en");
  return Response.json({
    fonts: getFonts().map((f) => ({
      slug: f.slug,
      name: f.name,
      category: f.category,
      // not shown, only matched: the original name, the category in both languages, a few plain words
      extra: [
        f.originalName, mk.cat[f.category], en.cat[f.category], LICENCE_SHORT[f.licence],
        f.hasItalic ? "курзив italic" : "", f.weights === "variable" ? "варијабилен variable" : "",
        f.category === "sans-serif" ? "sans serif сансериф" : "", f.category === "monospace" ? "monospace моноспејс code код" : "",
        f.category === "cursive" ? "ракописен handwriting script" : "",
      ].filter(Boolean).join(" "),
    })),
    motions: motions.map((m) => ({
      id: m.id,
      name: m.name,
      desc: m.desc,
      extra: [m.name.mk, m.name.en, m.desc.mk, m.desc.en, mmk.cat[m.category], men.cat[m.category]].join(" "),
    })),
  });
}
