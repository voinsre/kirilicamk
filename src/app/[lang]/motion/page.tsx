import { notFound } from "next/navigation";
import MotionLibrary from "@/components/motion/MotionLibrary";
import { isLocale } from "@/lib/i18n";
import { pageMeta } from "@/lib/meta";
import { BASE_CSS, motions, presetCss } from "@/lib/motions";
import { fontFor } from "@/lib/motions-fonts";
import { motionDict } from "@/lib/motions-i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/motion">) {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = motionDict(lang);
  return pageMeta(lang, "/motion", t.title, t.description.replace("{n}", String(motions.length)));
}

export default async function MotionPage({ params }: PageProps<"/[lang]/motion">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = motionDict(lang);
  const items = motions.map((m) => ({ id: m.id, font: fontFor(m) }));
  // every preset's own CSS, the same text its page exports
  const css = [BASE_CSS, ...motions.map((m, i) => presetCss(m, items[i].font, false))].join("\n\n");

  return (
    <section className="sec wrap">
      <style>{css}</style>
      <div className="grid">
        <div className="rail">
          <b>{t.rail}</b>
          <span>{t.railNote}</span>
        </div>
        <div className="main">
          <div className="mhead">
            <h1 className="page-h1">{t.h1}</h1>
            <p>{t.lead.replace("{n}", String(motions.length))}</p>
          </div>
          <div className="fhead-facts">
            {t.facts.map((f) => <span key={f}>{f}</span>)}
          </div>
          <MotionLibrary items={items} lang={lang} />
        </div>
      </div>
    </section>
  );
}
