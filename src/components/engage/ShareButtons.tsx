"use client";

import { useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import type { Locale } from "@/lib/i18n";
import { SITE } from "@/lib/meta";
import { engageStrings } from "./strings";

// One icon language for the whole row: 24 grid, 2px strokes in currentColor, no fills and no brand
// colours, so every mark carries the same weight. Shown at 18px inside the site's .iconbtn.
const Icon = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter" aria-hidden="true" focusable="false">
    {children}
  </svg>
);
const icons = {
  link: <Icon><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" /><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" /></Icon>,
  check: <Icon><path d="M4 12.5l5 5L20 6.5" /></Icon>,
  share: <Icon><path d="M12 15V3" /><path d="M7 8l5-5 5 5" /><path d="M5 13v7h14v-7" /></Icon>,
  facebook: <Icon><path d="M16 3.5h-2a3.5 3.5 0 0 0-3.5 3.5v14" /><path d="M6.5 11.5h8" /></Icon>,
  x: <Icon><path d="M4 4l16 16" /><path d="M20 4L4 20" /></Icon>,
  linkedin: <Icon><path d="M5 10v10" /><path d="M5 4.5v.5" /><path d="M10 20V10" /><path d="M10 14.5a4 4 0 0 1 8 0V20" /></Icon>,
  viber: <Icon><path d="M6 3h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-6l-4 4v-4H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z" /><path d="M8.5 7.5a6 6 0 0 0 6 6" /><path d="M13.5 6.5a3 3 0 0 1 3 3" /></Icon>,
  whatsapp: <Icon><path d="M21 11.5a8.5 8.5 0 0 1-12.3 7.6L3 21l1.9-5.7A8.5 8.5 0 1 1 21 11.5z" /><path d="M9.5 8.5a6 6 0 0 0 6 6" /></Icon>,
  telegram: <Icon><path d="M22 2L11 13" /><path d="M22 2l-7 20-4-9-9-4z" /></Icon>,
};

// Plain links to each network's own share page: no third-party scripts, nothing loads until a click.
const NETWORKS: Array<[string, ReactNode, (url: string, title: string) => string]> = [
  ["Facebook", icons.facebook, (u) => `https://www.facebook.com/sharer/sharer.php?u=${u}`],
  ["X", icons.x, (u, t) => `https://x.com/intent/post?url=${u}&text=${t}`],
  ["LinkedIn", icons.linkedin, (u) => `https://www.linkedin.com/sharing/share-offsite/?url=${u}`],
  ["Viber", icons.viber, (u, t) => `viber://forward?text=${t}%20${u}`],
  ["WhatsApp", icons.whatsapp, (u, t) => `https://wa.me/?text=${t}%20${u}`],
  ["Telegram", icons.telegram, (u, t) => `https://t.me/share/url?url=${u}&text=${t}`],
];

const never = () => () => {};
const canShare = () => typeof navigator.share === "function";

/** Share row: copy link, native share where available, and the common networks. url is absolute or site-relative. */
export default function ShareButtons(props: { url: string; title: string; lang: Locale }) {
  const t = engageStrings(props.lang).share;
  const url = new URL(props.url, SITE).href;
  const native = useSyncExternalStore(never, canShare, () => false);
  const [note, setNote] = useState<"" | "copied" | "failed">("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  async function copy() {
    let ok = true;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // no Clipboard API (plain http, older browsers): copy from a throwaway field instead
      const field = document.createElement("textarea");
      field.value = url;
      field.setAttribute("readonly", "");
      field.style.cssText = "position:fixed;top:0;left:-9999px";
      document.body.appendChild(field);
      field.select();
      try { ok = document.execCommand("copy"); } catch { ok = false; }
      field.remove();
    }
    setNote(ok ? "copied" : "failed");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setNote(""), 2500);
  }

  const u = encodeURIComponent(url), title = encodeURIComponent(props.title);
  const said = note === "copied" ? t.copied : note === "failed" ? t.copyFailed : "";
  return (
    <div className="eg-share" role="group" aria-label={t.label}>
      <span className="eg-share-l" aria-hidden="true">{t.label}</span>
      <div className="iconbtn-row eg-share-row">
        <button type="button" className="iconbtn" aria-label={t.copy} title={said || t.copy} data-state={note || undefined} onClick={copy}>
          {note === "copied" ? icons.check : icons.link}
        </button>
        {native && (
          <button type="button" className="iconbtn" aria-label={t.native} title={t.native} onClick={() => { navigator.share({ title: props.title, url }).catch(() => {}); }}>
            {icons.share}
          </button>
        )}
        {NETWORKS.map(([name, icon, href]) => (
          <a key={name} className="iconbtn" href={href(u, title)} target="_blank" rel="noopener noreferrer" aria-label={t.on(name)} title={name}>
            {icon}
          </a>
        ))}
      </div>
      <span className="vh" role="status">{said}</span>
    </div>
  );
}
