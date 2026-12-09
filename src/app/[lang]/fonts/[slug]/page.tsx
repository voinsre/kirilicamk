import Link from "next/link";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import FontSpecimen, { TrackedDownload } from "@/components/FontSpecimen";
import ItalicGate from "@/components/ItalicGate";
import { Comments, LikeButton, ShareButtons, StatBadge } from "@/components/engage";
import { formatDate, getDict, isLocale, listLetters, styleLabel, type Locale } from "@/lib/i18n";
import { fit, pageMeta, SITE } from "@/lib/meta";
import { fontNode, pageGraph } from "@/lib/schema";
import JsonLd from "@/components/JsonLd";
import { MK_EXTRA, MK_PAIRS, SEVEN, cpShort, fileName, formatBytes, getFont, getFonts, canSet, italicTrusted, previewStyle, weightRange } from "@/lib/fonts";
import type { FontStyle, LibraryFont } from "@/lib/catalog";

export async function generateStaticParams() {
  return getFonts().map((f) => ({ slug: f.slug }));
}

// One sentence that says what the font is, used for the search description and the structured data.
function describe(font: LibraryFont, lang: Locale): string {
  const cat = getDict(lang).cat[font.category].toLowerCase();
  const lic = font.licence === "OFL-1.1" ? "OFL 1.1" : "Apache 2.0";
  const n = font.styles.length;
  const rebuilt = font.status === "rebuilt-mk";
  const mk = lang === "mk";
  const from = rebuilt ? (mk ? `, преработен од ${font.originalName}` : `, rebuilt from ${font.originalName}`) : "";
  const styles = mk
    ? ` ${n} ${n === 1 ? "стил" : "стилови"}${font.hasMacedonianItalic ? ", курзив со македонски форми" : ""}, лиценца ${lic}.`
    : ` ${n} ${n === 1 ? "style" : "styles"}${font.hasMacedonianItalic ? ", italics with Macedonian forms" : ""}, ${lic} licence.`;
  const long = (mk ? `${font.name} е ${cat} фонт што правилно ја пишува македонската кирилица` : `${font.name} is a ${cat} font that writes Macedonian Cyrillic correctly`) + from + "." + styles;
  const short = (mk ? `${font.name} е ${cat} фонт за македонска кирилица` : `${font.name} is a ${cat} font for Macedonian Cyrillic`) + from + "." + styles;
  return fit(long.length <= 158 ? long : short, mk
    ? ["Бесплатен за лична и комерцијална работа.", "Проверен буква по буква."]
    : ["Free for personal and commercial work.", "Tested letter by letter."]);
}

export async function generateMetadata({ params }: PageProps<"/[lang]/fonts/[slug]">) {
  const { lang, slug } = await params;
  const font = getFont(slug);
  if (!isLocale(lang) || !font) return {};
  return pageMeta(lang, `/fonts/${font.slug}`, lang === "mk" ? `${font.name}: фонт за македонска кирилица` : `${font.name}: Macedonian Cyrillic font`, describe(font, lang), {
    // its own share image: the family name and the seven Macedonian letters set in the font (scripts/make-font-og.mjs)
    image: { url: `/og/fonts/${font.slug}.png`, alt: lang === "mk" ? `${font.name}, фонт за македонска кирилица` : `${font.name}, a font for Macedonian Cyrillic` },
  });
}

const SPECIMEN = "Ѕидарски пејзаж: шугав билмез со чудење џвака ќофте и кељ на туѓ цех.";
const FORMS = ["б", "г", "д", "п", "т", "ѓ"];
const WATERFALL = [12, 16, 24, 36, 56, 88];

function faceRules(font: LibraryFont) {
  return font.styles
    .map((s) => {
      const w = s.axes.find((a) => a.tag === "wght");
      return `@font-face{font-family:"${s.cssFamily}";src:url("${s.webFile}");font-style:${s.italic ? "italic" : "normal"};font-weight:${w ? `${w.min} ${w.max}` : s.weight};font-display:block}`;
    })
    .join("");
}

const faceStyle = (s: FontStyle) => ({ fontFamily: `"${s.cssFamily}", var(--sans)`, fontStyle: s.italic ? "italic" : "normal", fontWeight: s.weight });

