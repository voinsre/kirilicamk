import { notFound } from "next/navigation";
import Library from "@/components/Library";
import { getDict, isLocale } from "@/lib/i18n";
import { pageMeta } from "@/lib/meta";
import { getFonts } from "@/lib/fonts";

export async function generateMetadata({ params }: PageProps<"/[lang]/fonts">) {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDict(lang).lib;
  return pageMeta(lang, "/fonts", t.title, t.description);
}

export default async function LibraryPage({ params }: PageProps<"/[lang]/fonts">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const d = getDict(lang);
  const t = d.lib;
  return (
    <section className="sec wrap">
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
