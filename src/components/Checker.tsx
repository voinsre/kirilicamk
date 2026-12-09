"use client";

// The real checker and fixer, running in this browser. The engine (engine/mkfont.py on fontTools,
// under Pyodide) runs in a Web Worker loaded from /engine/worker.mjs; every file it needs is served
// by this site. The visitor's font is read with File.arrayBuffer() and handed to the worker; it is
// never sent anywhere. Previews use blob: URLs of the original and fixed bytes.

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { FontCategory, LibraryFont } from "@/lib/catalog";
import type { Dict, Locale } from "@/lib/i18n";
import { MK_EXTRA, MK_PAIRS, canSet, previewStyle } from "@/lib/fonts";
import { useItalicGuard, useLazyFace } from "./useFace";

const MAX = 20 * 1024 * 1024;
const FORM_LETTERS = ["г", "д", "п", "т", "б", "ѓ"];
type Status = "not-applicable" | "ok" | "fixable-auto" | "fixable-with-caveats" | "not-fixable" | "info";

/* Report shape (subset used here); see _prototypes/fixer-prototype/README.md and engine/mkfont.py. */
interface Verdict { status: Status; detail: string; cursiveItalic?: boolean }
interface Report {
  font: { family: string; fullName: string; postScriptName: string; outlines: string; variable: boolean };
  style: { italic: boolean };
  coverage: { required: string; present: string; missing: string };
  forms: Record<string, { status: Status; default?: { shape: string }; target?: { source: string } | null; defaultIsLocalized?: boolean }>;
  italicBe?: { now: string; afterDefaultFix: string };
  naming: { defaultFamily: string; familyNameRequired: boolean; fallbackFamily: string };
  experimental: { tier3OnlyLetters: string[]; tier3Output: boolean };
  library: { eligible: boolean };
  verdicts: { coverage: Verdict; italicForms: Verdict; macedonianLanguageSystem: Verdict; overall: Status };
}
interface FixLog {
  actions: Array<{ type: string; char?: string; source?: string; to?: string; table?: string; experimental?: boolean }>;
  skipped: Array<{ char?: string; why?: string }>;
  output: { family: string; fullName: string; postScriptName: string };
  experimental: boolean;
}
type Msg = { id?: number; ok?: boolean; type?: string; stage?: string; error?: string; [k: string]: unknown };

type T = Dict["check"] & { cats: Record<FontCategory, string>; right: string; wrong: string };

function useEngine() {
  const worker = useRef<Worker | null>(null);
  const pending = useRef(new Map<number, (m: Msg) => void>());
  const seq = useRef(0);
  const [state, setState] = useState<{ phase: "loading" | "ready" | "error"; stage?: string; ms?: number }>({ phase: "loading" });

  const call = useCallback((msg: Record<string, unknown>, transfer: Transferable[] = []) => {
    const id = ++seq.current;
    return new Promise<Msg>((resolve, reject) => {
      pending.current.set(id, (m) => (m.ok ? resolve(m) : reject(new Error(String(m.error)))));
      worker.current?.postMessage({ ...msg, id }, transfer);
    });
  }, []);

  useEffect(() => {
    const w = new Worker("/engine/worker.mjs", { type: "module", name: "mkfont" });
    worker.current = w;
    const map = pending.current;
    w.onmessage = (e: MessageEvent<Msg>) => {
      const m = e.data;
      if (m.type === "progress") { setState({ phase: "loading", stage: m.stage }); return; }
      const cb = m.id != null ? map.get(m.id) : undefined;
      if (cb) { map.delete(m.id!); cb(m); }
    };
    w.onerror = () => setState({ phase: "error" });
    const id = ++seq.current;
    map.set(id, (m) => setState(m.ok ? { phase: "ready", ms: Number(m.ms) } : { phase: "error" }));
    w.postMessage({ id, type: "init" });
    return () => { w.terminate(); worker.current = null; map.clear(); };
  }, []);

  return { state, call };
}

function sniff(b: Uint8Array): "font" | "woff" | "woff2" | "other" {
  const tag = String.fromCharCode(b[0], b[1], b[2], b[3]);
  if (tag === "wOF2") return "woff2";
  if (tag === "wOFF") return "woff";
  if (tag === "OTTO" || tag === "true" || tag === "ttcf" || (b[0] === 0 && b[1] === 1 && b[2] === 0 && b[3] === 0)) return "font";
  return "other";
}

