// Email to the site owner when a comment is held for review (by the heuristics, the AI filter
// or visitor reports). Sent through Resend's HTTP API, after the visitor's request is answered.
//   RESEND_API_KEY     required; without it nothing is sent and nothing is logged
//   NOTIFY_EMAIL_BCC   required; the owner's copy of every outbound email. No BCC, no email.
//   NOTIFY_EMAIL_FROM  default: КирилицаМК <notify@kirilicamk.com>
//   NOTIFY_EMAIL_TO    default: hello@affluenss.com
// Real email leaves only from the production deployment. Anywhere else the same request is built
// and kept in memory instead (see outbox), which is what scripts/site-checks/engage.mjs reads.
import type { Db } from "./db";
import { isKind, itemName, itemUrl } from "./items";
import { SITE } from "@/lib/meta";

/** At most this many emails in any hour; further held comments wait in the admin queue. */
export const HELD_EMAILS_PER_HOUR = 4;
const SEND_TIMEOUT_MS = 5000;

export type Mail = { from: string; to: string[]; bcc: string[]; subject: string; text: string; html: string };
type Held = { kind: string; item_id: string; name: string; body: string; reason: string | null; lang: string };

const esc = (v: string) =>
  v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/** The email for one held comment. `others` is how many more held comments are in the queue. */
export function heldEmail(c: Held, bcc: string, others: number, last: boolean): Mail {
  const lang = c.lang === "en" ? "en" : "mk";
  const kind = isKind(c.kind) ? c.kind : "font";
  const label = `${kind === "font" ? "Font" : "Motion"}: ${itemName(kind, c.item_id)}`;
  const page = itemUrl(kind, c.item_id, lang);
  const admin = `${SITE}/${lang}/admin`;
  const reason = c.reason || "no reason recorded";
  const tail: string[] = [];
  if (others > 0) tail.push(`${others} more held ${others === 1 ? "comment is" : "comments are"} waiting in the queue.`);
  if (last) tail.push("This is the last notification for up to an hour. Comments held in the meantime wait in the admin queue.");

  const text = [
    "A comment on kirilicamk.com was held for review. It is not public.",
    "",
    label,
    page,
    `Name: ${c.name}`,
    `Reason: ${reason}`,
    "",
    "Comment:",
    c.body,
    "",
    `Approve or delete it: ${admin}`,
    ...(tail.length ? ["", ...tail] : []),
  ].join("\n");

  const html = [
    "<p>A comment on kirilicamk.com was held for review. It is not public.</p>",
    `<p>${esc(label)}<br><a href="${esc(page)}">${esc(page)}</a><br>Name: ${esc(c.name)}<br>Reason: ${esc(reason)}</p>`,
    `<p>Comment:</p><blockquote style="margin:0;padding:0 0 0 12px;border-left:2px solid #D20000;white-space:pre-wrap">${esc(c.body)}</blockquote>`,
    `<p>Approve or delete it: <a href="${esc(admin)}">${esc(admin)}</a></p>`,
    ...tail.map((line) => `<p>${esc(line)}</p>`),
  ].join("\n");

  return {
    from: process.env.NOTIFY_EMAIL_FROM || "КирилицаМК <notify@kirilicamk.com>",
    to: [process.env.NOTIFY_EMAIL_TO || "hello@affluenss.com"],
    bcc: [bcc],
    subject: `Comment held for review: ${itemName(kind, c.item_id)}`,
    text,
    html,
  };
}

/** POST one email to Resend. Throws on a refusal or a timeout; the message never contains the key. */
export async function sendMail(mail: Mail, key: string, fetchImpl: typeof fetch = fetch): Promise<void> {
  const response = await fetchImpl("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      // Resend sits behind Cloudflare, which answers default runtime user agents with a 403.
      "User-Agent": "engage-notifier/1.0",
    },
    body: JSON.stringify(mail),
    signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`Resend answered ${response.status}`);
}

// ---- outside production: record instead of send ----------------------------------------------

type Recorded = { url: string; headers: Record<string, string>; body: Mail };
const store = globalThis as { __kmkEngageOutbox?: Recorded[] };

const record: typeof fetch = async (input, init) => {
  const headers: Record<string, string> = {};
  new Headers(init?.headers).forEach((value, name) => { headers[name] = name === "authorization" ? "<redacted>" : value; });
  const list = (store.__kmkEngageOutbox ??= []);
  list.push({ url: String(input), headers, body: JSON.parse(String(init?.body)) as Mail });
  if (list.length > 50) list.shift();
  return Response.json({ id: "recorded" });
};

/** Emails recorded outside production, oldest first. */
export const outbox = (): Recorded[] => store.__kmkEngageOutbox ?? [];

/** Email the owner about one held comment: once per comment, and only a few per hour. Never throws. */
export async function notifyHeld(db: Db, commentId: string, flags: Set<string> = new Set()): Promise<void> {
  try {
    const live = process.env.VERCEL_ENV === "production";
    // Outside production nothing is sent, so stand-in values keep the path testable.
    const key = live ? process.env.RESEND_API_KEY : flags.has("no-mail-key") ? undefined : process.env.RESEND_API_KEY || "not-a-key";
    const bcc = process.env.NOTIFY_EMAIL_BCC || (live ? undefined : "bcc-not-set@example.invalid");
    if (!key) return;
    if (!bcc) {
      console.error("[engage] held-comment email not sent: NOTIFY_EMAIL_BCC is not set");
      return;
    }
    // Claim the comment first, so two requests can never both send for it.
    const rows = await db.q(
      `WITH recent AS (SELECT count(*) AS n FROM {s}.comments WHERE notified_at > now() - interval '1 hour'),
            claim AS (UPDATE {s}.comments SET notified_at = now()
                       WHERE id = $1 AND status = 'held' AND notified_at IS NULL AND (SELECT n FROM recent) < $2
                   RETURNING kind, item_id, name, body, reason, lang)
       SELECT c.*, (SELECT n FROM recent) AS sent,
              (SELECT count(*) FROM {s}.comments WHERE status = 'held' AND id <> $1) AS others
         FROM claim c`,
      [commentId, HELD_EMAILS_PER_HOUR],
    );
    const row = rows[0];
    if (!row) return;
    const mail = heldEmail(row as unknown as Held, bcc, Number(row.others), Number(row.sent) + 1 >= HELD_EMAILS_PER_HOUR);
    await sendMail(mail, key, live ? fetch : record);
  } catch (error) {
    console.error(`[engage] held-comment email failed: ${error instanceof Error ? error.message : "unknown error"}`);
  }
}
