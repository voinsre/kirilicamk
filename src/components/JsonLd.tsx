// Structured data for the page, as one script tag. "<" is escaped so no text inside the data
// (a font's copyright line, a comment) can ever close the tag.
export default function JsonLd({ data }: { data: Record<string, unknown> }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\u003c") }} />;
}
