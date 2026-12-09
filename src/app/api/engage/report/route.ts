// POST /api/engage/report  { id, vid }
// One report per visitor and per address. Several reports move a published comment to "held".
import { after } from "next/server";
import { reportComment } from "@/lib/engage/comments";
import { getDb, simulated } from "@/lib/engage/db";
import { notifyHeld } from "@/lib/engage/notify";
import { allow, ipHash, json, readBody, sameOrigin, visitorId } from "@/lib/engage/request";

export async function POST(request: Request) {
  const db = getDb(request);
  if (!db) return json({ enabled: false }, 503);
  if (!sameOrigin(request)) return json({ error: "origin" }, 403);
  const body = await readBody(request);
  const visitor = visitorId(body?.vid);
  const id = typeof body?.id === "string" && /^\d{1,18}$/.test(body.id) ? body.id : null;
  if (!id || !visitor) return json({ error: "invalid" }, 400);
  const ip = ipHash(request);
  const flags = simulated(request);
  try {
    if (!(await allow(db, "report", [{ key: `ip:${ip}`, seconds: 3600, max: 10 }]))) return json({ error: "rate_limited" }, 429);
    const heldId = await reportComment(db, id, visitor, ip);
    if (heldId) after(() => notifyHeld(db, heldId, flags));
    return json({ ok: true }); // the same answer whether or not the report counted
  } catch {
    console.error("[engage] report failed");
    return json({ error: "server" }, 500);
  }
}
