"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { sendEvent } from "@/lib/analytics";
import type { Locale } from "@/lib/i18n";
import { engageStrings, formatCount, formatDate } from "./strings";
import { bumpComments, post, useEngageStats, visitor, type EngageKind } from "./store";

type Comment = { id: string; name: string; body: string; createdAt: string };
type Loaded = { comments: Comment[]; token: string; botid: boolean; limits: { name: number; body: number } };
type ErrorCode = "empty" | "invalid" | "too_fast" | "expired" | "rate_limited" | "bot" | "rejected" | "server";
type Status = { kind: "idle" } | { kind: "sending" } | { kind: "published" } | { kind: "held" } | { kind: "error"; code: ErrorCode };

const FIRST = 10; // comments shown before "show all"

const fetchComments = (kind: EngageKind, id: string): Promise<Loaded | null> =>
  fetch(`/api/engage/comments?kind=${kind}&id=${encodeURIComponent(id)}`)
    .then((r) => (r.ok ? r.json() : null))
    .then((d: (Loaded & { enabled?: boolean }) | null) => (d?.enabled ? d : null))
    .catch(() => null);

let botIdStarted = false;
/** On Vercel the comment POST carries a BotID proof. Started only when the server says it will check it. */
async function startBotId() {
  if (botIdStarted) return;
  botIdStarted = true;
  try {
    const { initBotId } = await import("botid/client/core");
    initBotId({ protect: [{ path: "/api/engage/comments", method: "POST" }] });
  } catch { /* the server then holds or refuses the comment; the form says so */ }
}

const saved = (key: string): string[] => {
  try { return JSON.parse(localStorage.getItem(key) ?? "[]") as string[]; } catch { return []; }
};

