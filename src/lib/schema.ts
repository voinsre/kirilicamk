// Structured data (schema.org JSON-LD), built from the same data the pages render so the two
// cannot drift apart. One @graph per page.
import type { Locale } from "./i18n";
import type { LibraryFont } from "./catalog";
import type { Motion } from "./motions";
import { SITE, SITE_NAME } from "./meta";

type Node = Record<string, unknown>;

const ORG = `${SITE}/#org`;
const WEBSITE = `${SITE}/#website`;
const LICENCE_URL = { "OFL-1.1": "https://openfontlicense.org/open-font-license-official-text/", "Apache-2.0": "https://www.apache.org/licenses/LICENSE-2.0", "Bitstream-Vera": "https://dejavu-fonts.github.io/License.html" };
const HOME = { mk: "Почетна", en: "Home" };

const org: Node = {
  "@type": "Organization",
  "@id": ORG,
  name: SITE_NAME,
  alternateName: ["KirilicaMK", "Kirilica MK"],
  url: SITE,
  logo: { "@type": "ImageObject", url: `${SITE}/og.png`, width: 1200, height: 630 },
};

const website: Node = {
  "@type": "WebSite",
  "@id": WEBSITE,
  url: SITE,
  name: SITE_NAME,
  alternateName: "KirilicaMK",
  inLanguage: ["mk", "en"],
  publisher: { "@id": ORG },
};

export type Crumb = [name: string, path: string];

/** The page node, its breadcrumb trail and any extra nodes, wrapped as one graph. */
export function pageGraph(o: {
  lang: Locale;
  path: string;
  type?: string;
  name: string;
  description: string;
  crumbs?: Crumb[];
  mainEntity?: string;
  extra?: Node[];
}): Node {
  const url = `${SITE}/${o.lang}${o.path}`;
  const trail: Crumb[] = [[HOME[o.lang], ""], ...(o.crumbs ?? [])];
  const page: Node = {
    "@type": o.type ?? "WebPage",
    "@id": `${url}#webpage`,
    url,
    name: o.name,
    description: o.description,
    inLanguage: o.lang,
    isPartOf: { "@id": WEBSITE },
    ...(o.mainEntity ? { mainEntity: { "@id": o.mainEntity } } : {}),
    ...(trail.length > 1 ? { breadcrumb: { "@id": `${url}#breadcrumb` } } : {}),
  };
  const breadcrumb: Node = {
    "@type": "BreadcrumbList",
    "@id": `${url}#breadcrumb`,
    itemListElement: trail.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${SITE}/${o.lang}${path}` })),
  };
  return {
    "@context": "https://schema.org",
    "@graph": [org, website, page, ...(trail.length > 1 ? [breadcrumb] : []), ...(o.extra ?? [])],
  };
}

/** An ordered list of links, for the library and motion index pages. */
export function itemList(id: string, items: Array<{ name: string; url: string }>): Node {
  return {
    "@type": "ItemList",
    "@id": id,
    numberOfItems: items.length,
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, url: it.url })),
  };
}

/** One font family: a free creative work with its licence, its source and its download. */
export function fontNode(font: LibraryFont, lang: Locale, description: string, category: string): Node {
  const url = `${SITE}/${lang}/fonts/${font.slug}`;
  return {
    "@type": "CreativeWork",
    "@id": `${url}#font`,
    name: font.name,
    description,
    url,
    genre: category,
    image: `${SITE}/og/fonts/${font.slug}.png`,
    keywords: lang === "mk" ? "фонт, македонска кирилица, кирилица, слободна лиценца" : "font, typeface, Macedonian Cyrillic, Cyrillic, open licence",
    inLanguage: "mk",
    isAccessibleForFree: true,
    license: LICENCE_URL[font.licence],
    copyrightNotice: font.copyright,
    dateModified: font.testedAt,
    encoding: { "@type": "MediaObject", contentUrl: SITE + encodeURI(font.zipFile), encodingFormat: "application/zip" },
    ...(font.status === "rebuilt-mk" || font.originalName !== font.name
      ? { isBasedOn: { "@type": "CreativeWork", name: font.originalName, url: font.source.url } }
      : { sameAs: font.source.url }),
    publisher: { "@id": ORG },
    mainEntityOfPage: { "@id": `${url}#webpage` },
  };
}

/** One motion preset: a code sample anyone may copy. */
export function motionNode(m: Motion, lang: Locale): Node {
  const url = `${SITE}/${lang}/motion/${m.id}`;
  return {
    "@type": "SoftwareSourceCode",
    "@id": `${url}#preset`,
    name: m.name[lang],
    description: m.desc[lang],
    url,
    codeSampleType: "code snippet",
    programmingLanguage: m.js ? ["HTML", "CSS", "JavaScript"] : ["HTML", "CSS"],
    inLanguage: lang,
    isAccessibleForFree: true,
    publisher: { "@id": ORG },
    mainEntityOfPage: { "@id": `${url}#webpage` },
  };
}

/** A guide page as an article published by the project. */
export function articleNode(lang: Locale, path: string, headline: string, description: string, sections: string[]): Node {
  const url = `${SITE}/${lang}${path}`;
  return {
    "@type": "Article",
    "@id": `${url}#article`,
    headline,
    description,
    inLanguage: lang,
    articleSection: sections,
    about: { "@type": "Thing", name: lang === "mk" ? "Македонска кирилица" : "Macedonian Cyrillic", sameAs: "https://en.wikipedia.org/wiki/Macedonian_alphabet" },
    image: `${SITE}/og.png`,
    author: { "@id": ORG },
    publisher: { "@id": ORG },
    mainEntityOfPage: { "@id": `${url}#webpage` },
  };
}
