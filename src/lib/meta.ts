import type { Metadata } from "next";
import { locales, type Locale } from "./i18n";

export const SITE = "https://kirilicamk.com";
export const SITE_NAME = "КирилицаМК";

/** Search-result titles and descriptions for the fixed pages. Titles here are what a person types
 *  or asks ("fonts for Macedonian Cyrillic"), not the short labels the navigation uses.
 *  {n} is the number of fonts or presets. */
export const SEO = {
  mk: {
    fonts: {
      title: "Бесплатни фонтови за македонска кирилица",
      description:
        "{n} бесплатни фонтови со отворена лиценца што правилно ја пишуваат македонската кирилица. Филтрирај по стил, курзивни форми и тежини, и преземи без регистрација.",
    },
    failed: {
      title: "Фонтови што не поминаа проверка за македонски",
      description:
        "Фонтови што ги проверивме и не се подготвени за македонска кирилица, со причината за секој и датумот на проверката. Не ги нудиме за преземање.",
    },
    check: {
      title: "Провери и поправи фонт за македонска кирилица",
      description:
        "Пушти TTF или OTF датотека и види дали фонтот е подготвен за македонска кирилица. Каде што може, алатката го поправа во прелистувачот. Датотеката не се праќа никаде.",
    },
    learn: {
      title: "Македонска кирилица: водичи, курзив и азбука",
      description:
        "Што е различно кај македонската кирилица, како се инсталира фонт, како се поставува јазикот во Word, InDesign, Figma, Canva и CSS, и азбуката.",
    },
    about: {
      title: "За проектот",
      description:
        "КирилицаМК е бесплатна библиотека од фонтови со отворена лиценца што правилно ја пишуваат македонската кирилица, со алатка за проверка и библиотека за движење.",
    },
    licences: {
      title: "Лиценци на фонтовите: OFL 1.1 и Apache 2.0",
      description:
        "Сите фонтови се под SIL Open Font License 1.1 или Apache 2.0, бесплатни за лична и комерцијална работа. Што значат преименуваните KMK верзии и заштитените имиња.",
    },
    submit: {
      title: "Предложи фонт за библиотеката",
      description:
        "Знаеш фонт со отворена лиценца што треба да биде во библиотеката за македонска кирилица? Испрати ни го името и врската и ќе го провериме буква по буква.",
    },
    motion: { title: "Кинетичка типографија: {n} бесплатни пресети" },
  },
  en: {
    fonts: {
      title: "Macedonian Cyrillic fonts: {n} free typefaces",
      description:
        "{n} free open-licence fonts that write Macedonian Cyrillic correctly. Filter by style, italic forms and weights, try your own text, download with no account.",
    },
    failed: {
      title: "Fonts that failed the Macedonian Cyrillic test",
      description:
        "Fonts we tested that are not ready for Macedonian Cyrillic, each with the reason and the test date. They are listed for reference and are not offered for download.",
    },
    check: {
      title: "Check and fix a font for Macedonian Cyrillic",
      description:
        "Drop a TTF or OTF file to see whether a font is ready for Macedonian Cyrillic. Where possible the tool repairs it, in your browser. The file is never uploaded.",
    },
    learn: {
      title: "Macedonian Cyrillic: guides, italics and alphabet",
      description:
        "What is different about Macedonian Cyrillic, how to install a font, how to set the language in Word, InDesign, Figma, Canva and CSS, and the alphabet.",
    },
    about: {
      title: "About the project",
      description:
        "КирилицаМК is a free library of open-licence fonts that write Macedonian Cyrillic correctly, with a font checker and a kinetic type library. Why it exists.",
    },
    licences: {
      title: "Font licences: OFL 1.1 and Apache 2.0",
      description:
        "Every font is under the SIL Open Font License 1.1 or Apache 2.0, free for personal and commercial work. What the renamed KMK builds and Reserved Font Names mean.",
    },
    submit: {
      title: "Suggest a font for the library",
      description:
        "Know an open-licence font that belongs in the Macedonian Cyrillic library? Send us its name and a link and we will test it letter by letter.",
    },
    motion: { title: "Kinetic typography: {n} free text motion presets" },
  },
} as const;

/** A search description of the right length: the base sentence, then as many of the optional
 *  closing sentences as fit. A base that is already too long is cut at its last full sentence. */
export function fit(base: string, tails: string[], max = 158): string {
  let out = base;
  if (out.length > max) {
    const cut = out.slice(0, max + 1).lastIndexOf(". ");
    if (cut > 60) out = out.slice(0, cut + 1);
  }
  for (const t of tails) if (out.length + 1 + t.length <= max) out += " " + t;
  return out;
}

/** Title, description, canonical, hreflang alternates and Open Graph for one page.
 *  `path` is the part after the locale, e.g. "/fonts" or "" for the home page. */
export function pageMeta(lang: Locale, path: string, title: string, description: string, opts: { absoluteTitle?: boolean; image?: { url: string; alt: string } } = {}): Metadata {
  const languages: Record<string, string> = {};
  for (const l of locales) languages[l] = `/${l}${path}`;
  languages["x-default"] = `/mk${path}`;
  const branded = `${title} · ${SITE_NAME}`;
  // A title that would run past what a search result shows keeps the keyword and drops the brand.
  const image = opts.image ?? { url: "/og.png", alt: SITE_NAME };
  const full = opts.absoluteTitle || branded.length > 60 ? title : branded;
  return {
    title: { absolute: full },
    description,
    alternates: { canonical: `/${lang}${path}`, languages },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: lang === "mk" ? "mk_MK" : "en_GB",
      alternateLocale: lang === "mk" ? ["en_GB"] : ["mk_MK"],
      url: `/${lang}${path}`,
      title: full,
      description,
      images: [{ url: image.url, width: 1200, height: 630, alt: image.alt }],
    },
    twitter: { card: "summary_large_image", title: full, description, images: [image.url] },
  };
}
