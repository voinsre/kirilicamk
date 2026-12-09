"use client";

// Loads a library font for previews with the FontFace API, once per style, only when asked.
// useLazyFace waits until the element is near the viewport, so a page with 60+ fonts
// downloads only the rows a visitor actually scrolls to.

import { useEffect, useState, type RefObject } from "react";
import type { FontStyle } from "@/lib/catalog";

type Face = Pick<FontStyle, "cssFamily" | "webFile" | "italic" | "weight" | "axes" | "variable">;
const faces = new Map<string, Promise<boolean>>();

export function loadFace(s: Face): Promise<boolean> {
  let p = faces.get(s.cssFamily);
  if (!p) {
    const w = s.axes.find((a) => a.tag === "wght");
    const face = new FontFace(s.cssFamily, `url(${JSON.stringify(s.webFile)})`, {
      style: s.italic ? "italic" : "normal",
      weight: w ? `${w.min} ${w.max}` : String(s.weight),
      display: "block",
    });
    p = face.load().then(
      (f) => (document.fonts.add(f), true),
      () => false,
    );
    faces.set(s.cssFamily, p);
  }
  return p;
}

export type FaceState = "wait" | "ok" | "error";

export function useFace(style: Face | null): FaceState {
  const [res, setRes] = useState<{ key?: string; state: FaceState }>({ state: "wait" });
  const key = style?.cssFamily;
  useEffect(() => {
    if (!style) return;
    let live = true;
    loadFace(style).then((ok) => live && setRes({ key: style.cssFamily, state: ok ? "ok" : "error" }));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return key && res.key === key ? res.state : "wait";
}

// ---- italic guard: second line of defence behind the catalog's macedonianItalic flag ----
// Two tests on the loaded face, both with lang="mk":
//  1. г п т must render as they do under lang="sr" (Serbian and Macedonian italic agree on the bar), which
//     catches fonts whose Macedonian forms exist only behind the Serbian tag;
//  2. д must be the g-like form with its tail going down (owner decision): a round ∂ д means Russian forms.
// Either failure makes the italic "bad" and specimens fall back to SAFE_TEXT.
// Upright styles and "not-needed" italics (slanted uprights) are not tested.
const guards = new Map<string, "ok" | "bad">();

/** True when the text renders identically under the two language tags in this italic face. */
export function sameUnderLangs(family: string, text: string, a: string, b: string): boolean {
  const c = document.createElement("canvas");
  const ctx = c.getContext("2d") as (CanvasRenderingContext2D & { lang?: string }) | null;
  if (ctx && "lang" in ctx) {
    // pixel comparison: the canvas applies the language's locl rules
    c.width = 900; c.height = 260;
    const draw = (lang: string) => {
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.lang = lang;
      ctx.font = `italic 160px "${family}"`;
      ctx.fillText(text, 20, 190);
      return ctx.getImageData(0, 0, c.width, c.height).data;
    };
    const x = draw(a), y = draw(b);
    let diff = 0;
    for (let i = 3; i < x.length; i += 4) if (Math.abs(x[i] - y[i]) > 64) diff++;
    return diff < 40;
  }
  const box = document.createElement("div");
  box.style.cssText = "position:absolute;left:-9999px;top:0;visibility:hidden;white-space:nowrap;font-size:200px;font-style:italic";
  const w = (lang: string) => { const s = document.createElement("span"); s.lang = lang; s.style.fontFamily = `"${family}"`; s.textContent = text; box.appendChild(s); return s; };
  const ea = w(a), eb = w(b);
  document.body.appendChild(box);
  const same = Math.abs(ea.getBoundingClientRect().width - eb.getBoundingClientRect().width) <= 0.5;
  box.remove();
  return same;
}

/** True when д, set with lang="mk", is the g-like Macedonian form: its tail hangs below the baseline (measured from 10% of the em below it,
 *  past any overshoot); the round Russian ∂ has no ink there. Short built tails measure about 5%, full g-like forms 14%. */
export function gLikeDe(family: string): boolean {
  const c = document.createElement("canvas");
  c.width = 300; c.height = 320;
  const ctx = c.getContext("2d") as (CanvasRenderingContext2D & { lang?: string }) | null;
  if (!ctx) return false;
  if ("lang" in ctx) ctx.lang = "mk";
  ctx.font = `italic 160px "${family}"`;
  ctx.fillText("д", 40, 190);
  const px = ctx.getImageData(0, 0, 300, 320).data;
  let below = 0, all = 0;
  for (let y = 0; y < 320; y++) for (let x = 0; x < 300; x++) if (px[(y * 300 + x) * 4 + 3] > 128) { all++; if (y > 206) below++; }
  return all > 0 && below / all > 0.02;
}

function measureGuard(family: string): "ok" | "bad" {
  const hit = guards.get(family);
  if (hit) return hit;
  // bad if г п т are not Macedonian, or if д is the round Russian ∂ (Macedonian italic д is g-like, tail down)
  const res = sameUnderLangs(family, "гпт", "mk", "sr") && gLikeDe(family) ? "ok" : "bad";
  guards.set(family, res);
  return res;
}

export type Guard = "ok" | "bad" | "wait";
/** "ok" for upright and not-needed styles at once; for other italics, "wait" until the face loaded and was measured. */
export function useItalicGuard(style: Pick<FontStyle, "italic" | "macedonianItalic" | "cssFamily"> | null, face: FaceState): Guard {
  const needs = !!style && style.italic && style.macedonianItalic !== "not-needed";
  const [res, setRes] = useState<{ key?: string; g: Guard }>({ g: "wait" });
  const key = style?.cssFamily;
  useEffect(() => {
    if (!needs || !key || face === "wait") return;
    if (face === "error") { queueMicrotask(() => setRes({ key, g: "bad" })); return; }
    const g = measureGuard(key);
    queueMicrotask(() => setRes({ key, g }));
  }, [needs, key, face]);
  if (!needs) return "ok";
  return res.key === key ? res.g : "wait";
}

let io: IntersectionObserver | null = null;
const watchers = new Map<Element, () => void>();
function observer() {
  if (!io) {
    io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          watchers.get(e.target)?.();
          watchers.delete(e.target);
          io!.unobserve(e.target);
        }
      },
      { rootMargin: "800px 0px" },
    );
  }
  return io;
}

/** Loads `style` once `ref` comes within ~800px of the viewport. */
export function useLazyFace(ref: RefObject<Element | null>, style: Face): FaceState {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    watchers.set(el, () => setNear(true));
    observer().observe(el);
    return () => {
      watchers.delete(el);
      io?.unobserve(el);
    };
  }, [ref, near]);
  const state = useFace(near ? style : null);
  return near ? state : "wait";
}
