// Request helpers shared by the engagement API routes: who is asking (without storing who),
// same-origin check, rate limits and the signed form token.
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { Db } from "./db";

const salt = () => process.env.ENGAGE_SALT ?? "";

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });

/** Body of a POST as an object. Accepts any content type (sendBeacon posts text/plain). */
export async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const text = await request.text();
    if (text.length > 20_000) return null;
    const v: unknown = JSON.parse(text);
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** A browser on another site must not be able to like or comment through a visitor. */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // not a cross-site browser request
  try {
    return new URL(origin).host === (request.headers.get("x-forwarded-host") ?? request.headers.get("host"));
  } catch {
    return false;
  }
}

/** One-way hash of the caller's address, salted with ENGAGE_SALT. The address itself is never stored. */
export function ipHash(request: Request): string {
  // On Vercel x-forwarded-for is written by the platform and cannot be set by the client.
  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || request.headers.get("x-real-ip") || "unknown";
  return createHash("sha256").update(`${salt()}:ip:${ip}`).digest("hex").slice(0, 32);
}

const VISITOR = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** The random id the browser keeps in localStorage. No account, no cookie. */
export const visitorId = (v: unknown): string | null => (typeof v === "string" && VISITOR.test(v) ? v.toLowerCase() : null);

export type Limit = { key: string; seconds: number; max: number };

/** True when every limit has room; the attempt is then recorded. One round trip. */
export async function allow(db: Db, action: string, limits: Limit[]): Promise<boolean> {
  const rows = await db.q(
    `WITH lim AS (SELECT * FROM unnest($2::text[], $3::int[], $4::int[]) AS l(key, win, max)),
          cnt AS (SELECT l.max, (SELECT count(*) FROM {s}.rate_events e
                                  WHERE e.action = $1 AND e.key = l.key
                                    AND e.created_at > now() - make_interval(secs => l.win)) AS n
                    FROM lim l),
          ok AS (SELECT coalesce(bool_and(n < max), true) AS ok FROM cnt),
          ins AS (INSERT INTO {s}.rate_events (action, key)
                  SELECT $1, k FROM (SELECT DISTINCT key AS k FROM lim) d WHERE (SELECT ok FROM ok)
                  RETURNING 1)
     SELECT (SELECT ok FROM ok) AS ok, (SELECT count(*) FROM ins) AS n`,
    [action, limits.map((l) => l.key), limits.map((l) => l.seconds), limits.map((l) => l.max)],
  );
  // Old events are of no use after two days; clear them now and then.
  if (Math.random() < 0.02) void db.q(`DELETE FROM {s}.rate_events WHERE created_at < now() - interval '2 days'`).catch(() => {});
  return rows[0]?.ok === true;
}

// ---- form token: proves the comment form was fetched from this server, and when --------------

const sign = (payload: string) => createHmac("sha256", salt()).update(payload).digest("hex").slice(0, 32);

export function formToken(kind: string, id: string, now = Date.now()): string {
  return `${now}.${sign(`form:${kind}:${id}:${now}`)}`;
}

/** Milliseconds since the token was issued, or null when it is not one of ours. */
export function formTokenAge(token: unknown, kind: string, id: string, now = Date.now()): number | null {
  if (typeof token !== "string") return null;
  const [ts, mac] = token.split(".");
  if (!/^\d{10,16}$/.test(ts ?? "") || !mac) return null;
  const want = sign(`form:${kind}:${id}:${ts}`);
  if (mac.length !== want.length || !timingSafeEqual(Buffer.from(mac), Buffer.from(want))) return null;
  return now - Number(ts);
}

export const sha = (text: string) => createHash("sha256").update(text).digest("hex");
