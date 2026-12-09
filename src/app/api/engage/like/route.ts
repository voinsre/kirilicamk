// POST /api/engage/like  { kind, id, vid, on }
// Sets (on: true) or clears (on: false) this visitor's like. One like per visitor per item.
import { getDb } from "@/lib/engage/db";
import { isKind, validItem } from "@/lib/engage/items";
import { allow, ipHash, json, readBody, sameOrigin, visitorId } from "@/lib/engage/request";

export async function POST(request: Request) {
  const db = getDb(request);
  if (!db) return json({ enabled: false }, 503);
  if (!sameOrigin(request)) return json({ error: "origin" }, 403);
  const body = await readBody(request);
  const visitor = visitorId(body?.vid);
  if (!body || !isKind(body.kind) || !validItem(body.kind, body.id) || !visitor || typeof body.on !== "boolean") return json({ error: "invalid" }, 400);
  const ip = ipHash(request);
  try {
    const ok = await allow(db, "like", [
      { key: `ip:${ip}`, seconds: 600, max: 30 },
      { key: `ip:${ip}`, seconds: 86_400, max: 200 },
    ]);
    if (!ok) return json({ error: "rate_limited" }, 429);
    const rows = body.on
      ? await db.q(
          `WITH ins AS (INSERT INTO {s}.likes (kind, item_id, visitor_id, ip_hash) VALUES ($1, $2, $3, $4)
                        ON CONFLICT DO NOTHING RETURNING 1)
           INSERT INTO {s}.item_stats AS t (kind, item_id, likes) VALUES ($1, $2, (SELECT count(*) FROM ins))
           ON CONFLICT (kind, item_id) DO UPDATE SET likes = t.likes + (SELECT count(*) FROM ins)
           RETURNING likes`,
          [body.kind, body.id, visitor, ip],
        )
      : await db.q(
          `WITH del AS (DELETE FROM {s}.likes WHERE kind = $1 AND item_id = $2 AND visitor_id = $3 RETURNING 1)
           INSERT INTO {s}.item_stats AS t (kind, item_id, likes) VALUES ($1, $2, 0)
           ON CONFLICT (kind, item_id) DO UPDATE SET likes = GREATEST(0, t.likes - (SELECT count(*) FROM del))
           RETURNING likes`,
          [body.kind, body.id, visitor],
        );
    return json({ ok: true, liked: body.on, likes: Number(rows[0].likes) });
  } catch {
    console.error("[engage] like failed");
    return json({ error: "server" }, 500);
  }
}
