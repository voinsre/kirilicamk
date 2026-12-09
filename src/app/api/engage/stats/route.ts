// GET /api/engage/stats?kind=font|motion
// Likes, downloads and published-comment counts for every item of a kind, in one response.
// Carries nothing about the visitor, so a CDN may keep it for a few seconds (s-maxage). Browsers
// always ask again: no stale-while-revalidate, which a browser would honour and then show an old
// count after a reload.
import type { NextRequest } from "next/server";
import { getDb } from "@/lib/engage/db";
import { isKind, knownIds } from "@/lib/engage/items";
import { json } from "@/lib/engage/request";

export async function GET(request: NextRequest) {
  const kind = request.nextUrl.searchParams.get("kind");
  if (!isKind(kind)) return json({ error: "invalid" }, 400);
  const db = getDb(request);
  if (!db) return json({ enabled: false });
  try {
    const rows = await db.q(`SELECT item_id, likes, downloads, comments FROM {s}.item_stats WHERE kind = $1`, [kind]);
    const items: Record<string, { likes: number; downloads: number; comments: number }> = {};
    for (const id of knownIds(kind)) items[id] = { likes: 0, downloads: 0, comments: 0 };
    for (const r of rows) items[String(r.item_id)] = { likes: Number(r.likes), downloads: Number(r.downloads), comments: Number(r.comments) };
    return json({ enabled: true, items }, 200, { "Cache-Control": "public, max-age=0, s-maxage=15" });
  } catch {
    console.error("[engage] stats query failed");
    return json({ error: "server" }, 500);
  }
}