function guessCategory(name: string): FontCategory {
  const n = name.toLowerCase();
  if (/mono|code|courier|console/.test(n)) return "monospace";
  if (/script|hand|brush|vibes|cursive|calligra/.test(n)) return "cursive";
  if (/display|poster|headline|title/.test(n)) return "display";
  if (/sans|grotesk|gothic|ui\b|arial|helvet|verdana/.test(n)) return "sans-serif";
  return "serif";
}

const fill = (s: string, map: Record<string, string>) => s.replace(/\{(\w)\}|\{(\w+)\}/g, (_, a, b) => map[a ?? b] ?? "");

function StatusDd({ s, t }: { s: Status; t: T }) {
  const cls = s === "ok" ? "yes" : s === "not-fixable" ? "no" : "";
  return <dd className={"st " + cls}>{t.status[s] ?? s}</dd>;
}

function Similar({ font, href, cat }: { font: LibraryFont; href: string; cat: string }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const s = previewStyle(font);
  const face = useLazyFace(ref, s);
  const guard = useItalicGuard(s, face);
  const state = face === "wait" || guard === "wait" ? "wait" : face;
  const own = canSet(s, font.name, guard); // italic rule: a name with г д п т б never goes into an untrusted italic
  return (
    <li>
      <Link href={href} ref={ref}>
        <span className="nm" data-face={state === "wait" ? "wait" : undefined} style={own ? { fontFamily: `"${s.cssFamily}", var(--sans)`, fontStyle: s.italic ? "italic" : "normal" } : undefined}>{font.name}</span>
        <small>{cat}</small>
      </Link>
    </li>
  );
}

