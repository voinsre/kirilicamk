// Database access for the engagement layer (likes, download counts, comments).
// One Neon database serves local development and production, kept apart by schema:
// "kmk" on the production deployment, "kmk_dev" everywhere else.
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

export const SCHEMA = process.env.VERCEL_ENV === "production" ? "kmk" : "kmk_dev";

type Sql = NeonQueryFunction<false, false>;
export type Row = Record<string, unknown>;
export type Db = {
  /** Run one statement. Write the schema as {s}, e.g. "SELECT * FROM {s}.comments". */
  q: (text: string, params?: unknown[]) => Promise<Row[]>;
  /** Run several statements in one transaction and one round trip. */
  tx: (statements: Array<[string, unknown[]?]>) => Promise<Row[][]>;
};

let cached: Db | null = null;
let warned = false;

function connect(): Db | null {
  const url = process.env.DATABASE_URL;
  // The salt is required as well: without it visitor addresses could not be hashed safely.
  if (!url || !process.env.ENGAGE_SALT) {
    if (url && !warned) { warned = true; console.warn("[engage] ENGAGE_SALT is not set: likes and comments are switched off"); }
    return null;
  }
  if (cached) return cached;
  const sql: Sql = neon(url);
  const text = (t: string) => t.replaceAll("{s}", `"${SCHEMA}"`);
  cached = {
    q: (t, params = []) => sql.query(text(t), params) as Promise<Row[]>,
    tx: (statements) => sql.transaction(statements.map(([t, p]) => sql.query(text(t), p ?? []))) as Promise<Row[][]>,
  };
  return cached;
}

/** Development-only switches for scripts/site-checks/engage.mjs, sent as "x-engage-simulate: no-db,no-mail-key". */
export function simulated(request: Request): Set<string> {
  if (process.env.NODE_ENV !== "development") return new Set();
  return new Set((request.headers.get("x-engage-simulate") ?? "").split(",").map((v) => v.trim()).filter(Boolean));
}

/** The database, or null when the engagement layer is switched off (nothing configured). */
export function getDb(request: Request): Db | null {
  if (simulated(request).has("no-db")) return null;
  return connect();
}
