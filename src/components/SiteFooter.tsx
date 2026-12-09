import Link from "next/link";
import { getDict, type Locale } from "@/lib/i18n";

export default function SiteFooter({ lang }: { lang: Locale }) {
  const t = getDict(lang).footer;
  const L = (p: string) => `/${lang}${p}`;
  return (
    <footer className="site wrap">
      <div className="grid">
        <div className="c1">
          <p className="big">{t.big}</p>
          <p>{t.licences}</p>
        </div>
        <ul className="c2">
          <li><Link className="bar" href={L("/about")}>{t.about}</Link></li>
          <li><Link className="bar" href={L("/licences")}>{t.licencesLink}</Link></li>
          <li><Link className="bar" href={L("/submit")}>{t.submit}</Link></li>
        </ul>
        <ul className="c3">
          <li><Link className="bar" href={L("/fonts")}>{t.library}</Link></li>
          <li><Link className="bar" href={L("/check")}>{t.check}</Link></li>
          <li><Link className="bar" href={L("/learn")}>{t.learn}</Link></li>
          <li><Link className="bar" href={L("/fonts/failed")}>{t.failed}</Link></li>
        </ul>
      </div>
      <div className="fine">
        <span><span lang="mk">КирилицаМК</span> · kirilicamk.com</span>
        <span>{t.setIn}</span>
        <span>{t.noTracking}</span>
      </div>
    </footer>
  );
}
