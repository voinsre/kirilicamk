"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Logo from "./Logo";
import { getDict, locales, swapLocale, type Locale } from "@/lib/i18n";

export default function SiteHeader({ lang }: { lang: Locale }) {
  const t = getDict(lang);
  const pathname = usePathname() || `/${lang}`;
  const router = useRouter();
  const links = [
    { href: `/${lang}/fonts`, label: t.nav.library },
    { href: `/${lang}/check`, label: t.nav.check },
    { href: `/${lang}/learn`, label: t.nav.learn },
  ];
  const current = (href: string) => pathname === href || pathname.startsWith(href + "/");

  return (
    <div className="wrap">
      <a className="skip" href="#content">{t.skip}</a>
      <header className="top">
        <Logo href={`/${lang}`} />
        <nav aria-label={t.nav.label}>
          {links.map((l) => (
            <Link key={l.href} className="bar" href={l.href} aria-current={current(l.href) ? "page" : undefined}>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="lang" role="group" aria-label={t.langGroup}>
          {locales.map((l) => {
            const href = swapLocale(pathname, l);
            return (
              <Link
                key={l}
                className="bar"
                href={href}
                hrefLang={l}
                lang={l}
                aria-current={l === lang ? "true" : undefined}
                onClick={(e) => {
                  // keep the query (library filters) and the hash when switching language
                  const extra = window.location.search + window.location.hash;
                  if (extra && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
                    e.preventDefault();
                    router.push(href + extra);
                  }
                }}
              >
                {l === "mk" ? "МК" : "EN"}
              </Link>
            );
          })}
        </div>
      </header>
    </div>
  );
}
