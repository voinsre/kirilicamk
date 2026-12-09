import type { ReactNode } from "react";

// Section head used across the site: a number, a small-caps label, the title and an optional note or
// action, on the 12-column grid. The red bar on its top rule draws in when it scrolls into view (Reveal).
export default function SecHead({ n, tag, title, note, action, id, as: H = "h2" }: {
  n?: string; tag: string; title: ReactNode; note?: ReactNode; action?: ReactNode; id?: string; as?: "h1" | "h2";
}) {
  return (
    <div className="sec-head grid">
      <p className="sh-tag">{n && <span className="num">{n}</span>}<span>{tag}</span></p>
      <H className="sh-title" id={id}>{title}</H>
      {(note || action) && (
        <div className="sh-side">
          {note && <p>{note}</p>}
          {action}
        </div>
      )}
    </div>
  );
}