/** Italic content goes through the browser check (italic rule); upright content renders as is. */
function Gate({ s, children, fallback }: { s: FontStyle; children: ReactNode; fallback: ReactNode }) {
  return s.italic ? <ItalicGate style={s} fallback={fallback}>{children}</ItalicGate> : <>{children}</>;
}

function Alphabet({ s, label }: { s: FontStyle; label: string }) {
  return (
    <>
      <p className="alpha-label">{label}</p>
      <ul className="alpha" lang="mk">
        {MK_PAIRS.map(([u, l]) => (
          <li key={u} className={SEVEN.includes(u) ? "mk7" : undefined}>
            <span className="g" style={faceStyle(s)}>{u}{l}</span>
            <small>{cpShort(u)} · {cpShort(l)}</small>
          </li>
        ))}
        {MK_EXTRA.map((c) => (
          <li key={c}>
            <span className="g" style={faceStyle(s)}>{c}</span>
            <small>{cpShort(c)}</small>
          </li>
        ))}
      </ul>
    </>
  );
}

// Every slug is known at build time (generateStaticParams), so the page is prerendered whole and its
// text sits in the first HTML a crawler receives. It is deliberately not wrapped in Suspense: that
// would ship the content inside a hidden block that only JavaScript reveals, and crawlers that do
// not run scripts (most AI agents) would read an empty page.
export default function FontPage({ params }: PageProps<"/[lang]/fonts/[slug]">) {
  return <FontBody params={params} />;
}

