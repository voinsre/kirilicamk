"use client";

import { useCallback, useEffect, useId, useState, type FormEvent } from "react";
import "@/components/engage/engage.css";
import { engageStrings, formatDate } from "@/components/engage/strings";
import type { Locale } from "@/lib/i18n";

type Item = { id: string; kind: string; itemId: string; item: string; lang: string; name: string; body: string; createdAt: string; reason: string | null; reports: number };
type View = { phase: "loading" } | { phase: "login" } | { phase: "message"; text: string } | { phase: "ready"; held: Item[]; recent: Item[] };

const call = (body: unknown) =>
  fetch("/api/engage/admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export default function AdminPanel({ lang }: { lang: Locale }) {
  const t = engageStrings(lang).admin;
  const [view, setView] = useState<View>({ phase: "loading" });
  const [token, setToken] = useState("");
  const [note, setNote] = useState("");
  const uid = useId();

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/engage/admin", { cache: "no-store" });
      const d = (await r.json().catch(() => null)) as { enabled?: boolean; held?: Item[]; recent?: Item[]; error?: string } | null;
      if (r.status === 401) setView({ phase: "login" });
      else if (d?.error === "not_configured") setView({ phase: "message", text: t.notConfigured });
      else if (r.ok && d?.enabled === false) setView({ phase: "message", text: t.off });
      else if (r.ok && d?.held && d.recent) setView({ phase: "ready", held: d.held, recent: d.recent });
      else setView({ phase: "message", text: t.failed });
    } catch {
      setView({ phase: "message", text: t.failed });
    }
  }, [t]);

  useEffect(() => {
    const first = setTimeout(load, 0);
    return () => clearTimeout(first);
  }, [load]);

  async function signIn(e: FormEvent) {
    e.preventDefault();
    setNote("");
    const r = await call({ action: "login", token }).catch(() => null);
    if (r?.ok) { setToken(""); await load(); }
    else setNote(r?.status === 401 ? t.wrong : r?.status === 429 ? t.limited : t.failed);
  }

  async function act(action: "approve" | "delete", id: string) {
    if (action === "delete" && !window.confirm(t.confirmRemove)) return;
    setNote("");
    const r = await call({ action, id }).catch(() => null);
    if (!r?.ok) setNote(t.failed);
    await load();
  }

  if (view.phase === "loading") return null;
  if (view.phase === "message") return <p className="eg-msg eg-err" role="alert">{view.text}</p>;
  if (view.phase === "login") {
    return (
      <form className="eg-adm-login" onSubmit={signIn}>
        <div className="eg-field">
          <label htmlFor={`${uid}t`}>{t.token}</label>
          <input id={`${uid}t`} type="password" value={token} autoComplete="current-password" required onChange={(e) => setToken(e.target.value)} />
        </div>
        <div><button type="submit" className="btn"><span>{t.signIn}</span><i className="arrow" /></button></div>
        <p className="eg-msg eg-err" role="alert">{note}</p>
      </form>
    );
  }

  const list = (items: Item[], held: boolean) => (
    <ol className="eg-list">
      {items.map((c) => (
        <li key={c.id}>
          <div className="eg-who">
            <b>{c.name}</b>
            <time dateTime={c.createdAt}>{formatDate(lang, c.createdAt, true)}</time>
            <a className="bar" href={c.kind === "font" ? `/${c.lang}/fonts/${c.itemId}` : `/${c.lang}/motion/${c.itemId}`}>{c.item}</a>
          </div>
          <p>{c.body}</p>
          <dl className="eg-adm-meta">
            {c.reason && <div><dt>{t.reason}:</dt><dd>{c.reason}</dd></div>}
            {c.reports > 0 && <div><dt>{t.reports}:</dt><dd>{c.reports}</dd></div>}
          </dl>
          <div className="eg-adm-acts">
            {held && <button type="button" className="btn small" onClick={() => act("approve", c.id)}>{t.approve}</button>}
            <button type="button" className="btn small ghost" onClick={() => act("delete", c.id)}>{t.remove}</button>
          </div>
        </li>
      ))}
    </ol>
  );

  return (
    <div className="eg-adm">
      <div className="eg-adm-top">
        <button type="button" className="eg-linkbtn bar" onClick={load}>{t.refresh}</button>
        <button type="button" className="eg-linkbtn bar" onClick={async () => { await call({ action: "logout" }).catch(() => null); setView({ phase: "login" }); }}>{t.signOut}</button>
      </div>
      <p className="eg-msg eg-err" role="alert">{note}</p>
      <section>
        <h2>{t.held} ({view.held.length})</h2>
        {view.held.length ? list(view.held, true) : <p>{t.noneHeld}</p>}
      </section>
      <section>
        <h2>{t.recent}</h2>
        {view.recent.length ? list(view.recent, false) : <p>{t.noneRecent}</p>}
      </section>
    </div>
  );
}
