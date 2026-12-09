"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { getDict, locales, swapLocale, type Locale } from "@/lib/i18n";

// Language links for the header (short: МК / EN) and the footer (long: Македонски / English).
// They keep the query (library filters) and the hash when switching.
export default function LangSwitch({ lang, long = false, className = "lang" }: { lang: Locale; long?: boolean; className?: string }) {
  const pathname = usePathname() || `/${lang}`;
  const router = useRouter();
  return (
    <div className={className} role="group" aria-label={getDict(lang).langGroup}>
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
              const extra = window.location.search + window.location.hash;
              if (extra && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
                e.preventDefault();
                router.push(href + extra);
              }
            }}
          >
            {long ? getDict(l).langName : l === "mk" ? "МК" : "EN"}
          </Link>
        );
      })}
    </div>
  );
}
