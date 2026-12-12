import type { ReactElement } from "react";
import { Icon } from "../atoms/Icon";
import { SECTIONS } from "../config";
import type { Copy } from "../content";
import { DeliveryHud } from "../molecules/DeliveryHud";
import { Stage } from "./Stage";

/** The three ways an order leaves, with the courier's run on stage. */
export function DeliverySection({ copy, step }: { copy: Copy; step: number }): ReactElement {
  const d = copy.delivery;
  return (
    <section className="section promise" id={SECTIONS.delivery} data-step={step}>
      <div className="container split split--flip">
        <div className="copy">
          <h2 className="title" data-reveal>
            {d.title}
          </h2>
          <p className="lead" data-reveal>
            {d.lead}
          </p>
          <ul className="modes points-block" data-reveal>
            {d.modes.map((mode) => (
              <li key={mode.icon} className="mode">
                <span className="mode-icon">
                  <Icon name={mode.icon} />
                </span>
                <h3 className="mode-title">{mode.title}</h3>
                <p className="mode-body">{mode.body}</p>
              </li>
            ))}
          </ul>
        </div>
        <Stage scene="delivery" label={d.stage} tap={copy.hero.tap} poster="feliz">
          <DeliveryHud copy={copy} />
        </Stage>
      </div>
    </section>
  );
}
