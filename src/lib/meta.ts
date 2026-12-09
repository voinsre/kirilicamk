import type { Metadata } from "next";
import { locales, type Locale } from "./i18n";

export const SITE = "https://kirilicamk.com";
export const SITE_NAME = "КирилицаМК";

/** Title, description, canonical, hreflang alternates and Open Graph for one page.
 *  `path` is the part after the locale, e.g. "/fonts" or "" for the home page. */
export function pageMeta(lang: Locale, path: string, title: string, description: string, opts: { absoluteTitle?: boolean } = {}): Metadata {
  const languages: Record<string, string> = {};
  for (const l of locales) languages[l] = `/${l}${path}`;
  languages["x-default"] = `/mk${path}`;
  return {
    title: opts.absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: `/${lang}${path}`, languages },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: lang === "mk" ? "mk_MK" : "en_GB",
      alternateLocale: lang === "mk" ? ["en_GB"] : ["mk_MK"],
      url: `/${lang}${path}`,
      title: opts.absoluteTitle ? title : `${title} · ${SITE_NAME}`,
      description,
      images: [{ url: "/og.png", width: 1200, height: 630, alt: SITE_NAME }],
    },
    twitter: { card: "summary_large_image", images: ["/og.png"] },
  };
}
