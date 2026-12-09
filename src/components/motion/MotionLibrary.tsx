"use client";

import { useState } from "react";
import type { Locale } from "@/lib/i18n";
import { motionDict } from "@/lib/motions-i18n";
import { CATEGORIES, getMotion, type MotionCategory, type MotionFont } from "@/lib/motions";
import MotionCard from "./MotionCard";

export default function MotionLibrary({ items, lang }: { items: Array<{ id: string; font: MotionFont }>; lang: Locale }) {
  const t = motionDict(lang);
  const [cat, setCat] = useState<MotionCategory | "all">("all");
  const catOf = (id: string) => getMotion(id)!.category;
  const shown = cat === "all" ? items : items.filter((x) => catOf(x.id) === cat);
  const n = (c: MotionCategory) => items.filter((x) => catOf(x.id) === c).length;

  return (
    <>
      <fieldset className="fgroup mfilter">
        <legend>{t.filter}</legend>
        <div className="chips">
          <button type="button" className="chip" aria-pressed={cat === "all"} onClick={() => setCat("all")}>
            {t.all} <small>{items.length}</small>
          </button>
          {CATEGORIES.filter((c) => n(c) > 0).map((c) => (
            <button key={c} type="button" className="chip" aria-pressed={cat === c} onClick={() => setCat(cat === c ? "all" : c)}>
              {t.cat[c]} <small>{n(c)}</small>
            </button>
          ))}
        </div>
      </fieldset>
      <div className="resbar">
        <span className="count" role="status" aria-live="polite">{t.count(shown.length)}</span>
        <span>{t.free}</span>
      </div>
      <div className="mgrid">
        {shown.map((x) => <MotionCard key={x.id} id={x.id} font={x.font} lang={lang} />)}
      </div>
    </>
  );
}
