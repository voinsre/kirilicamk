import type { MetadataRoute } from "next";
import { locales } from "@/lib/i18n";
import { SITE } from "@/lib/meta";
import { getFonts } from "@/lib/fonts";
import { motionIds } from "@/lib/motions";

// Every page in both languages, each with its hreflang alternates.
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "", "/fonts", "/fonts/failed", "/check", "/learn", "/about", "/licences", "/submit",
    ...getFonts().map((f) => `/fonts/${f.slug}`),
    "/motion",
    ...motionIds.map((id) => `/motion/${id}`),
  ];
  const tested = new Map(getFonts().map((f) => [`/fonts/${f.slug}`, f.testedAt]));
  return paths.flatMap((p) =>
    locales.map((l) => ({
      url: `${SITE}/${l}${p}`,
      ...(tested.has(p) ? { lastModified: tested.get(p) } : {}),
      alternates: { languages: Object.fromEntries(locales.map((x) => [x, `${SITE}/${x}${p}`])) },
    })),
  );
}
