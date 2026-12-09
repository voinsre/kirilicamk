"use client";

// The library: one shared control bar (your text, size, search) and five filter groups.
// Inside a group, options combine with OR; groups combine with AND. Filter state lives in the
// URL query (?style=serif,display&form=italic&status=rebuilt&be=serbian&weights=variable&q=...)
// so links are shareable. The full, unfiltered list is in the server HTML; the query is applied
// after load. Each row loads its own font only when it comes near the viewport.

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { LibraryFont } from "@/lib/catalog";
import { fontCount, type Dict, type Locale } from "@/lib/i18n";
import { hasUpright, previewStyle, specimenText, weightRange } from "@/lib/fonts";
import { useItalicGuard, useLazyFace } from "./useFace";
import WeightField from "./WeightField";

type Group = "style" | "form" | "status" | "be" | "weights";
type Filters = Record<Group, string[]>;
const GROUPS: Group[] = ["style", "form", "status", "be", "weights"];
const EMPTY: Filters = { style: [], form: [], status: [], be: [], weights: [] };

const test: Record<Group, (f: LibraryFont, v: string) => boolean> = {
  style: (f, v) => f.category === v,
  form: (f, v) => (v === "upright" ? hasUpright(f) : v === "italic" ? f.hasMacedonianItalic : false),
  status: (f, v) => (v === "published" ? f.status === "as-published" : v === "rebuilt" ? f.status === "rebuilt-mk" : false),
  be: (f, v) => (v === "serbian" ? f.italicBe === "serbian-type" : v === "standard" ? f.italicBe === "standard" : false),
  weights: (f, v) => f.weights === v,
};

function matches(f: LibraryFont, flt: Filters, q: string, skip?: Group) {
  for (const g of GROUPS) {
    if (g === skip || !flt[g].length) continue;
    if (!flt[g].some((v) => test[g](f, v))) return false;
  }
  if (q) {
    const n = q.toLowerCase();
    if (!f.name.toLowerCase().includes(n) && !f.originalName.toLowerCase().includes(n)) return false;
  }
  return true;
}

function readQuery(): { flt: Filters; q: string } {
  const sp = new URLSearchParams(window.location.search);
  const flt = { ...EMPTY };
  for (const g of GROUPS) flt[g] = (sp.get(g) || "").split(",").filter(Boolean);
  return { flt, q: sp.get("q") || "" };
}

function writeQuery(flt: Filters, q: string) {
  const sp = new URLSearchParams();
  for (const g of GROUPS) if (flt[g].length) sp.set(g, flt[g].join(","));
  if (q) sp.set("q", q);
  const s = sp.toString().replace(/%2C/g, ",");
  const url = window.location.pathname + (s ? "?" + s : "") + window.location.hash;
  if (url !== window.location.pathname + window.location.search + window.location.hash) window.history.replaceState(null, "", url);
}

