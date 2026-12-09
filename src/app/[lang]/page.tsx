import Link from "next/link";
import { notFound } from "next/navigation";
import HeroPair from "@/components/HeroPair";
import MotionPreset from "@/components/MotionPreset";
import FeaturedStrip from "@/components/FeaturedStrip";
import { getDict, isLocale } from "@/lib/i18n";
import { pageMeta } from "@/lib/meta";
import { featured, getFonts, cpShort } from "@/lib/fonts";

export async function generateMetadata({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDict(lang);
  return pageMeta(lang, "", `КирилицаМК · ${t.home.title}`, t.home.description, { absoluteTitle: true });
}

const SEVEN_PAIRS: Array<[string, string]> = [["Ѓ", "ѓ"], ["Ќ", "ќ"], ["Ѕ", "ѕ"], ["Љ", "љ"], ["Њ", "њ"], ["Џ", "џ"], ["Ј", "ј"]];
const PRINT_LINE = "в г д ж з и к л п т ц ш";

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const d = getDict(lang);
  const t = d.home;
  const picks = featured(4);
  const kinds = Object.fromEntries(picks.map((f) => [f.slug, d.cat[f.category]]));
  const total = getFonts().length;

  return (
    <>
      <section className="hero wrap">
        <HeroPair t={{ ...t, wrong: d.wrong, right: d.right, fixed: d.fixed }} />

        <div className="grid intro">
          <h1>{t.h1}</h1>
          <div className="lead">
            <p>{t.lead}</p>
            <div className="acts">
              <Link className="btn" href={`/${lang}/fonts`}>
                <span>{t.openLibrary}</span>
                <i className="arrow"></i>
              </Link>
              <Link className="bar" href={`/${lang}/check`}>{t.checkOwn}</Link>
            </div>
          </div>
        </div>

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

      <section className="sec wrap" aria-labelledby="paths-h">
        <div className="grid">
          <div className="rail"><b id="paths-h">{t.pathsTag}</b><span>{t.pathsNote}</span></div>
          <div className="main">
            <div className="paths">
              <Link href={`/${lang}/fonts`}>
                <strong>{t.pathLibTitle}</strong>
                <p>{t.pathLibText}</p>
                <span className="go">{t.openLibrary} ({total})<i className="arrow"></i></span>
              </Link>
              <Link href={`/${lang}/check`}>
                <strong>{t.pathCheckTitle}</strong>
                <p>{t.pathCheckText}</p>
                <span className="go">{d.check.choose}<i className="arrow"></i></span>
              </Link>
            </div>
            {picks.length > 0 && (
              <>
                <div className="strip-h">
                  <span className="tag">{t.featuredTag}</span>
                  <Link className="bar" href={`/${lang}/fonts`}>{t.featuredAll}</Link>
                </div>
                <FeaturedStrip fonts={picks} lang={lang} kinds={kinds} />
              </>
            )}
          </div>
        </div>
      </section>

      <section className="sec wrap" id="motion" aria-labelledby="motion-h">
        <div className="grid">
          <div className="rail"><b id="motion-h">{d.motion.rail}</b><span>{d.motion.railNote}</span></div>
          <div className="main">
            <MotionPreset t={d.motion} />
          </div>
        </div>
      </section>
    </>
  );
}
