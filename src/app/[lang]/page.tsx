import Link from "next/link";
import { notFound } from "next/navigation";
import HeroPair from "@/components/HeroPair";
import MotionPreset from "@/components/MotionPreset";
import FeaturedStrip from "@/components/FeaturedStrip";
import SecHead from "@/components/SecHead";
import { getDict, isLocale } from "@/lib/i18n";
import { pageMeta } from "@/lib/meta";
import { MK_PAIRS, featured, getFonts, cpShort } from "@/lib/fonts";
import JsonLd from "@/components/JsonLd";
import { pageGraph } from "@/lib/schema";

export async function generateMetadata({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDict(lang);
  return pageMeta(lang, "", `КирилицаМК · ${t.home.title}`, t.home.description, { absoluteTitle: true });
}

const SEVEN_PAIRS: Array<[string, string]> = [["Ѓ", "ѓ"], ["Ќ", "ќ"], ["Ѕ", "ѕ"], ["Љ", "љ"], ["Њ", "њ"], ["Џ", "џ"], ["Ј", "ј"]];
const PRINT_LINE = "в г д ж з и к л п т ц ш";
const SPEC_LINE = "Ѕидарски пејзаж: шугав билмез со чудење џвака ќофте";

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const d = getDict(lang);
  const t = d.home;
  const c = d.check;
  const picks = featured(4);
  const kinds = Object.fromEntries(picks.map((f) => [f.slug, d.cat[f.category]]));
  const all = getFonts();
  const withItalic = all.filter((f) => f.hasMacedonianItalic).length;
  const L = (p: string) => `/${lang}${p}`;
  const learn: Array<[string, string, string, string]> = lang === "mk"
    ? [["different", "Што е различно", t.l1, "гдпт"], ["install", "Инсталирање фонт", t.l2, "Аа"], ["language", "Јазикот во програмите", t.l3, "MKD"], ["alphabet", "Азбуката", t.l4, "ЃЌЅ"]]
    : [["different", "What is different", t.l1, "гдпт"], ["install", "Installing a font", t.l2, "Аа"], ["language", "The language setting in apps", t.l3, "MKD"], ["alphabet", "The alphabet", t.l4, "ЃЌЅ"]];

  const ld = pageGraph({ lang, path: "", name: `КирилицаМК · ${t.title}`, description: t.description });
  return (
    <>
      <JsonLd data={ld} />
      <section className="hero wrap">
        <HeroPair t={{ ...t, wrong: d.wrong, right: d.right, fixed: d.fixed }} />

        <div className="grid intro">
          <h1>{t.h1}</h1>
          <div className="lead">
            <p>{t.lead}</p>
            <div className="acts">
              <Link className="btn" href={L("/fonts")}>
                <span>{t.openLibrary}</span>
                <i className="arrow"></i>
              </Link>
              <Link className="bar" href={L("/check")}>{t.checkOwn}</Link>
            </div>
          </div>
        </div>
      </section>

      {/* 01: what goes wrong. Missing letters, then print shapes from another language. */}
      <section className="sec wrap" aria-labelledby="s1">
        <SecHead n="01" tag={t.n1Tag} title={t.n1Title} note={t.n1Note} id="s1" />
        <div className="seven-h">
          <span className="tag">{t.sevenTag}</span>
          <span>{t.sevenNote}</span>
        </div>
        <div className="seven" lang="mk">
          {SEVEN_PAIRS.map(([u, l]) => (
            <div key={u}>
              <span>{u} {l}</span>
              <small>U+{cpShort(u)} · {cpShort(l)}</small>
            </div>
          ))}
        </div>

        {/* Print: Sofia Sans draws Macedonian text with Bulgarian shapes. Only the language tag differs. */}
        <div className="seven-h">
          <span className="tag">{t.printKind}</span>
          <span>{t.printNote}</span>
        </div>
        <div className="shape">
          <div data-example="wrong">
            <div className="cap">
              <span className="tag"><i></i>{d.wrong}</span>
              <span>{t.printWrong}</span>
            </div>
            <span className="w" lang="mk" aria-hidden="true">типографија</span>
            <span className="l" lang="mk" aria-hidden="true">{PRINT_LINE}</span>
          </div>
          <div className="good" data-example="right">
            <div className="cap">
              <span className="tag"><i></i>{d.right}</span>
              <span>{t.printRight}</span>
            </div>
            <span className="w" lang="ru" aria-hidden="true"><b>т</b><b>и</b><b>п</b>о<b>г</b>раф<b>и</b>ја</span>
            <span className="l" lang="ru" aria-hidden="true">{PRINT_LINE}</span>
          </div>
        </div>
      </section>

      {/* 02: the library, as live specimens with the numbers beside them. */}
      <section className="sec wrap" aria-labelledby="s2">
        <SecHead n="02" tag={t.n2Tag} title={t.n2Title} id="s2"
          action={<Link className="bar" href={L("/fonts")}>{t.featuredAll} ({all.length})<i className="arrow" aria-hidden="true"></i></Link>} />
        <div className="grid lib-teaser">
          <dl className="stats">
            <div><dt>{t.statFonts}</dt><dd>{all.length}</dd></div>
            <div><dt>{t.statItalic}</dt><dd>{withItalic}</dd></div>
            <div><dt>{t.statLetters}</dt><dd>31<small>/31</small></dd></div>
          </dl>
          <div className="lt-list">
            {picks.length > 0 && <FeaturedStrip fonts={picks} lang={lang} kinds={kinds} text={SPEC_LINE} open={d.lib.open} />}
            <div className="lt-foot">
              <p>{t.pathLibText}</p>
              <Link className="btn" href={L("/fonts")}><span>{t.openLibrary}</span><i className="arrow"></i></Link>
            </div>
          </div>
        </div>
      </section>

      {/* 03: the checker, with what a report looks like. */}
      <section className="sec wrap" aria-labelledby="s3">
        <SecHead n="03" tag={t.n3Tag} title={t.n3Title} id="s3" />
        <div className="grid ck-teaser">
          <div className="ck-steps">
            <ol>
              <li><span className="num">1</span>{t.step1}</li>
              <li><span className="num">2</span>{t.step2}</li>
              <li><span className="num">3</span>{t.step3}</li>
            </ol>
            <p className="ck-note">{c.privacy}</p>
            <Link className="btn" href={L("/check")}><span>{t.checkOwn}</span><i className="arrow"></i></Link>
          </div>
          <figure className="ck-sample" aria-label={t.sampleReport}>
            <figcaption className="rep-h"><span className="tag">{t.sampleReport}</span><span>{t.sampleFont}</span></figcaption>
            <div className="score"><b>31/31</b><span>{c.lettersOf}</span></div>
            <ul className="abc" lang="mk" aria-hidden="true">
              {MK_PAIRS.map(([u]) => <li key={u} className={"гдпт".includes(u.toLowerCase()) ? "fixme" : undefined}>{u}</li>)}
            </ul>
            <dl className="checks">
              <div><dt>{c.rows.coverage}</dt><dd className="st yes">{c.status.ok}</dd></div>
              <div><dt>{c.rows.italicForms} <span lang="mk">г, д, п, т</span></dt><dd className="st no">{c.status["fixable-auto"]}</dd></div>
              <div><dt>{c.rows.mkd}</dt><dd className="st no">{c.status["fixable-auto"]}</dd></div>
            </dl>
            <p className="ck-verdict">{c.verdict["fixable-auto"]}</p>
          </figure>
        </div>
      </section>

      {/* 04: motion. The preset is built by the motion library; this is its teaser. */}
      <section className="sec wrap" id="motion" aria-labelledby="s4">
        <SecHead n="04" tag={t.n4Tag} title={t.n4Title} id="s4" note={d.motion.railNote} />
        <div className="grid">
          <div className="main motion-teaser">
            <MotionPreset t={d.motion} />
          </div>
        </div>
      </section>

      {/* 05: learn. */}
      <section className="sec wrap" aria-labelledby="s5">
        <SecHead n="05" tag={t.n5Tag} title={t.n5Title} id="s5" />
        <ul className="learn-cards">
          {learn.map(([id, title, note, glyph], i) => (
            <li key={id}>
              <Link href={L(`/learn#${id}`)}>
                <span className="lc-n">{String(i + 1).padStart(2, "0")}</span>
                <span className="lc-g" lang="mk" aria-hidden="true">{glyph}</span>
                <strong>{title}</strong>
                <span className="lc-t">{note}</span>
                <i className="arrow" aria-hidden="true"></i>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
