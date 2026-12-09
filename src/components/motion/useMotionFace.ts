"use client";

// Loads a preset's font under its real family name (the name the exported CSS uses), once per file,
// and only when asked, so the library page downloads fonts for the cards a visitor scrolls to.

import { useEffect, useState } from "react";
import type { MotionFont } from "@/lib/motions";

const faces = new Map<string, Promise<boolean>>();

function loadFace(f: MotionFont): Promise<boolean> {
  let p = faces.get(f.webFile);
  if (!p) {
    const desc: FontFaceDescriptors = {
      style: f.italic ? "italic" : "normal",
      weight: f.wght ? `${f.wght[0]} ${f.wght[1]}` : String(f.fileWeight),
      display: "block",
    };
    if (f.wdth) desc.stretch = `${f.wdth[0]}% ${f.wdth[1]}%`;
    p = new FontFace(f.name, `url(${JSON.stringify(f.webFile)})`, desc).load().then(
      (face) => (document.fonts.add(face), true),
      () => false,
    );
    faces.set(f.webFile, p);
  }
  return p;
}

export type FaceState = "wait" | "ok" | "error";

/** "wait" until the font is ready. Pass null to hold off loading. */
export function useMotionFace(f: MotionFont | null): FaceState {
  const [res, setRes] = useState<{ key?: string; state: FaceState }>({ state: "wait" });
  const key = f?.webFile;
  useEffect(() => {
    if (!f) return;
    let live = true;
    loadFace(f).then((ok) => live && setRes({ key: f.webFile, state: ok ? "ok" : "error" }));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return key && res.key === key ? res.state : "wait";
}
