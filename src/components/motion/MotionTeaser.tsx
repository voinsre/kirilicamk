"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { motionDict } from "@/lib/motions-i18n";
import type { MotionFont } from "@/lib/motions";
import MotionCard from "./MotionCard";

/** Three presets and the way into the library, for the home page. */
export default function MotionTeaser({ items, total, label }: { items: Array<{ id: string; font: MotionFont }>; total: number; label: string }) {
  const p = useParams<{ lang: string }>();
  const lang = p?.lang && isLocale(p.lang) ? p.lang : "mk";
  const t = motionDict(lang);
  return (
    <>
      <div className="mgrid" role="group" aria-label={label}>
        {items.map((x) => <MotionCard key={x.id} id={x.id} font={x.font} lang={lang} as="h3" />)}
      </div>
      <div className="mteaser-foot">
        <span>{t.free}</span>
        <Link className="btn" href={`/${lang}/motion`}>
          <span>{t.teaser.replace("{n}", String(total))}</span>
          <i className="arrow"></i>
        </Link>
      </div>
    </>
  );
}