/** Comment list and form for one item. A full-width block with its own heading. */
export default function Comments(props: { kind: EngageKind; id: string; lang: Locale }) {
  const { kind, id, lang } = props;
  const t = engageStrings(lang).comments;
  const stats = useEngageStats(kind);
  const [data, setData] = useState<Loaded | null>(null);
  const [name, setName] = useState("");
  const [body, setBody] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [reported, setReported] = useState<string[]>([]);
  const [all, setAll] = useState(false);
  const trap = useRef<HTMLInputElement>(null);
  const nameField = useRef<HTMLInputElement>(null);
  const bodyField = useRef<HTMLTextAreaElement>(null);
  const uid = useId();

  useEffect(() => {
    let live = true;
    fetchComments(kind, id).then((d) => {
      if (!live || !d) return;
      if (d.botid) void startBotId();
      setData(d);
      setReported(saved("kmk:reported"));
      try { setName(localStorage.getItem("kmk:name") ?? ""); } catch { /* no storage */ }
    });
    return () => { live = false; };
  }, [kind, id]);

  if (!data) return null; // loading, or comments are switched off

  const max = data.limits.body;
  const left = [...body].length;
  const total = data.comments.length >= 100 ? Math.max(stats?.[id]?.comments ?? 0, data.comments.length) : data.comments.length;
  const shown = all ? data.comments : data.comments.slice(0, FIRST);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (status.kind === "sending" || !data) return;
    if (!name.trim() || body.trim().length < 2) {
      (name.trim() ? bodyField : nameField).current?.focus(); // straight to the field that needs it
      return setStatus({ kind: "error", code: "empty" });
    }
    setStatus({ kind: "sending" });
    try {
      const r = await post("/api/engage/comments", {
        kind, id, lang, vid: visitor(), name, body, website: trap.current?.value ?? "", token: data.token,
      });
      const d = (await r.json().catch(() => null)) as { ok?: boolean; status?: string; comment?: Comment; error?: ErrorCode } | null;
      if (d?.ok && d.status === "published" && d.comment) {
        const added = d.comment;
        setData((now) => (now ? { ...now, comments: [added, ...now.comments] } : now));
        bumpComments(kind, id);
        setBody("");
        setStatus({ kind: "published" });
        sendEvent("comment_submit", { item_kind: kind, item_id: id });
      } else if (d?.ok) {
        setBody("");
        setStatus({ kind: "held" });
      } else {
        const code = d?.error && d.error in t.errors ? d.error : "server";
        // a stale form: fetch a fresh token so the next try goes through
        if (code === "expired") void fetchComments(kind, id).then((fresh) => { if (fresh) setData(fresh); });
        setStatus({ kind: "error", code });
      }
      try { localStorage.setItem("kmk:name", name.trim()); } catch { /* no storage */ }
    } catch {
      setStatus({ kind: "error", code: "server" });
    }
  }

  function report(commentId: string) {
    const next = [...reported, commentId];
    setReported(next);
    try { localStorage.setItem("kmk:reported", JSON.stringify(next.slice(-200))); } catch { /* no storage */ }
    void post("/api/engage/report", { id: commentId, vid: visitor() }).catch(() => {});
  }

  return (
    <section className="eg-comments" aria-labelledby={`${uid}h`}>
      <div className="eg-h">
        <h2 id={`${uid}h`}>{t.title}</h2>
        <span>{formatCount(lang, total)}</span>
      </div>
      <div className="eg-cols">
        <form className="eg-form" onSubmit={submit} noValidate>
          <div className="eg-field">
            <label htmlFor={`${uid}n`}>{t.name}</label>
            <input
              id={`${uid}n`} ref={nameField} type="text" value={name} maxLength={data.limits.name} autoComplete="nickname" required
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="eg-field">
            <label htmlFor={`${uid}b`}>{t.body}</label>
            <textarea
              id={`${uid}b`} ref={bodyField} value={body} maxLength={max} rows={5} required aria-describedby={`${uid}c ${uid}p`}
              onChange={(e) => { setBody(e.target.value); if (status.kind !== "idle" && status.kind !== "sending") setStatus({ kind: "idle" }); }}
            />
            <span id={`${uid}c`} className="eg-count">
              {left} / {max} <span className="vh">{t.counter}</span>
            </span>
          </div>
          {/* not for people: hidden from sight, from the keyboard and from screen readers */}
          <div className="eg-trap" aria-hidden="true">
            <label htmlFor={`${uid}w`}>{t.honeypot}</label>
            <input id={`${uid}w`} ref={trap} type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
          </div>
          <div className="eg-send">
            <button type="submit" className="btn" disabled={status.kind === "sending"}>
              <span>{status.kind === "sending" ? t.sending : t.send}</span><i className="arrow" />
            </button>
            <p className="eg-msg" role="status">
              {status.kind === "published" ? t.published : status.kind === "held" ? t.held : ""}
            </p>
          </div>
          <p className="eg-msg eg-err" role="alert">{status.kind === "error" ? t.errors[status.code] : ""}</p>
          <p id={`${uid}p`} className="eg-note">{t.privacy}</p>
        </form>
        <div className="eg-listwrap">
          {data.comments.length === 0 ? (
            <p className="eg-empty">{t.empty}</p>
          ) : (
            <ol className="eg-list">
              {shown.map((c) => (
                <li key={c.id}>
                  <div className="eg-who">
                    <b>{c.name}</b>
                    <time dateTime={c.createdAt}>{formatDate(lang, c.createdAt)}</time>
                    {reported.includes(c.id) ? (
                      <span className="eg-reported">{t.reported}</span>
                    ) : (
                      <button type="button" className="eg-linkbtn bar" aria-label={t.reportOf(c.name)} onClick={() => report(c.id)}>
                        {t.report}
                      </button>
                    )}
                  </div>
                  <p>{c.body}</p>
                </li>
              ))}
            </ol>
          )}
          {!all && data.comments.length > FIRST && (
            <button type="button" className="eg-linkbtn bar" onClick={() => setAll(true)}>{t.showAll(data.comments.length)}</button>
          )}
        </div>
      </div>
    </section>
  );
}
