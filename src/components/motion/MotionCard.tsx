"use client";

// A preset in the grid. It plays when at least half of it is on screen, again on hover or focus,
// and goes still when it leaves the screen, so only visible cards animate.

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { StatBadge } from "@/components/engage";
import type { Locale } from "@/lib/i18n";
import { motionDict } from "@/lib/motions-i18n";
import { getMotion, motionNo, type MotionFont } from "@/lib/motions";
import MotionStage from "./MotionStage";

export default function MotionCard({ id, font, lang, as: H = "h2" }: { id: string; font: MotionFont; lang: Locale; as?: "h2" | "h3" }) {
  const m = getMotion(id)!;
  const t = motionDict(lang);
  const ref = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  const [inView, setInView] = useState(false);
  const [run, setRun] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const nearIo = new IntersectionObserver(
      (es) => { if (es.some((e) => e.isIntersecting)) { setNear(true); nearIo.disconnect(); } },
      { rootMargin: "600px 0px" },
    );
    const viewIo = new IntersectionObserver(
      (es) => {
        const e = es[es.length - 1];
        if (e.intersectionRatio >= 0.5) setInView(true);
        else if (!e.isIntersecting) setInView(false);
      },
      { threshold: [0, 0.5] },
    );
    nearIo.observe(el);
    viewIo.observe(el);
    return () => { nearIo.disconnect(); viewIo.disconnect(); };
  }, []);

  const replay = () => setRun((r) => r + 1);

  return (
    <article className="mcard" ref={ref}>
      <Link
        className="mcard-a"
        href={`/${lang}/motion/${id}`}
        onPointerEnter={(e) => { if (e.pointerType === "mouse") replay(); }}
        onFocus={replay}
      >
        <div className="mcard-stage" aria-hidden="true">
          <MotionStage m={m} font={font} play={inView} run={run} load={near} />
        </div>
        <div className="mcard-meta">
          <span className="mcard-no">{motionNo(id)}</span>
          <H>{m.name[lang]}</H>
          <StatBadge kind="motion" id={id} stat="likes" lang={lang} />
          <span className="mcard-sub">
            <span>{t.cat[m.category]}</span>
            <span>{font.name}</span>
          </span>
        </div>
      </Link>
    </article>
  );
}
