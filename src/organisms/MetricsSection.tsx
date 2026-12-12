import type { ReactElement } from "react";
import { SECTIONS } from "../config";
import type { Copy } from "../content";
import { MetricsBoard } from "../molecules/MetricsBoard";
import { Stage } from "./Stage";

/** WhatsApp in numbers: the stage on one side, the four counting figures on the other. */
export function MetricsSection({ copy }: { copy: Copy }): ReactElement {
  const m = copy.metrics;
  return (
    <section className="section promise" id={SECTIONS.metrics}>
      <div className="container split">
        <div className="copy copy--wide">
          <h2 className="title" data-reveal>
            {m.title}
          </h2>
          <p className="lead" data-reveal>
            {m.lead}
          </p>
          <div className="points-block" data-reveal>
            <MetricsBoard copy={copy} />
          </div>
          <p className="aside points-block" data-reveal>
            {m.note}
          </p>
        </div>
        <Stage scene="metrics" label={m.stage} tap={copy.hero.tap} poster="pantalla" bare />
      </div>
    </section>
  );
}
