import type { ReactElement } from "react";
import { SECTIONS } from "../config";
import type { Copy } from "../content";
import { AuthActions } from "../molecules/AuthActions";
import { Stage } from "./Stage";

export function ClosingCta({ copy }: { copy: Copy }): ReactElement {
  const c = copy.closing;
  return (
    <section className="section promise closing" id={SECTIONS.closing}>
      <div className="container split">
        <div className="copy">
          <h2 className="display title" data-reveal>
            {c.title}
          </h2>
          <p className="lead" data-reveal>
            {c.lead}
          </p>
          <ol className="steps steps--column points-block" data-reveal>
            {c.steps.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
          <div className="points-block" data-reveal>
            <AuthActions copy={copy} size="lg" />
          </div>
        </div>
        <Stage scene="closing" label={c.stage} tap={copy.hero.tap} poster="vendio" bare />
      </div>
    </section>
  );
}
