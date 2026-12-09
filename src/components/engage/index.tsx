"use client";

// Likes, download counts, comments and sharing, used by the library, the font pages and the
// motion library. The signatures below are a fixed contract with those pages.
//
// An item is addressed by (kind, id): a font by its catalog slug, a motion by its preset id.
// When the server has no database configured, LikeButton, StatBadge and Comments render nothing
// and useEngageStats returns null, so pages must look complete without them. ShareButtons needs
// no server and always renders.
//
// Files: store.ts (shared state, one stats request per kind), Comments.tsx, ShareButtons.tsx,
// strings.ts (mk/en), engage.css. Server side: src/lib/engage and src/app/api/engage.

import type { Locale } from "@/lib/i18n";
import "./engage.css";
import { countWord, engageStrings, formatCount } from "./strings";
import { toggleLike, useEngageStats, useLiked, type EngageKind, type EngageStats } from "./store";

export type { EngageKind, EngageStats };
export { useEngageStats, trackDownload } from "./store";
export { default as Comments } from "./Comments";
export { default as ShareButtons } from "./ShareButtons";

/** Like toggle with its count. */
export function LikeButton(props: { kind: EngageKind; id: string; lang: Locale }) {
  const { kind, id, lang } = props;
  const stats = useEngageStats(kind);
  const liked = useLiked(kind).has(id);
  if (!stats) return null;
  return (
    <button type="button" className="btn small ghost eg-like" aria-pressed={liked} title={engageStrings(lang).like} onClick={() => toggleLike(kind, id)}>
      <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" focusable="false">
        <path d="M8 14.2 1.5 7.7V4.6l3-3L8 4.9l3.5-3.3 3 3v3.1z" />
      </svg>
      <span className="vh">{engageStrings(lang).like}</span>
      <span>{formatCount(lang, stats[id]?.likes ?? 0)}</span>
    </button>
  );
}

/** One count with its label, for rows and page headers. Renders nothing while loading or when disabled. */
export function StatBadge(props: { kind: EngageKind; id: string; stat: keyof EngageStats; lang: Locale }) {
  const { kind, id, stat, lang } = props;
  const stats = useEngageStats(kind);
  if (!stats) return null;
  const n = stats[id]?.[stat] ?? 0;
  return (
    <span className="eg-stat">
      <b>{formatCount(lang, n)}</b> {countWord(lang, engageStrings(lang).stat[stat], n)}
    </span>
  );
}
