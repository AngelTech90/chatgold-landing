import { useEffect, useRef, useState, type ReactElement } from "react";
import { Icon } from "../atoms/Icon";
import { SECTIONS } from "../config";
import type { Copy } from "../content";
import { AuthActions } from "../molecules/AuthActions";
import { PillTabs } from "../molecules/PillTabs";
import { playCue } from "../sound/engine";
import { Stage } from "./Stage";

const BASE = "plan";
const TURN_MS = 4200;

/**
 * Plans as a carousel around Flashi. It turns by itself while on screen until the visitor
 * takes over (arrows, the plan names, or a tap on the stage); the panel shows the plan in front.
 */
export function PlansSection({ copy }: { copy: Copy }): ReactElement {
  const p = copy.plans;
  const count = p.items.length;
  const [pick, setPick] = useState(0);
  const [auto, setAuto] = useState(true);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!auto || !el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0;
    const observer = new IntersectionObserver(([entry]) => {
      window.clearInterval(timer);
      timer = entry?.isIntersecting ? window.setInterval(() => setPick((at) => (at + 1) % count), TURN_MS) : 0;
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      window.clearInterval(timer);
    };
  }, [auto, count]);

  const choose = (index: number): void => {
    const next = (index + count) % count;
    setAuto(false);
    setPick(next);
    playCue("pop", next);
  };

  return (
    <section className="section section--flow" id={SECTIONS.plans} ref={ref}>
      <div className="container stack">
        <h2 className="title" data-reveal>
          {p.title}
        </h2>
        <p className="lead" data-reveal>
          {p.lead}
        </p>
        <div className="duo duo--stage-first">
          <div className="carousel">
            <Stage scene="plans" label={p.stage} tap={p.next} poster="feliz" pick={String(pick)} onTap={() => choose(pick + 1)} bare />
            <div className="carousel-controls">
              <button type="button" className="chip" aria-label={p.previous} onClick={() => choose(pick - 1)}>
                <Icon name="left" />
              </button>
              <PillTabs label={p.pick} base={BASE} items={p.items.map((plan, i) => ({ id: String(i), label: plan.name }))} active={String(pick)} onPick={(id) => choose(Number(id))} />
              <button type="button" className="chip" aria-label={p.next} onClick={() => choose(pick + 1)}>
                <Icon name="right" />
              </button>
            </div>
          </div>
          <div className="explorer explorer--plain glass" data-reveal>
            {p.items.map((plan, i) => (
              <div key={plan.name} className="panel" role="tabpanel" id={`${BASE}-panel-${i}`} aria-labelledby={`${BASE}-tab-${i}`} hidden={i !== pick}>
                <h3 className="plan-name">{plan.name}</h3>
                <p className="plan-price">{plan.price}</p>
                <p className="mode-body">{plan.body}</p>
                <p className="plan-includes">{p.includes}</p>
                <ul className="points">
                  {plan.includes.map((line, k) => (
                    <li key={k}>{line}</li>
                  ))}
                </ul>
                <AuthActions copy={copy} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
