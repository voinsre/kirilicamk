import Link from "next/link";
import { notFound } from "next/navigation";
import MotionStudio from "@/components/motion/MotionStudio";
import { Comments, LikeButton, ShareButtons, StatBadge } from "@/components/engage";
import { isLocale, type Locale } from "@/lib/i18n";
import { pageMeta, SITE } from "@/lib/meta";
import { motionNode, pageGraph } from "@/lib/schema";
import JsonLd from "@/components/JsonLd";
import { getMotion, motionNo, motions } from "@/lib/motions";
import { fontsFor } from "@/lib/motions-fonts";
import { motionDict } from "@/lib/motions-i18n";

export async function generateStaticParams() {
  return motions.map((m) => ({ id: m.id }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/motion/[id]">) {
  const { lang, id } = await params;
  const m = getMotion(id);
  if (!isLocale(lang) || !m) return {};
  const t = motionDict(lang);
  return pageMeta(lang, `/motion/${m.id}`, `${m.name[lang]} · ${t.title}`, t.metaDesc(m.name[lang], m.desc[lang]));
}

// Prerendered whole, not inside Suspense, so the text is in the first HTML (see the font page).
export default function MotionPresetPage({ params }: PageProps<"/[lang]/motion/[id]">) {
  return <Body params={params} />;
}

async function Body({ params }: { params: PageProps<"/[lang]/motion/[id]">["params"] }) {
  const { lang, id } = await params;
  const m = getMotion(id);
  if (!isLocale(lang) || !m) notFound();
  const L: Locale = lang;
  const t = motionDict(L);
  const fonts = fontsFor(m);
  const i = motions.indexOf(m);
  const prev = motions[(i + motions.length - 1) % motions.length];
  const next = motions[(i + 1) % motions.length];

  const ld = pageGraph({
    lang: L, path: `/motion/${m.id}`, type: "ItemPage", name: `${m.name[L]} · ${t.title}`, description: t.metaDesc(m.name[L], m.desc[L]),
    crumbs: [[t.title, "/motion"], [m.name[L], `/motion/${m.id}`]], mainEntity: `${SITE}/${L}/motion/${m.id}#preset`,
    extra: [motionNode(m, L)],
  });

  return (
    <section className="sec wrap">
      <JsonLd data={ld} />
      <div className="grid">
        <div className="rail">
          <b><Link className="bar" href={`/${L}/motion`}>{t.rail}</Link></b>
          <span>{t.preset} {motionNo(m.id)}</span>
        </div>
        <div className="main">
          <div className="fhead">
            <h1 className="page-h1">{m.name[L]}</h1>
          </div>
          <p className="based">{m.desc[L]}</p>
          <div className="share-row"><ShareButtons url={`/${L}/motion/${m.id}`} title={`${m.name[L]} · ${t.title}`} lang={L} /></div>
          <div className="mhead-row">
            <LikeButton kind="motion" id={m.id} lang={L} />
            <StatBadge kind="motion" id={m.id} stat="downloads" lang={L} />
            <StatBadge kind="motion" id={m.id} stat="comments" lang={L} />
          </div>
          <div className="fhead-facts">
            <span>{t.cat[m.category]}</span>
            <span>{t.split[m.split]}</span>
            <span>{m.loop ? t.loops : t.once}</span>
            <span>{m.js ? t.withJs : t.cssOnly}</span>
            <span>{t.font}: <Link className="inline-link" href={`/${L}/fonts/${fonts[0].slug}`}>{fonts[0].name}</Link></span>
            <span className="ok">{t.free}</span>
          </div>

          <MotionStudio id={m.id} fonts={fonts} lang={L} />

          <nav className="mnav" aria-label={t.allPresets}>
            <Link className="bar" href={`/${L}/motion/${prev.id}`}><small>{t.prev}</small>{prev.name[L]}</Link>
            <Link className="bar mid" href={`/${L}/motion`}>{t.allPresets}</Link>
            <Link className="bar" href={`/${L}/motion/${next.id}`}><small>{t.next}</small>{next.name[L]}</Link>
          </nav>

          <div className="mcomments"><Comments kind="motion" id={m.id} lang={L} /></div>
        </div>
      </div>
    </section>
  );
}
