"use client";

import Link from "next/link";
import type { LibraryFont } from "@/lib/catalog";
import { previewStyle, specimenText } from "@/lib/fonts";
import { useFace, useItalicGuard } from "./useFace";

// Home page specimens: a few library fonts as large live lines. They load at once (four small files),
// so the section never waits on scrolling; until a face is ready the line shows baseline guides, never a
// fallback font. Upright styles first; an italic-only family never shows г, д, п, т or б here unless its
// italic passes both the catalog flag and the browser guard (see the italic rule in lib/fonts.ts).
function Line({ font, href, kind, text, open }: { font: LibraryFont; href: string; kind: string; text: string; open: string }) {
  const style = previewStyle(font);
  const state = useFace(style);
  const guard = useItalicGuard(style, state);
  const shown = specimenText(style, text, guard);
  return (
    <li>
      <Link href={href} className="fl">
        <span className="fl-meta">
          <span className="nm">{font.name}</span>
          <small>{kind}</small>
          <span className="go" aria-hidden="true">{open}<i className="arrow"></i></span>
        </span>
        <span
          className="fl-spec"
          lang="mk"
          aria-hidden="true"
          data-face={state === "wait" || guard === "wait" ? "wait" : undefined}
          style={{ fontFamily: `"${style.cssFamily}", var(--sans)`, fontStyle: style.italic ? "italic" : "normal", fontWeight: style.weight }}
        >
          {shown}
        </span>
      </Link>
    </li>
  );
}

export default function FeaturedStrip({ fonts, lang, kinds, text, open }: {
  fonts: LibraryFont[]; lang: string; kinds: Record<string, string>; text: string; open: string;
}) {
  return (
    <ul className="flist">
      {fonts.map((f) => (
        <Line key={f.slug} font={f} href={`/${lang}/fonts/${f.slug}`} kind={kinds[f.slug]} text={text} open={open} />
      ))}
    </ul>
  );
}
