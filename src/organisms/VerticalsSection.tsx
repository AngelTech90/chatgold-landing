import { useState, type ReactElement } from "react";
import { SECTIONS } from "../config";
import type { Copy } from "../content";
import { PillTabs } from "../molecules/PillTabs";
import { playCue } from "../sound/engine";
import { Stage } from "./Stage";

const BASE = "vertical";

/** Six kinds of business. Pick one: Flashi walks to its shop and the panel says what it gets. */
export function VerticalsSection({ copy }: { copy: Copy }): ReactElement {
  const v = copy.verticals;
  const [active, setActive] = useState(v.items[0]?.id ?? "");
  const index = Math.max(0, v.items.findIndex((item) => item.id === active));
  const pick = (id: string): void => {
    setActive(id);
    playCue("pop", v.items.findIndex((item) => item.id === id));
  };
  return (
    <section className="section section--flow" id={SECTIONS.verticals}>
      <div className="container stack">
        <h2 className="title" data-reveal>
          {v.title}
        </h2>
        <p className="lead" data-reveal>
          {v.lead}
        </p>
        <div className="tabs-row" data-reveal>
          <PillTabs label={v.pick} base={BASE} items={v.items.map((item) => ({ id: item.id, label: item.tab }))} active={active} onPick={pick} />
        </div>
        <div className="wide">
          <Stage scene="business" label={v.stage} tap={copy.hero.tap} poster="feliz" pick={String(index)} bare />
          <div className="explorer explorer--row glass" data-reveal>
            {v.items.map((item) => (
              <div key={item.id} className="panel" role="tabpanel" id={`${BASE}-panel-${item.id}`} aria-labelledby={`${BASE}-tab-${item.id}`} hidden={item.id !== active}>
                <h3 className="panel-title">{item.headline}</h3>
                <ul className="points">
                  {item.points.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
