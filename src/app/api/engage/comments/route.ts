// GET  /api/engage/comments?kind=&id=   published comments for one item, newest first, plus the
//                                       signed form token a later POST must carry
// POST /api/engage/comments             { kind, id, lang, vid, name, body, website, token }
import { after, type NextRequest } from "next/server";
import { botIdActive, listComments, submitComment } from "@/lib/engage/comments";
import { getDb, simulated } from "@/lib/engage/db";
import { BODY_MAX, NAME_MAX } from "@/lib/engage/heuristics";
import { isKind, validItem } from "@/lib/engage/items";
import { notifyHeld } from "@/lib/engage/notify";
import { formToken, ipHash, json, readBody, sameOrigin, visitorId } from "@/lib/engage/request";

export async function GET(request: NextRequest) {
  const kind = request.nextUrl.searchParams.get("kind");
  const id = request.nextUrl.searchParams.get("id");
  if (!isKind(kind) || !validItem(kind, id)) return json({ error: "invalid" }, 400);
  const db = getDb(request);
  if (!db) return json({ enabled: false });
  try {
    return json({
      enabled: true,
      comments: await listComments(db, kind, id),
      token: formToken(kind, id),
      botid: botIdActive(),
      limits: { name: NAME_MAX, body: BODY_MAX },
    });
  } catch {
    console.error("[engage] comment list failed");
    return json({ error: "server" }, 500);
  }
}

export async function POST(request: Request) {
  const db = getDb(request);
  if (!db) return json({ enabled: false }, 503);
  if (!sameOrigin(request)) return json({ error: "origin" }, 403);
  const body = await readBody(request);
  const visitor = visitorId(body?.vid);
  if (!body || !isKind(body.kind) || !validItem(body.kind, body.id) || !visitor) return json({ error: "invalid" }, 400);
  const flags = simulated(request);
  try {
    const result = await submitComment(db, {
      kind: body.kind, id: body.id, lang: body.lang === "en" ? "en" : "mk", visitor, ip: ipHash(request),
      name: body.name, body: body.body, website: body.website, token: body.token, flags,
    });
    if (!result.ok) return json({ ok: false, error: result.error }, result.http);
    if (result.status === "held") {
      const heldId = result.id;
      after(() => notifyHeld(db, heldId, flags)); // the owner is told after the visitor has the answer
      return json({ ok: true, status: "held" });
    }
    return json({ ok: true, status: "published", comment: result.comment });
  } catch {
    console.error("[engage] comment submit failed");
    return json({ error: "server" }, 500);
  }
}
