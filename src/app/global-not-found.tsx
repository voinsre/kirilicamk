// 404 for URLs that match no route at all (the root layout lives in app/[lang], so it cannot wrap them).
// Macedonian is the default language; the English page is one click away.
import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import Logo from "@/components/Logo";
import NotFoundBody from "@/components/NotFoundBody";
import { fontVars } from "@/lib/site-fonts";

export const metadata: Metadata = {
  title: "404 · КирилицаМК",
  icons: { icon: [{ url: "/favicon.svg", type: "image/svg+xml" }] },
};

export default function GlobalNotFound() {
  return (
    <html lang="mk" className={fontVars}>
      <body>
        <div className="wrap">
          <header className="top">
            <Logo href="/mk" />
            <div className="lang" role="group" aria-label="Јазик / Language">
              <Link className="bar" href="/mk" aria-current="true">МК</Link>
              <Link className="bar" href="/en" hrefLang="en" lang="en">EN</Link>
            </div>
          </header>
        </div>
        <main id="content">
          <NotFoundBody lang="mk" />
        </main>
      </body>
    </html>
  );
}
