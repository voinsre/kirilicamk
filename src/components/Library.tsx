"use client";

// The library: a sticky bar (your text, size, search, then five filter dropdowns and a sort control),
// the active filters as removable chips, and the list. Inside a group, options combine with OR;
// groups combine with AND. Filter and sort state lives in the URL query
// (?style=serif,display&form=italic&status=rebuilt&be=serbian&weights=variable&q=...&sort=liked)
// so links are shareable. The full, unfiltered list is in the server HTML; the query is applied
// after load. Each row loads its own font only when it comes near the viewport.

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { LibraryFont } from "@/lib/catalog";
import { fontCount, listLetters, type Dict, type Locale } from "@/lib/i18n";
import { hasUpright, previewStyle, specimenText, weightRange } from "@/lib/fonts";
import { LikeButton, StatBadge, trackDownload, useEngageStats, type EngageStats } from "@/components/engage";
import { useItalicGuard, useLazyFace } from "./useFace";
import WeightField from "./WeightField";

type Group = "style" | "form" | "status" | "be" | "weights";
type Filters = Record<Group, string[]>;
type Sort = "name" | "liked" | "downloads" | "comments" | "newest";
const GROUPS: Group[] = ["style", "form", "status", "be", "weights"];
const EMPTY: Filters = { style: [], form: [], status: [], be: [], weights: [] };
const SORTS: Sort[] = ["name", "liked", "downloads", "comments", "newest"];
const STAT_OF: Partial<Record<Sort, keyof EngageStats>> = { liked: "likes", downloads: "downloads", comments: "comments" };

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

function readQuery(): { flt: Filters; q: string; sort: Sort } {
  const sp = new URLSearchParams(window.location.search);
  const flt = { ...EMPTY };
  for (const g of GROUPS) flt[g] = (sp.get(g) || "").split(",").filter(Boolean);
  const s = sp.get("sort") as Sort | null;
  return { flt, q: sp.get("q") || "", sort: s && SORTS.includes(s) ? s : "name" };
}

function writeQuery(flt: Filters, q: string, sort: Sort) {
  const sp = new URLSearchParams();
  for (const g of GROUPS) if (flt[g].length) sp.set(g, flt[g].join(","));
  if (q) sp.set("q", q);
  if (sort !== "name") sp.set("sort", sort);
  const s = sp.toString().replace(/%2C/g, ",");
  const url = window.location.pathname + (s ? "?" + s : "") + window.location.hash;
  if (url !== window.location.pathname + window.location.search + window.location.hash) window.history.replaceState(null, "", url);
}

type T = Dict["lib"] & { size: string; sizePx: string; download: string; letters31: string; basedOn: string };

/** One filter group as a dropdown: a button with the group's name and how many options are on, and a panel of checkboxes. */
function Dropdown({ g, label, open, setOpen, options, counts, on, toggle, clear, t }: {
  g: Group; label: string; open: boolean; setOpen: (g: Group | null) => void; options: Array<[string, string]>;
  counts: number[]; on: string[]; toggle: (v: string) => void; clear: () => void; t: T;
}) {
  const box = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const id = `filter-${g}`;
  const close = useCallback((focus: boolean) => { setOpen(null); if (focus) btn.current?.focus(); }, [setOpen]);

  useEffect(() => {
    if (!open) return;
    panel.current?.querySelector("input")?.focus({ preventScroll: true });
    const down = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) close(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); close(true); } };
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", down); document.removeEventListener("keydown", key); };
  }, [open, close]);

  return (
    <div
      className={"dd" + (open ? " open" : "")}
      ref={box}
      onBlur={(e) => { if (open && e.relatedTarget && !box.current?.contains(e.relatedTarget as Node)) setOpen(null); }}
    >
      <button ref={btn} type="button" className="dd-btn" aria-expanded={open} aria-controls={id} data-group={g} onClick={() => setOpen(open ? null : g)}>
        <span>{label}</span>
        {on.length > 0 && <span className="dd-n" aria-label={`${on.length} ${t.selected}`}>{on.length}</span>}
        <i className="chev" aria-hidden="true"></i>
      </button>
      <div className="dd-scrim" hidden={!open} aria-hidden="true" onClick={() => close(true)}></div>
      <div className="dd-panel" id={id} role="group" aria-label={label} hidden={!open} ref={panel}>
        <div className="dd-head">
          <b>{label}</b>
          <button type="button" className="dd-x" aria-label={t.close} onClick={() => close(true)}><i aria-hidden="true"></i></button>
        </div>
        <ul>
          {options.map(([v, text], i) => (
            <li key={v}>
              <label className={"opt" + (counts[i] === 0 && !on.includes(v) ? " zero" : "")}>
                <input type="checkbox" value={v} checked={on.includes(v)} onChange={() => toggle(v)} />
                <span className="opt-t">{text}</span>
                <span className="opt-n">{counts[i]}</span>
              </label>
            </li>
          ))}
        </ul>
        <div className="dd-foot">
          <button type="button" className="linkbtn bar" disabled={!on.length} onClick={clear}>{t.clearGroup}</button>
          <button type="button" className="btn small dd-done" onClick={() => close(true)}>{t.done}</button>
        </div>
      </div>
    </div>
  );
}

