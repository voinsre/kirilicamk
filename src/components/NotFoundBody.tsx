import Link from "next/link";
import { getDict, type Locale } from "@/lib/i18n";

// 404 in the Црта style: the number in italic, struck through like the wrong word in the hero.
export default function NotFoundBody({ lang }: { lang: Locale }) {
  const d = getDict(lang);
  const t = d.notFound;
  const L = (p: string) => `/${lang}${p}`;
  return (
    <section className="nf wrap">
      <span className="big" aria-hidden="true">404</span>
      <div className="grid" style={{ marginTop: "var(--s5)" }}>
        <div className="main" style={{ gridColumn: "1/9" }}>
          <h1 className="page-h1">{t.h1}</h1>
          <p className="lead-p">{t.text}</p>
          <div className="acts">
            <Link className="btn" href={L("")}><span>{t.home}</span><i className="arrow"></i></Link>
            <Link className="bar" href={L("/fonts")}>{t.library}</Link>
          </div>
        </div>
      </div>
      <p className="nf-or">{t.or}</p>
      <ul className="nf-links">
        <li><Link href={L("/fonts")}>{d.nav.library}<i className="arrow" aria-hidden="true"></i></Link></li>
        <li><Link href={L("/check")}>{d.nav.check}<i className="arrow" aria-hidden="true"></i></Link></li>
        <li><Link href={L("/motion")}>{d.nav.motion}<i className="arrow" aria-hidden="true"></i></Link></li>
        <li><Link href={L("/learn")}>{d.nav.learn}<i className="arrow" aria-hidden="true"></i></Link></li>
      </ul>
    </section>
  );
}
