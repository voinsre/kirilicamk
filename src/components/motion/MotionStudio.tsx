"use client";

// The preset page's working area: a large stage, the visitor's own text, a font from a short list,
// speed, and the three ways to take the preset away. The code shown and copied is built from the
// same strings the stage is rendering, with the text, font and speed chosen here.

import { useId, useMemo, useRef, useState } from "react";
import { trackDownload } from "@/components/engage";
import { sendEvent } from "@/lib/analytics";
import type { Locale } from "@/lib/i18n";
import { motionDict } from "@/lib/motions-i18n";
import { SPEEDS, getMotion, presetCss, type MotionFont } from "@/lib/motions";
import { buildIndexHtml, buildPrompt, buildReadme, buildSnippet, buildZipCss, fileOf } from "@/lib/motions-export";
import MotionStage from "./MotionStage";

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // older browsers and pages without clipboard permission
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.cssText = "position:fixed;left:-9999px;top:0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch {}
    ta.remove();
    return ok;
  }
}

const bytes = async (url: string) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(String(res.status));
  return new Uint8Array(await res.arrayBuffer());
};

export default function MotionStudio({ id, fonts, lang }: { id: string; fonts: MotionFont[]; lang: Locale }) {
  const m = getMotion(id)!;
  const t = motionDict(lang);
  const uid = useId();
  const [text, setText] = useState(m.text);
  const [fi, setFi] = useState(0);
  const [si, setSi] = useState(SPEEDS.indexOf(1));
  const [run, setRun] = useState(0);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ msg: string; err?: boolean; at?: "ai" | "code" } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const font = fonts[fi];
  const speed = SPEEDS[si];
  const shown = text.trim() ? text : m.text;
  const css = useMemo(() => presetCss(m, font), [m, font]);
  const code = useMemo(() => buildSnippet(m, font, shown, speed), [m, font, shown, speed]);
  const speedLabel = `${String(speed).replace(".", lang === "mk" ? "," : ".")}×`;

  const say = (msg: string, opts: { err?: boolean; at?: "ai" | "code" } = {}) => {
    setNote({ msg, ...opts });
    clearTimeout(timer.current);
    if (!opts.err) timer.current = setTimeout(() => setNote(null), 4000);
  };

  const copy = async (at: "ai" | "code") => {
    const ok = await copyText(at === "ai" ? buildPrompt(m, font, shown, speed) : code);
    if (ok) {
      say(at === "ai" ? t.copiedAi : t.copiedCode, { at });
      sendEvent(at === "ai" ? "motion_copy_ai" : "motion_copy_code", { item_id: id });
    }
    else say(t.copyFailed, { err: true });
  };

  const download = async () => {
    trackDownload("motion", id);
    setBusy(true);
    try {
      const [fontFile, licence, { zipSync, strToU8 }] = await Promise.all([bytes(font.webFile), bytes(font.licenceFile), import("fflate")]);
      const zip = zipSync({
        "index.html": strToU8(buildIndexHtml(m, shown, speed)),
        "motion.css": strToU8(buildZipCss(m, font)),
        "README.txt": strToU8(buildReadme(m, font)),
        fonts: {
          [fileOf(font.webFile)]: [fontFile, { level: 0 }], // woff2 is already compressed
          [fileOf(font.licenceFile)]: licence,
        },
      });
      const url = URL.createObjectURL(new Blob([zip as BlobPart], { type: "application/zip" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `kirilicamk-motion-${id}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      say(t.zipDone);
    } catch {
      say(t.zipFailed, { err: true });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mstudio">
      <style>{css}</style>
      <div className="mstudio-stage">
        <MotionStage m={m} font={font} text={shown} speed={speed} play run={run} />
      </div>

      <div className="mcontrols">
        <div className="mfield mf-text">
          <label className="tag" htmlFor={uid + "t"}>{t.yourText}</label>
          <input
            id={uid + "t"}
            className="text-in"
            type="text"
            lang="mk"
            value={text}
            maxLength={60}
            spellCheck={false}
            autoComplete="off"
            aria-describedby={uid + "h"}
            onChange={(e) => setText(e.target.value)}
          />
          <p className="mhint" id={uid + "h"}>{t.hint[m.input]}</p>
        </div>
        <div className="mfield mf-speed">
          <label className="tag" htmlFor={uid + "s"}>{t.speed}</label>
          <div className="size">
            <input
              id={uid + "s"}
              type="range"
              min={0}
              max={SPEEDS.length - 1}
              step={1}
              value={si}
              aria-valuetext={speedLabel}
              onChange={(e) => setSi(Number(e.target.value))}
            />
            <output htmlFor={uid + "s"}>{speedLabel}</output>
          </div>
        </div>
        <button type="button" className="btn ghost mf-replay" onClick={() => setRun((r) => r + 1)}>{t.replay}</button>
        {fonts.length > 1 && (
          <fieldset className="fgroup mf-font">
            <legend>{t.font}</legend>
            <div className="chips">
              {fonts.map((f, i) => (
                <button key={f.webFile} type="button" className="chip" aria-pressed={i === fi} onClick={() => setFi(i)}>
                  {f.name}{f.italic ? " Italic" : ""}
                </button>
              ))}
            </div>
          </fieldset>
        )}
      </div>

      <div className="mactions">
        <button type="button" className="btn" onClick={() => copy("ai")}>{note?.at === "ai" ? t.copied : t.copyAi}</button>
        <button type="button" className="btn ghost" onClick={() => copy("code")}>{note?.at === "code" ? t.copied : t.copyCode}</button>
        <button type="button" className="btn ghost" onClick={download} disabled={busy} aria-busy={busy}>
          <span>{busy ? t.zipping : t.download}</span>
          <i className="arrow down"></i>
        </button>
        <p className={"mnote" + (note?.err ? " err" : "")} role="status" aria-live="polite">{note?.msg ?? t.free}</p>
      </div>

      <div className="mtake">
        <section>
          <div className="sub-h"><h2>{t.copyAi}</h2></div>
          <p>{t.aiNote}</p>
        </section>
        <section>
          <div className="sub-h"><h2>{t.zipHas}</h2></div>
          <ul className="changes">
            {t.zipList.map((x) => <li key={x}>{x}</li>)}
          </ul>
        </section>
        <section className="full">
          <div className="sub-h"><h2>{t.code}</h2><span>{t.codeNote}</span></div>
          <pre className="mcode" tabIndex={0} lang="en" aria-label={t.code}><code>{code}</code></pre>
        </section>
      </div>
    </div>
  );
}
