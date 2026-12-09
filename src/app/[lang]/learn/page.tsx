import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { getDict, isLocale } from "@/lib/i18n";
import { pageMeta, SEO, SITE } from "@/lib/meta";
import { articleNode, pageGraph } from "@/lib/schema";
import JsonLd from "@/components/JsonLd";
import { MK_PAIRS } from "@/lib/fonts";

// All Macedonian copy on this page was written for the site (not from the prototype): native editor to check.

export async function generateMetadata({ params }: PageProps<"/[lang]/learn">) {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return pageMeta(lang, "/learn", SEO[lang].learn.title, SEO[lang].learn.description);
}

const LATIN = ["a", "b", "v", "g", "d", "gj", "e", "ž", "z", "dz", "i", "j", "k", "l", "lj", "m", "n", "nj", "o", "p", "r", "s", "t", "kj", "u", "f", "h", "c", "č", "dž", "š"];
// letters whose italic (cursive) form differs from the Russian one
const CURSIVE_DIFF = new Set(["г", "д", "п", "т", "ѓ"]);

export default async function LearnPage({ params }: PageProps<"/[lang]/learn">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const d = getDict(lang);
  const x = (mk: ReactNode, en: ReactNode) => (lang === "mk" ? mk : en);
  const toc: Array<[string, string]> = [
    ["different", x("Што е различно", "What is different") as string],
    ["install", x("Инсталирање фонт", "Installing a font") as string],
    ["language", x("Јазикот во програмите", "The language setting in apps") as string],
    ["alphabet", x("Азбуката", "The alphabet") as string],
  ];
  // The headings ask the question a reader (or an answer engine) would; the rail keeps the short labels.
  const heads = [
    x("По што се разликува македонската кирилица?", "How is Macedonian Cyrillic different?"),
    x("Како се инсталира фонт?", "How do you install a font?"),
    x("Како се поставува македонски јазик во програмите?", "How do you set the language to Macedonian in apps?"),
    x("Кои се буквите на македонската азбука?", "What are the letters of the Macedonian alphabet?"),
  ] as string[];
  const ld = pageGraph({
    lang, path: "/learn", name: SEO[lang].learn.title, description: SEO[lang].learn.description,
    crumbs: [[d.nav.learn, "/learn"]], mainEntity: `${SITE}/${lang}/learn#article`,
    extra: [articleNode(lang, "/learn", SEO[lang].learn.title, SEO[lang].learn.description, heads)],
  });

  return (
    <section className="sec wrap">
      <JsonLd data={ld} />
      <div className="grid">
        <div className="rail">
          <b>{d.nav.learn}</b>
          <ul className="toc">
            {toc.map(([id, label]) => <li key={id}><a className="bar" href={`#${id}`}>{label}</a></li>)}
          </ul>
        </div>
        <div className="main">
          <h1 className="page-h1">{x("Водичи и азбука", "Guides and the alphabet")}</h1>
          <div className="prose">
            <h2 id="different">{heads[0]}</h2>
            <p>{x(
              "Македонската азбука има 31 буква. Седум ги нема во руската кирилица: Ѓ, Ќ и Ѕ се само македонски, а Ј, Љ, Њ и Џ ги дели со српската. Се користат и ѐ и ѝ, за да се разликуваат зборови: сѐ (сè) и се, ѝ и и.",
              "The Macedonian alphabet has 31 letters. Seven are missing from Russian Cyrillic: Ѓ, Ќ and Ѕ are Macedonian only, and Ј, Љ, Њ and Џ are shared with Serbian. ѐ and ѝ are used too, to tell words apart: сѐ (everything) and се, ѝ (to her) and и (and).",
            )}</p>
            <p>{x(
              "Многу фонтови имаат „кирилица“, но само руска. Други ги имаат сите букви, но ги цртаат во погрешен облик. Има две места каде што тоа се гледа.",
              "Many fonts have \"Cyrillic\", but only Russian. Others have every letter but draw some in the wrong shape. There are two places where this shows.",
            )}</p>

            <h3>{x("Печатни букви", "Print (upright)")}</h3>
            <p>{x(
              "Бугарскиот стандард има свои печатни облици за в, г, д, ж, з, и, к, л, п, т, ц, ш: личат на ракопис. Некои фонтови ги ставаат и на македонски текст. Македонскиот ги користи истите печатни облици како рускиот.",
              "Bulgarian has its own print shapes for в, г, д, ж, з, и, к, л, п, т, ц, ш: they look handwritten. Some fonts give them to Macedonian text too. Macedonian uses the same print shapes as Russian.",
            )}</p>
            <div className="pair-ex">
              <div data-example="wrong"><span className="cap tag"><i></i>{d.wrong}</span><span className="ex up" lang="mk">типографија</span></div>
              <div data-example="right"><span className="cap tag on"><i></i>{d.right}</span><span className="ex up" lang="ru"><b>т</b><b>и</b><b>п</b>о<b>г</b>раф<b>и</b>ја</span></div>
            </div>
            <p style={{ fontSize: "var(--t-ui)" }}>{x("Sofia Sans, ист фонт, сменета е само јазичната ознака.", "Sofia Sans, the same font; only the language tag differs.")}</p>

            <h3>{x("Курзив (ракописни форми)", "Italic (cursive forms)")}</h3>
            <p>{x(
              "Во македонскиот курзив г, п и т носат црта одозгора, а д личи на латинично g, со опашка надолу под линијата. Руските курзивни форми се поинакви: г, п и т личат на латинични s, n и m, а д е заоблено, со врат нагоре. Македонскиот читател ги чита погрешно.",
              "In Macedonian italic г, п and т carry a bar on top, and д looks like a Latin g, with a tail going down below the line. The Russian italic forms differ: г, п and т look like a Latin s, n and m, and д is round with its neck rising up. A Macedonian reader misreads them.",
            )}</p>
            <div className="pair-ex">
              <div data-example="wrong"><span className="cap tag"><i></i>{d.wrong}</span><span className="ex" lang="ru">гдпт</span></div>
              {/* Noto Serif Display's own locl MKD gives the Macedonian forms, including the g-like д with its tail
                  going down (checked by scripts/site-checks/italic-rule.mjs), so lang="mk" alone is enough here. */}
              <div data-example="right"><span className="cap tag on"><i></i>{d.right}</span><span className="ex" lang="mk"><b>г</b><b>д</b><b>п</b><b>т</b></span></div>
            </div>
            <p>{x(
              "Курзивното б има два облика во употреба: стандардно и српски тип (како грчко δ). И двата се прифатливи и библиотеката ги прифаќа двата; на страницата на секој фонт пишува кој го има.",
              "Italic б has two shapes in use: standard, and Serbian-type (like a Greek δ). Both are acceptable and the library takes both; each font page says which one it has.",
            )}</p>
            <p>{x(
              "Курзивното ѓ е спорно. Некои фонтови го цртаат како г со црта и акцент, други само со акцент. Нема еден прифатен стандард. Ние го следиме македонскиот облик што го нацртал авторот на фонтот и не го позајмуваме од српскиот.",
              "Italic ѓ is disputed. Some fonts draw it as г with a bar and an accent, others with the accent only. There is no single agreed standard. We follow the Macedonian form the font's designer drew, and never borrow it from Serbian.",
            )}</p>

            <h2 id="install">{heads[1]}</h2>
            <h3>Windows</h3>
            <ol>
              <li>{x("Отпакувај го ZIP-от.", "Unzip the ZIP.")}</li>
              <li>{x("Десен клик на .ttf или .otf датотеката, па „Инсталирај“ (или „Инсталирај за сите корисници“).", "Right-click the .ttf or .otf file and choose Install (or Install for all users).")}</li>
              <li>{x("Затвори ја и отвори ја повторно програмата во која работиш.", "Close and reopen the app you work in.")}</li>
            </ol>
            <h3>macOS</h3>
            <ol>
              <li>{x("Двоен клик на датотеката го отвора Font Book.", "Double-click the file to open Font Book.")}</li>
              <li>{x("Кликни „Install“.", "Click Install.")}</li>
            </ol>
            <h3>Linux</h3>
            <p>{x("Копирај ги датотеките во", "Copy the files into")} <code>~/.local/share/fonts</code>{x(", па изврши", ", then run")} <code>fc-cache -f</code>.</p>
            <p>{x(
              "Ако веќе имаш инсталирано оригинал со исто име, прво избриши го. Преработените фонтови имаат ново име (на пр. со „MK“ на крајот), па можат да стојат покрај оригиналот.",
              "If you already have an original with the same name installed, remove it first. Rebuilt fonts carry a new name (for example ending in \"MK\"), so they can sit next to the original.",
            )}</p>

            <h2 id="language">{heads[2]}</h2>
            <p>{x(
              "Многу фонтови ги имаат македонските облици, но ги покажуваат само кога текстот е означен како македонски (јазична ознака MKD, OpenType функција locl). Фонтовите во оваа библиотека ги покажуваат македонските облици и без ознака. Сепак, означи го јазикот: тоа помага за правопис, делење зборови и за фонтови надвор од библиотеката.",
              "Many fonts carry the Macedonian shapes but show them only when the text is marked as Macedonian (language tag MKD, the OpenType locl feature). The fonts in this library show the Macedonian shapes without any tag. Still, set the language: it helps spelling, hyphenation, and fonts from outside the library.",
            )}</p>
            <h3>Microsoft Word</h3>
            <p>{x(
              "Означи го текстот, па Review (Преглед) > Language > Set Proofing Language и избери македонски. За цел документ, прво Ctrl+A. Дали Word ги менува облиците според јазикот зависи од верзијата: не се потпирај на тоа.",
              "Select the text, then Review > Language > Set Proofing Language and choose Macedonian. For the whole document press Ctrl+A first. Whether Word switches shapes by language depends on the version: do not rely on it.",
            )}</p>
            <h3>Adobe InDesign</h3>
            <p>{x(
              "Во панелот Character (или во стилот на параграфот, под Advanced Character Formats) постави Language. Ако твојата верзија нуди македонски, избери го; InDesign тогаш ги вклучува локализираните облици на фонтот. Ако го нема, користи фонт од библиотеката: облиците се точни и без ознака.",
              "In the Character panel (or in the paragraph style, under Advanced Character Formats) set Language. If your version offers Macedonian, choose it; InDesign then switches on the font's localized forms. If it does not, use a font from the library: the shapes are right without any tag.",
            )}</p>
            <h3>Figma</h3>
            <p>{x(
              "Figma нема поставка за јазик на текстот, па не може да ги вклучи македонските облици на фонт што ги крие зад ознака. Користи фонт чии македонски облици се основни, како оние во библиотеката. Инсталирај го фонтот локално (со Figma апликацијата или агентот за фонтови).",
              "Figma has no language setting for text, so it cannot switch on Macedonian forms a font keeps behind a tag. Use a font whose Macedonian forms are the default, like the ones in the library. Install the font locally (with the Figma app or its font agent).",
            )}</p>
            <h3>Canva</h3>
            <p>{x(
              "Canva исто така нема ознака за јазик на текстот. Со Canva Pro можеш да прикачиш свој фонт (Brand Kit > Upload a font): прикачи фонт од библиотеката, бидејќи неговите македонски облици се основни.",
              "Canva has no text language tag either. With Canva Pro you can upload your own font (Brand Kit > Upload a font): upload one from the library, since its Macedonian forms are the default.",
            )}</p>
            <h3>{x("Веб: CSS и HTML", "Web: CSS and HTML")}</h3>
            <p>{x("Означи го јазикот на страницата. Прелистувачите тогаш сами ги вклучуваат македонските облици (locl MKD) во фонтовите што ги имаат:", "Mark the page language. Browsers then switch on the Macedonian forms (locl MKD) in fonts that carry them:")}</p>
            <pre><code>{`<html lang="mk">
  ...
  <p lang="en">English text inside a Macedonian page</p>
</html>

/* CSS: style Macedonian text on its own */
:lang(mk) { font-family: "Your Font MK", serif; }`}</code></pre>
            <p>{x(
              "Не користи lang=\"ru\" или lang=\"bg\" за македонски текст, и не оставај ја страницата без lang: тогаш фонтот ги покажува своите основни, обично руски облици.",
              "Do not use lang=\"ru\" or lang=\"bg\" for Macedonian text, and do not leave the page without lang: the font then shows its default, usually Russian, forms.",
            )}</p>
            <p><Link href={`/${lang}/check`}>{x("Провери дали твојот фонт ги има македонските облици", "Check whether your font has the Macedonian forms")}</Link></p>

            <h2 id="alphabet">{heads[3]}</h2>
            <p>{x(
              "31 буква, печатни и курзивни. Курзивот е Noto Serif Display Italic со јазична ознака mk; со црвено се буквите чиј курзивен облик се разликува од рускиот.",
              "31 letters, print and italic. The italic is Noto Serif Display Italic tagged mk; red marks the letters whose italic form differs from the Russian one.",
            )}</p>
          </div>
          <ul className="chart" lang="mk" data-example="right">
            {MK_PAIRS.map(([u, l], i) => (
              <li key={u} className={(CURSIVE_DIFF.has(l) ? "hl" : "") + (l === "ѓ" ? " dispute" : "")}>
                <span className="n">{i + 1}</span>
                <span className="lat" lang="mk-Latn">{LATIN[i]}</span>
                <span className="p">{u} {l}</span>
                {/* lang="mk" from the list: Noto Serif Display's locl MKD gives the g-like д, г п т with a bar */}
                <span className="c">{u} {l}</span>
              </li>
            ))}
          </ul>
          <p style={{ fontSize: "var(--t-ui)", maxWidth: "68ch" }}>
            <span style={{ color: "var(--red)", fontWeight: 600 }}>*</span>{" "}
            {x(
              "Курзивното ѓ е спорно: фонтовите се разликуваат (црта и акцент, или само акцент). Ова е обликот на Noto Serif Display.",
              "Italic ѓ is disputed: fonts differ (bar and accent, or accent only). This is the Noto Serif Display form.",
            )}{" "}
            {x("Малите латинични ознаки се вообичаената транскрипција.", "The small Latin labels are the usual transliteration.")}
          </p>
        </div>
      </div>
    </section>
  );
}
