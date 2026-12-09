import type { ReactNode } from "react";

export default function TextPage({ rail, railNote, title, children }: { rail: string; railNote?: ReactNode; title: string; children: ReactNode }) {
  return (
    <section className="sec wrap">
      <div className="grid">
        <div className="rail"><b>{rail}</b>{railNote && <span>{railNote}</span>}</div>
        <div className="main">
          <h1 className="page-h1">{title}</h1>
          <div className="prose">{children}</div>
        </div>
      </div>
    </section>
  );
}
