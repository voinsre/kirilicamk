// Moderation API behind the ADMIN_TOKEN cookie.
// GET  /api/engage/admin            held comments and recent published ones
// POST /api/engage/admin            { action: "login", token } | { action: "logout" }
//                                   | { action: "approve" | "delete", id }
import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, ADMIN_COOKIE_DAYS, adminConfigured, isAdmin, sessionValue, tokenMatches } from "@/lib/engage/admin";
import { moderate, moderationQueue } from "@/lib/engage/comments";
import { getDb } from "@/lib/engage/db";
import { outbox } from "@/lib/engage/notify";
import { allow, ipHash, json, readBody, sameOrigin } from "@/lib/engage/request";

const signedIn = (request: NextRequest) => isAdmin(request.cookies.get(ADMIN_COOKIE)?.value);

export async function GET(request: NextRequest) {
  // Read the cookie before anything else: a GET handler that returned without touching the request
  // could be prerendered at build time and frozen as that one answer.
  const ok = signedIn(request);
  if (!adminConfigured()) return json({ error: "not_configured" }, 503);
  if (!ok) return json({ error: "auth" }, 401);
  // outside production: the notification emails that were recorded instead of sent
  if (process.env.VERCEL_ENV !== "production" && request.nextUrl.searchParams.has("outbox")) return json({ outbox: outbox() });
  const db = getDb(request);
  if (!db) return json({ enabled: false });
  try {
    return json({ enabled: true, ...(await moderationQueue(db)) });
  } catch {
    console.error("[engage] admin list failed");
    return json({ error: "server" }, 500);
  }
}

export async function POST(request: NextRequest) {
  if (!adminConfigured()) return json({ error: "not_configured" }, 503);
  if (!sameOrigin(request)) return json({ error: "origin" }, 403);
  const body = await readBody(request);
  if (!body) return json({ error: "invalid" }, 400);
  const db = getDb(request);
  try {
    if (body.action === "login") {
      if (db && !(await allow(db, "admin-login", [{ key: `ip:${ipHash(request)}`, seconds: 900, max: 5 }, { key: "all", seconds: 3600, max: 20 }]))) return json({ error: "rate_limited" }, 429);
      if (!tokenMatches(body.token)) return json({ error: "auth" }, 401);
      const response = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
      response.cookies.set(ADMIN_COOKIE, sessionValue(), {
        httpOnly: true, sameSite: "strict", secure: request.nextUrl.protocol === "https:", path: "/", maxAge: ADMIN_COOKIE_DAYS * 86_400,
      });
      return response;
    }
    if (body.action === "logout") {
      const response = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
      response.cookies.delete(ADMIN_COOKIE);
      return response;
    }
    if (!signedIn(request)) return json({ error: "auth" }, 401);
    if (!db) return json({ enabled: false }, 503);
    const id = typeof body.id === "string" && /^\d{1,18}$/.test(body.id) ? body.id : null;
    if (!id || (body.action !== "approve" && body.action !== "delete")) return json({ error: "invalid" }, 400);
    return json({ ok: await moderate(db, id, body.action) });
  } catch {
    console.error("[engage] admin action failed");
    return json({ error: "server" }, 500);
  }
}
