import { notFound } from "next/navigation";
import Checker from "@/components/Checker";
import { getDict, isLocale } from "@/lib/i18n";
import { pageMeta, SEO } from "@/lib/meta";
import { getFonts } from "@/lib/fonts";
import JsonLd from "@/components/JsonLd";
import { pageGraph } from "@/lib/schema";

export async function generateMetadata({ params }: PageProps<"/[lang]/check">) {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return pageMeta(lang, "/check", SEO[lang].check.title, SEO[lang].check.description);
}

export default async function CheckPage({ params }: PageProps<"/[lang]/check">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const d = getDict(lang);
  const t = d.check;
  const ld = pageGraph({ lang, path: "/check", name: SEO[lang].check.title, description: SEO[lang].check.description, crumbs: [[d.nav.check, "/check"]] });
  return (
    <section className="sec wrap">
      <JsonLd data={ld} />
      <div className="grid">
        <div className="rail"><b>{t.rail}</b><span>{t.railNote}</span></div>
        <div className="main">
          <h1 className="page-h1">{t.title}</h1>
          <Checker lang={lang} fonts={getFonts()} t={{ ...t, cats: d.cat, right: d.right, wrong: d.wrong }} />
        </div>
      </div>
    </section>
  );
}
