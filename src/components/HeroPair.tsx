"use client";

// The same word in the same font (Noto Serif Display Italic), wrong and right. The only difference
// is the language tag: lang="ru" gives the Russian italic forms, lang="mk" the Macedonian ones.
// "Fix the word" changes that one attribute. Both words are fitted to the measure.

import { useCallback, useEffect, useRef, useState } from "react";
import type { Dict } from "@/lib/i18n";

const Word = () => (
  <>
    <b>т</b>и<b>п</b>о<b>г</b>рафија
  </>
);

export default function HeroPair({ t }: { t: Dict["home"] & { wrong: string; right: string; fixed: string } }) {
  const [fixed, setFixed] = useState(false);
  const pair = useRef<HTMLDivElement>(null);
  const wrongW = useRef<HTMLSpanElement>(null);
  const rightW = useRef<HTMLSpanElement>(null);

  const fit = useCallback(() => {
    const words = [wrongW.current, rightW.current].filter(Boolean) as HTMLSpanElement[];
    if (!pair.current || !words.length) return;
    words.forEach((w) => (w.style.fontSize = "100px"));
    const widest = Math.max(...words.map((w) => w.getBoundingClientRect().width));
    const size = Math.min(232, (100 * (pair.current.clientWidth - 4)) / widest);
    words.forEach((w) => (w.style.fontSize = size + "px"));
  }, []);

  useEffect(() => {
    fit();
    document.fonts.ready.then(fit);
    const ro = new ResizeObserver(fit);
    if (pair.current) ro.observe(pair.current);
    return () => ro.disconnect();
  }, [fit]);
  useEffect(fit, [fixed, fit]);

  return (
    <>
      <div className="seven-h kind">
        <span className="tag">{t.italicKind}</span>
        <span>{t.italicNote}</span>
      </div>
      <div className="pair" ref={pair}>
        <div className={"line wrong" + (fixed ? " fixed" : "")} data-example={fixed ? "right" : "wrong"}>
          <div className="cap">
            <span className={"tag" + (fixed ? " on" : "")}>
              <i></i>
              {fixed ? t.fixed : t.wrong}
            </span>
            <span>{fixed ? t.fixedNote : t.wrongNote}</span>
            <button className="btn ghost fix" aria-pressed={fixed} onClick={() => setFixed((v) => !v)}>
              {fixed ? t.unfix : t.fix}
            </button>
          </div>
          <span className="word" ref={wrongW} lang={fixed ? "mk" : "ru"} aria-hidden="true">
            <Word />
          </span>
        </div>
        <div className="line right" data-example="right">
          <div className="cap">
            <span className="tag">
              <i></i>
              {t.right}
            </span>
            <span>{t.rightNote}</span>
          </div>
          <span className="word" ref={rightW} lang="mk">
            <Word />
          </span>
        </div>
      </div>
    </>
  );
}
