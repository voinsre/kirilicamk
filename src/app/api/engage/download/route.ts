// POST /api/engage/download  { kind, id, vid }
// Counts a download: once per visitor per item per hour. Sent with sendBeacon, so it never
// holds up the download itself and nobody reads the answer.
import { getDb } from "@/lib/engage/db";
import { isKind, validItem } from "@/lib/engage/items";
import { allow, ipHash, json, readBody, sameOrigin, visitorId } from "@/lib/engage/request";

export async function POST(request: Request) {
  const db = getDb(request);
  if (!db) return json({ enabled: false }, 503);
  if (!sameOrigin(request)) return json({ error: "origin" }, 403);
  const body = await readBody(request);
  const visitor = visitorId(body?.vid);
  if (!body || !isKind(body.kind) || !validItem(body.kind, body.id) || !visitor) return json({ error: "invalid" }, 400);
  const ip = ipHash(request);
  try {
    const counted = await allow(db, "download", [
      { key: `v:${body.kind}:${body.id}:${visitor}`, seconds: 3600, max: 1 },
      { key: `ip:${ip}`, seconds: 3600, max: 60 },
    ]);
    if (counted) {
      await db.q(
        `INSERT INTO {s}.item_stats AS t (kind, item_id, downloads) VALUES ($1, $2, 1)
         ON CONFLICT (kind, item_id) DO UPDATE SET downloads = t.downloads + 1`,
        [body.kind, body.id],
      );
    }
    return json({ ok: true, counted });
  } catch {
    console.error("[engage] download count failed");
    return json({ error: "server" }, 500);
  }
}
