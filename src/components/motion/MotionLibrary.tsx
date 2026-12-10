"use client";

import { useState } from "react";
import type { Locale } from "@/lib/i18n";
import { motionDict } from "@/lib/motions-i18n";
import { CATEGORIES, getMotion, type MotionCategory, type MotionFont } from "@/lib/motions";
import { score } from "@/lib/search";
import MotionCard from "./MotionCard";

export default function MotionLibrary({ items, lang }: { items: Array<{ id: string; font: MotionFont }>; lang: Locale }) {
  const t = motionDict(lang);
  const [cat, setCat] = useState<MotionCategory | "all">("all");
  const [q, setQ] = useState("");
  const catOf = (id: string) => getMotion(id)!.category;
  const query = q.trim();
  const found = (id: string) => {
    const m = getMotion(id)!;
    return !query || score(query, m.name[lang], `${m.name.mk} ${m.name.en} ${m.desc.mk} ${m.desc.en} ${t.cat[m.category]}`) > 0;
  };
  const shown = items.filter((x) => (cat === "all" || catOf(x.id) === cat) && found(x.id));
  const n = (c: MotionCategory) => items.filter((x) => catOf(x.id) === c).length;

  return (
    <>
      <label className="field search msearch">
        <span className="vh">{t.search}</span>
        <i className="glass" aria-hidden="true"></i>
        <input className="text-in" type="search" value={q} placeholder={t.search} onChange={(e) => setQ(e.target.value)} />
      </label>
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
      {shown.length === 0 && (
        <p className="msg mnone">
          {t.none} <button type="button" className="inline-link" onClick={() => { setQ(""); setCat("all"); }}>{t.clear}</button>
        </p>
      )}
    </>
  );
}
