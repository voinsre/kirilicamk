"use client";

// Monospaced specimens only (DESIGN.md, motion): letter weight gathers under the pointer, from the
// axis minimum at rest up to the maximum, radius about 1.5em, easing 0.2 of the remaining distance
// per frame. Monospaced, so no letter changes width and nothing reflows. Reduced motion: no easing.

import { useEffect, useRef, type CSSProperties } from "react";

export default function WeightField({ text, min, max, style, className, faceState }: {
  text: string; min: number; max: number; style: CSSProperties; className?: string; faceState?: string;
}) {
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const spans = [...el.querySelectorAll("span")];
    let pts: Array<[HTMLSpanElement, number, number]> = [];
    let px = 0, py = 0, on = 0, goal = 0, raf = 0;
    const lo = Math.max(min, Math.min(max, 300)), hi = Math.min(max, 800);
    const measure = () => {
      const o = el.getBoundingClientRect();
      pts = spans.map((s) => { const r = s.getBoundingClientRect(); return [s, r.left + r.width / 2 - o.left, r.top + r.height / 2 - o.top]; });
    };
    const step = () => {
      raf = 0;
      on = calm || Math.abs(goal - on) < 0.01 ? goal : on + (goal - on) * 0.2;
      const sig = Math.max(70, parseFloat(getComputedStyle(el).fontSize) * 1.5), k = 2 * sig * sig;
      for (const [s, x, y] of pts) s.style.fontWeight = String(Math.round(lo + (hi - lo) * on * Math.exp(-((x - px) ** 2 + (y - py) ** 2) / k)));
      if (on !== goal) kick();
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(step); };
    const move = (e: PointerEvent) => { const o = el.getBoundingClientRect(); px = e.clientX - o.left; py = e.clientY - o.top; goal = 1; kick(); };
    const leave = () => { goal = 0; kick(); };
    measure();
    for (const s of spans) s.style.fontWeight = String(lo);
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    el.addEventListener("pointerenter", measure);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      el.removeEventListener("pointerenter", measure);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, [text, min, max, faceState]);

  return (
    <p ref={ref} className={(className || "spec") + " live weightfield"} style={style} lang="mk" data-face={faceState === "wait" ? "wait" : undefined}>
      {[...text].map((c, i) => <span key={i}>{c}</span>)}
    </p>
  );
}
