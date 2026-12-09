"use client";

// Renders one preset from the registry's own strings: the markup goes in as HTML, exactly as it is
// exported. Replaying is a remount (CSS animations start when an element is inserted).
// While `play` is false, or the font is still loading, the stage is "still": nothing animates and
// the finished frame shows, which is also what a card shows before it has scrolled into view.

import { useEffect, useMemo, useRef } from "react";
import { buildHtml, type Motion, type MotionFont } from "@/lib/motions";
import { useMotionFace } from "./useMotionFace";
import "./motion.css";

export default function MotionStage({ m, font, text, speed = 1, play, run = 0, load = true }: {
  m: Motion;
  font: MotionFont;
  text?: string;
  speed?: number;
  play: boolean;
  /** Change it to play again. */
  run?: number;
  /** False holds off downloading the font. */
  load?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const face = useMotionFace(load ? font : null);
  const html = useMemo(() => buildHtml(m, text ?? m.text, speed), [m, text, speed]);
  const live = play && face !== "wait";

  useEffect(() => {
    if (!live || !m.js) return;
    const root = ref.current?.querySelector(".km");
    // the preset's own script, the same text that is exported; it stops when its element is removed
    if (root) new Function("root", m.js)(root);
  }, [live, run, html, m]);

  return (
    <div
      key={`${run}|${live}`}
      ref={ref}
      className={"km-stage" + (live ? "" : " km-still")}
      data-face={face === "wait" ? "wait" : undefined}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
