import { useEffect, useRef, type ReactElement } from "react";
import { STEP_IDS } from "../config";
import type { Copy } from "../content";
import { playCue } from "../sound/engine";
import { useActiveStep } from "../tracker/useActiveStep";

/**
 * Floating glass pill that treats the page as an order: scrolling through the sections moves
 * "Pedido 1042" from new to answered, reserved, paid, delivered and measured.
 */
export function OrderTracker({ copy }: { copy: Copy }): ReactElement {
  const step = useActiveStep();
  const t = copy.tracker;
  // The order moving on is audible: one soft note per state, climbing with the journey.
  const heard = useRef(step);
  useEffect(() => {
    if (step > heard.current && step < STEP_IDS.length) playCue("nav", step);
    heard.current = step;
  }, [step]);
  const past = step >= STEP_IDS.length;
  return (
    <nav className="tracker glass" aria-label={t.nav} data-step={step} data-past={past ? "" : undefined} inert={past}>
      <p className="tracker-order">
        <span className="tracker-label">{t.label}</span>
        <span className="tracker-status">{t.status[Math.min(step, STEP_IDS.length - 1) + 1] ?? t.status[0]}</span>
      </p>
      <ol className="tracker-steps">
        {STEP_IDS.map((id, i) => (
          <li key={id} data-state={i < step ? "done" : i === step && !past ? "now" : "next"}>
            <a href={`#${id}`} aria-current={i === step ? "step" : undefined}>
              <span className="tracker-dot" aria-hidden="true" />
              <span className="tracker-name">{t.steps[i]}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