export default function Checker({ lang, t, fonts }: { lang: Locale; t: T; fonts: LibraryFont[] }) {
  const { state: engine, call } = useEngine();
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState<"" | "checking" | "fixing">("");
  const [msg, setMsg] = useState("");
  const [file, setFile] = useState<{ name: string; bytes: ArrayBuffer; ext: string } | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [scan, setScan] = useState(99);
  const [experimental, setExperimental] = useState(false);
  const [fixed, setFixed] = useState<{ url: string; origUrl: string; log: FixLog; after: Report; fam: string; origFam: string } | null>(null);
  const [cat, setCat] = useState<FontCategory>("serif");
  const input = useRef<HTMLInputElement>(null);
  const uid = useRef(0);
  const queued = useRef<File | null>(null);

  const reset = () => {
    setReport(null); setFixed(null); setMsg(""); setExperimental(false);
  };
  useEffect(() => () => { if (fixed) { URL.revokeObjectURL(fixed.url); URL.revokeObjectURL(fixed.origUrl); } }, [fixed]);

  const run = useCallback(async (f: File) => {
    reset();
    if (f.size > MAX) { setMsg(t.tooBig); return; }
    const bytes = await f.arrayBuffer();
    const kind = sniff(new Uint8Array(bytes.slice(0, 4)));
    if (kind === "woff2") { setMsg(t.isWoff2); return; }
    if (kind === "woff") { setMsg(t.isWoff); return; }
    if (kind === "other") { setMsg(t.wrongType); return; }
    if (engine.phase !== "ready") { queued.current = f; setFile({ name: f.name, bytes, ext: "" }); return; }
    const ext = /\.otf$/i.test(f.name) || String.fromCharCode(...new Uint8Array(bytes.slice(0, 4))) === "OTTO" ? "otf" : "ttf";
    setFile({ name: f.name, bytes, ext });
    setBusy("checking");
    try {
      const m = await call({ type: "check", bytes: bytes.slice(0) });
      const r = m.report as Report;
      setReport(r);
      const g = guessCategory(r.font.family);
      setCat(fonts.some((f) => f.category === g) ? g : fonts.find((f) => f.category === "serif")?.category ?? fonts[0]?.category ?? g);
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      setScan(calm ? 99 : 0);
    } catch {
      setMsg(t.engineError);
    } finally {
      setBusy("");
    }
  }, [call, engine.phase, t, fonts]);

  // a file dropped while the engine was still loading runs as soon as it is ready
  useEffect(() => {
    if (engine.phase === "ready" && queued.current) { const f = queued.current; queued.current = null; run(f); }
  }, [engine.phase, run]);

  // checker cells fill in order, 38 ms each (skipped with reduced motion)
  useEffect(() => {
    if (scan >= MK_PAIRS.length + MK_EXTRA.length) return;
    const id = window.setTimeout(() => setScan((s) => s + 1), 38);
    return () => clearTimeout(id);
  }, [scan]);

  const doFix = async () => {
    if (!file || !report) return;
    setBusy("fixing"); setMsg("");
    try {
      const m = await call({ type: "fix", bytes: file.bytes.slice(0), options: { experimental } });
      const font = new Uint8Array(m.font as ArrayBuffer);
      const n = ++uid.current;
      const type = file.ext === "otf" ? "font/otf" : "font/ttf";
      const url = URL.createObjectURL(new Blob([font], { type }));
      const origUrl = URL.createObjectURL(new Blob([file.bytes], { type }));
      const fam = `kmk-fixed-${n}`, origFam = `kmk-orig-${n}`;
      const desc = { style: report.style.italic ? "italic" : "normal" } as FontFaceDescriptors;
      const faces = [new FontFace(origFam, `url(${origUrl})`, desc), new FontFace(fam, `url(${url})`, desc)];
      await Promise.all(faces.map((x) => x.load().then((f) => document.fonts.add(f))));
      setFixed({ url, origUrl, log: m.log as FixLog, after: m.after as Report, fam, origFam });
    } catch {
      setMsg(t.engineError);
    } finally {
      setBusy("");
    }
  };

  const onFiles = (list: FileList | null) => { const f = list?.[0]; if (f) run(f); };
  const pick = () => { if (input.current) { input.current.value = ""; input.current.click(); } };

  // ----- derived report pieces -----
  const missing = new Set(report ? [...report.coverage.missing] : []);
  const pairOk = (u: string, l: string) => !missing.has(u) && !missing.has(l);
  const present = MK_PAIRS.filter(([u, l]) => pairOk(u, l)).length;
  const shownPresent = Math.min(present, MK_PAIRS.slice(0, scan).filter(([u, l]) => pairOk(u, l)).length);
  const extraMissing = MK_EXTRA.filter((c) => missing.has(c) || missing.has(c.toUpperCase()));
  // Effective verdict: "fixable with caveats" only counts as fixable when a default fix (tiers 1 and 2)
  // makes the font correct (library.eligible). Otherwise only the experimental tier 3 could help, so the
  // visitor is told it is not fixable and offered the experimental switch and similar library fonts.
  const engineOverall = report?.verdicts.overall;
  const overall: Status | undefined = engineOverall === "fixable-with-caveats" && report && !report.library.eligible ? "not-fixable" : engineOverall;
  const tier3 = report?.experimental.tier3OnlyLetters ?? [];
  const canFix = !!report && (overall === "fixable-auto" || overall === "fixable-with-caveats" || (experimental && tier3.length > 0));
  // (overall is the effective verdict above, so a font only tier 3 can change needs the experimental switch)
  const showSimilar = !!report && overall === "not-fixable";
  const similar = fonts
    .filter((f) => f.category === cat)
    .sort((a, b) => Number(report?.style.italic ? b.hasMacedonianItalic : 0) - Number(report?.style.italic ? a.hasMacedonianItalic : 0))
    .slice(0, 6);

  const changeText = (a: FixLog["actions"][number]) => {
    switch (a.type) {
      case "cmap-remap": return fill(t.chRemap, { c: a.char ?? "", src: a.source ?? "" });
      case "cmap-add": case "add-glyph": return fill(t.chAdd, { c: a.char ?? "" });
      case "add-glyph+cmap-remap": return fill(t.chExperimental, { c: a.char ?? "" });
      case "add-langsys": return t.chLangsys;
      case "rename": return fill(t.chRename, { n: a.to ?? "" });
      case "drop-table": return fill(t.chDrop, { t: a.table ?? "" });
      default: return null;
    }
  };
  const stageText = engine.stage === "engine" ? t.stageEngine : t.stageRuntime;
  const sampleStyle = (fam: string) => ({ fontFamily: `"${fam}", var(--sans)`, fontStyle: report?.style.italic ? "italic" : "normal" });

  return (
    <div className="check">
      <div
        className={"drop" + (over ? " over" : "")}
        onDragEnter={(e) => { e.preventDefault(); setOver(true); }}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={(e) => { e.preventDefault(); setOver(false); }}
        onDrop={(e) => { e.preventDefault(); setOver(false); onFiles(e.dataTransfer.files); }}
      >
        <div>
          <strong>{t.drop}</strong>
          <p>{t.dropNote}</p>
          <p className="note">{t.woff2}</p>
        </div>
        <div>
          <button type="button" className="btn ghost" onClick={pick}>{t.choose}</button>
          <input ref={input} type="file" accept=".ttf,.otf,font/ttf,font/otf" hidden onChange={(e) => onFiles(e.target.files)} />
        </div>
        <div className="engine-state" role="status" aria-live="polite">
          {engine.phase === "loading" && (<>{t.loadingEngine}: {stageText}. {t.loadingNote}<span className="meter" aria-hidden="true" /></>)}
          {engine.phase === "ready" && !busy && <>{t.ready} {t.privacy}</>}
          {engine.phase === "ready" && busy && (<>{busy === "checking" ? t.checking : t.fixing}: {file?.name}<span className="meter" aria-hidden="true" /></>)}
          {engine.phase === "error" && t.engineFailed}
        </div>
      </div>

      <div className="report" aria-live="polite">
        {msg && <p className="msg">{msg}</p>}
        {!report && !msg && file && engine.phase === "loading" && <p className="msg">{t.loadingEngine}: {file.name}</p>}
        {!report && !msg && !file && (
          // before a file: what the report will cover, so the column is never an empty band
          <div className="idle">
            <div className="rep-h"><span className="tag">{t.idleTitle}</span><span>{t.privacy}</span></div>
            <ol className="idle-list">
              <li><b>{t.rows.coverage}</b><span>{t.idleCoverage}</span></li>
              <li><b>{t.rows.italicForms} <span lang="mk">г, д, п, т</span></b><span>{t.idleForms}</span></li>
              <li><b>{t.rows.mkd}</b><span>{t.idleMkd}</span></li>
              <li><b>{t.rows.naming}</b><span>{t.idleNaming}</span></li>
            </ol>
          </div>
        )}
        {report && (
          <>
            <div className="rep-h"><span className="tag">{t.report}</span><span>{file?.name} · {report.font.fullName}</span></div>
            <div className="score">
              <b>{shownPresent} / 31</b>
              <span>{t.lettersOf} {extraMissing.length ? `(${t.extraMissing} ${extraMissing.join(" ")})` : `(${t.extraOk})`}</span>
            </div>
            <ul className={"abc" + (scan < 33 ? " scan" : "")} lang="mk">
              {[...MK_PAIRS.map(([u, l]) => [u + l, pairOk(u, l)] as const), ...MK_EXTRA.map((c) => [c, !extraMissing.includes(c)] as const)].map(([g, ok], i) => (
                <li key={g} className={(i < scan ? "on" : "") + (ok ? "" : " miss")}>{g}</li>
              ))}
            </ul>
            <dl className="checks">
              <div>
                <dt>{t.rows.coverage}{report.coverage.missing && <small>{t.missing}: <span className="missing-letters" lang="mk">{[...report.coverage.missing].join(" ")}</span></small>}</dt>
                <StatusDd s={report.verdicts.coverage.status} t={t} />
              </div>
              <div>
                <dt>
                  {t.rows.italicForms} <span lang="mk">{FORM_LETTERS.filter((c) => report.forms[c] && report.forms[c].status !== "info").join(", ")}</span>
                  <small>
                    {!report.style.italic ? t.uprightStyle
                      : report.verdicts.italicForms.cursiveItalic === false ? t.slantedUpright
                      : FORM_LETTERS.filter((c) => report.forms[c]).map((c) => {
                          const f = report.forms[c];
                          // a letter the engine config leaves alone (policy "keep", status "info") is reported as unchanged, without a verdict on its shape
                          if (f.status === "info") return <span key={c} style={{ display: "block" }}><span lang="mk">{c}</span>: {t.letterKept}</span>;
                          const mk = f.defaultIsLocalized || f.status === "ok";
                          return <span key={c} style={{ display: "block" }}><span lang="mk">{c}</span>: {mk ? t.letterMk : t.letterRussian}{f.target?.source && !mk ? `; ${t.letterMk} ${t.letterFrom} ${f.target.source}` : ""}{f.status !== "ok" && f.status !== "fixable-auto" ? `, ${(t.status[f.status] ?? f.status).toLowerCase()}` : ""}</span>;
                        })}
                  </small>
                </dt>
                <StatusDd s={report.verdicts.italicForms.status} t={t} />
              </div>
              <div>
                <dt>{t.rows.mkd}{lang === "en" && <small>{report.verdicts.macedonianLanguageSystem.detail}</small>}</dt>
                <StatusDd s={report.verdicts.macedonianLanguageSystem.status} t={t} />
              </div>
              {report.style.italic && report.italicBe && report.italicBe.now !== "upright" && (
                <div>
                  <dt>{t.rows.be}</dt>
                  <dd>{report.italicBe.now === "serbian-type" ? t.beSerbian : t.beStandard}{report.italicBe.afterDefaultFix !== report.italicBe.now ? `; ${t.beAfter}: ${report.italicBe.afterDefaultFix === "serbian-type" ? t.beSerbian : t.beStandard}` : ""}</dd>
                </div>
              )}
              <div>
                <dt>{t.rows.naming}{report.naming.familyNameRequired && <small>{t.nameReserved}</small>}</dt>
                <dd>{report.naming.familyNameRequired ? report.naming.fallbackFamily : report.naming.defaultFamily}</dd>
              </div>
            </dl>

            <div className="verdict">
              <p>{t.verdict[overall ?? "not-applicable"]}</p>
              {(canFix || tier3.length > 0) && !fixed && (
                <button type="button" className="btn" disabled={!canFix || !!busy} onClick={doFix}>
                  <span>{busy === "fixing" ? t.fixing : t.fix}</span><i className="arrow"></i>
                </button>
              )}
            </div>

            {tier3.length > 0 && !fixed && (
              <label className="exp">
                <input type="checkbox" checked={experimental} onChange={(e) => setExperimental(e.target.checked)} />
                <span>
                  <b>{t.experimental}</b>
                  {t.experimentalLabel} {t.experimentalLetters} <span lang="mk">{tier3.join(" ")}</span>
                </span>
              </label>
            )}

            {fixed && (
              <>
                <div className="ab">
                  <div>
                    <div className="cap"><span className="tag"><i></i>{t.before}</span><span>{report.font.fullName}. {t.previewNote}</span></div>
                    <span className="sample" lang="" style={sampleStyle(fixed.origFam)}>{t.sampleWord}</span>
                    <span className="sample small" lang="" style={sampleStyle(fixed.origFam)}>бгдпт ѓќѕљњџј ѐѝ</span>
                  </div>
                  <div>
                    <div className="cap"><span className="tag on"><i></i>{t.afterLabel}</span><span>{fixed.log.output.fullName}</span></div>
                    <span className="sample" lang="" style={sampleStyle(fixed.fam)}>{t.sampleWord}</span>
                    <span className="sample small" lang="" style={sampleStyle(fixed.fam)}>бгдпт ѓќѕљњџј ѐѝ</span>
                  </div>
                </div>
                <div className="verdict">
                  <p>{t.after}: {t.verdict[fixed.after.verdicts.overall] ?? ""}</p>
                </div>
                <div className="after-acts">
                  <a className="btn" href={fixed.url} download={`${fixed.log.output.postScriptName}.${file?.ext || "ttf"}`}>
                    <span>{t.downloadFixed}</span><i className="arrow down"></i>
                  </a>
                  <button type="button" className="linkbtn bar" onClick={() => { reset(); setFile(null); pick(); }}>{t.another}</button>
                </div>
                <p className="tag" style={{ marginTop: "var(--s5)", fontSize: "var(--t-ui)" }}>{t.changes}</p>
                <ul className="changes" lang={lang}>
                  {fixed.log.actions.map(changeText).filter(Boolean).map((s, i) => <li key={i}>{s}</li>)}
                  {fixed.log.skipped.filter((s) => s.char).map((s, i) => <li key={"s" + i}>{fill(t.chSkipped, { c: s.char ?? "" })}</li>)}
                  {!fixed.log.actions.some((a) => a.type !== "rename") && <li>{t.noChanges}</li>}
                </ul>
              </>
            )}

            {showSimilar && (
              <div className="similar">
                <p className="tag" style={{ fontSize: "var(--t-ui)", margin: 0 }}>{t.similar}</p>
                <p style={{ fontSize: "var(--t-ui)" }}>{t.similarNote}</p>
                <div className="chips" role="group" aria-label={t.similarCategory}>
                  {(Object.keys(t.cats) as FontCategory[]).map((c) => (
                    <button key={c} type="button" className="chip bar" aria-pressed={c === cat} onClick={() => setCat(c)}>{t.cats[c]}</button>
                  ))}
                </div>
                <ul>
                  {similar.map((f) => <Similar key={f.slug} font={f} href={`/${lang}/fonts/${f.slug}`} cat={t.cats[f.category]} />)}
                </ul>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
