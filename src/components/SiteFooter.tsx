"use client";

import Link from "next/link";
import LangSwitch from "./LangSwitch";
import { getDict, type Locale } from "@/lib/i18n";

export default function SiteFooter({ lang }: { lang: Locale }) {
  const d = getDict(lang);
  const t = d.footer;
  const L = (p: string) => `/${lang}${p}`;
  return (
    <footer className="site wrap">
      <div className="grid">
        <div className="c1">
          <p className="big">{t.big}</p>
          <p>{t.licences}</p>
          <p className="fine-note">{t.noTracking}</p>
        </div>
        <nav className="c2" aria-labelledby="f-fonts">
          <p className="fh" id="f-fonts">{t.colFonts}</p>
          <ul>
            <li><Link className="bar" href={L("/fonts")}>{t.library}</Link></li>
            <li><Link className="bar" href={L("/check")}>{t.check}</Link></li>
            <li><Link className="bar" href={L("/fonts/failed")}>{t.failed}</Link></li>
            <li><Link className="bar" href={L("/motion")}>{t.motion}</Link></li>
          </ul>
        </nav>
        <nav className="c3" aria-labelledby="f-site">
          <p className="fh" id="f-site">{t.colSite}</p>
          <ul>
            <li><Link className="bar" href={L("/learn")}>{t.learn}</Link></li>
            <li><Link className="bar" href={L("/about")}>{t.about}</Link></li>
            <li><Link className="bar" href={L("/licences")}>{t.licencesLink}</Link></li>
            <li><Link className="bar" href={L("/submit")}>{t.submit}</Link></li>
          </ul>
        </nav>
        <div className="c4">
          <p className="fh">{t.colLang}</p>
          <LangSwitch lang={lang} long className="lang-long" />
        </div>
      </div>
      <div className="fine">
        <span><span lang="mk">КирилицаМК</span> · kirilicamk.com</span>
        <span>{t.setIn}</span>
        <a className="bar" href="#top">{t.top}<i className="arrow up" aria-hidden="true"></i></a>
      </div>
    </footer>
  );
}
