// 404 for URLs that match no route at all (the root layout lives in app/[lang], so it cannot wrap them).
// Macedonian is the default language; the English page is one click away.
import type { Metadata } from "next";
import "./globals.css";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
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
        <SiteHeader lang="mk" />
        <main id="content">
          <NotFoundBody lang="mk" />
        </main>
        <SiteFooter lang="mk" />
      </body>
    </html>
  );
}
