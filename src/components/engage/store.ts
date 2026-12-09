"use client";

// Shared client state for the engagement layer: one stats request per kind for the whole page,
// the visitor's own likes, and the anonymous visitor id. Nothing here needs an account or a cookie;
// the id and the like marks live in localStorage.
import { useEffect, useSyncExternalStore } from "react";
import { sendEvent } from "@/lib/analytics";

export type EngageKind = "font" | "motion";
export type EngageStats = { likes: number; downloads: number; comments: number };
type StatsMap = Record<string, EngageStats>;

const ZERO: EngageStats = { likes: 0, downloads: 0, comments: 0 };
const EMPTY: ReadonlySet<string> = new Set();

type KindState = { stats: StatsMap | null; liked: ReadonlySet<string>; started: boolean; off: boolean };
const state: Record<EngageKind, KindState> = {
  font: { stats: null, liked: EMPTY, started: false, off: false },
  motion: { stats: null, liked: EMPTY, started: false, off: false },
};
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

const read = <T,>(key: string, fallback: T): T => {
  try { const v = localStorage.getItem(key); return v ? (JSON.parse(v) as T) : fallback; } catch { return fallback; }
};
const write = (key: string, value: unknown) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode: keep it in memory only */ } };

let vid: string | null = null;
/** Random id for this browser, made on first use. */
export function visitor(): string {
  if (vid) return vid;
  const saved = read<string>("kmk:vid", "");
  if (/^[0-9a-f-]{36}$/.test(saved)) return (vid = saved);
  if (typeof crypto.randomUUID === "function") vid = crypto.randomUUID();
  else {
    const b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
    const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
    vid = `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  }
  write("kmk:vid", vid);
  return vid;
}

// Likes the server confirmed in the last minute, as [count, time]. The stats response may come from
// the CDN and be a few seconds older than that, so on load these counts win.
const FRESH_MS = 60_000;
const recentKey = (kind: EngageKind) => `kmk:recent:${kind}`;

function load(kind: EngageKind) {
  const s = state[kind];
  if (s.started) return;
  s.started = true;
  s.liked = new Set(read<string[]>(`kmk:likes:${kind}`, []));
  fetch(`/api/engage/stats?kind=${kind}`)
    .then((r) => (r.ok ? r.json() : null))
    .then((d: { enabled?: boolean; items?: StatsMap } | null) => {
      if (d?.enabled && d.items) {
        const recent = read<Record<string, [number, number]>>(recentKey(kind), {});
        for (const [id, [likes, at]] of Object.entries(recent)) {
          if (Date.now() - at < FRESH_MS) d.items[id] = { ...(d.items[id] ?? ZERO), likes };
        }
        s.stats = d.items;
      } else s.off = true;
      emit();
    })
    .catch(() => { s.off = true; });
}

function patch(kind: EngageKind, id: string, change: (now: EngageStats) => EngageStats) {
  const s = state[kind];
  if (!s.stats) return;
  s.stats = { ...s.stats, [id]: change(s.stats[id] ?? ZERO) };
  emit();
}

/** Counts for every item of a kind, keyed by id, from one shared request. null while loading or when disabled. */
export function useEngageStats(kind: EngageKind): Record<string, EngageStats> | null {
  useEffect(() => load(kind), [kind]);
  return useSyncExternalStore(subscribe, () => state[kind].stats, () => null);
}

export function useLiked(kind: EngageKind): ReadonlySet<string> {
  return useSyncExternalStore(subscribe, () => state[kind].liked, () => EMPTY);
}

const post = (path: string, body: unknown) =>
  fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

const turn = new Map<string, number>(); // latest toggle per item, so a late answer cannot undo a newer click

/** Optimistic like toggle: the count moves at once and is corrected (or put back) by the server's answer. */
export function toggleLike(kind: EngageKind, id: string) {
  const s = state[kind];
  const on = !s.liked.has(id);
  if (on) sendEvent("like", { item_kind: kind, item_id: id });
  const key = `${kind}:${id}`;
  const mine = (turn.get(key) ?? 0) + 1;
  turn.set(key, mine);
  const set = (liked: boolean, likes: (now: number) => number) => {
    const next = new Set(s.liked);
    if (liked) next.add(id); else next.delete(id);
    s.liked = next;
    write(`kmk:likes:${kind}`, [...next]);
    patch(kind, id, (now) => ({ ...now, likes: Math.max(0, likes(now.likes)) }));
    if (!s.stats) emit();
  };
  set(on, (n) => n + (on ? 1 : -1));
  post("/api/engage/like", { kind, id, vid: visitor(), on })
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((d: { likes: number }) => {
      if (turn.get(key) !== mine) return;
      set(on, () => d.likes);
      const recent = read<Record<string, [number, number]>>(recentKey(kind), {});
      for (const k of Object.keys(recent)) if (Date.now() - recent[k][1] > FRESH_MS) delete recent[k];
      write(recentKey(kind), { ...recent, [id]: [d.likes, Date.now()] });
    })
    .catch(() => { if (turn.get(key) === mine) set(!on, (n) => n + (on ? -1 : 1)); });
}

/** Call from the click handler of every download link or button. Never blocks the download. */
export function trackDownload(kind: EngageKind, id: string): void {
  sendEvent(kind === "font" ? "font_download" : "motion_download", { item_id: id });
  if (typeof window === "undefined" || state[kind].off) return;
  try {
    // the server counts once per visitor per item per hour; do not even ask more often than that
    const seen = read<Record<string, number>>("kmk:dl", {});
    const key = `${kind}:${id}`;
    const now = Date.now();
    if (now - (seen[key] ?? 0) < 3_600_000) return;
    for (const k of Object.keys(seen)) if (now - seen[k] > 3_600_000) delete seen[k];
    seen[key] = now;
    write("kmk:dl", seen);
    patch(kind, id, (s) => ({ ...s, downloads: s.downloads + 1 }));
    const body = JSON.stringify({ kind, id, vid: visitor() });
    if (!navigator.sendBeacon?.("/api/engage/download", new Blob([body], { type: "text/plain" }))) {
      void fetch("/api/engage/download", { method: "POST", body, keepalive: true }).catch(() => {});
    }
  } catch { /* counting must never get in the way of a download */ }
}

/** A comment was published from this page: keep the shared count in step. */
export const bumpComments = (kind: EngageKind, id: string) => patch(kind, id, (s) => ({ ...s, comments: s.comments + 1 }));

export { post };