async function FontBody({ params }: { params: PageProps<"/[lang]/fonts/[slug]">["params"] }) {
  const { lang, slug } = await params;
  const font = getFont(slug);
  if (!isLocale(lang) || !font) notFound();
  const L: Locale = lang;
  const d = getDict(L);
  const t = d.font;
  const upright = font.styles.find((s) => !s.italic);
  const mkItalic = font.styles.find((s) => s.italic && s.macedonianItalic === "yes");
  // italic rule (lib/fonts.ts): only a trusted italic is ever set in Cyrillic; ItalicGate adds the browser check
  const anyItalic = mkItalic ?? font.styles.find((s) => s.italic && italicTrusted(s));
  const untrustedItalic = !anyItalic && font.styles.some((s) => s.italic);
  const hidden = <p className="msg" style={{ fontSize: "var(--t-ui)" }}>{t.italicHidden}</p>;
  const wr = weightRange(font);
  // waterfall: the upright, or a trusted italic behind the browser check
  const wfStyle = upright ?? anyItalic;
  const licence = font.licence === "OFL-1.1" ? "SIL Open Font License 1.1" : "Apache License 2.0";
  const rebuiltStyles = font.styles.filter((s) => s.rebuilt && s.changes.length);
  const builtStyles = font.styles.filter((s) => s.reconstructedLetters?.length);
  const builtNotes = Object.fromEntries(builtStyles.map((s) => [s.id, t.builtShort.replace("{l}", listLetters(s.reconstructedLetters, L))]));
  const reasonText = (code: string, reason: string) =>
    L === "en" ? reason
      : code === "no-macedonian-italic" ? t.reasonNoMkItalic
      : code === "missing-letters" ? `${t.reasonMissing}: ${reason.replace(/^Missing\s*/i, "")}`
      : code === "awaiting-new-name" ? t.reasonAwaitingName
      : reason;
  const styleLabels = Object.fromEntries(font.styles.map((s) => [s.label, styleLabel(s.label, L)]));
  const fileSizes = Object.fromEntries(font.styles.map((s) => [s.id, `${fileName(s.file)}, ${formatBytes(s.bytes, L)}`]));
  const factWeights = (font.weights === "variable" ? d.lib.factVar : font.weights === "multiple" ? d.lib.factMulti : d.lib.factSingle)
    .replace("{a}", String(wr.min)).replace("{b}", String(wr.max));

  const about = describe(font, L);
  const ld = pageGraph({
    lang: L, path: `/fonts/${font.slug}`, type: "ItemPage", name: font.name, description: about,
    crumbs: [[d.nav.library, "/fonts"], [font.name, `/fonts/${font.slug}`]], mainEntity: `${SITE}/${L}/fonts/${font.slug}#font`,
    extra: [fontNode(font, L, about, d.cat[font.category])],
  });

  return (
    <section className="sec wrap">
      <JsonLd data={ld} />
      <style>{faceRules(font)}</style>
      <div className="grid">
        <div className="rail">
          <b><Link className="bar" href={`/${L}/fonts`}>{d.lib.rail}</Link></b>
          <span>{d.cat[font.category]}</span>
        </div>
        <div className="main">
          <div className="fhead">
            <div className="fhead-name">
              <h1 className="page-h1" style={canSet(previewStyle(font), font.name) ? faceStyle(previewStyle(font)) : undefined}>{font.name}</h1>
              {font.name !== font.originalName && (
                <p className="based">{t.basedOn} <b>{font.originalName}</b></p>
              )}
            </div>
            <div className="fhead-acts">
              <TrackedDownload id={font.slug} className="btn" href={font.zipFile} download>
                <span>{d.download}</span><i className="arrow down"></i>
              </TrackedDownload>
              <span className="eng">
                <LikeButton kind="font" id={font.slug} lang={L} />
                <StatBadge kind="font" id={font.slug} stat="downloads" lang={L} />
              </span>
            </div>
          </div>
          <div className="fhead-facts">
            <span>{d.cat[font.category]}</span>
            <span>{factWeights}</span>
            <span>{font.licence === "OFL-1.1" ? "OFL 1.1" : "Apache 2.0"}</span>
            <span className="ok">{d.letters31}</span>
            {font.hasMacedonianItalic && <span>{d.lib.factMkItalic}</span>}
            <span>{font.status === "rebuilt-mk" ? d.lib.statusRebuilt : d.lib.statusPublished}</span>
            <span>{d.tested} {formatDate(font.testedAt, L)}</span>
          </div>
          <div className="share-row"><ShareButtons url={`/${L}/fonts/${font.slug}`} title={font.name} lang={L} /></div>

          <FontSpecimen
            styles={font.styles}
            slug={font.slug}
            lang={L}
            initial={SPECIMEN}
            first={Math.max(0, font.styles.indexOf(previewStyle(font)))}
            fileSizes={fileSizes}
            builtNotes={builtNotes}
            t={{ size: d.size, sizePx: d.sizePx, download: d.download, specimen: t.specimen, variable: t.variable, styleLabels }}
          />

          <section className="dl-panel" aria-labelledby="dl-h">
            <div className="dl-main">
              <h2 id="dl-h">{t.downloads}</h2>
              <TrackedDownload id={font.slug} className="btn big" href={font.zipFile} download>
                <span>{t.dlAll}</span><i className="arrow down"></i>
              </TrackedDownload>
              <p>{t.dlNote} <small>{fileName(font.zipFile)}</small></p>
            </div>
            <ul className="dl-list">
              {font.styles.map((s) => (
                <li key={s.id}>
                  <span>{styleLabel(s.label, L)} <small>{fileName(s.file)}, {formatBytes(s.bytes, L)}</small></span>
                  <TrackedDownload id={font.slug} className="bar" href={s.file} download>{d.download}<i className="arrow down" aria-hidden="true"></i></TrackedDownload>
                </li>
              ))}
              <li>
                <span>{t.licenceText}</span>
                <a className="bar" href={font.licenceFile}>{fileName(font.licenceFile)}</a>
              </li>
            </ul>
          </section>

          <div className="blocks">
            {wfStyle && (
              <section className="full">
                <div className="sub-h"><h2>{t.waterfall}</h2><span>{t.waterfallNote}</span></div>
                <Gate s={wfStyle} fallback={hidden}>
                  <ul className="waterfall" lang="mk">
                    {WATERFALL.map((px) => (
                      <li key={px}><small>{px}</small><span style={{ ...faceStyle(wfStyle), fontSize: px }}>{SPECIMEN}</span></li>
                    ))}
                  </ul>
                </Gate>
              </section>
            )}

            <section className="full">
              <div className="sub-h"><h2>{t.alphabet}</h2><span>{t.alphabetNote}</span></div>
              <p className="mk7-key"><i aria-hidden="true"></i>{t.mkMark}: <span lang="mk">{SEVEN.join(" ")}</span></p>
              {upright && <Alphabet s={upright} label={`${styleLabel(upright.label, L)} · ${t.upright}`} />}
              {anyItalic && (
                <ItalicGate style={anyItalic} fallback={hidden}>
                  <Alphabet s={anyItalic} label={`${styleLabel(anyItalic.label, L)} · ${t.italic}`} />
                </ItalicGate>
              )}
              {untrustedItalic && hidden}
            </section>

            {anyItalic && (
              <section className="full">
                <div className="sub-h"><h2>{upright ? t.compare : t.italicForms}</h2><span>{t.italicFormsNote}</span></div>
                <ItalicGate style={anyItalic} fallback={hidden}>
                <ul className={"forms" + (upright ? " vs" : "")} lang="mk">
                  {FORMS.map((c) => (
                    <li key={c}>
                      {upright && <span className="g up" style={faceStyle(upright)}>{c}</span>}
                      <span className="g" style={faceStyle(anyItalic)}>{c}</span>
                      <small>U+{cpShort(c)}</small>
                    </li>
                  ))}
                </ul>
                {upright && <p className="forms-key"><span>{styleLabel(upright.label, L)}</span><span>{styleLabel(anyItalic.label, L)}</span></p>}
                </ItalicGate>
                {font.italicBe && <p>{font.italicBe === "serbian-type" ? t.beSerbian : t.beStandard}</p>}
              </section>
            )}

            <section className="full status-sec">
              <div className="sub-h"><h2>{t.status}</h2></div>
              {builtStyles.length > 0 && (
                // letters the tool reconstructed from the font's own shapes: said plainly, never called "experimental"
                <div className="built">
                  <p className="tag" style={{ fontSize: "var(--t-ui)", margin: "0 0 var(--s2)" }}>{t.builtTitle}</p>
                  {builtStyles.map((s) => (
                    <p key={s.id}>{t.built.replace("{s}", styleLabel(s.label, L)).replace("{l}", listLetters(s.reconstructedLetters, L))}</p>
                  ))}
                </div>
              )}
              {rebuiltStyles.length ? (
                <>
                  <p>{t.rebuilt}</p>
                  <dl className="checks">
                    {rebuiltStyles.map((s) => (
                      <div key={s.id}>
                        <dt>{styleLabel(s.label, L)}</dt>
                        <dd className="list"><ul>{s.changes.map((c, i) => <li key={i} lang="en">{c}</li>)}</ul></dd>
                      </div>
                    ))}
                  </dl>
                </>
              ) : (
                <p>{t.asPublished}</p>
              )}
              {font.excludedStyles.length > 0 && (
                <>
                  <div className="sub-h" style={{ marginTop: "var(--s5)" }}><h2>{t.excluded}</h2></div>
                  <p>{t.excludedNote}</p>
                  <dl className="checks">
                    {font.excludedStyles.map((x, i) => (
                      <div key={i}>
                        <dt>{styleLabel(x.label, L)}</dt>
                        <dd style={{ fontWeight: 400 }}>{reasonText(x.reasonCode, x.reason)}</dd>
                      </div>
                    ))}
                  </dl>
                </>
              )}
            </section>

            <section className="full">
              <div className="sub-h"><h2>{t.original}</h2></div>
              <dl className="checks">
                <div><dt>{t.basedOn}</dt><dd>{font.originalName}</dd></div>
                <div><dt>{t.source}</dt><dd><a className="inline-link" href={font.source.url} rel="noopener">{font.source.repo}/{font.source.path}</a></dd></div>
                <div><dt>{t.licence}</dt><dd><a className="inline-link" href={font.licenceFile}>{licence}</a></dd></div>
                <div><dt>{t.copyright}</dt><dd style={{ fontWeight: 400 }}>{font.copyright}</dd></div>
                {font.reservedFontNames.length > 0 && <div><dt>{t.rfn}</dt><dd>{font.reservedFontNames.join(", ")}</dd></div>}
                <div><dt>{d.tested}</dt><dd>{formatDate(font.testedAt, L)}</dd></div>
              </dl>
              <p style={{ fontSize: "var(--t-ui)", marginTop: "var(--s3)" }}>{t.credit}</p>
            </section>

          </div>
          <div className="comments-slot"><Comments kind="font" id={font.slug} lang={L} /></div>
        </div>
      </div>
    </section>
  );
}
