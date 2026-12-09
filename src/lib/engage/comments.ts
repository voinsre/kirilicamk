// Comments: the submit pipeline, reports and moderation.
// A comment that passes every step is published at once. A suspicious one is saved as "held" and
// is visible only in the admin queue. Nothing is deleted automatically.
import { checkBotId } from "botid/server";
import type { Db, Row } from "./db";
import { classify } from "./ai";
import { BODY_MAX, BODY_MIN, NAME_MAX, clean, fingerprint, inspect } from "./heuristics";
import { itemName, type EngageKind } from "./items";
import { allow, formTokenAge, sha } from "./request";

export const MIN_FILL_MS = 3000; // a person cannot read, type and send faster than this
export const FORM_MAX_AGE_MS = 12 * 60 * 60 * 1000;
export const REPORTS_TO_HOLD = 3;
export const LIST_MAX = 100;

export type PublicComment = { id: string; name: string; body: string; createdAt: string };
export type SubmitResult =
  | { ok: true; status: "published"; comment: PublicComment }
  | { ok: true; status: "held"; id: string }
  | { ok: false; http: number; error: "invalid" | "rejected" | "too_fast" | "expired" | "bot" | "rate_limited" };

const toPublic = (r: Row): PublicComment => ({
  id: String(r.id), name: String(r.name), body: String(r.body), createdAt: new Date(r.created_at as string).toISOString(),
});

const recount = (kind: string, id: string): [string, unknown[]] => [
  `INSERT INTO {s}.item_stats (kind, item_id, comments)
   VALUES ($1, $2, (SELECT count(*) FROM {s}.comments WHERE kind = $1 AND item_id = $2 AND status = 'published'))
   ON CONFLICT (kind, item_id) DO UPDATE SET comments = EXCLUDED.comments`,
  [kind, id],
];

export async function listComments(db: Db, kind: EngageKind, id: string): Promise<PublicComment[]> {
  const rows = await db.q(
    `SELECT id, name, body, created_at FROM {s}.comments
      WHERE kind = $1 AND item_id = $2 AND status = 'published' ORDER BY created_at DESC, id DESC LIMIT ${LIST_MAX}`,
    [kind, id],
  );
  return rows.map(toPublic);
}

/** Whether Vercel BotID can run here. It needs the deployment's own routing and OIDC token. */
export const botIdActive = () => process.env.VERCEL === "1" && process.env.ENGAGE_BOTID !== "off";

/** "human", "bot", or "unknown" when the check could not run (the comment is then held for review). */
async function botCheck(): Promise<"human" | "bot" | "unknown"> {
  if (!botIdActive()) return "human";
  try {
    const verdict = await checkBotId();
    return verdict.isBot || verdict.isVerifiedBot ? "bot" : "human";
  } catch {
    console.warn("[engage] BotID check failed");
    return "unknown";
  }
}

export type Submission = {
  kind: EngageKind; id: string; lang: "mk" | "en"; visitor: string; ip: string;
  name: unknown; body: unknown; website: unknown; token: unknown;
  /** development-only switches, see db.ts */
  flags: Set<string>;
};

export async function submitComment(db: Db, s: Submission): Promise<SubmitResult> {
  const fail = (http: number, error: Extract<SubmitResult, { ok: false }>["error"]): SubmitResult => ({ ok: false, http, error });
  if (typeof s.name !== "string" || typeof s.body !== "string") return fail(400, "invalid");
  const name = clean(s.name, false);
  const body = clean(s.body, true);
  if (!name || [...name].length > NAME_MAX || [...body].length < BODY_MIN || [...body].length > BODY_MAX) return fail(400, "invalid");

  // 1. human check: hidden field, time to fill the form, then the browser check
  if (typeof s.website === "string" && s.website.trim() !== "") return fail(422, "rejected");
  const age = formTokenAge(s.token, s.kind, s.id);
  if (age === null) return fail(422, "rejected");
  if (age > FORM_MAX_AGE_MS) return fail(400, "expired");
  if (age < MIN_FILL_MS) return fail(400, "too_fast");
  const bot = await botCheck();
  if (bot === "bot") return fail(403, "bot");

  // 2. rate limit, per address and per visitor
  const ok = await allow(db, "comment", [
    { key: `ip:${s.ip}`, seconds: 600, max: 3 },
    { key: `ip:${s.ip}`, seconds: 86_400, max: 10 },
    { key: `v:${s.visitor}`, seconds: 600, max: 3 },
  ]);
  if (!ok) return fail(429, "rate_limited");

  // 3. plain heuristics
  const hash = sha(fingerprint(body));
  let held: string | null = null;
  const text = inspect(name, body);
  if (bot === "unknown") held = "the browser check could not run";
  else if (text.level === "suspicious") held = text.reason;
  else {
    const [dup] = await db.q(
      `SELECT count(*) FILTER (WHERE ip_hash = $2 OR visitor_id = $3) AS own, count(*) AS total
         FROM {s}.comments WHERE body_hash = $1 AND created_at > now() - interval '7 days'`,
      [hash, s.ip, s.visitor],
    );
    if (Number(dup.own) >= 1) held = "the same comment again from this visitor";
    else if (Number(dup.total) >= 2) held = "the same comment posted several times";
  }

  // 4. AI filter. Without it, anything the heuristics found doubtful is held.
  if (!held) {
    const ai = s.flags.has("ai-suspicious") ? { verdict: "suspicious" as const, reason: "simulated" }
      : s.flags.has("ai-off") ? null
      : await classify({ kind: s.kind, item: itemName(s.kind, s.id), lang: s.lang, name, body });
    if (ai?.verdict === "suspicious") held = `AI filter: ${ai.reason || "suspicious"}`;
    else if (!ai && text.level === "doubtful") held = `${text.reason} (AI filter unavailable)`;
  }

  const [[row]] = await db.tx([
    [
      `INSERT INTO {s}.comments (kind, item_id, name, body, lang, status, reason, body_hash, visitor_id, ip_hash)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id, name, body, created_at`,
      [s.kind, s.id, name, body, s.lang, held ? "held" : "published", held, hash, s.visitor, s.ip],
    ],
    recount(s.kind, s.id),
  ]);
  return held ? { ok: true, status: "held", id: String(row.id) } : { ok: true, status: "published", comment: toPublic(row) };
}

