"use client";

// КирилицаМК: React port of _prototypes/design-systems/crta/logo.js (approved, final).
// The printed word rests; a pen writes it again in cursive and the printed letters leave just
// ahead of the pen. МК and the red bar never move. Server-rendered in print, so nothing shifts
// before the script runs. Header mode: writes once 0.7 s after load, holds 1.8 s, returns;
// writes on hover or focus. Reduced motion: stays printed.

import Link from "next/link";
import { useEffect, useId, useRef } from "react";
import { KM_LOGO as D } from "@/lib/logo-data";

const WRITE = 1700, BACK = 900, LEAD = 40;
const N = D.bands.length;
let frames: string[] | null = null;
const getFrames = () => {
  if (!frames) {
    frames = [""];
    for (let i = 0; i < N; i++) frames.push(frames[i] + D.bands[i]);
  }
  return frames;
};
const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const edge = (x: number) => {
  for (const c of D.cuts) if (c >= x) return c;
  return D.cuts[D.cuts.length - 1];
};

export default function Logo({ href }: { href: string }) {
  const id = "km-cut-" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const link = useRef<HTMLAnchorElement>(null);
  const cut = useRef<SVGRectElement>(null);
  const print = useRef<SVGPathElement>(null);
  const script = useRef<SVGPathElement>(null);
  const B = D.box;

  useEffect(() => {
    const el = link.current, cutEl = cut.current, printEl = print.current, scriptEl = script.current;
    if (!el || !cutEl || !printEl || !scriptEl) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let p = 0, goal = 0, raf = 0, last = 0, timer = 0, inside = false;

    const draw = () => {
      const e = ease(p), k = Math.min(N, Math.ceil(e * N));
      if (p <= 0) {
        scriptEl.setAttribute("d", "");
        cutEl.setAttribute("x", String(B[0]));
        printEl.style.display = "";
      } else if (p >= 1) {
        scriptEl.setAttribute("d", D.script);
        printEl.style.display = "none";
      } else {
        scriptEl.setAttribute("d", getFrames()[k]);
        cutEl.setAttribute("x", String(edge(D.tips[k - 1] + LEAD)));
        printEl.style.display = "";
      }
      el.dataset.kmP = p.toFixed(3);
      if (p <= 0) el.dataset.kmState = "print";
      else if (p >= 1) el.dataset.kmState = "cursive";
      else delete el.dataset.kmState;
    };
    const rest = () => {
      if (p === 1 && !inside) timer = window.setTimeout(() => { if (!inside) go(0); }, 1800);
    };
    const tick = (now: number) => {
      const dt = Math.min(50, now - last);
      last = now;
      p = goal > p ? Math.min(goal, p + dt / WRITE) : Math.max(goal, p - dt / BACK);
      draw();
      if (p !== goal) { raf = requestAnimationFrame(tick); return; }
      raf = 0;
      rest();
    };
    const go = (to: number) => {
      if (calm) return;
      goal = to;
      if (!raf && p !== goal) { last = performance.now(); raf = requestAnimationFrame(tick); }
    };
    const enter = () => { inside = true; clearTimeout(timer); go(1); };
    const leave = () => { inside = false; clearTimeout(timer); go(0); };

    draw();
    if (calm) return;
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("focus", enter);
    el.addEventListener("blur", leave);
    timer = window.setTimeout(() => { if (!inside) go(1); }, 700); // once, on load
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("focus", enter);
      el.removeEventListener("blur", leave);
    };
  }, [B]);

  return (
    <Link ref={link} className="mark km-logo" href={href} lang="mk" aria-label={D.name} data-km-state="print">
      <svg className="km-svg" viewBox={B.join(" ")} aria-hidden="true" focusable="false">
        <clipPath id={id}>
          <rect ref={cut} x={B[0]} y={B[1]} width={B[2]} height={B[3]} />
        </clipPath>
        <path ref={print} className="km-ink km-print" d={D.print} clipPath={`url(#${id})`} />
        <path ref={script} className="km-ink km-script" d="" />
        <path className="km-ink km-mk" d={D.mk} />
        <rect className="km-bar" x={D.bar[0]} y={D.bar[1]} width={D.bar[2]} height={D.bar[3]} />
      </svg>
    </Link>
  );
}
