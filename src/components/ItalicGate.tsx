"use client";

// Renders server-built italic content (alphabet row, italic forms) only when the style passes the
// italic rule (lib/fonts.ts): trusted in the catalog AND confirmed by the browser guard.
// Nothing is shown while the check runs; `fallback` is shown when it fails.

import type { ReactNode } from "react";
import type { FontStyle } from "@/lib/catalog";
import { italicTrusted } from "@/lib/fonts";
import { useFace, useItalicGuard } from "./useFace";

export default function ItalicGate({ style, children, fallback }: { style: FontStyle; children: ReactNode; fallback: ReactNode }) {
  const trusted = italicTrusted(style);
  const face = useFace(trusted ? style : null);
  const guard = useItalicGuard(trusted ? style : null, face);
  if (!trusted || (style.italic && guard === "bad")) return <>{fallback}</>;
  if (style.italic && (face === "wait" || guard === "wait")) return null;
  return <>{children}</>;
}
