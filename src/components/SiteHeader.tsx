"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "./Logo";
import LangSwitch from "./LangSwitch";
import SiteSearch from "./SiteSearch";
import Reveal from "./Reveal";
import { getDict, type Locale } from "@/lib/i18n";

export default function SiteHeader({ lang }: { lang: Locale }) {
  const t = getDict(lang);
  const pathname = usePathname() || `/${lang}`;
  const links = [
    { href: `/${lang}/fonts`, label: t.nav.library },
    { href: `/${lang}/check`, label: t.nav.check, short: t.nav.checkShort },
    { href: `/${lang}/motion`, label: t.nav.motion },
    { href: `/${lang}/learn`, label: t.nav.learn },
  ];
  const current = (href: string) => pathname === href || pathname.startsWith(href + "/");

  return (
    <div className="wrap" id="top">
      <a className="skip" href="#content">{t.skip}</a>
      <header className="top">
        <Logo href={`/${lang}`} />
        <nav aria-label={t.nav.label}>
          {links.map((l) => (
            <Link key={l.href} className="bar" href={l.href} aria-current={current(l.href) ? "page" : undefined}>
              {l.short ? <><span className="nl-long">{l.label}</span><span className="nl-short" aria-hidden="true">{l.short}</span></> : l.label}
            </Link>
          ))}
        </nav>
        <SiteSearch lang={lang} />
        <LangSwitch lang={lang} />
      </header>
      <Reveal />
    </div>
  );
}