function Row({ font, lang, t, text, size, italicFirst, cat }: {
  font: LibraryFont; lang: Locale; t: Dict["lib"] & { size: string; download: string; letters31: string; basedOn: string }; text: string; size: number; italicFirst: boolean; cat: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const style = previewStyle(font, italicFirst);
  const face = useLazyFace(ref, style);
  const guard = useItalicGuard(style, face);
  // the italic rule (lib/fonts.ts): hidden until the guard has run, SAFE_TEXT if the italic is not Macedonian
  const state = face === "wait" || guard === "wait" ? "wait" : face;
  const shown = specimenText(style, text, guard);
  const wr = weightRange(font);
  const wght = style.axes.find((a) => a.tag === "wght");
  const weightFact = font.weights === "variable" ? t.factVar : font.weights === "multiple" ? t.factMulti : t.factSingle;
  const css = {
    fontFamily: `"${style.cssFamily}", var(--sans)`,
    fontStyle: style.italic ? "italic" : "normal",
    fontWeight: style.weight,
    ["--size" as string]: size,
  };
  const live = font.category === "monospace" && !!wght;
  return (
    <article className="font" ref={ref}>
      <header className="meta">
        <h3><Link href={`/${lang}/fonts/${font.slug}`}>{font.name}</Link></h3>
        <div className="facts">
          {font.name !== font.originalName && <span>{t.basedOn} {font.originalName}</span>}
          <span>{cat}</span>
          <span>{weightFact.replace("{a}", String(wr.min)).replace("{b}", String(wr.max))}</span>
          <span>{font.licence === "OFL-1.1" ? "OFL 1.1" : "Apache 2.0"}</span>
          <span className="ok">{t.letters31}</span>
          {font.hasMacedonianItalic && <span>{t.factMkItalic}</span>}
          {font.status === "rebuilt-mk" && <span>{t.statusRebuilt}</span>}
        </div>
        <div className="acts2">
          <Link className="bar" href={`/${lang}/fonts/${font.slug}`}>{t.open}</Link>
          <a className="bar" href={font.zipFile} download>{t.download}</a>
        </div>
      </header>
      {live ? (
        <>
          <WeightField text={shown} min={wght!.min} max={wght!.max} style={css} faceState={state} />
          <p className="hint">{t.hint}</p>
        </>
      ) : (
        <p className="spec" lang="mk" style={css} data-face={state === "wait" ? "wait" : undefined}>{shown}</p>
      )}
    </article>
  );
}

export default function Library({ fonts, lang, t, cats }: {
  fonts: LibraryFont[]; lang: Locale; t: Dict["lib"] & { size: string; sizePx: string; download: string; letters31: string; basedOn: string }; cats: Record<string, string>;
}) {
  const [flt, setFlt] = useState<Filters>(EMPTY);
  const [q, setQ] = useState("");
  const [text, setText] = useState("");
  const [size, setSize] = useState(72);
  const ready = useRef(false);

  useEffect(() => {
    const init = readQuery();
    const small = window.innerWidth < 700;
    queueMicrotask(() => {
      setFlt(init.flt);
      setQ(init.q);
      if (small) setSize(40);
      ready.current = true;
    });
  }, []);
  useEffect(() => { if (ready.current) writeQuery(flt, q); }, [flt, q]);

  const options: Record<Group, Array<[string, string]>> = {
    style: (["serif", "sans-serif", "monospace", "display", "cursive"] as const).map((c) => [c, cats[c]]),
    form: [["upright", t.formUpright], ["italic", t.formItalic]],
    status: [["published", t.statusPublished], ["rebuilt", t.statusRebuilt]],
    be: [["serbian", t.beSerbian], ["standard", t.beStandard]],
    weights: [["single", t.wSingle], ["multiple", t.wMultiple], ["variable", t.wVariable]],
  };
  const legends: Record<Group, string> = { style: t.gStyle, form: t.gForm, status: t.gStatus, be: t.gBe, weights: t.gWeights };

  const shown = useMemo(() => fonts.filter((f) => matches(f, flt, q.trim())), [fonts, flt, q]);
  const active = GROUPS.some((g) => flt[g].length) || q.trim() !== "";
  const toggle = (g: Group, v: string) =>
    setFlt((cur) => ({ ...cur, [g]: cur[g].includes(v) ? cur[g].filter((x) => x !== v) : [...cur[g], v] }));
  const italicFirst = flt.form.includes("italic") && !flt.form.includes("upright");
  const sample = text.trim() ? text : t.sample;

  return (
    <>
      <div className="controls">
        <label className="field">
          <span>{t.yourText}</span>
          <input className="text-in" type="text" lang="mk" value={text} placeholder={t.sample} onChange={(e) => setText(e.target.value)} />
        </label>
        <label className="size">
          <span>{t.size}</span>
          <input type="range" min={20} max={220} value={size} aria-label={t.sizePx} onChange={(e) => setSize(Number(e.target.value))} />
          <output>{size}</output>
        </label>
        <label className="field">
          <span className="vh">{t.search}</span>
          <input className="text-in" type="search" value={q} placeholder={t.search} onChange={(e) => setQ(e.target.value)} />
        </label>
      </div>

      <div className="filters" role="group" aria-label={t.filters}>
        {GROUPS.map((g) => (
          <fieldset className="fgroup" key={g}>
            <legend>{legends[g]}</legend>
            <div className="chips">
              {options[g].map(([v, label]) => {
                const n = fonts.filter((f) => matches(f, flt, q.trim(), g) && test[g](f, v)).length;
                return (
                  <button key={v} type="button" className="chip bar" aria-pressed={flt[g].includes(v)} onClick={() => toggle(g, v)}>
                    {label} <span aria-hidden="true">({n})</span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        ))}
      </div>

      <div className="resbar">
        <span className="count" role="status" aria-live="polite">{fontCount(shown.length, lang)}</span>
        {active && (
          <button type="button" className="linkbtn bar" onClick={() => { setFlt(EMPTY); setQ(""); }}>{t.clear}</button>
        )}
      </div>

      {shown.length === 0 ? (
        <div className="empty">
          <p>{t.empty}</p>
          <span>{t.emptyHint} </span>
          <button type="button" className="linkbtn bar" onClick={() => { setFlt(EMPTY); setQ(""); }}>{t.clear}</button>
        </div>
      ) : (
        <ul className="fonts">
          {shown.map((f) => (
            <li key={f.slug}>
              <Row font={f} lang={lang} t={t} text={sample} size={size} italicFirst={italicFirst} cat={cats[f.category]} />
            </li>
          ))}
        </ul>
      )}
      <div className="lib-foot">
        <Link className="bar" href={`/${lang}/fonts/failed`}>{t.failedLink}</Link>
      </div>
    </>
  );
}
