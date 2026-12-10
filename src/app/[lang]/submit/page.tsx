import { notFound } from "next/navigation";
import TextPage from "@/components/TextPage";
import { getDict, isLocale } from "@/lib/i18n";
import { pageMeta, SEO } from "@/lib/meta";
import JsonLd from "@/components/JsonLd";
import { pageGraph } from "@/lib/schema";

// PLACEHOLDER address: no mailbox exists for it yet (flagged in the build report).
const EMAIL = "hello@affluenss.com";

export async function generateMetadata({ params }: PageProps<"/[lang]/submit">) {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return pageMeta(lang, "/submit", SEO[lang].submit.title, SEO[lang].submit.description);
}

export default async function SubmitPage({ params }: PageProps<"/[lang]/submit">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const d = getDict(lang);
  const mk = lang === "mk";
  const subject = encodeURIComponent(mk ? "Предлог за фонт" : "Font suggestion");
  const body = encodeURIComponent(mk ? "Име на фонтот:\nВрска до изворот:\nЛиценца:\n" : "Font name:\nLink to the source:\nLicence:\n");
  const ld = pageGraph({ lang, path: "/submit", type: "ContactPage", name: SEO[lang].submit.title, description: SEO[lang].submit.description, crumbs: [[d.submit.title, "/submit"]] });
  return (
    <TextPage rail={d.submit.title} title={mk ? "Знаеш фонт што треба да биде тука?" : "Know a font that belongs here?"}>
      <JsonLd data={ld} />
      {mk ? (
        <>
          <p>Пиши ни кој фонт е, каде може да се преземе и под која лиценца е. Ќе го провериме со истата алатка како сите други и ќе го додадеме ако поминува, или ќе го ставиме на листата на фонтови што не поминале, со причината.</p>
          <ul>
            <li>Само фонтови со отворена лиценца (на пример OFL 1.1 или Apache 2.0).</li>
            <li>Врска до официјалниот извор, не до копија.</li>
            <li>Ако си авторот, кажи ни: побрзо ќе одговориме на прашања за името или облиците.</li>
          </ul>
        </>
      ) : (
        <>
          <p>Tell us which font it is, where to get it and under which licence. We check it with the same tool as every other font, and add it if it passes, or put it on the list of fonts that failed, with the reason.</p>
          <ul>
            <li>Open-licence fonts only (for example OFL 1.1 or Apache 2.0).</li>
            <li>A link to the official source, not a copy.</li>
            <li>If you are the designer, say so: questions about the name or the shapes get answered faster.</li>
          </ul>
        </>
      )}
      <p style={{ marginTop: "var(--s5)" }}>
        <a className="btn" href={`mailto:${EMAIL}?subject=${subject}&body=${body}`}>
          <span>{EMAIL}</span><i className="arrow"></i>
        </a>
      </p>
    </TextPage>
  );
}
