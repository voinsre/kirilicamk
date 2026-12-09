"use client";

// Font page tester: a large editable specimen with a style picker, size and axis sliders,
// then every offered style as its own row with its own axis sliders and file download.
// Italic styles follow the italic rule in lib/fonts.ts: hidden until checked, and a style that is
// not Macedonian italic only ever shows SAFE_TEXT (never г, д, п, т, б).

import { useEffect, useState, type AnchorHTMLAttributes, type CSSProperties, type HTMLAttributes } from "react";
import type { FontAxis, FontStyle } from "@/lib/catalog";
import { SAFE_TEXT, italicTrusted, specimenText } from "@/lib/fonts";
import { useFace, useItalicGuard, type Guard } from "./useFace";
import { trackDownload } from "@/components/engage";

export type SpecimenText = {
  size: string; sizePx: string; download: string; specimen: string; variable: string; styleLabels: Record<string, string>;
};

const axisName: Record<string, string> = { wght: "Weight", wdth: "Width", opsz: "Optical size", slnt: "Slant", ital: "Italic" };
const axisNameMk: Record<string, string> = { wght: "Тежина", wdth: "Ширина", opsz: "Оптичка големина", slnt: "Наклон", ital: "Курзив" };

function faceCss(s: FontStyle, axes: Record<string, number>): CSSProperties {
  const vs = s.axes.map((a) => `"${a.tag}" ${axes[a.tag] ?? a.default}`).join(", ");
  return {
    fontFamily: `"${s.cssFamily}", var(--sans)`,
    fontStyle: s.italic ? "italic" : "normal",
    fontWeight: s.axes.find((a) => a.tag === "wght") ? axes.wght ?? s.weight : s.weight,
    fontVariationSettings: vs || undefined,
  };
}

function useStyleGuard(s: FontStyle): Guard {
  const face = useFace(s);
  const guard = useItalicGuard(s, face);
  return face === "wait" ? "wait" : guard;
}

function Axes({ axes, values, onChange, lang }: { axes: FontAxis[]; values: Record<string, number>; onChange: (tag: string, v: number) => void; lang: string }) {
  if (!axes.length) return null;
  return (
    <div className="axes">
      {axes.map((a) => (
        <label key={a.tag}>
          <span>{(lang === "mk" ? axisNameMk : axisName)[a.tag] ?? a.tag} <code>{a.tag}</code></span>
          <input type="range" min={a.min} max={a.max} step={a.max - a.min > 20 ? 1 : 0.1} value={values[a.tag] ?? a.default} onChange={(e) => onChange(a.tag, Number(e.target.value))} />
          <output>{values[a.tag] ?? a.default}</output>
        </label>
      ))}
    </div>
  );
}

function StyleRow({ s, slug, label, text, size, built, axes, setAxis, t, lang }: {
  s: FontStyle; slug: string; label: string; text: string; size: string; built?: string; axes: Record<string, number>; setAxis: (tag: string, v: number) => void; t: SpecimenText; lang: string;
}) {
  const guard = useStyleGuard(s);
  return (
    <li>
      <div className="meta">
        <h3>{label}</h3>
        <div className="facts">
          <span>{s.variable ? `${t.variable}, ${s.axes.map((a) => `${a.tag} ${a.min}–${a.max}`).join(", ")}` : String(s.weight)}</span>
          <span>{size}</span>
          {built && <span lang={lang}>{built}</span>}
        </div>
        <div className="acts2"><a className="bar" href={s.file} download onClick={() => trackDownload("font", slug)}>{t.download}<i className="arrow down" aria-hidden="true"></i></a></div>
      </div>
      <Axes axes={s.axes} values={axes} onChange={setAxis} lang={lang} />
      <p className="spec" lang="mk" style={faceCss(s, axes)} data-face={guard === "wait" ? "wait" : undefined}>{specimenText(s, text, guard)}</p>
    </li>
  );
}

// Uncontrolled: the text it starts with is fixed at mount, so React never rewrites it while someone types.
function Editable({ seed, onText, ...rest }: { seed: string; onText: (v: string) => void } & HTMLAttributes<HTMLParagraphElement>) {
  const [start] = useState(seed);
  return (
    <p {...rest} lang="mk" contentEditable suppressContentEditableWarning spellCheck={false}
      onInput={(e) => onText(e.currentTarget.textContent || "")}
      onPaste={(e) => { e.preventDefault(); document.execCommand("insertText", false, e.clipboardData.getData("text/plain")); }}>
      {start}
    </p>
  );
}

export default function FontSpecimen({ styles, slug, t, lang, initial, fileSizes, first, builtNotes = {} }: {
  styles: FontStyle[]; slug: string; t: SpecimenText; lang: string; initial: string; fileSizes: Record<string, string>; first: number; builtNotes?: Record<string, string>;
}) {
  const [text, setText] = useState(initial);
  const [size, setSize] = useState(96);
  // narrow screens start smaller so the specimen reads as a line, not a column of words
  useEffect(() => { const w = window.innerWidth; if (w < 860) queueMicrotask(() => setSize(w < 520 ? 44 : 60)); }, []);
  const [pick, setPick] = useState(first);
  const [axes, setAxes] = useState<Record<string, Record<string, number>>>({});
  const cur = styles[pick] ?? styles[0];
  const curGuard = useStyleGuard(cur);
  const setAxis = (id: string) => (tag: string, v: number) => setAxes((a) => ({ ...a, [id]: { ...a[id], [tag]: v } }));
  const label = (s: FontStyle) => t.styleLabels[s.label] ?? s.label;
  // editable only in a style allowed to show every letter; otherwise a fixed line of SAFE_TEXT
  const editable = italicTrusted(cur) && curGuard !== "bad";
  const bigStyle = { ...faceCss(cur, axes[cur.id] ?? {}), ["--size" as string]: size };

  return (
    <>
      <div className="specbar">
        {styles.length > 1 && (
          <div className="stylepick chips" role="group" aria-label={lang === "mk" ? "Стилови" : "Styles"}>
            {styles.map((s, i) => (
              <button key={s.id} type="button" className="chip" aria-pressed={i === pick} onClick={() => setPick(i)}>{label(s)}</button>
            ))}
          </div>
        )}
        <label className="size">
          <span>{t.size}</span>
          <input type="range" min={20} max={220} value={size} aria-label={t.sizePx} onChange={(e) => setSize(Number(e.target.value))} />
          <output>{size}</output>
        </label>
        <Axes axes={cur.axes} values={axes[cur.id] ?? {}} onChange={setAxis(cur.id)} lang={lang} />
      </div>
      {editable ? (
        <Editable
          key={"edit-" + cur.id}
          seed={text}
          onText={setText}
          className="big-spec"
          aria-label={t.specimen}
          data-face={curGuard === "wait" ? "wait" : undefined}
          style={bigStyle}
        />
      ) : (
        <p key={"safe-" + cur.id} className="big-spec" lang="mk" style={bigStyle}>{SAFE_TEXT}</p>
      )}

      <ul className="styles">
        {styles.map((s) => (
          <StyleRow key={s.id} s={s} slug={slug} label={label(s)} text={text || initial} size={fileSizes[s.id]} built={builtNotes[s.id]} axes={axes[s.id] ?? {}} setAxis={setAxis(s.id)} t={t} lang={lang} />
        ))}
      </ul>
    </>
  );
}

/** A download link that counts the download for a font (zip or single file). The count never blocks the download.
 *  Lives here so server pages reach it through this client module. */
export function TrackedDownload({ id, ...rest }: { id: string } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a {...rest} onClick={(e) => { trackDownload("font", id); rest.onClick?.(e); }} />;
}
