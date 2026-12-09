import Link from "next/link";
import { notFound } from "next/navigation";
import { formatDate, getDict, isLocale } from "@/lib/i18n";
import { pageMeta, SEO } from "@/lib/meta";
import { getFailed } from "@/lib/fonts";
import JsonLd from "@/components/JsonLd";
import { pageGraph } from "@/lib/schema";

export async function generateMetadata({ params }: PageProps<"/[lang]/fonts/failed">) {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return pageMeta(lang, "/fonts/failed", SEO[lang].failed.title, SEO[lang].failed.description);
}

export default async function FailedPage({ params }: PageProps<"/[lang]/fonts/failed">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const d = getDict(lang);
  const t = d.failed;
  const failed = getFailed();
  const ld = pageGraph({ lang, path: "/fonts/failed", type: "CollectionPage", name: SEO[lang].failed.title, description: SEO[lang].failed.description, crumbs: [[d.nav.library, "/fonts"], [t.title, "/fonts/failed"]] });
  return (
    <section className="sec wrap">
      <JsonLd data={ld} />
      <div className="grid">
        <div className="rail">
          <b>{t.rail}</b>
          <span>{t.railNote}</span>
        </div>
        <div className="main">
          <h1 className="page-h1">{t.h2}</h1>
          {failed.length === 0 ? (
            <p>{t.none}</p>
          ) : (
            <ul className="failed-list">
              {failed.map((f, i) => (
                <li key={f.name + i}>
                  <div>
                    <h3>{f.name}</h3>
                    <small>{d.cat[f.category]}</small>
                  </div>
                  <ul>
                    {f.reasonCodes.map((code, j) => (
                      <li key={j}>
                        {code === "other" || !t.codes[code] ? f.reasons[j] ?? t.codes.other : t.codes[code]}
                        {code === "missing-letters" && f.missingLetters && (
                          <>: <span className="missing-letters" lang="mk">{[...f.missingLetters].join(" ")}</span></>
                        )}
                      </li>
                    ))}
                  </ul>
                  <div style={{ textAlign: "right" }}>
                    <small>{d.tested} {formatDate(f.testedAt, lang)}</small>
                    <br />
                    <a className="bar" href={f.sourceUrl} rel="noopener" style={{ fontSize: "var(--t-ui)" }}>{t.source}</a>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <p style={{ marginTop: "var(--s4)" }}>
            <Link className="bar" href={`/${lang}/fonts`}>{d.lib.title}</Link>
          </p>
        </div>
      </div>
    </section>
  );
}