function Row({ font, lang, t, text, size, italicFirst, cat }: {
  font: LibraryFont; lang: Locale; t: T; text: string; size: number; italicFirst: boolean; cat: string;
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
  const built = [...new Set(font.styles.flatMap((s) => s.reconstructedLetters ?? []))];
  const href = `/${lang}/fonts/${font.slug}`;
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
        <div className="who">
          <h3><Link href={href}>{font.name}</Link></h3>
          {font.name !== font.originalName && <span className="from">{t.basedOn} <b>{font.originalName}</b></span>}
        </div>
        <div className="facts">
          <span>{cat}</span>
          <span>{weightFact.replace("{a}", String(wr.min)).replace("{b}", String(wr.max))}</span>
          <span>{font.licence === "OFL-1.1" ? "OFL 1.1" : "Apache 2.0"}</span>
          <span className="ok">{t.letters31}</span>
          {font.hasMacedonianItalic && <span className="tg">{t.factMkItalic}</span>}
          {font.status === "rebuilt-mk" && <span className="tg">{t.statusRebuilt}</span>}
          {built.length > 0 && <span className="tg built-tg" lang={lang}>{t.builtTag}:{" "}<span lang="mk">{listLetters(built, lang)}</span></span>}
        </div>
        <div className="acts2">
          <span className="eng">
            <StatBadge kind="font" id={font.slug} stat="downloads" lang={lang} />
            <LikeButton kind="font" id={font.slug} lang={lang} />
          </span>
          <Link className="bar open-l" href={href}>{t.open}<i className="arrow" aria-hidden="true"></i></Link>
          <a className="bar" href={font.zipFile} download onClick={() => trackDownload("font", font.slug)}>{t.download}<i className="arrow down" aria-hidden="true"></i></a>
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
  fonts: LibraryFont[]; lang: Locale; t: T; cats: Record<string, string>;
}) {
  const [flt, setFlt] = useState<Filters>(EMPTY);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("name");
  const [text, setText] = useState("");
  const [size, setSize] = useState(72);
  const [open, setOpen] = useState<Group | null>(null);
  const ready = useRef(false);
  const stats = useEngageStats("font");

  useEffect(() => {
    const init = readQuery();
    const small = window.innerWidth < 700;
    queueMicrotask(() => {
      setFlt(init.flt);
      setQ(init.q);
      setSort(init.sort);
      if (small) setSize(40);
      ready.current = true;
    });
  }, []);
  useEffect(() => { if (ready.current) writeQuery(flt, q, sort); }, [flt, q, sort]);

  const options: Record<Group, Array<[string, string]>> = {
    style: (["serif", "sans-serif", "monospace", "display", "cursive"] as const).map((c) => [c, cats[c]]),
    form: [["upright", t.formUpright], ["italic", t.formItalic]],
    status: [["published", t.statusPublished], ["rebuilt", t.statusRebuilt]],
    be: [["serbian", t.beSerbian], ["standard", t.beStandard]],
    weights: [["single", t.wSingle], ["multiple", t.wMultiple], ["variable", t.wVariable]],
  };
  const legends: Record<Group, string> = { style: t.gStyle, form: t.gForm, status: t.gStatus, be: t.gBe, weights: t.gWeights };
  const sortLabels: Record<Sort, string> = { name: t.sortName, liked: t.sortLiked, downloads: t.sortDownloads, comments: t.sortComments, newest: t.sortNewest };
  // engagement sorts only exist when the server has counts
  const sorts = SORTS.filter((s) => !STAT_OF[s] || stats);
  const effSort: Sort = sorts.includes(sort) ? sort : "name";

  const query = q.trim();
  const shown = useMemo(() => {
    const list = fonts.filter((f) => matches(f, flt, query));
    const key = STAT_OF[effSort];
    if (key && stats) return [...list].sort((a, b) => (stats[b.slug]?.[key] ?? 0) - (stats[a.slug]?.[key] ?? 0) || a.name.localeCompare(b.name, "en"));
    if (effSort === "newest") return [...list].sort((a, b) => b.testedAt.localeCompare(a.testedAt) || a.name.localeCompare(b.name, "en"));
    return list;
  }, [fonts, flt, query, effSort, stats]);
  const active = GROUPS.some((g) => flt[g].length) || query !== "";
  const toggle = (g: Group, v: string) =>
    setFlt((cur) => ({ ...cur, [g]: cur[g].includes(v) ? cur[g].filter((x) => x !== v) : [...cur[g], v] }));
  const clearAll = () => { setFlt(EMPTY); setQ(""); };
  const italicFirst = flt.form.includes("italic") && !flt.form.includes("upright");
  const sample = text.trim() ? text : t.sample;
  const optLabel = (g: Group, v: string) => options[g].find(([x]) => x === v)?.[1] ?? v;

  return (
    <>
      <div className="libbar">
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
          <label className="field search">
            <span className="vh">{t.search}</span>
            <i className="glass" aria-hidden="true"></i>
            <input className="text-in" type="search" value={q} placeholder={t.search} onChange={(e) => setQ(e.target.value)} />
          </label>
        </div>
        <div className="fbar" role="group" aria-label={t.filters}>
          {GROUPS.map((g) => (
            <Dropdown
              key={g}
              g={g}
              label={legends[g]}
              open={open === g}
              setOpen={setOpen}
              options={options[g]}
              counts={options[g].map(([v]) => fonts.filter((f) => matches(f, flt, query, g) && test[g](f, v)).length)}
              on={flt[g]}
              toggle={(v) => toggle(g, v)}
              clear={() => setFlt((cur) => ({ ...cur, [g]: [] }))}
              t={t}
            />
          ))}
          <label className="sort">
            <span>{t.sortLabel}</span>
            <select value={effSort} onChange={(e) => setSort(e.target.value as Sort)}>
              {sorts.map((s) => <option key={s} value={s}>{sortLabels[s]}</option>)}
            </select>
          </label>
        </div>
      </div>

      <div className="resbar">
        <span className="count" role="status" aria-live="polite">{fontCount(shown.length, lang)}</span>
        {active && (
          <ul className="actives" aria-label={t.filters}>
            {GROUPS.flatMap((g) =>
              flt[g].map((v) => (
                <li key={g + v}>
                  <button type="button" className="achip chip x" data-group={g} data-value={v} aria-label={`${t.remove}: ${legends[g]}, ${optLabel(g, v)}`} onClick={() => toggle(g, v)}>
                    <small>{legends[g]}</small> {optLabel(g, v)}<span className="xi" aria-hidden="true"></span>
                  </button>
                </li>
              )),
            )}
            {query && (
              <li>
                <button type="button" className="achip chip x" data-group="q" aria-label={`${t.remove}: ${t.searchChip.replace("{q}", query)}`} onClick={() => setQ("")}>
                  {t.searchChip.replace("{q}", query)}<span className="xi" aria-hidden="true"></span>
                </button>
              </li>
            )}
          </ul>
        )}
        {active && <button type="button" className="linkbtn bar clear-all" onClick={clearAll}>{t.clearAll}</button>}
      </div>

      {shown.length === 0 ? (
        <div className="empty">
          <p>{t.empty}</p>
          <span>{t.emptyHint} </span>
          <button type="button" className="linkbtn bar" onClick={clearAll}>{t.clear}</button>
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
