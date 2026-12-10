"use client";

// Site-wide search in the header: fonts, motion presets and pages in one box.
// Opens with the button, "/" or Ctrl/Cmd+K. A native <dialog> gives the focus trap, Escape and
// the backdrop; the field is a combobox over a listbox, so arrows and Enter work from the field.
// The index (/api/search-index, a few kB) is fetched the first time the search opens.
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { sendEvent } from "@/lib/analytics";
import { getDict, type Locale } from "@/lib/i18n";
import { score } from "@/lib/search";

type Index = {
  fonts: Array<{ slug: string; name: string; category: string; extra: string }>;
  motions: Array<{ id: string; name: Record<Locale, string>; desc: Record<Locale, string>; extra: string }>;
};
type Hit = { key: string; href: string; title: string; sub: string };
type Group = { id: "fonts" | "motions" | "pages"; label: string; hits: Hit[] };

const STR = {
  mk: {
    open: "Барај", label: "Барај низ сајтот", placeholder: "Фонт, движење или тема", close: "Затвори",
    fonts: "Фонтови", motions: "Движење", pages: "Страници", jump: "Оди на",
    none: (q: string) => `Нема резултати за „${q}“.`, noneHelp: "Пробај со друго име, или разгледај ја целата библиотека.",
    all: "Сите фонтови", suggest: "Предложи фонт", loading: "Се вчитува…", failed: "Пребарувањето не се вчита.", retry: "Пробај пак",
    count: (n: number) => (n === 1 ? "1 резултат" : `${n} резултати`), keys: ["избери", "отвори", "затвори"],
  },
  en: {
    open: "Search", label: "Search the site", placeholder: "A font, a motion or a topic", close: "Close",
    fonts: "Fonts", motions: "Motion", pages: "Pages", jump: "Go to",
    none: (q: string) => `No results for "${q}".`, noneHelp: "Try another name, or browse the whole library.",
    all: "All fonts", suggest: "Suggest a font", loading: "Loading…", failed: "Search did not load.", retry: "Try again",
    count: (n: number) => (n === 1 ? "1 result" : `${n} results`), keys: ["select", "open", "close"],
  },
} as const;

// [path, Macedonian title, English title, words to match that are not in the title]
const PAGES: Array<[string, string, string, string]> = [
  ["/fonts", "Библиотека на фонтови", "Font library", "фонтови fonts преземи download бесплатни free"],
  ["/check", "Провери и поправи фонт", "Check and fix a font", "проверка алатка tool checker ttf otf поправка"],
  ["/motion", "Движење: кинетичка типографија", "Motion: kinetic typography", "анимација animation пресети presets css"],
  ["/learn", "Научи: водичи и азбука", "Learn: guides and the alphabet", "водич guide"],
  ["/learn#different", "По што се разликува македонската кирилица?", "How is Macedonian Cyrillic different?", "руска бугарска српска russian bulgarian serbian курзив italic ракописно"],
  ["/learn#install", "Како се инсталира фонт?", "How do you install a font?", "инсталирање windows mac"],
  ["/learn#language", "Македонски јазик во програмите", "Setting the language to Macedonian in apps", "word indesign figma canva css lang јазик"],
  ["/learn#alphabet", "Буквите на македонската азбука", "The letters of the Macedonian alphabet", "азбука alphabet 31 ѓ ќ ѕ љ њ џ ј"],
  ["/licences", "Лиценци", "Licences", "ofl apache bitstream vera комерцијална commercial бесплатно free лиценца license"],
  ["/fonts/failed", "Фонтови што не поминаа", "Fonts that failed", "не поминаа failed excluded"],
  ["/about", "За проектот", "About the project", "кирилицамк kirilicamk"],
  ["/submit", "Предложи фонт", "Suggest a font", "контакт contact email предлог пиши"],
];

const top = <T,>(list: Array<[number, T]>, n: number) => list.filter(([s]) => s > 0).sort((a, b) => b[0] - a[0]).slice(0, n).map(([, x]) => x);

