import { useRef, type ReactElement } from "react";
import { StatusLine } from "../atoms/StatusLine";
import type { Copy } from "../content";
import { useStoryMs } from "../loop/useStoryMs";
import { deliveryCues } from "../sound/storyCues";
import { useStoryCues } from "../sound/useStoryCues";
import { DELIVERY_REST_MS, deliveryStateAt } from "../story/delivery";

/** The courier's three moments for the order on stage: assigned, on the way, collected. */
export function DeliveryHud({ copy }: { copy: Copy }): ReactElement {
  const ref = useRef<HTMLDivElement>(null);
  const ms = useStoryMs(ref, DELIVERY_REST_MS);
  useStoryCues(ref, ms, deliveryStateAt, deliveryCues);
  const state = deliveryStateAt(ms);
  const h = copy.delivery.hud;
  return (
    <div className="hud hud--delivery glass" ref={ref}>
      <div className="hud-row">
        <span className="hud-title">{h.order}</span>
        <span className="hud-tag">{h.method}</span>
      </div>
      <ul className="lines">
        <StatusLine status={state.assigned} label={copy.status[state.assigned]}>
          {h.assigned}
        </StatusLine>
        <StatusLine status={state.route} label={copy.status[state.route]}>
          {h.route}
        </StatusLine>
        <StatusLine status={state.collected} label={copy.status[state.collected]}>
          {h.collected}
        </StatusLine>
      </ul>
      <p className="hud-note">{h.note}</p>
    </div>
  );
}
