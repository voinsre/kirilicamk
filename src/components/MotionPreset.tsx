"use client";

// Preset 01, "The Bar": the bar draws, then the words drop from it. Plays when it comes into view,
// on replay and when the text changes. The vote is kept in localStorage only (no server yet).

import { useEffect, useRef, useState } from "react";
import type { Dict } from "@/lib/i18n";

const KEY = "kmk-vote-preset-01";

export default function MotionPreset({ t }: { t: Dict["motion"] }) {
  const [text, setText] = useState(t.sample);
  const [run, setRun] = useState(0);
  const [voted, setVoted] = useState(false);
  const kin = useRef<HTMLDivElement>(null);
  const words = (text.trim() || t.sample).split(/\s+/);

  useEffect(() => {
    const el = kin.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => { if (e.isIntersecting) { setRun((r) => r + 1); io.disconnect(); } }),
      { threshold: 0.5 },
    );
    io.observe(el);
    try { if (localStorage.getItem(KEY) === "1") queueMicrotask(() => setVoted(true)); } catch {}
    return () => io.disconnect();
  }, []);

  const vote = () => {
    const on = !voted;
    setVoted(on);
    try { if (on) localStorage.setItem(KEY, "1"); else localStorage.removeItem(KEY); } catch {}
  };

  return (
    <>
      <div className="stage">
        {/* key restarts the CSS animation */}
        <div className={"kin" + (run ? " play" : "")} key={run + "|" + text} ref={kin} lang="mk">
          {words.map((w, i) => (
            <span key={i}>
              <span className="w"><span style={{ ["--i" as string]: i }}>{w}</span></span>{" "}
            </span>
          ))}
        </div>
      </div>
      <div className="preset">
        <h3>{t.name}</h3>
        <small>{t.meta}</small>
        <label>
          <span>{t.yourText}</span>
          <input type="text" value={text} maxLength={36} lang="mk" onChange={(e) => { setText(e.target.value); setRun((r) => r || 1); }} />
        </label>
        <button className="btn ghost" onClick={() => setRun((r) => r + 1)}>{t.replay}</button>
        <button className="btn ghost" aria-pressed={voted} onClick={vote}>{voted ? t.voted : t.vote}</button>
      </div>
      <p className="preset-note">{t.localNote}</p>
    </>
  );
}
