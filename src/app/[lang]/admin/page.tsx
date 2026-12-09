import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { engageStrings } from "@/components/engage/strings";
import { isLocale } from "@/lib/i18n";
import AdminPanel from "./AdminPanel";

// Private page: not linked from anywhere, not indexed, disallowed in robots.ts. The page itself
// holds no data; everything comes from /api/engage/admin, which checks the admin cookie.
export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false, nocache: true } };

export default async function AdminPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <section className="sec wrap">
      <div className="grid">
        <div className="rail"><b>Admin</b></div>
        <div className="main">
          <h1 className="page-h1">{engageStrings(lang).admin.title}</h1>
          <AdminPanel lang={lang} />
        </div>
      </div>
    </section>
  );
}