export default function SiteSearch({ lang }: { lang: Locale }) {
  const t = STR[lang];
  const cat = getDict(lang).cat as Record<string, string>;
  const router = useRouter();
  const pathname = usePathname();
  const uid = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const loading = useRef(false);
  const [index, setIndex] = useState<Index | null>(null);
  const [failed, setFailed] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);

  const load = useCallback(() => {
    if (index || loading.current) return;
    loading.current = true;
    setFailed(false);
    fetch("/api/search-index")
      .then((r) => (r.ok ? (r.json() as Promise<Index>) : Promise.reject(new Error(String(r.status)))))
      .then(setIndex)
      .catch(() => setFailed(true))
      .finally(() => { loading.current = false; });
  }, [index]);

  const open = useCallback(() => {
    load();
    const d = dialog.current;
    if (!d || d.open) return;
    d.showModal();
    field.current?.focus();
  }, [load]);
  const close = () => dialog.current?.close();

  // "/" (when not typing somewhere) and Ctrl/Cmd+K open the search from any page
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing = !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable);
      const slash = e.key === "/" && !typing && !e.ctrlKey && !e.metaKey && !e.altKey;
      const k = (e.key === "k" || e.key === "K" || e.key === "к" || e.key === "К") && (e.ctrlKey || e.metaKey) && !e.altKey;
      if (!slash && !k) return;
      e.preventDefault();
      open();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // a result was followed (or the page changed some other way): the dialog goes away
  useEffect(() => { dialog.current?.close(); }, [pathname]);

  const query = q.trim();
  const groups = useMemo<Group[]>(() => {
    const L = (p: string) => `/${lang}${p}`;
    const pages = PAGES.map(([path, mk, en, extra]) => ({ path, title: lang === "mk" ? mk : en, extra: `${mk} ${en} ${extra}` }));
    if (!query) return [{ id: "pages", label: t.jump, hits: pages.slice(0, 4).map((p) => ({ key: p.path, href: L(p.path), title: p.title, sub: "" })) }];
    const out: Group[] = [];
    if (index) {
      const fonts = top(index.fonts.map((f) => [score(query, f.name, f.extra), f] as [number, typeof f]), 8);
      if (fonts.length) out.push({ id: "fonts", label: t.fonts, hits: fonts.map((f) => ({ key: `f-${f.slug}`, href: L(`/fonts/${f.slug}`), title: f.name, sub: cat[f.category] ?? "" })) });
      const motions = top(index.motions.map((m) => [score(query, m.name[lang], m.extra), m] as [number, typeof m]), 6);
      if (motions.length) out.push({ id: "motions", label: t.motions, hits: motions.map((m) => ({ key: `m-${m.id}`, href: L(`/motion/${m.id}`), title: m.name[lang], sub: m.desc[lang] })) });
    }
    const found = top(pages.map((p) => [score(query, p.title, p.extra), p] as [number, typeof p]), 5);
    if (found.length) out.push({ id: "pages", label: t.pages, hits: found.map((p) => ({ key: p.path, href: L(p.path), title: p.title, sub: "" })) });
    return out;
  }, [query, index, lang, t, cat]);
  const flat = useMemo(() => groups.flatMap((g) => g.hits), [groups]);
  const at = Math.min(active, Math.max(0, flat.length - 1));
  const optId = (i: number) => `${uid}-o${i}`;

  // keep the highlighted result in view while arrowing through a long list
  useEffect(() => { document.getElementById(`${uid}-o${at}`)?.scrollIntoView({ block: "nearest" }); }, [at, uid]);

  const chosen = (hit: Hit) => { if (query) sendEvent("search", { search_term: query, result: hit.key }); };
  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (flat.length) setActive((at + (e.key === "ArrowDown" ? 1 : flat.length - 1)) % flat.length);
    } else if (e.key === "Enter" && flat[at]) {
      e.preventDefault();
      chosen(flat[at]);
      close();
      router.push(flat[at].href);
    }
  };

  const waiting = !!query && !index && !failed;
  // where each group's first result sits in the flat list
  const starts = groups.map((_, gi) => groups.slice(0, gi).reduce((sum, g) => sum + g.hits.length, 0));
  return (
    <>
      <button type="button" className="bar sbtn" aria-label={t.label} aria-haspopup="dialog" aria-keyshortcuts="/ Control+K" onClick={open} onPointerEnter={load} onFocus={load}>
        <svg viewBox="0 0 18 18" aria-hidden="true"><circle cx="7.5" cy="7.5" r="5.25" /><path d="M11.5 11.5 16 16" /></svg>
        <span>{t.open}</span>
        <kbd aria-hidden="true">/</kbd>
      </button>
      <dialog
        ref={dialog}
        className="sdlg"
        aria-label={t.label}
        onClose={() => { setQ(""); setActive(0); }}
        onClick={(e) => { if (e.target === e.currentTarget) close(); }}
      >
        <div className="s-head">
          <svg viewBox="0 0 18 18" aria-hidden="true"><circle cx="7.5" cy="7.5" r="5.25" /><path d="M11.5 11.5 16 16" /></svg>
          <input
            ref={field}
            type="search"
            role="combobox"
            aria-label={t.label}
            aria-expanded={flat.length > 0}
            aria-controls={`${uid}-list`}
            aria-activedescendant={flat.length ? optId(at) : undefined}
            aria-autocomplete="list"
            placeholder={t.placeholder}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="search"
            value={q}
            onChange={(e) => { setQ(e.target.value); setActive(0); }}
            onKeyDown={onKeyDown}
          />
          <button type="button" className="iconbtn" aria-label={t.close} onClick={close}>
            <svg viewBox="0 0 18 18" aria-hidden="true"><path d="M4 4l10 10M14 4 4 14" /></svg>
          </button>
        </div>
        <div className="s-body">
          <p className="vh" role="status" aria-live="polite">{query && !waiting ? t.count(flat.length) : ""}</p>
          <div id={`${uid}-list`} role="listbox" aria-label={t.label}>
            {groups.map((g, gi) => (
              <div key={g.id} role="group" aria-labelledby={`${uid}-g-${g.id}`} className="s-group">
                <p className="s-label" id={`${uid}-g-${g.id}`}>{g.label}</p>
                {g.hits.map((hit, hi) => {
                  const i = starts[gi] + hi;
                  return (
                    <Link key={hit.key} id={optId(i)} role="option" aria-selected={i === at} className="s-opt" href={hit.href} onClick={() => { chosen(hit); close(); }} onPointerMove={() => { if (i !== at) setActive(i); }}>
                      <b>{hit.title}</b>
                      {hit.sub && <small>{hit.sub}</small>}
                    </Link>
                  );
                })}
              </div>
            ))}
          </div>
          {waiting && <p className="s-msg">{t.loading}</p>}
          {failed && query && (
            <p className="s-msg">{t.failed} <button type="button" className="inline-link s-retry" onClick={load}>{t.retry}</button></p>
          )}
          {query && !waiting && !failed && flat.length === 0 && (
            <div className="s-msg">
              <p>{t.none(query)}</p>
              <p>{t.noneHelp}</p>
              <p className="s-links">
                <Link className="btn small" href={`/${lang}/fonts`} onClick={close}><span>{t.all}</span><i className="arrow" aria-hidden="true"></i></Link>
                <Link className="btn small ghost" href={`/${lang}/submit`} onClick={close}><span>{t.suggest}</span></Link>
              </p>
            </div>
          )}
        </div>
        <p className="s-foot" aria-hidden="true">
          <span><kbd>↑</kbd><kbd>↓</kbd> {t.keys[0]}</span>
          <span><kbd>Enter</kbd> {t.keys[1]}</span>
          <span><kbd>Esc</kbd> {t.keys[2]}</span>
        </p>
      </dialog>
    </>
  );
}
