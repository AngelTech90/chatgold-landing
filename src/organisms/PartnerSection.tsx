import type { ReactElement } from "react";
import { EmodLogo } from "../atoms/EmodLogo";
import { SECTIONS } from "../config";
import type { Copy } from "../content";
import { SeqHud } from "../molecules/SeqHud";
import { Stage } from "./Stage";

/** The associate brand, presented with its own mark: logo and name, its order path on stage. */
export function PartnerSection({ copy }: { copy: Copy }): ReactElement {
  const p = copy.partner;
  return (
    <section className="section promise partner" id={SECTIONS.partner}>
      <div className="container split">
        <div className="copy">
          <div className="brand title" data-reveal>
            <EmodLogo label={p.logo} />
            <div>
              <p className="brand-kicker">{p.kicker}</p>
              <h2 className="brand-name">{p.title}</h2>
            </div>
          </div>
          <p className="lead" data-reveal>
            {p.lead}
          </p>
          <ul className="points" data-reveal>
            {p.points.map((point, i) => (
              <li key={i}>{point}</li>
            ))}
          </ul>
          <p className="aside points-block" data-reveal>
            {p.note}
          </p>
        </div>
        <Stage scene="emod" label={p.stage} tap={copy.hero.tap} poster="vendio">
          <SeqHud feature="emod" copy={p.hud} status={copy.status} />
        </Stage>
      </div>
    </section>
  );
}