/** Record one report. Returns the comment id when this report moved the comment to "held". */
export async function reportComment(db: Db, commentId: string, visitor: string, ip: string): Promise<string | null> {
  const rows = await db.q(
    `WITH ins AS (
       INSERT INTO {s}.reports (comment_id, visitor_id, ip_hash)
       SELECT c.id, $2, $3 FROM {s}.comments c
        WHERE c.id = $1 AND c.status = 'published'
          AND NOT EXISTS (SELECT 1 FROM {s}.reports r WHERE r.comment_id = $1 AND (r.ip_hash = $3 OR r.visitor_id = $2))
       ON CONFLICT DO NOTHING RETURNING 1),
     upd AS (
       UPDATE {s}.comments c
          SET report_count = c.report_count + 1,
              status = CASE WHEN NOT c.approved AND c.report_count + 1 >= $4 THEN 'held' ELSE c.status END,
              reason = CASE WHEN NOT c.approved AND c.report_count + 1 >= $4 THEN 'reported by ' || (c.report_count + 1) || ' visitors' ELSE c.reason END
        WHERE c.id = $1 AND c.status = 'published' AND EXISTS (SELECT 1 FROM ins)
       RETURNING c.status, c.kind, c.item_id)
     SELECT status, kind, item_id FROM upd`,
    [commentId, visitor, ip, REPORTS_TO_HOLD],
  );
  const row = rows[0];
  if (!row || row.status !== "held") return null;
  await db.q(...recount(String(row.kind), String(row.item_id)));
  return commentId;
}

// ---- moderation (admin only) ------------------------------------------------------------------

export type AdminComment = PublicComment & { kind: string; itemId: string; item: string; lang: string; status: string; reason: string | null; reports: number };

const toAdmin = (r: Row): AdminComment => ({
  ...toPublic(r), kind: String(r.kind), itemId: String(r.item_id),
  item: itemName(r.kind as EngageKind, String(r.item_id)), lang: String(r.lang), status: String(r.status),
  reason: r.reason === null ? null : String(r.reason), reports: Number(r.report_count),
});

export async function moderationQueue(db: Db): Promise<{ held: AdminComment[]; recent: AdminComment[] }> {
  const cols = "id, kind, item_id, name, body, lang, status, reason, report_count, created_at";
  const [held, recent] = await db.tx([
    [`SELECT ${cols} FROM {s}.comments WHERE status = 'held' ORDER BY created_at DESC LIMIT 200`],
    [`SELECT ${cols} FROM {s}.comments WHERE status = 'published' ORDER BY created_at DESC LIMIT 50`],
  ]);
  return { held: held.map(toAdmin), recent: recent.map(toAdmin) };
}

/** Approve (publish, and never auto-hold again) or delete (hide, keep the row) one comment. */
export async function moderate(db: Db, commentId: string, action: "approve" | "delete"): Promise<boolean> {
  const rows = await db.q(
    action === "approve"
      ? `UPDATE {s}.comments SET status = 'published', approved = true WHERE id = $1 AND status = 'held' RETURNING kind, item_id`
      : `UPDATE {s}.comments SET status = 'deleted' WHERE id = $1 AND status <> 'deleted' RETURNING kind, item_id`,
    [commentId],
  );
  if (!rows[0]) return false;
  await db.q(...recount(String(rows[0].kind), String(rows[0].item_id)));
  return true;
}
