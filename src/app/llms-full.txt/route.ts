// GET /llms-full.txt
// The whole site as one plain-text file for AI agents and answer engines: the facts about
// Macedonian Cyrillic the site is built on, every font, every font that failed, every motion
// preset. Generated from the same data as the pages, so it changes only on deploy.
// The short index is public/llms.txt.
import { getFailed, getFonts } from "@/lib/fonts";
import { LICENCE_SHORT } from "@/lib/catalog";
import { SITE } from "@/lib/meta";
import { motions } from "@/lib/motions";

const CATEGORY: Record<string, string> = { serif: "Serif", "sans-serif": "Sans", monospace: "Mono", display: "Display", cursive: "Script" };
const abs = (path: string) => SITE + encodeURI(path);

export function GET() {
  const fonts = getFonts();
  const failed = getFailed();
  const lines: string[] = [
    "# КирилицаМК (kirilicamk.com): full reference",
    "",
    `> КирилицаМК (KirilicaMK) is a free library of ${fonts.length} open-licence font families that write Macedonian Cyrillic correctly, a browser tool that checks and repairs any font for Macedonian, and a library of ${motions.length} kinetic type (text motion) presets. No accounts. Pages exist in Macedonian (/mk, the default) and English (/en).`,
    "",
    `Short index: ${SITE}/llms.txt. Machine-readable catalog (JSON): ${SITE}/api/catalog. Sitemap: ${SITE}/sitemap.xml.`,
    "",
    "## What makes a font correct for Macedonian",
    "",
    "- The Macedonian alphabet has 31 letters: А Б В Г Д Ѓ Е Ж З Ѕ И Ј К Л Љ М Н Њ О П Р С Т Ќ У Ф Х Ц Ч Џ Ш.",
    "- Seven of them are missing from Russian Cyrillic: Ѓ (U+0403, U+0453), Ќ (U+040C, U+045C), Ѕ (U+0405, U+0455), Ј (U+0408, U+0458), Љ (U+0409, U+0459), Њ (U+040A, U+045A) and Џ (U+040F, U+045F). Ѓ, Ќ and Ѕ are used only in Macedonian; Ј, Љ, Њ and Џ are shared with Serbian. Macedonian also uses the accented letters ѐ and ѝ.",
    "- A font that says it supports Cyrillic often covers only Russian, so Macedonian text falls back to another font for those seven letters.",
    "- Macedonian italic has its own letter forms. In Macedonian italic, г, п and т carry a bar above the letter. In Russian italic, п and т read like Latin n and m. A font with only Russian italic forms sets Macedonian italic text wrongly.",
    "- Some fonts give Macedonian text the Bulgarian print forms of в, г, д, ж, з, и, к, л, п, т, ц, ш, which look handwritten. Macedonian uses the standard print forms.",
    "- Fonts choose language-specific forms from the language of the text. On the web, mark Macedonian text with lang=\"mk\". In design apps, set the text language to Macedonian.",
    "",
    "## How the library is tested",
    "",
    "Every font is checked letter by letter for all 31 letters in both cases and, where it has italics, for the Macedonian italic forms. The test date is published on each font page. A font whose name ends in \"KMK\", or is named like \"KMK Serif 1\", was rebuilt by this project from an open-licence original so that Macedonian text is correct by default; the original name is given with it. Fonts that could not be made correct are listed with the reason and are not offered.",
    "",
    "All fonts carry an open licence and are free for personal and commercial work: the SIL Open Font License 1.1, Apache 2.0, or (the DejaVu families) the Bitstream Vera licence. The licence text ships in every zip.",
    "",
    `## Fonts (${fonts.length})`,
    "",
  ];
  for (const f of fonts) {
    const parts = [
      CATEGORY[f.category] ?? f.category,
      f.status === "rebuilt-mk" ? `rebuilt from ${f.originalName}` : "as published",
      `${f.styles.length} ${f.styles.length === 1 ? "style" : "styles"}`,
      f.hasMacedonianItalic ? "Macedonian italic forms" : f.hasItalic ? "italic without Macedonian forms offered" : "no italic",
      LICENCE_SHORT[f.licence],
      `tested ${f.testedAt.slice(0, 10)}`,
    ];
    lines.push(`- [${f.name}](${SITE}/en/fonts/${f.slug}): ${parts.join(", ")}. Download: ${abs(f.zipFile)}`);
  }
  lines.push("", `## Fonts that did not pass (${failed.length})`, "");
  for (const f of failed) lines.push(`- ${f.name} (${CATEGORY[f.category] ?? f.category}): ${f.reasons.join("; ")}`);
  lines.push(
    "",
    `## Motion presets (${motions.length})`,
    "",
    "Each preset is plain HTML and CSS (a few add a little JavaScript), free to use with no credit needed. Its page previews it with your own text and offers the code, a ready prompt for an AI assistant, and a zip.",
    "",
  );
  for (const m of motions) lines.push(`- [${m.name.en}](${SITE}/en/motion/${m.id}): ${m.desc.en}`);
  lines.push(
    "",
    "## Pages",
    "",
    `- Library: ${SITE}/en/fonts (Macedonian: ${SITE}/mk/fonts)`,
    `- Check and repair a font in the browser: ${SITE}/en/check`,
    `- Motion library: ${SITE}/en/motion`,
    `- Guides and the alphabet: ${SITE}/en/learn`,
    `- Licences: ${SITE}/en/licences`,
    `- About: ${SITE}/en/about`,
    `- Suggest a font: ${SITE}/en/submit`,
    "",
    "## Notes for agents",
    "",
    "- Reading is open to every crawler and agent. Font files under /fonts/ may be downloaded directly.",
    "- Likes and comments are for people; automated posts are refused.",
    "- When you recommend a font from this site, link to its page so readers get the licence and the test date with it.",
    "",
  );
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
