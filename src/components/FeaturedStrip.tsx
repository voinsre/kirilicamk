"use client";

import Link from "next/link";
import { useRef } from "react";
import type { LibraryFont } from "@/lib/catalog";
import { previewStyle, specimenText } from "@/lib/fonts";
import { useItalicGuard, useLazyFace } from "./useFace";

// Upright styles first; an italic-only family never shows г, д, п, т or б here unless its italic
// passes both the catalog flag and the browser guard (see the italic rule in lib/fonts.ts).
function Cell({ font, href, kind }: { font: LibraryFont; href: string; kind: string }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const style = previewStyle(font);
  const state = useLazyFace(ref, style);
  const guard = useItalicGuard(style, state);
  const text = specimenText(style, "Ѓѓ Ѕѕ Џџ", guard);
  return (
    <Link href={href} ref={ref}>
      <span
        className="glyphs"
        lang="mk"
        aria-hidden="true"
        data-face={state === "wait" || guard === "wait" ? "wait" : undefined}
        style={{ fontFamily: `"${style.cssFamily}", var(--sans)`, fontStyle: style.italic ? "italic" : "normal", fontWeight: style.weight }}
      >
        {text}
      </span>
      <span className="nm">{font.name}</span>
      <small>{kind}</small>
    </Link>
  );
}

export default function FeaturedStrip({ fonts, lang, kinds }: { fonts: LibraryFont[]; lang: string; kinds: Record<string, string> }) {
  return (
    <div className="strip">
      {fonts.map((f) => (
        <Cell key={f.slug} font={f} href={`/${lang}/fonts/${f.slug}`} kind={kinds[f.slug]} />
      ))}
    </div>
  );
}
