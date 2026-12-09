import { notFound } from "next/navigation";
import Library from "@/components/Library";
import { getDict, isLocale } from "@/lib/i18n";
import { pageMeta, SEO, SITE } from "@/lib/meta";
import { getFonts } from "@/lib/fonts";
import JsonLd from "@/components/JsonLd";
import { itemList, pageGraph } from "@/lib/schema";

export async function generateMetadata({ params }: PageProps<"/[lang]/fonts">) {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return pageMeta(lang, "/fonts", SEO[lang].fonts.title.replace("{n}", String(getFonts().length)), SEO[lang].fonts.description.replace("{n}", String(getFonts().length)));
}

export default async function LibraryPage({ params }: PageProps<"/[lang]/fonts">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const d = getDict(lang);
  const t = d.lib;
  const n = String(getFonts().length);
  const ld = pageGraph({
    lang, path: "/fonts", type: "CollectionPage",
    name: SEO[lang].fonts.title.replace("{n}", n), description: SEO[lang].fonts.description.replace("{n}", n),
    crumbs: [[d.nav.library, "/fonts"]], mainEntity: `${SITE}/${lang}/fonts#list`,
    extra: [itemList(`${SITE}/${lang}/fonts#list`, getFonts().map((f) => ({ name: f.name, url: `${SITE}/${lang}/fonts/${f.slug}` })))],
  });
  return (
    <section className="sec wrap">
      <JsonLd data={ld} />
      <div className="grid">
        <div className="rail"><b>{t.rail}</b><span>{t.railNote}</span></div>
        <div className="main">
          <h1 className="page-h1">{t.h2}</h1>
          <Library
            fonts={getFonts()}
            lang={lang}
            t={{ ...t, size: d.size, sizePx: d.sizePx, download: d.download, letters31: d.letters31, basedOn: d.font.basedOn }}
            cats={d.cat}
          />
        </div>
      </div>
    </section>
  );
}
