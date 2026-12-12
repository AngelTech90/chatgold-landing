import type { ReactElement } from "react";
import { SECTIONS } from "../config";
import type { Copy } from "../content";
import { playCue } from "../sound/engine";

/** Questions with honest answers. Native disclosure elements: they work without any script. */
export function FaqSection({ copy }: { copy: Copy }): ReactElement {
  const f = copy.faq;
  return (
    <section className="section section--flow" id={SECTIONS.faq}>
      <div className="container stack">
        <h2 className="title" data-reveal>
          {f.title}
        </h2>
        <div className="faq" data-reveal>
          {f.items.map((item, i) => (
            <details key={i} className="faq-item" onToggle={() => playCue("tick")}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
