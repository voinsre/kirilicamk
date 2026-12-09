import { notFound } from "next/navigation";
import Checker from "@/components/Checker";
import { getDict, isLocale } from "@/lib/i18n";
import { pageMeta } from "@/lib/meta";
import { getFonts } from "@/lib/fonts";

export async function generateMetadata({ params }: PageProps<"/[lang]/check">) {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDict(lang).check;
  return pageMeta(lang, "/check", t.title, t.description);
}

export default async function CheckPage({ params }: PageProps<"/[lang]/check">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const d = getDict(lang);
  const t = d.check;
  return (
    <section className="sec wrap">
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
