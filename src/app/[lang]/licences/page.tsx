import Link from "next/link";
import { notFound } from "next/navigation";
import TextPage from "@/components/TextPage";
import { getDict, isLocale } from "@/lib/i18n";
import { pageMeta, SEO } from "@/lib/meta";
import JsonLd from "@/components/JsonLd";
import { pageGraph } from "@/lib/schema";

// Macedonian copy on this page is new: native editor to check. Not legal advice; summarises the licences.

export async function generateMetadata({ params }: PageProps<"/[lang]/licences">) {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return pageMeta(lang, "/licences", SEO[lang].licences.title, SEO[lang].licences.description);
}

const OFL = "https://openfontlicense.org/open-font-license-official-text/";
const APACHE = "https://www.apache.org/licenses/LICENSE-2.0";
const DEJAVU = "https://dejavu-fonts.github.io/License.html";

export default async function LicencesPage({ params }: PageProps<"/[lang]/licences">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const d = getDict(lang);
  const ld = pageGraph({ lang, path: "/licences", name: SEO[lang].licences.title, description: SEO[lang].licences.description, crumbs: [[d.licences.title, "/licences"]] });
  return (
    <TextPage rail={d.licences.title} title={lang === "mk" ? "Слободни за лична и комерцијална работа." : "Free for personal and commercial work."}>
      <JsonLd data={ld} />
      {lang === "mk" ? (
        <>
          <p>Секој фонт во библиотеката има отворена лиценца: SIL Open Font License 1.1 (OFL), Apache License 2.0 или лиценцата Bitstream Vera (за фонтовите DejaVu). Текстот на лиценцата е во ZIP-от на секој фонт и е поврзан на неговата страница. Ова е кратко објаснување, не правен совет; важи текстот на лиценцата.</p>
          <h2>SIL Open Font License 1.1</h2>
          <ul>
            <li>Фонтот смееш да го користиш за сѐ: печат, веб, лого, апликации, лична и комерцијална работа.</li>
            <li>Смееш да го вградуваш во документи и производи и да го делиш со други.</li>
            <li>Не смееш да го продаваш самиот фонт сам за себе.</li>
            <li>Изменета верзија мора да остане под OFL и не смее да носи ниту едно од заштитените имиња (Reserved Font Names) на оригиналот.</li>
          </ul>
          <p><a href={OFL} rel="noopener">Целиот текст на OFL 1.1</a></p>
          <h2>Apache License 2.0</h2>
          <ul>
            <li>Слободна употреба, менување и делење, и за комерцијална работа.</li>
            <li>Со фонтот мора да оди копија од лиценцата и забелешките за авторски права; изменетите датотеки мора да означат дека се сменети.</li>
          </ul>
          <p><a href={APACHE} rel="noopener">Целиот текст на Apache 2.0</a></p>
          <h2>Лиценца Bitstream Vera (фонтовите DejaVu)</h2>
          <ul>
            <li>Слободна употреба, менување и делење, и за комерцијална работа.</li>
            <li>Не смееш да го продаваш самиот фонт сам за себе; смее да оди како дел од поголем производ.</li>
            <li>Изменета верзија не смее да ги носи имињата „Bitstream“ или „Vera“. Измените на проектот DejaVu се во јавен домен.</li>
          </ul>
          <p><a href={DEJAVU} rel="noopener">Целиот текст на лиценцата на DejaVu</a></p>
          <h2>Преименувани МК верзии</h2>
          <p>Кога фонтот ги има македонските облици само зад јазична ознака, ги правиме основни. Тоа е измена, па фонтот добива ново име. Обично е името на оригиналот со „MK“ на крајот. Ако оригиналот го заштитил своето име (Reserved Font Name), тоа име не го користиме ни делумно, па фонтот добива сосема ново име. На страницата на секој фонт пишува од кој оригинал е направен и што точно е сменето.</p>
          <h2>Заслуги</h2>
          <p>Цртежот на секоја буква е дело на авторите на оригиналот. Авторските права, името на дизајнерот и текстот на лиценцата во фонтот не ги менуваме. На секоја страница има врска до изворот. Ако си автор на некој од овие фонтови и сакаш нешто да се смени, <Link href={`/${lang}/submit`}>пиши ни</Link>.</p>
        </>
      ) : (
        <>
          <p>Every font in the library carries an open licence: the SIL Open Font License 1.1 (OFL), the Apache License 2.0 or the Bitstream Vera licence (for the DejaVu fonts). The licence text is in each font&apos;s ZIP and linked from its page. This is a short summary, not legal advice; the licence text is what counts.</p>
          <h2>SIL Open Font License 1.1</h2>
          <ul>
            <li>Use the font for anything: print, web, logos, apps, personal and commercial work.</li>
            <li>Embed it in documents and products, and share it with others.</li>
            <li>Do not sell the font file on its own.</li>
            <li>A modified version must stay under the OFL and must not carry any of the original&apos;s Reserved Font Names.</li>
          </ul>
          <p><a href={OFL} rel="noopener">Full text of OFL 1.1</a></p>
          <h2>Apache License 2.0</h2>
          <ul>
            <li>Free to use, change and share, including for commercial work.</li>
            <li>Keep a copy of the licence and the copyright notices with the font; changed files must say they were changed.</li>
          </ul>
          <p><a href={APACHE} rel="noopener">Full text of Apache 2.0</a></p>
          <h2>Bitstream Vera licence (the DejaVu fonts)</h2>
          <ul>
            <li>Free to use, change and share, including for commercial work.</li>
            <li>Do not sell the font file on its own; it may be sold as part of a larger product.</li>
            <li>A modified version must not carry the names &quot;Bitstream&quot; or &quot;Vera&quot;. The DejaVu project&apos;s own changes are in the public domain.</li>
          </ul>
          <p><a href={DEJAVU} rel="noopener">Full text of the DejaVu licence</a></p>
          <h2>Renamed MK builds</h2>
          <p>When a font has the Macedonian forms only behind a language tag, we make them the default. That is a modification, so the font gets a new name, usually the original name with &quot;MK&quot; at the end. If the original reserves its name (a Reserved Font Name), we do not use that name even in part, and the font gets a wholly new one. Each font page says which original it was built from and exactly what changed.</p>
          <h2>Credit</h2>
          <p>The design of every letter is the work of the original authors. We never change the copyright, designer or licence fields inside a font. Every font page links to its source. If you designed one of these fonts and want something changed, <Link href={`/${lang}/submit`}>write to us</Link>.</p>
        </>
      )}
    </TextPage>
  );
}
