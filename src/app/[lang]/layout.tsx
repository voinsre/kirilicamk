import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import "../globals.css";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import AnalyticsGate from "@/components/AnalyticsGate";
import { getDict, isLocale, locales } from "@/lib/i18n";
import { SITE, SITE_NAME } from "@/lib/meta";
import { fontVars } from "@/lib/site-fonts";

// G-XXXXXXXXXX. Unset (local development, previews) means no analytics tag at all.
const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

export async function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  const t = getDict(isLocale(lang) ? lang : "mk");
  return {
    metadataBase: new URL(SITE),
    title: { default: `${SITE_NAME} · ${t.home.title}`, template: `%s · ${SITE_NAME}` },
    description: t.home.description,
    applicationName: SITE_NAME,
    icons: { icon: [{ url: "/favicon.svg", type: "image/svg+xml" }] },
  };
}

export const viewport: Viewport = { themeColor: "#F2EFE9", colorScheme: "light" };

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <html lang={lang} className={fontVars}>
      <body>
        <SiteHeader lang={lang} />
        <main id="content">{children}</main>
        <SiteFooter lang={lang} />
        {GA_ID ? <AnalyticsGate gaId={GA_ID} /> : null}
      </body>
    </html>
  );
}
