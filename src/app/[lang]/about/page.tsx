import Link from "next/link";
import { notFound } from "next/navigation";
import TextPage from "@/components/TextPage";
import { getDict, isLocale } from "@/lib/i18n";
import { pageMeta, SEO } from "@/lib/meta";
import { getFonts } from "@/lib/fonts";
import JsonLd from "@/components/JsonLd";
import { pageGraph } from "@/lib/schema";

// Macedonian copy on this page is new: native editor to check.

export async function generateMetadata({ params }: PageProps<"/[lang]/about">) {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return pageMeta(lang, "/about", SEO[lang].about.title, SEO[lang].about.description);
}

export default async function AboutPage({ params }: PageProps<"/[lang]/about">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const d = getDict(lang);
  const n = getFonts().length;
  const mk = lang === "mk";
  const ld = pageGraph({ lang, path: "/about", type: "AboutPage", name: SEO[lang].about.title, description: SEO[lang].about.description, crumbs: [[d.about.title, "/about"]] });
  return (
    <TextPage rail={d.about.title} title={mk ? "Секоја буква на свое место." : "Every letter in its place."}>
      <JsonLd data={ld} />
      {mk ? (
        <>
          <p><span lang="mk">КирилицаМК</span> е бесплатна библиотека на фонтови за македонска кирилица, наменета за графички дизајнери. Секој фонт е проверен буква по буква: дали ги има сите 31 букви, плус ѐ и ѝ, и дали печатните и курзивните облици се македонски, а не руски или бугарски.</p>
          <p>Многу фонтови велат дека поддржуваат кирилица, а на македонски текст покажуваат погрешни облици. Разликата е мала на екран и голема во печат: курзивното т станува m, п станува n. Ова место постои за да не мораш да го проверуваш тоа сам.</p>
          <h2>Што има тука</h2>
          <ul>
            <li><Link href={`/${lang}/fonts`}>Библиотека</Link> од {n} {n === 1 ? "семејство" : "семејства"} со отворена лиценца, секое со жив примерок.</li>
            <li><Link href={`/${lang}/check`}>Проверка и поправка</Link> на твој фонт, во прелистувачот. Датотеката не се праќа никаде.</li>
            <li><Link href={`/${lang}/learn`}>Водичи</Link> за македонските облици, инсталирање фонтови и поставување јазик во програмите.</li>
            <li>Јавна листа на <Link href={`/${lang}/fonts/failed`}>фонтови што не поминаа</Link>, со датум на проверката.</li>
          </ul>
          <h2>Како се проверува</h2>
          <p>Секоја датотека ја чита истата алатка што ја користиш на страницата за проверка: Python и fontTools. Таа ја гледа мапата на знаци, јазичните правила (locl) и облиците на буквите. Каде што фонтот ги има македонските облици, но само зад јазична ознака, алатката ги прави основни и го преименува фонтот. Ништо не се црта одново.</p>
          <h2>Без сметки, без следење</h2>
          <p>Нема регистрација, нема колачиња за следење и нема аналитика. Фонтовите се преземаат директно.</p>
        </>
      ) : (
        <>
          <p><span lang="mk">КирилицаМК</span> is a free library of fonts for Macedonian Cyrillic, made for graphic designers. Every font is checked letter by letter: that it has all 31 letters plus ѐ and ѝ, and that its print and italic shapes are Macedonian, not Russian or Bulgarian.</p>
          <p>Many fonts claim Cyrillic support and still show the wrong shapes for Macedonian text. The difference is small on screen and large in print: an italic т turns into m, п into n. This site exists so you do not have to check that yourself.</p>
          <h2>What is here</h2>
          <ul>
            <li>A <Link href={`/${lang}/fonts`}>library</Link> of {n} open-licence {n === 1 ? "family" : "families"}, each with a live specimen.</li>
            <li>A <Link href={`/${lang}/check`}>checker and fixer</Link> for your own font, in the browser. The file is never uploaded.</li>
            <li><Link href={`/${lang}/learn`}>Guides</Link> to the Macedonian forms, installing fonts and setting the language in apps.</li>
            <li>A public list of <Link href={`/${lang}/fonts/failed`}>fonts that failed</Link>, with the test date.</li>
          </ul>
          <h2>How fonts are checked</h2>
          <p>Every file is read by the same tool you can use on the checker page: Python and fontTools. It reads the character map, the language rules (locl) and the letter shapes. Where a font has the Macedonian forms but only behind a language tag, the tool makes them the default and renames the font. Nothing is redrawn.</p>
          <h2>No accounts, no tracking</h2>
          <p>No sign-up, no tracking cookies and no analytics. Fonts download directly.</p>
        </>
      )}
    </TextPage>
  );
}
